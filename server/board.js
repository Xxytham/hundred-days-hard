// The leaderboard's server (Cloudflare Worker + D1). See CLAUDE.md, Leaderboard.
//
// The weekly board (v1.9-beta.5). Everything is asked with the person's own id and key, so only people on the board see it:
//   POST /w/sync     send your week and what you share, get the board back
//   POST /w/state    the board, sending nothing
//   POST /w/person   {p}          someone's past weeks and records
//   POST /w/records               the best of everyone
//   POST /w/cheer    {win | p, week, on}   one cheer per person for each win, and for each person's week
//   POST /w/live     {on}         in a workout now
//   POST /w/duel     {p} | {duel, yes} | {duel, drop}   ask someone to a head to head, answer, or take it back
//   POST /w/news     {off}        what to notify this person about now, if anything (the Android app asks about hourly)
//   POST /w/push     {sub, off} | {sub: null}   send those notifications to this home-screen web app (iPhone)
//   GET  /w/key                   the public key web push needs
//   DELETE /me                    leave: everything about you is deleted
// An hourly cron (scheduled()) sends the web pushes. off = the phone's minutes from UTC, so nothing arrives at night.
// Weeks run Monday to Sunday in New York time, for everyone. A day is worth 10, by the share of its tasks done; the first
// 4 workouts and the first 2 new bests of a week are 5 each. The server works the points out itself, and never takes a
// change to a week that is over. People are named by a public handle (p); ids and keys are never sent out.
//
// The old board (v1.9-beta.4), still answered for anyone who hasn't updated:
//   GET    /board?by=climb|strong&id=…   the top 100, how many there are, and where you are
//   PUT    /me   {id, key, name, climb, strong, watch, last}   join, or send new scores
//   DELETE /me   {id, key}   leave: the entry is deleted
// The app works the scores out from workouts on the phone (boardScores() in app.html). Nothing else is sent, and nothing is logged.
const DAY = 86400000, ACTIVE = 30, KEEP = 180, TOP = 100;
const MAX_CLIMB = 100, RISE_CLIMB = 15, RISE_STRONG = 15, JOINS = 40; // a campus or a gym shares one connection
const CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET, POST, PUT, DELETE, OPTIONS", "access-control-allow-headers": "content-type", "access-control-max-age": "86400" };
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
  return rude(key) ? { error: "rude" } : { name, key };
}
function rude(key) {
  const read = key.replace(/0/g, "o").replace(/[1!]/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t").replace(/8/g, "b").replace(/9/g, "g").replace(FINE, "");
  const once = read.replace(/(.)\1+/g, "$1");
  return RUDE.some((w) => read.includes(w) || (w.length > 3 && !/(.)\1/.test(w) && once.includes(w)));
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
      env.DB.prepare("DELETE FROM players WHERE updated < ? AND id NOT IN (SELECT id FROM people)").bind(now - KEEP * DAY), // the old board's, gone quiet for half a year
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

// ---------- the weekly board ----------
const WEEK1 = "2026-12-21", QUIET = 14, WINS = 40;
const nyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" });
const ny = (ms) => { const p = Object.fromEntries(nyFmt.formatToParts(ms).map((x) => [x.type, x.value])); return { d: p.year + "-" + p.month + "-" + p.day, h: +p.hour }; };
const plus = (d, n) => dateOf(Date.parse(d + "T00:00:00Z") + n * DAY);
// The week a moment falls in: its Monday, its number, today's place in it (0 = Monday) and when it ends
export function weekOf(now) {
  const today = ny(now).d, i = (new Date(today + "T00:00:00Z").getUTCDay() + 6) % 7, week = plus(today, -i), next = plus(week, 7);
  const ends = [4, 5].map((h) => Date.parse(next + "T00:00:00Z") + h * 3600000).find((t) => { const x = ny(t); return x.d === next && x.h === 0; });
  return { week, no: noOf(week), today: i, ends };
}
const noOf = (week) => Math.round((Date.parse(week) - Date.parse(WEEK1)) / (7 * DAY)) + 1;
// days = seven of [tasks done, tasks, workouts, new bests]. Up to a day (for yesterday's order, and the replay), or all of it.
export function points(days, upTo = 7) {
  const l = days.slice(0, upTo), sum = (k) => l.reduce((a, x) => a + (x[k] || 0), 0);
  return l.reduce((a, [n, t]) => a + (t >= 3 ? Math.floor((10 * n) / t) : 0), 0) + 5 * Math.min(4, sum(2)) + 5 * Math.min(2, sum(3));
}
const int = (v, max) => (typeof v === "number" && isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0);
const KINDS = ["best", "row", "weight", "run"], SHARE = { best: "bests", row: "rows", weight: "weight", run: "run" };
// The side contest: one a week, the same for everyone, over again every four weeks
export const contestOf = (no) => ["pushups", "plank", "pullups", "hang"][(((no - 1) % 4) + 4) % 4];
function cleanWin(w, share, from, to) {
  if (!w || !KINDS.includes(w.k) || !share[SHARE[w.k]]) return null;
  const v = typeof w.v === "number" && isFinite(w.v) ? Math.round(w.v * 100) / 100 : null, d = /^\d{4}-\d{2}-\d{2}$/.test(w.d || "") && w.d >= from && w.d <= to ? w.d : null;
  if (v == null || !d || Math.abs(v) > 100000) return null;
  // An exercise's name is typed by hand, so it's cleaned like a nickname; one that doesn't pass is just "A lift"
  let n = w.k === "best" ? String(w.n || "").normalize("NFKC").replace(/\s+/g, " ").trim().slice(0, 40) : w.k === "row" ? String(int(+w.n, 100000)) : "";
  const key = n.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "").replace(/snatch|assist/g, "");
  if (w.k === "best" && (!/^[\p{L}\p{M}\p{N} ._'’()/,&+-]+$/u.test(n) || rude(key))) n = "A lift";
  return { k: w.k, n, v, r: int(w.r, 10000), u: ["lb", "kg", "s", "reps", "days", "assist lb", "assist kg"].includes(w.u) ? w.u : "", d };
}
const LISTED = "pl.hidden = 0 AND (w.id IS NOT NULL OR pl.updated > ?2)";

async function weekly(what, req, env, now) {
  const b = await body(req, 6000); if (!b) return no("bad");
  const W = weekOf(now), hash = await sha(b.key), DB = env.DB;
  let me = await DB.prepare("SELECT p.*, e.pub, e.share FROM players p LEFT JOIN people e ON e.id = p.id WHERE p.id = ?").bind(b.id).first();
  if (me && me.key_hash !== hash) return no("key", 403);
  if (what === "sync") {
    const r = await sync(b, me, hash, req, env, now, W); if (r) return r;
    me = await DB.prepare("SELECT p.*, e.pub, e.share FROM players p JOIN people e ON e.id = p.id WHERE p.id = ?").bind(b.id).first();
  }
  if (!me || !me.pub) return no("join", 403); // only people on the board can see it
  if (me.hidden && what !== "sync") return no("removed", 409);
  await close(DB, W.week);
  if (what === "sync" || what === "state") {
    const s = await state(me, env, now, W);
    // They've just looked: what news is measured from
    if (what === "sync") await DB.prepare("INSERT INTO news (id, seen, claps, below, off) VALUES (?1, ?2, ?2, ?3, ?4) ON CONFLICT (id) DO UPDATE SET seen = ?2, claps = ?2, below = ?3, off = COALESCE(?4, off)").bind(me.id, now, JSON.stringify(below(s)), offOf(b.off)).run();
    return json(s);
  }
  if (what === "news") {
    const n = await DB.prepare("SELECT * FROM news WHERE id = ?").bind(me.id).first(), note = n ? await newsFor(me, n, offOf(b.off) || 0, env, now, W) : null;
    const s = await state(me, env, now, W); // and the rows around them, for the widget
    return json({ ok: true, note, ends: W.ends, rows: s.rows.length > 1 ? around(s) : [] });
  }
  if (what === "push") {
    const sub = subOf(b.sub); if (b.sub && !sub) return no("bad");
    await DB.prepare("INSERT INTO news (id, seen, claps, below, off, push) VALUES (?1, ?2, ?2, '[]', ?3, ?4) ON CONFLICT (id) DO UPDATE SET push = ?4, off = COALESCE(?3, off)").bind(me.id, now, offOf(b.off), sub ? JSON.stringify(sub) : null).run();
    return json({ ok: true });
  }
  if (what === "duel") {
    const mine = "(a = ?1 OR b = ?1) AND week = ?2";
    if (b.p != null) {
      const p = await DB.prepare("SELECT e.id FROM people e JOIN players pl ON pl.id = e.id WHERE e.pub = ? AND pl.hidden = 0").bind(String(b.p)).first();
      if (!p) return no("gone", 404); if (p.id === me.id) return no("self");
      const busy = await DB.prepare("SELECT 1 AS x FROM duels WHERE week = ?2 AND (((a = ?1 OR b = ?1) AND state = 'on') OR (a = ?1 AND state = 'asked') OR ((a = ?3 OR b = ?3) AND state = 'on') OR (a = ?1 AND b = ?3))").bind(me.id, W.week, p.id).first();
      if (busy) return no("busy", 409);
      const back = await DB.prepare("SELECT id FROM duels WHERE a = ? AND b = ? AND week = ? AND state = 'asked'").bind(p.id, me.id, W.week).first(); // they had asked you: that's a yes
      if (back) await DB.prepare("UPDATE duels SET state = 'on' WHERE id = ?").bind(back.id).run();
      else await DB.prepare("INSERT INTO duels (a, b, week, state, at) VALUES (?, ?, ?, 'asked', ?)").bind(me.id, p.id, W.week, now).run();
    } else {
      const d = await DB.prepare("SELECT * FROM duels WHERE id = ?3 AND " + mine).bind(me.id, W.week, int(b.duel, 1e12)).first(); if (!d) return no("gone", 404);
      if (b.drop) { if (d.a !== me.id || d.state !== "asked") return no("bad"); await DB.prepare("DELETE FROM duels WHERE id = ?").bind(d.id).run(); }
      else {
        if (d.b !== me.id || d.state !== "asked") return no("bad");
        if (b.yes && (await DB.prepare("SELECT 1 AS x FROM duels WHERE week = ?2 AND state = 'on' AND (a IN (?1, ?3) OR b IN (?1, ?3))").bind(me.id, W.week, d.a).first())) return no("busy", 409);
        await DB.prepare("UPDATE duels SET state = ? WHERE id = ?").bind(b.yes ? "on" : "no", d.id).run();
        if (b.yes) await DB.prepare("DELETE FROM duels WHERE a = ? AND week = ? AND state = 'asked'").bind(me.id, W.week).run(); // one at a time
      }
    }
    return json({ ok: true, duel: (await state(me, env, now, W)).duel });
  }
  if (what === "person") return json(await person(b, env));
  if (what === "records") {
    const r = await DB.prepare("SELECT e.pub AS p, pl.name, SUM(w.won) AS won, MAX(w.score) AS high, e.run FROM people e JOIN players pl ON pl.id = e.id LEFT JOIN weeks w ON w.id = e.id WHERE pl.hidden = 0 GROUP BY e.id LIMIT 500").all();
    return json({ rows: r.results.map((x) => ({ ...x, won: x.won || 0, high: x.high || 0, you: x.p === me.pub })) });
  }
  if (what === "live") {
    await DB.prepare("UPDATE people SET live = ? WHERE id = ?").bind(b.on && JSON.parse(me.share).live ? now : 0, me.id).run();
    return json({ ok: true });
  }
  if (what === "cheer") {
    let target, owner;
    if (b.win != null) { const w = await DB.prepare("SELECT id, who FROM wins WHERE id = ?").bind(int(b.win, 1e12)).first(); if (!w) return no("gone", 404); target = "w" + w.id; owner = w.who; }
    else {
      const p = await DB.prepare("SELECT id FROM people WHERE pub = ?").bind(String(b.p || "")).first(); if (!p) return no("gone", 404);
      target = "p" + p.id + "|" + (b.week === plus(W.week, -7) ? b.week : W.week); owner = p.id;
    }
    if (owner === me.id) return no("self");
    await (b.on === false ? DB.prepare("DELETE FROM cheers WHERE target = ? AND who = ?").bind(target, me.id) : DB.prepare("INSERT INTO cheers (target, who, owner, at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING").bind(target, me.id, owner, now)).run();
    const n = await DB.prepare("SELECT COUNT(*) AS n FROM cheers WHERE target = ?").bind(target).first();
    return json({ ok: true, n: n.n });
  }
  return no("not found", 404);
}

// Join, or send your week. Returns an answer only when something is wrong.
async function sync(b, me, hash, req, env, now, W) {
  const DB = env.DB, n = cleanName(b.name); if (n.error) return no(n.error);
  if (me && me.hidden && n.key === me.name_key) return no("removed", 409);
  const taken = await DB.prepare("SELECT id FROM players WHERE name_key = ? AND id <> ?").bind(n.key, b.id).first();
  if (taken) return no("taken", 409);
  const s = b.share || {}, share = { weight: s.weight === true, bests: s.bests === true, run: s.run === true, rows: s.rows === true, live: s.live === true, contest: s.contest === true }, watch = b.watch ? 1 : 0;
  if (!me) {
    const day = Math.floor(now / DAY), who = await sha(day + "|" + (req.headers.get("cf-connecting-ip") || ""));
    const j = await DB.prepare("INSERT INTO joins (who, day, n) VALUES (?, ?, 1) ON CONFLICT (who) DO UPDATE SET n = n + 1 RETURNING n").bind(who, day).first();
    if (j && j.n > JOINS) return no("busy", 429);
    await DB.batch([
      DB.prepare("INSERT INTO players (id, key_hash, name, name_key, climb, strong, watch, last, created, updated, day, climb0, strong0) VALUES (?, ?, ?, ?, 0, NULL, ?, NULL, ?, ?, ?, 0, NULL)").bind(b.id, hash, n.name, n.key, watch, now, now, day),
      DB.prepare("DELETE FROM joins WHERE day < ?").bind(day),
    ]);
  } else {
    // The old board's scores go: they aren't part of what this version says it shares
    await DB.prepare("UPDATE players SET name = ?, name_key = ?, watch = ?, updated = ?, hidden = 0, climb = 0, strong = NULL, last = NULL WHERE id = ?").bind(n.name, n.key, watch, now, b.id).run();
  }
  const list = [DB.prepare("INSERT INTO people (id, pub, share, run) VALUES (?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET share = excluded.share, run = excluded.run, live = CASE WHEN ? THEN live ELSE 0 END")
    .bind(b.id, (await sha("p|" + b.id)).slice(0, 16), JSON.stringify(share), share.run ? int(b.run, 3000) : 0, share.live ? 1 : 0)];
  // Something switched off is taken off the server, from every week
  KINDS.filter((k) => !share[SHARE[k]]).forEach((k) => {
    list.push(DB.prepare("DELETE FROM cheers WHERE target IN (SELECT 'w' || id FROM wins WHERE who = ? AND k = ?)").bind(b.id, k), DB.prepare("DELETE FROM wins WHERE who = ? AND k = ?").bind(b.id, k));
  });
  if (!share.contest) list.push(DB.prepare("DELETE FROM contest WHERE id = ?").bind(b.id));
  if (b.week === W.week && Array.isArray(b.days)) { // a phone still on last week changes nothing: that week is closed
    const far = dateOf(now + 14 * 3600000); // the furthest-ahead time zone's date: no days from the future
    const days = [0, 1, 2, 3, 4, 5, 6].map((i) => { const x = Array.isArray(b.days[i]) && plus(W.week, i) <= far ? b.days[i] : [], t = int(x[1], 40); return [Math.min(t, int(x[0], 40)), t, int(x[2], 1), int(x[3], 5)]; });
    list.push(DB.prepare("INSERT INTO weeks (id, week, days, score) VALUES (?, ?, ?, ?) ON CONFLICT (id, week) DO UPDATE SET days = excluded.days, score = excluded.score").bind(b.id, W.week, JSON.stringify(days), points(days)));
    const wins = (Array.isArray(b.wins) ? b.wins.slice(0, 12) : []).map((x) => cleanWin(x, share, W.week, plus(W.week, 6))).filter(Boolean), keep = wins.map((x) => x.k + "|" + x.n);
    const had = (await DB.prepare("SELECT id, k, n FROM wins WHERE who = ? AND week = ?").bind(b.id, W.week).all()).results;
    had.filter((x) => !keep.includes(x.k + "|" + x.n)).forEach((x) => list.push(DB.prepare("DELETE FROM cheers WHERE target = ?").bind("w" + x.id), DB.prepare("DELETE FROM wins WHERE id = ?").bind(x.id)));
    // Your best set in this week's contest. a = counted or timed by the app itself
    const c = b.contest || {}, v = share.contest && c.k === contestOf(W.no) ? int(c.v, 3600) : 0;
    list.push(v ? DB.prepare("INSERT INTO contest (id, week, v, a) VALUES (?, ?, ?, ?) ON CONFLICT (id, week) DO UPDATE SET v = excluded.v, a = excluded.a").bind(b.id, W.week, v, c.a ? 1 : 0) : DB.prepare("DELETE FROM contest WHERE id = ? AND week = ?").bind(b.id, W.week));
    wins.forEach((x) => list.push(DB.prepare("INSERT INTO wins (who, week, k, n, v, r, u, d, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (who, week, k, n) DO UPDATE SET v = excluded.v, r = excluded.r, u = excluded.u, d = excluded.d").bind(b.id, W.week, x.k, x.n, x.v, x.r, x.u, x.d, now)));
  }
  await DB.batch(list);
  return null;
}

// A week that's over gets its places written down, once, and never changes again. Ties share a place, and a win needs
// someone to win against.
async function close(DB, week) {
  const open = await DB.prepare("SELECT 1 AS x FROM weeks WHERE week < ? AND place IS NULL LIMIT 1").bind(week).first();
  if (!open) return;
  await DB.prepare("UPDATE weeks SET place = (SELECT COUNT(*) + 1 FROM weeks o JOIN players p ON p.id = o.id WHERE o.week = weeks.week AND o.score > weeks.score AND p.hidden = 0) WHERE week < ? AND place IS NULL").bind(week).run();
  await DB.prepare("UPDATE weeks SET won = CASE WHEN place = 1 AND score > 0 AND (SELECT COUNT(*) FROM weeks o WHERE o.week = weeks.week AND o.score > 0) > 1 THEN 1 ELSE 0 END WHERE week < ? AND won IS NULL").bind(week).run();
}

async function state(me, env, now, W) {
  const DB = env.DB, last = plus(W.week, -7), before = plus(W.week, -14), quiet = now - QUIET * DAY;
  const [rows, wins, old, older, mine, claps, given, cont, contWas, duel, duelWas] = await DB.batch([
    DB.prepare("SELECT e.pub AS p, pl.name, pl.watch, e.live, w.days, w.score FROM people e JOIN players pl ON pl.id = e.id LEFT JOIN weeks w ON w.id = e.id AND w.week = ?1 WHERE " + LISTED + " ORDER BY w.score DESC, pl.name LIMIT 300").bind(W.week, quiet),
    DB.prepare("SELECT i.id, e.pub AS p, i.k, i.n, i.v, i.r, i.u, i.d, (SELECT COUNT(*) FROM cheers c WHERE c.target = 'w' || i.id) AS c, EXISTS (SELECT 1 FROM cheers c WHERE c.target = 'w' || i.id AND c.who = ?2) AS mine FROM wins i JOIN people e ON e.id = i.who JOIN players pl ON pl.id = i.who WHERE i.week = ?1 AND pl.hidden = 0 ORDER BY i.d DESC, i.id DESC LIMIT " + WINS).bind(W.week, me.id),
    DB.prepare("SELECT e.pub AS p, pl.name, w.days, w.score, w.place FROM weeks w JOIN people e ON e.id = w.id JOIN players pl ON pl.id = w.id WHERE w.week = ? AND w.score > 0 AND pl.hidden = 0 ORDER BY w.score DESC, pl.name LIMIT 100").bind(last),
    DB.prepare("SELECT e.pub AS p, w.score FROM weeks w JOIN people e ON e.id = w.id WHERE w.week = ? AND w.score > 0").bind(before),
    DB.prepare("SELECT i.k, i.n, e.pub AS p FROM wins i JOIN people e ON e.id = i.who WHERE i.week = ? ORDER BY i.id DESC LIMIT 100").bind(last),
    DB.prepare("SELECT target, COUNT(*) AS n, MAX(at) AS at FROM cheers WHERE owner = ? GROUP BY target ORDER BY at DESC LIMIT 30").bind(me.id),
    DB.prepare("SELECT target, COUNT(*) AS n, MAX(who = ?1) AS mine FROM cheers WHERE target LIKE 'p%' AND (target LIKE '%|' || ?2 OR target LIKE '%|' || ?3) GROUP BY target").bind(me.id, W.week, last),
    ...[W.week, last].map((w) => DB.prepare("SELECT e.pub AS p, pl.name, c.v, c.a FROM contest c JOIN people e ON e.id = c.id JOIN players pl ON pl.id = c.id WHERE c.week = ? AND pl.hidden = 0 ORDER BY c.v DESC, pl.name LIMIT 100").bind(w)),
    // A head to head: the one that's on, else one they were asked to, else one they asked for (a no is never told)
    DB.prepare("SELECT d.id, d.state, d.a = ?1 AS mine, e.pub AS p FROM duels d JOIN people e ON e.id = CASE WHEN d.a = ?1 THEN d.b ELSE d.a END JOIN players pl ON pl.id = e.id WHERE d.week = ?2 AND pl.hidden = 0 AND (d.a = ?1 OR d.b = ?1) AND (d.state = 'on' OR d.state = 'asked' OR d.a = ?1) ORDER BY d.state = 'on' DESC, mine, d.id LIMIT 1").bind(me.id, W.week),
    DB.prepare("SELECT e.pub AS p FROM duels d JOIN people e ON e.id = CASE WHEN d.a = ?1 THEN d.b ELSE d.a END WHERE d.week = ?2 AND d.state = 'on' AND (d.a = ?1 OR d.b = ?1) LIMIT 1").bind(me.id, last),
  ]);
  const D = duel.results[0], cts = (r) => r.results.map((x) => ({ p: x.p, name: x.name, v: x.v, ...(x.a ? { a: true } : {}) }));
  // Cheers for people's weeks come back by their public handle
  const pubOf = {}; if (given.results.length) (await DB.prepare("SELECT id, pub FROM people").all()).results.forEach((x) => (pubOf[x.id] = x.pub));
  const cheers = given.results.map((x) => { const [id, week] = x.target.slice(1).split("|"); return { p: pubOf[id], week, n: x.n, mine: !!x.mine }; }).filter((x) => x.p);
  const J = (d) => { try { return JSON.parse(d); } catch (e) { return null; } };
  return {
    ok: true, now, ...W, me: me.pub,
    rows: rows.results.map((x) => ({ p: x.p, name: x.name, d: J(x.days) || Array.from({ length: 7 }, () => [0, 0, 0, 0]), s: x.score || 0, ...(x.watch ? { watch: true } : {}), ...(x.live > now - LIVE ? { live: true } : {}) })),
    wins: wins.results.map((x) => ({ ...x, mine: !!x.mine })), cheers,
    got: claps.results.map((x) => ({ win: x.target[0] === "w" ? +x.target.slice(1) : null, n: x.n, at: x.at })),
    last: { week: last, no: noOf(last), rows: old.results.map((x) => ({ p: x.p, name: x.name, d: J(x.days), s: x.score, place: x.place })), was: Object.fromEntries(older.results.map((x) => [x.p, x.score])), wins: mine.results, contest: { k: contestOf(noOf(last)), rows: cts(contWas) }, ...(duelWas.results[0] ? { duel: duelWas.results[0].p } : {}) },
    contest: { k: contestOf(W.no), rows: cts(cont) },
    duel: D ? { id: D.id, p: D.p, on: D.state === "on", asked: D.state === "asked" && !D.mine, mine: !!D.mine } : null,
  };
}
const LIVE = 30 * 60000;

// ---------- news: what's worth a notification. One a day at most, none at night. ----------
const offOf = (v) => (typeof v === "number" && isFinite(v) && Math.abs(v) <= 900 ? Math.round(v) : null);
const below = (s) => { const me = s.rows.find((x) => x.p === s.me); return me ? s.rows.filter((x) => x.s <= me.s && x.p !== s.me).map((x) => x.p) : []; };
const names = (l) => (l.length < 2 ? l.join("") : l.length > 3 ? l[0] + " and " + (l.length - 1) + " others" : l.slice(0, -1).join(", ") + " and " + l[l.length - 1]);
const around = (s) => { const i = s.rows.findIndex((x) => x.p === s.me), from = Math.max(0, Math.min(i - 1, s.rows.length - 3)); return s.rows.slice(from, from + 3).map((x) => ({ name: x.name, d: x.d, s: x.s, ...(x.p === s.me ? { you: true } : {}) })); };
// Monday, last week's results, and again that evening if they haven't opened the app. Sunday from 8 PM, the last hours.
// Other days, whichever comes first: a head to head asked for, someone passing them, or the cheers since they last looked.
async function newsFor(me, n, off, env, now, W) {
  const here = new Date(now + off * 60000), hour = here.getUTCHours(), day = here.toISOString().slice(0, 10), DB = env.DB;
  if (hour < 7 || hour >= 22) return null;
  const again = n.day === day && n.kind === "week" && !n.twice && hour >= 18;
  if (n.day === day && !again) return null;
  const mark = (kind, extra) => DB.prepare("UPDATE news SET day = ?, kind = ?, twice = ?, claps = ?, below = ? WHERE id = ?").bind(day, kind, again ? 1 : 0, (extra || {}).claps || n.claps, (extra || {}).below || n.below, me.id).run();
  if (W.today === 0) {
    if (n.seen >= W.ends - 7 * DAY) return null;
    const last = await DB.prepare("SELECT 1 AS x FROM weeks WHERE id = ? AND week = ? AND score > 0").bind(me.id, plus(W.week, -7)).first(); if (!last) return null;
    await mark("week"); return { kind: "week", title: "Week " + (W.no - 1) + " is over", text: "Watch the replay" };
  }
  const s = await state(me, env, now, W);
  if (W.today === 6) {
    if (hour < 20 || !s.rows.some((x) => x.s > 0)) return null;
    const h = Math.floor((W.ends - now) / 3600000), m = Math.floor((W.ends - now) / 60000);
    await mark("last"); return { kind: "last", title: h >= 2 ? h + " hours left" : m + " minutes left", text: around(s).map((x) => (x.you ? "You" : x.name) + " " + x.s).join(", "), rows: around(s) };
  }
  if (s.duel && s.duel.asked) {
    const d = await DB.prepare("SELECT at FROM duels WHERE id = ?").bind(s.duel.id).first();
    if (d.at > n.seen && n.kind !== "duel" + s.duel.id) { await mark("duel" + s.duel.id); return { kind: "duel", title: s.rows.find((x) => x.p === s.duel.p).name + " wants a head to head", text: "This week, just the two of you" }; }
  }
  const was = JSON.parse(n.below || "[]"), mine = s.rows.find((x) => x.p === s.me), by = mine ? s.rows.filter((x) => x.s > mine.s && was.includes(x.p)) : [];
  if (by.length) {
    await mark("passed", { below: JSON.stringify(below(s)) });
    return { kind: "passed", title: names(by.map((x) => x.name)) + " passed you", text: around(s).map((x) => (x.you ? "You" : x.name) + " " + x.s).join(", "), rows: around(s) };
  }
  const got = (await DB.prepare("SELECT c.target, COUNT(*) AS n, i.k, i.n AS what FROM cheers c LEFT JOIN wins i ON c.target = 'w' || i.id WHERE c.owner = ? AND c.at > ? GROUP BY c.target ORDER BY n DESC").bind(me.id, n.claps).all()).results;
  if (got.length) {
    const c = got.reduce((a, x) => a + x.n, 0), word = (x) => (x.k === "best" ? "your " + x.what : x.k === "row" ? "your " + x.what + " m" : x.k === "run" ? "your run of days" : x.k === "weight" ? "your weight" : "your week");
    await mark("cheers", { claps: now });
    return { kind: "cheers", title: c + (c === 1 ? " cheer" : " cheers"), text: "For " + names(got.map(word)) };
  }
  return null;
}

// ---------- web push (iPhone home-screen app): RFC 8291 and VAPID, with keys the server makes for itself once ----------
const b64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const un64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const bytes = (s) => new TextEncoder().encode(s), join = (...l) => { const o = new Uint8Array(l.reduce((a, x) => a + x.length, 0)); let i = 0; l.forEach((x) => { o.set(x, i); i += x.length; }); return o; };
const PUSH_HOSTS = /^(web\.push\.apple\.com|[a-z0-9-]+\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)$/;
function subOf(s) { // only the browsers' own push services, so the server can't be sent anywhere else
  try {
    const u = new URL(s.endpoint), k = s.keys || {};
    if (u.protocol !== "https:" || u.port || !PUSH_HOSTS.test(u.hostname) || s.endpoint.length > 700 || un64(k.p256dh).length !== 65 || un64(k.auth).length !== 16) return null;
    return { endpoint: s.endpoint, keys: { p256dh: k.p256dh, auth: k.auth } };
  } catch (e) { return null; }
}
async function vapid(DB) {
  const EC = { name: "ECDSA", namedCurve: "P-256" };
  let r = await DB.prepare("SELECT v FROM conf WHERE k = 'vapid'").first();
  if (!r) {
    const p = await crypto.subtle.generateKey(EC, true, ["sign", "verify"]), v = JSON.stringify({ pub: b64(await crypto.subtle.exportKey("raw", p.publicKey)), jwk: await crypto.subtle.exportKey("jwk", p.privateKey) });
    await DB.prepare("INSERT INTO conf (k, v) VALUES ('vapid', ?) ON CONFLICT DO NOTHING").bind(v).run();
    r = await DB.prepare("SELECT v FROM conf WHERE k = 'vapid'").first(); // two at once: the first one's keys count
  }
  const { pub, jwk } = JSON.parse(r.v);
  return { pub, key: () => crypto.subtle.importKey("jwk", jwk, EC, false, ["sign"]) };
}
async function hkdf(salt, ikm, info, len) {
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]), len * 8));
}
export async function sealed(sub, text) {
  const EC = { name: "ECDH", namedCurve: "P-256" }, ua = un64(sub.keys.p256dh), own = await crypto.subtle.generateKey(EC, true, ["deriveBits"]), pub = new Uint8Array(await crypto.subtle.exportKey("raw", own.publicKey));
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: await crypto.subtle.importKey("raw", ua, EC, false, []) }, own.privateKey, 256));
  const ikm = await hkdf(un64(sub.keys.auth), secret, join(bytes("WebPush: info\0"), ua, pub), 32), salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", await hkdf(salt, ikm, bytes("Content-Encoding: aes128gcm\0"), 16), "AES-GCM", false, ["encrypt"]), iv = await hkdf(salt, ikm, bytes("Content-Encoding: nonce\0"), 12);
  return join(salt, new Uint8Array([0, 0, 16, 0, 65]), pub, new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, join(bytes(text), new Uint8Array([2])))));
}
async function send(sub, note, V, now) {
  const head = b64(bytes(JSON.stringify({ typ: "JWT", alg: "ES256" }))) + "." + b64(bytes(JSON.stringify({ aud: new URL(sub.endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: "https://xxytham.github.io/hundred-days-hard/" })));
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, await V.key(), bytes(head));
  const r = await fetch(sub.endpoint, { method: "POST", headers: { authorization: "vapid t=" + head + "." + b64(sig) + ", k=" + V.pub, "content-encoding": "aes128gcm", "content-type": "application/octet-stream", ttl: "14400", urgency: "normal" }, body: await sealed(sub, JSON.stringify({ title: note.title, text: note.text })) });
  return r.status;
}
export async function sendAll(env, now) {
  const W = weekOf(now), DB = env.DB; await close(DB, W.week);
  const l = (await DB.prepare("SELECT n.*, p.name, e.pub, e.share FROM news n JOIN players p ON p.id = n.id JOIN people e ON e.id = n.id WHERE n.push IS NOT NULL AND p.hidden = 0 ORDER BY n.day LIMIT 40").all()).results; // a run may make 50 requests; whoever has waited longest goes first
  let V = null, sent = 0;
  for (const n of l) {
    try {
      const h = new Date(now + (n.off || 0) * 60000).getUTCHours(); if (h < 8) continue; // no wake-up time known here
      const note = await newsFor({ id: n.id, pub: n.pub }, n, n.off || 0, env, now, W); if (!note) continue;
      V = V || (await vapid(DB));
      const st = await send(JSON.parse(n.push), note, V, now); sent++;
      if (st === 404 || st === 410) await DB.prepare("UPDATE news SET push = NULL WHERE id = ?").bind(n.id).run(); // the app was taken off that phone
    } catch (e) { /* the next one */ }
  }
  return sent;
}

