// node server/test.mjs: the server against a local SQLite stand-in for D1.
import { serve, db } from "./local.mjs"; import { netOf } from "./board.js";
let bad = 0; const ok = (n, c, x) => { if (!c) bad++; console.log((c ? "ok  " : "BAD ") + n, c ? "" : JSON.stringify(x)); };
const call = async (m, p, b, ip = "1.1.1.1") => { const r = await serve(m, p, b ? JSON.stringify(b) : "", ip); return { s: r.status, ...(r.status === 204 ? {} : await r.json()) }; };
const real = Date.now; let clock = real(); Date.now = () => clock;
const h = (c, n) => c.repeat(n), W = (c, o) => ({ id: h(c, 32), c: h(c, 64), ...o }), pair = (c, o, ip) => call("POST", "/pair", W(c, o), ip);
let r;
// ---------- finding each other ----------
ok("one network, one name", netOf("2601:1:2:3:aaaa:bbbb:cccc:dddd") === netOf("2601:1:2:3::9") && netOf("2601:1:2:4::9") !== netOf("2601:1:2:3::9") && netOf("::ffff:5.6.7.8") === "5.6.7.8" && netOf("5.6.7.8") !== netOf("5.6.7.9"));
r = await pair("a"); ok("alone: nobody yet", r.ok && r.peer === null, r); r = await pair("b", {}, "2.2.2.2"); ok("another network never matches", r.peer === null, r);
r = await pair("a", { show: h("a", 128) }); ok("a key shown too early isn't kept", !db.prepare("SELECT show FROM waits WHERE id = ?").get(h("a", 32)).show);
r = await pair("c"); ok("same network, same moment: found", r.peer && r.peer.c === h("a", 64) && !r.peer.show, r); r = await pair("a"); ok("and the other way round", r.peer.c === h("c", 64), r);
r = await pair("d"); ok("a third phone waits its turn", r.peer === null, r);
r = await pair("a", { show: h("a", 128) }); ok("no key until both have shown theirs", !r.peer.show, r); r = await pair("c", { show: h("c", 128) }); ok("then both", r.peer.show === h("a", 128), r); r = await pair("a", { show: h("f", 128) }); ok("a key can't be swapped", r.peer.show === h("c", 128) && db.prepare("SELECT show FROM waits WHERE id = ?").get(h("a", 32)).show === h("a", 128));
r = await pair("a", { ok: "eWVz" }); r = await pair("c"); ok("a yes gets across", r.peer.ok === "eWVz", r);
r = await pair("c", { no: true }); r = await pair("a"); ok("a no ends it for both", r.s === 409 && r.error === "gone", r);
r = await pair("d", { c: h("e", 64) }); ok("a promise can't be changed", r.s === 409, r);
clock += 10000; r = await pair("e"); ok("someone who stopped asking isn't found", r.peer === null, r); clock += 6 * 60000; r = await pair("9"); ok("old rows are cleared", db.prepare("SELECT COUNT(*) AS n FROM waits").get().n === 1);
{ const l = await Promise.all(["1", "2", "3", "4"].map((c) => pair(c, {}, "7.7.7.7"))); for (const c of ["1", "2", "3", "4"]) await pair(c, {}, "7.7.7.7"); const w = Object.fromEntries(db.prepare("SELECT id, peer FROM waits WHERE net = (SELECT net FROM waits WHERE id = ?)").all(h("1", 32)).map((x) => [x.id, x.peer])); ok("four at once: two clean pairs", Object.entries(w).length === 4 && Object.entries(w).every(([a, b]) => b && w[b] === a), w); void l; }
r = await call("POST", "/pair", { id: "x" }); ok("nonsense", r.s === 400); r = await call("POST", "/pair", { id: h("A", 32), c: h("a", 64) }); ok("more nonsense", r.s === 400);
// ---------- the two boxes ----------
const T = (s, o) => ({ id: h("5", 32), key: h("6", 64), s, ...o });
r = await call("POST", "/two", T(0, { box: "Qk9YMA==" })); ok("first box, nothing back yet", r.ok && r.box === null, r); r = await call("POST", "/two", T(1, { box: "Qk9YMQ==" })); ok("the other's box", r.box === "Qk9YMA==" && r.at === clock, r); r = await call("POST", "/two", T(0)); ok("asking without sending", r.box === "Qk9YMQ==", r);
r = await call("POST", "/two", T(0, { key: h("7", 64) })); ok("someone else's key", r.s === 403 && !r.box, r); r = await call("POST", "/two", T(0, { box: "<script>" })); ok("only locked boxes", r.s === 400); r = await call("POST", "/two", T(0, { box: h("A", 24001) })); ok("not too big", r.s === 400);
r = await call("POST", "/two", T(1, { leave: true })); r = await call("POST", "/two", T(0, { box: "Qk9YMA==" })); ok("one leaves: the other is told, and both boxes are gone", r.gone && !db.prepare("SELECT box0 FROM pairs WHERE id = ?").get(h("5", 32)).box0 && !db.prepare("SELECT box1 FROM pairs WHERE id = ?").get(h("5", 32)).box1, r);
r = await call("POST", "/two", { id: h("8", 32), key: h("6", 64), leave: true }); r = await call("POST", "/two", { id: h("8", 32), key: h("6", 64), s: 1, box: "QQ==" }); ok("left before sending anything", r.gone, r);
for (let i = 0; i < 41; i++) r = await call("POST", "/two", { id: String(i).padStart(32, "0"), key: h("6", 64), s: 0 }, "9.9.9.9"); ok("too many pairs from one place", r.s === 429, r);
// ---------- the public board is off ----------
const { createHash } = await import("node:crypto"), id = "week0" + "1".padStart(12, "0"), key = h("k", 30), hash = createHash("sha256").update(key).digest("hex");
db.prepare("INSERT INTO players (id, key_hash, name, name_key, created, updated, day) VALUES (?, ?, 'Someone', 'someone', 1, 1, 1)").run(id, hash); db.prepare("INSERT INTO people (id, pub, share) VALUES (?, 'p1', '{}')").run(id); db.prepare("INSERT INTO weeks (id, week, days, score) VALUES (?, '2026-12-21', '[]', 5)").run(id); db.prepare("INSERT INTO wins (who, week, k, n, v, d, at) VALUES (?, '2026-12-21', 'best', 'Squat', 1, '2026-12-22', 1)").run(id);
for (const [m, p] of [["GET", "/board?by=climb"], ["PUT", "/me"], ["POST", "/w/sync"], ["POST", "/w/state"], ["POST", "/w/news"], ["GET", "/w/key"]]) { r = await call(m, p, m === "GET" ? null : { id, key }); ok("closed: " + m + " " + p, r.s === 410 && r.error === "closed" && Object.keys(r).length === 2, r); }
r = await call("DELETE", "/me", { id, key: h("z", 30) }); ok("nobody else can delete an entry", r.deleted === 0 && db.prepare("SELECT 1 FROM players").get()); r = await call("DELETE", "/me", { id, key }); ok("updating deletes all of it", r.deleted === 1 && ["players", "people", "weeks", "wins"].every((t) => !db.prepare("SELECT 1 FROM " + t).get()), r); r = await call("DELETE", "/me", { id, key }); ok("asking twice is fine", r.ok && r.deleted === 0, r);
r = await call("OPTIONS", "/two"); ok("preflight", r.s === 204); r = await call("GET", "/"); ok("nothing else here", r.s === 404);
Date.now = real; console.log(bad ? bad + " bad" : "all good"); if (bad) process.exit(1);
