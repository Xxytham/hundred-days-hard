// The leaderboard's server (Cloudflare Worker + D1). See CLAUDE.md, Leaderboard.
//   GET    /board?by=climb|strong&id=…   the top 100, how many there are, and where you are
//   PUT    /me   {id, key, name, climb, strong, watch, last}   join, or send new scores
//   DELETE /me   {id, key}   leave: the entry is deleted
// The app works the scores out from workouts on the phone (boardScores() in app.html). Nothing else is sent, and nothing is logged.
const DAY = 86400000, ACTIVE = 30, KEEP = 180, TOP = 100;
const MAX_CLIMB = 100, RISE_CLIMB = 15, RISE_STRONG = 15, JOINS = 40; // a campus or a gym shares one connection
const CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET, PUT, DELETE, OPTIONS", "access-control-allow-headers": "content-type", "access-control-max-age": "86400" };
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "content-type": "application/json", "cache-control": "no-store" } });
const no = (error, status = 400) => json({ error }, status);
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
// Words a name can't contain, turned 13 letters round so the file itself stays readable
const RUDE = "avttre avttn snttbg snt xvxr fcvp puvax jrgonpx genaal ergneq phag shpx fuvg ovgpu juber fyhg encr encvfg cnrqb cbea cravf intvan pbpx qvpxurnq chffl nffubyr onfgneq uvgyre anmv xvyylbh".split(" ").map((w) => w.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 97 + 13) % 26) + 97)));
const FINE = /cockpit|hancock|peacock|scrape|grape|drape|therap|parapet|spice|spicy|despic|auspic|hospic|suspic|conspic/g; // ordinary words with one inside
export function cleanName(v) {
  const name = String(v == null ? "" : v).normalize("NFKC").replace(/\s+/g, " ").trim();
  if ([...name].length < 2 || [...name].length > 20 || !/^[\p{L}\p{M}\p{N} ._'’-]+$/u.test(name)) return { error: "name" };
  const plain = name.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase(), key = plain.replace(/[^\p{L}\p{N}]/gu, "");
  if ([...key].length < 2) return { error: "name" };
  const read = key.replace(/0/g, "o").replace(/[1!]/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t").replace(/8/g, "b").replace(/9/g, "g").replace(FINE, "");
  const once = read.replace(/(.)\1+/g, "$1");
  if (RUDE.some((w) => read.includes(w) || (w.length > 3 && !/(.)\1/.test(w) && once.includes(w)))) return { error: "rude" };
  return { name, key };
}
const num = (v, max) => (typeof v === "number" && isFinite(v) ? Math.round(Math.min(max, Math.max(0, v)) * 10) / 10 : null);
const dateOf = (ms) => new Date(ms).toISOString().slice(0, 10);

async function put(req, env, now) {
  const b = await body(req); if (!b) return no("bad");
  const n = cleanName(b.name); if (n.error) return no(n.error);
  let climb = num(b.climb, MAX_CLIMB) || 0, strong = num(b.strong, 99);
  const last = /^\d{4}-\d{2}-\d{2}$/.test(b.last || "") && b.last <= dateOf(now + DAY) ? b.last : null, watch = b.watch ? 1 : 0, day = Math.floor(now / DAY), hash = await sha(b.key);
  const me = await env.DB.prepare("SELECT * FROM players WHERE id = ?").bind(b.id).first();
  if (me && me.key_hash !== hash) return no("key", 403);
  const taken = await env.DB.prepare("SELECT id FROM players WHERE name_key = ? AND id <> ?").bind(n.key, b.id).first();
  if (taken) return no("taken", 409);
  if (!me) {
    const who = await sha(day + "|" + (req.headers.get("cf-connecting-ip") || ""));
    const j = await env.DB.prepare("INSERT INTO joins (who, day, n) VALUES (?, ?, 1) ON CONFLICT (who) DO UPDATE SET n = n + 1 RETURNING n").bind(who, day).first();
    if (j && j.n > JOINS) return no("busy", 429);
    await env.DB.batch([
      env.DB.prepare("INSERT INTO players (id, key_hash, name, name_key, climb, strong, watch, last, created, updated, day, climb0, strong0) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(b.id, hash, n.name, n.key, climb, strong, watch, last, now, now, day, climb, strong),
      env.DB.prepare("DELETE FROM joins WHERE day < ?").bind(day),
      env.DB.prepare("DELETE FROM players WHERE updated < ?").bind(now - KEEP * DAY), // gone quiet for half a year
    ]);
    return json({ ok: true });
  }
  if (me.hidden && n.key === me.name_key) return no("removed", 409);
  // A score rises only so far in a day, whatever is sent
  const c0 = me.day === day ? me.climb0 : me.climb, s0 = me.day === day ? me.strong0 : me.strong;
  climb = Math.min(climb, c0 + RISE_CLIMB);
  if (strong != null && s0 != null) strong = Math.min(strong, s0 + RISE_STRONG);
  await env.DB.prepare("UPDATE players SET name = ?, name_key = ?, climb = ?, strong = ?, watch = ?, last = ?, updated = ?, day = ?, climb0 = ?, strong0 = ?, hidden = 0 WHERE id = ?").bind(n.name, n.key, climb, strong, watch, last, now, day, c0, s0 == null ? strong : s0, b.id).run();
  return json({ ok: true });
}

async function board(url, env, now) {
  const by = url.searchParams.get("by") === "strong" ? "strong" : "climb", id = url.searchParams.get("id") || "";
  // On the board: opened the app and trained in the last 30 days, and has a score here
  const on = "hidden = 0 AND updated > ?1 AND last >= ?2 AND " + by + " > 0", a = [now - ACTIVE * DAY, dateOf(now - ACTIVE * DAY)];
  const [rows, count, me] = await env.DB.batch([
    env.DB.prepare("SELECT id, name, " + by + " AS v, watch FROM players WHERE " + on + " ORDER BY v DESC, created LIMIT " + TOP).bind(...a),
    env.DB.prepare("SELECT COUNT(*) AS n FROM players WHERE " + on).bind(...a),
    env.DB.prepare("SELECT name, " + by + " AS v, watch, hidden, (SELECT COUNT(*) FROM players WHERE " + on + " AND " + by + " > p." + by + ") + 1 AS rank, (updated > ?1 AND last >= ?2 AND " + by + " > 0) AS shown FROM players p WHERE id = ?3").bind(...a, id),
  ]);
  let rank = 0, prev = null;
  const list = rows.results.map((r, i) => { if (r.v !== prev) { rank = i + 1; prev = r.v; } return { rank, name: r.name, v: r.v, watch: !!r.watch, ...(id && r.id === id ? { you: true } : {}) }; });
  const m = me.results[0];
  return json({ by, total: count.results[0].n, rows: list, you: m ? { name: m.name, v: m.v, watch: !!m.watch, rank: m.shown && !m.hidden ? m.rank : null, ...(m.hidden ? { removed: true } : {}) } : null });
}

async function body(req) {
  try {
    const t = await req.text(); if (t.length > 2000) return null;
    const b = JSON.parse(t);
    return b && /^[a-z0-9]{16,40}$/.test(b.id || "") && /^[a-z0-9]{24,64}$/.test(b.key || "") ? b : null;
  } catch (e) { return null; }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), now = Date.now();
    try {
      if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
      if (url.pathname === "/board" && req.method === "GET") return await board(url, env, now);
      if (url.pathname === "/me" && req.method === "PUT") return await put(req, env, now);
      if (url.pathname === "/me" && req.method === "DELETE") {
        const b = await body(req); if (!b) return no("bad");
        const r = await env.DB.prepare("DELETE FROM players WHERE id = ? AND key_hash = ?").bind(b.id, await sha(b.key)).run();
        return json({ ok: true, deleted: r.meta.changes });
      }
      return no("not found", 404);
    } catch (e) { return no(/UNIQUE/.test(String(e && e.message)) ? "taken" : "server", /UNIQUE/.test(String(e && e.message)) ? 409 : 500); }
  },
};