async function person(b, env) {
  const DB = env.DB, p = await DB.prepare("SELECT e.id, e.run FROM people e JOIN players pl ON pl.id = e.id WHERE e.pub = ? AND pl.hidden = 0").bind(String(b.p || "")).first();
  if (!p) return { error: "gone" };
  const [past, best] = await DB.batch([
    DB.prepare("SELECT week, score, place FROM weeks WHERE id = ? AND place IS NOT NULL AND score > 0 ORDER BY week DESC LIMIT 8").bind(p.id),
    DB.prepare("SELECT SUM(won) AS won, MAX(score) AS high FROM weeks WHERE id = ?").bind(p.id),
  ]);
  return { past: past.results.map((x) => ({ no: noOf(x.week), score: x.score, place: x.place })), won: best.results[0].won || 0, high: best.results[0].high || 0, run: p.run };
}

async function leave(b, env) {
  const DB = env.DB, ok = await DB.prepare("SELECT id FROM players WHERE id = ? AND key_hash = ?").bind(b.id, await sha(b.key)).first();
  if (!ok) return json({ ok: true, deleted: 0 });
  await DB.batch([
    DB.prepare("DELETE FROM cheers WHERE who = ?1 OR owner = ?1").bind(b.id), DB.prepare("DELETE FROM wins WHERE who = ?").bind(b.id),
    DB.prepare("DELETE FROM contest WHERE id = ?").bind(b.id), DB.prepare("DELETE FROM duels WHERE a = ?1 OR b = ?1").bind(b.id), DB.prepare("DELETE FROM news WHERE id = ?").bind(b.id),
    DB.prepare("DELETE FROM weeks WHERE id = ?").bind(b.id), DB.prepare("DELETE FROM people WHERE id = ?").bind(b.id), DB.prepare("DELETE FROM players WHERE id = ?").bind(b.id),
  ]);
  return json({ ok: true, deleted: 1 });
}

