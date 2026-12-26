// The head to head's server (Cloudflare Worker + D1). See CLAUDE.md, Head to head.
//
// Two phones share a week with each other and nobody else. The server knows neither who they are nor what they share:
//   POST /pair   {id, c, show?, ok?, no?}   two phones finding each other. Both have to be asking at the same moment from
//                the same network (the same address on the internet). c is a promise of the phone's public key, show the
//                key itself, sent once each has the other's promise; ok = the person saw the same number on both phones.
//   POST /two    {id, key, s, box?}         a pair's two boxes. Each phone leaves its week in its own (s = 0 or 1), locked
//                with a key only the two phones have, and gets the other's back. id and key are worked out from it.
//   POST /two    {id, key, leave: true}     over: both boxes are deleted, and the other phone is told once it asks.
//   DELETE /me   {id, key}                  the public board (up to v1.9-beta.5) is off. This deletes someone's entry from
//                it, which the app does by itself after updating. Everything else it had answers "closed".
// Nothing is logged.
const DAY = 86400000, ALIVE = 8000, KEEP = 400, MAXBOX = 24000, PAIRS = 40;
const CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET, POST, PUT, DELETE, OPTIONS", "access-control-allow-headers": "content-type", "access-control-max-age": "86400" };
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "content-type": "application/json", "cache-control": "no-store" } });
const no = (error, status = 400) => json({ error }, status);
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const HEX = /^[0-9a-f]+$/, hex = (v, n) => typeof v === "string" && v.length === n && HEX.test(v), B64 = /^[A-Za-z0-9+/=]+$/;

// The network a request comes from. A home has one IPv4 address, and one IPv6 block (the first half of the address).
export function netOf(ip) {
  if (!ip) return "";
  if (!ip.includes(":")) return ip;
  const v4 = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i); if (v4) return v4[1];
  const [a, b] = ip.split("::"), l = a ? a.split(":") : [], r = b ? b.split(":") : [], all = b === undefined ? l : l.concat(Array(Math.max(0, 8 - l.length - r.length)).fill("0"), r);
  return all.slice(0, 4).map((x) => parseInt(x || "0", 16).toString(16)).join(":") + "::/64";
}

async function pair(req, env, now) {
  const b = await read(req, 2000); if (!b || !hex(b.id, 32) || !hex(b.c, 64)) return no("bad");
  const DB = env.DB, net = await sha("net|" + netOf(req.headers.get("cf-connecting-ip") || ""));
  await DB.prepare("DELETE FROM waits WHERE at < ?").bind(now - 5 * 60000).run();
  if (b.no) { await DB.prepare("UPDATE waits SET gone = 1, at = ? WHERE id = ?").bind(now, b.id).run(); return json({ ok: true }); }
  let me = await DB.prepare("SELECT * FROM waits WHERE id = ?").bind(b.id).first();
  if (me && (me.c !== b.c || me.gone)) return no("gone", 409);
  if (!me) {
    const n = await DB.prepare("SELECT COUNT(*) AS n FROM waits WHERE net = ? AND at > ?").bind(net, now - ALIVE).first();
    if (n.n >= 20) return no("busy", 429);
    await DB.prepare("INSERT INTO waits (id, net, c, at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING").bind(b.id, net, b.c, now).run();
  } else {
    // The network has to stay the same until they've found each other
    if (!me.peer && me.net !== net) await DB.prepare("UPDATE waits SET net = ? WHERE id = ?").bind(net, b.id).run();
    // A key once shown, or a yes once given, stays: neither can be swapped later
    await DB.prepare("UPDATE waits SET at = ?, show = COALESCE(show, ?), ok = COALESCE(ok, ?) WHERE id = ?")
      .bind(now, me.peer && hex(b.show, 128) ? b.show : null, me.peer && me.show && typeof b.ok === "string" && b.ok.length < 600 && B64.test(b.ok) ? b.ok : null, b.id).run();
  }
  me = await DB.prepare("SELECT * FROM waits WHERE id = ?").bind(b.id).first();
  if (!me.peer) {
    const o = await DB.prepare("SELECT id FROM waits WHERE net = ? AND id <> ? AND peer IS NULL AND gone = 0 AND at > ? ORDER BY at DESC LIMIT 1").bind(net, b.id, now - ALIVE).first();
    if (!o) return json({ ok: true, peer: null });
    await DB.batch([ // both or neither, even with a third phone asking at the same moment
      DB.prepare("UPDATE waits SET peer = ?2 WHERE id = ?1 AND peer IS NULL AND EXISTS (SELECT 1 FROM waits o WHERE o.id = ?2 AND o.peer IS NULL)").bind(b.id, o.id),
      DB.prepare("UPDATE waits SET peer = ?1 WHERE id = ?2 AND peer IS NULL AND EXISTS (SELECT 1 FROM waits o WHERE o.id = ?1 AND o.peer = ?2)").bind(b.id, o.id),
    ]);
    me = await DB.prepare("SELECT * FROM waits WHERE id = ?").bind(b.id).first();
    if (!me.peer) return json({ ok: true, peer: null });
  }
  const p = await DB.prepare("SELECT * FROM waits WHERE id = ?").bind(me.peer).first();
  if (!p || p.gone || p.peer !== b.id || (p.at < now - 60000 && !p.ok)) { await DB.prepare("UPDATE waits SET gone = 1 WHERE id = ?").bind(b.id).run(); return no("gone", 409); }
  return json({ ok: true, peer: { c: p.c, ...(me.show && p.show ? { show: p.show } : {}), ...(p.ok ? { ok: p.ok } : {}) } });
}