async function body(req, max = 2000) {
  try {
    const t = await req.text(); if (t.length > max) return null;
    const b = JSON.parse(t);
    return b && /^[a-z0-9]{16,40}$/.test(b.id || "") && /^[a-z0-9]{24,64}$/.test(b.key || "") ? b : null;
  } catch (e) { return null; }
}

export default {
  async scheduled(event, env) { await sendAll(env, Date.now()); },
  async fetch(req, env) {
    const url = new URL(req.url), now = Date.now();
    try {
      if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
      if (url.pathname === "/board" && req.method === "GET") return await board(url, env, now);
      if (url.pathname === "/me" && req.method === "PUT") return await put(req, env, now);
      if (url.pathname === "/me" && req.method === "DELETE") {
        const b = await body(req); if (!b) return no("bad");
        return await leave(b, env);
      }
      if (url.pathname === "/w/key" && req.method === "GET") return json({ key: (await vapid(env.DB)).pub });
      if (url.pathname.startsWith("/w/") && req.method === "POST") return await weekly(url.pathname.slice(3), req, env, now);
      return no("not found", 404);
    } catch (e) { return no(/UNIQUE/.test(String(e && e.message)) ? "taken" : "server", /UNIQUE/.test(String(e && e.message)) ? 409 : 500); }
  },
};