async function two(req, env, now) {
  const b = await read(req, MAXBOX + 1000); if (!b || !hex(b.id, 32) || !hex(b.key, 64)) return no("bad");
  const DB = env.DB, hash = await sha(b.key), s = b.s === 1 ? 1 : 0;
  let p = await DB.prepare("SELECT * FROM pairs WHERE id = ?").bind(b.id).first();
  if (p && p.key_hash !== hash) return no("key", 403);
  if (b.leave) {
    if (p) await DB.prepare("UPDATE pairs SET gone = 1, box0 = NULL, box1 = NULL, at = ? WHERE id = ?").bind(now, b.id).run();
    else await DB.prepare("INSERT INTO pairs (id, key_hash, at, gone) VALUES (?, ?, ?, 1) ON CONFLICT DO NOTHING").bind(b.id, hash, now).run(); // left before anything was sent: the other phone still hears it
    return json({ ok: true });
  }
  if (p && p.gone) return json({ ok: true, gone: true });
  const box = typeof b.box === "string" && b.box.length <= MAXBOX && B64.test(b.box) ? b.box : null;
  if (b.box != null && !box) return no("bad");
  if (!p) {
    const day = Math.floor(now / DAY), who = await sha(day + "|" + netOf(req.headers.get("cf-connecting-ip") || ""));
    const j = await DB.prepare("INSERT INTO joins (who, day, n) VALUES (?, ?, 1) ON CONFLICT (who) DO UPDATE SET n = n + 1 RETURNING n").bind(who, day).first();
    if (j && j.n > PAIRS) return no("busy", 429);
    await DB.batch([
      DB.prepare("INSERT INTO pairs (id, key_hash, at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING").bind(b.id, hash, now),
      DB.prepare("DELETE FROM joins WHERE day < ?").bind(day), DB.prepare("DELETE FROM pairs WHERE at < ?").bind(now - KEEP * DAY),
    ]);
  }
  await (box ? DB.prepare("UPDATE pairs SET box" + s + " = ?, at" + s + " = ?, at = ? WHERE id = ?").bind(box, now, now, b.id) : DB.prepare("UPDATE pairs SET at = ? WHERE id = ?").bind(now, b.id)).run();
  p = await DB.prepare("SELECT * FROM pairs WHERE id = ?").bind(b.id).first();
  return json({ ok: true, now, box: p["box" + (1 - s)] || null, at: p["at" + (1 - s)] || 0 });
}

// Someone from the public board has updated: everything about them there goes.
async function forget(req, env) {
  const b = await read(req, 2000); if (!b || !/^[a-z0-9]{16,40}$/.test(b.id || "") || !/^[a-z0-9]{24,64}$/.test(b.key || "")) return no("bad");
  const DB = env.DB, ok = await DB.prepare("SELECT id FROM players WHERE id = ? AND key_hash = ?").bind(b.id, await sha(b.key)).first();
  if (!ok) return json({ ok: true, deleted: 0 });
  await DB.batch([
    DB.prepare("DELETE FROM cheers WHERE who = ?1 OR owner = ?1").bind(b.id), DB.prepare("DELETE FROM wins WHERE who = ?").bind(b.id),
    DB.prepare("DELETE FROM contest WHERE id = ?").bind(b.id), DB.prepare("DELETE FROM duels WHERE a = ?1 OR b = ?1").bind(b.id), DB.prepare("DELETE FROM news WHERE id = ?").bind(b.id),
    DB.prepare("DELETE FROM weeks WHERE id = ?").bind(b.id), DB.prepare("DELETE FROM people WHERE id = ?").bind(b.id), DB.prepare("DELETE FROM players WHERE id = ?").bind(b.id),
  ]);
  return json({ ok: true, deleted: 1 });
}
async function read(req, max) {
  try { const t = await req.text(); if (t.length > max) return null; const b = JSON.parse(t); return b && typeof b === "object" ? b : null; } catch (e) { return null; }
}

export default {
  async fetch(req, env) {
    const path = new URL(req.url).pathname, now = Date.now();
    try {
      if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
      if (path === "/pair" && req.method === "POST") return await pair(req, env, now);
      if (path === "/two" && req.method === "POST") return await two(req, env, now);
      if (path === "/me" && req.method === "DELETE") return await forget(req, env);
      if (path === "/board" || path === "/me" || path.startsWith("/w/")) return no("closed", 410);
      return no("not found", 404);
    } catch (e) { return no("server", 500); }
  },
};
