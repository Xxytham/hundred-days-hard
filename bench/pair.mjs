#!/usr/bin/env node
// The head to head from end to end: two phones (two browsers) and the real server code on this computer. Pairs them,
// races them, cheers, closes a week, leaves; then plays a dishonest server that tries to get in between.
//   node bench/pair.mjs [--shots=<folder>]
import { chromium, checkout, serve, open, ROOT } from "./lib.mjs";
import { serve as cloud, db } from "../server/local.mjs";
const shots = (process.argv.find((a) => a.startsWith("--shots=")) || "").slice(8), c = checkout("work"), s = await serve(c.out), browser = await chromium.launch(); let bad = 0, skipped = 0;
const ok = (n, yes, more) => { if (!yes) bad++; console.log((yes ? "ok   " : "BAD  ") + n + (yes || more == null ? "" : ": " + (typeof more === "string" ? more : JSON.stringify(more)).slice(0, 1500))); };
const REAL = Date.now, START = Date.parse("2026-12-30T18:00:00-05:00"); // a Wednesday evening
async function phone(name, { ip = "9.9.9.9", now = START, days = 40, evil } = {}) {
  const p = await open(browser, s.url, { days, frozen: now, duo: false, runs: true }); p.sent = []; p.name = name; p.ip = ip; p.evil = evil;
  await p.ctx.route("https://board.hundred-days-hard.workers.dev/**", async (r) => {
    const q = r.request(), path = new URL(q.url()).pathname, text = q.postData() || ""; if (p.offline) return r.abort(); p.sent.push(path + " " + text);
    let x = p.evil ? await p.evil(path, text) : null; if (!x) { Date.now = () => p.now(); const a = cloud(q.method(), path, text, p.ip); Date.now = REAL; x = await a; x = { status: x.status, body: await x.text() }; }
    return r.fulfill({ status: x.status, body: x.body, headers: { "access-control-allow-origin": "*", "content-type": "application/json" } }).catch(() => {});
  });
  const t0 = REAL(); p.now = () => now + (REAL() - t0) + skipped; // the server's clock runs on
  await p.page.goto(s.url, { waitUntil: "load" }); await p.page.waitForTimeout(300); return p;
}
const tap = async (p, sel, ms = 150) => { await p.page.click(sel, { timeout: 5000 }); await p.page.waitForTimeout(ms); };
const text = (p, sel = "#sheet") => p.page.evaluate((s) => (document.querySelector(s) || {}).innerText || "", sel), snap = async (p, n) => { if (shots) await p.page.screenshot({ path: shots + "/" + n + ".png" }); };
const goPair = async (p) => { await tap(p, '.tab[data-tab="race"]', 300); await snap(p, p.name + "-1-what"); await tap(p, '[data-action="lb-pair"]', 300); await p.page.fill("#pr-name", p.name); await snap(p, p.name + "-2-pair"); await tap(p, '#sheet [type="submit"]', 400); };
const number = async (p) => { await p.page.waitForSelector('[data-action="pr-yes"]', { timeout: 9000 }); return (await text(p, ".pr-num")).replace(/\s/g, ""); };
// The app comes back to the screen a minute later
const back = async (p) => { skipped += 60000; await p.page.evaluate((k) => { window.__skip = k; window.__onResume(); }, skipped); await p.page.waitForTimeout(4600); };
const store = (p) => p.page.evaluate(() => JSON.parse(localStorage.getItem("hundred-days-hard.duo") || "null"));
const stop = async (...l) => { for (const p of l) { ok(p.name + ": no page errors", !p.errors.length, p.errors); await p.close(); } };

const honest = async () => { // two honest phones
  const [a, b] = await Promise.all([phone("Alex"), phone("Dad", { days: 25 })]);
  await goPair(a); await snap(a, "3-looking"); ok("alone, it keeps looking", /Now tap Pair on the other phone/.test(await text(a))); await goPair(b);
  const [x, y] = await Promise.all([number(a), number(b)]); await snap(a, "4-number"); ok("the same 6 digits on both", x === y && /^\d{6}$/.test(x), x + " " + y);
  await tap(a, '[data-action="pr-yes"]', 300); await snap(a, "5-wait"); ok("one yes isn't enough", /on the other phone/.test(await text(a))); await tap(b, '[data-action="pr-yes"]', 300);
  await Promise.all([a, b].map((p) => p.page.waitForFunction(() => document.querySelector("#main .rc-sb"), null, { timeout: 9000 }).catch(async () => { ok(p.name + " ends up on the board", false, (await text(p)) + JSON.stringify(p.errors) + p.sent.slice(-2).join(" ; ").slice(0, 900)); }))); await a.page.waitForTimeout(2500);
  ok("each sees the other's name", /Dad/.test(await text(a, ".rc-sb")) && /Alex/.test(await text(b, ".rc-sb")), await text(b, ".rc-sb")); const [da, dd] = [await store(a), await store(b)]; ok("one key, two sides", da.key === dd.key && da.s !== dd.s);
  await tap(a, '.tab[data-tab="today"]', 200); await back(a);
  const score = (p) => p.page.evaluate(() => [...document.querySelectorAll("#score .sc-row > span:not(.lb-clk)")].map((e) => e.innerText.replace(/\s+/g, " ")).sort().join("|")); await tap(b, '.tab[data-tab="today"]', 200); await back(b);
  const sa = await score(a), sb = await score(b); ok("the same score on both", sa.match(/\d+/g).sort().join() === sb.match(/\d+/g).sort().join() && sa.match(/\d+/g).length === 2, sa + " / " + sb);
  // Everything that left the phones: nothing readable in it
  const all = [...a.sent, ...b.sent].join("\n"), rows = JSON.stringify(db.prepare("SELECT * FROM pairs").all()) + JSON.stringify(db.prepare("SELECT * FROM waits").all()); ok("no names, lifts or key in anything sent or stored", !/Alex|"Dad\\*"|Bench press|Squat|days"/.test(all + rows) && !all.includes(da.key) && !rows.includes(da.key) && /\/two /.test(all));
  await tap(a, '#score [data-action="lb-open"]', 400); await snap(a, "6-board"); const w = await a.page.$('.lb-wins [data-action="lb-cheer"]'); ok("their wins are there to cheer", !!w); if (w) { await w.click(); await a.page.waitForTimeout(500); await back(b); const n = await b.page.$("#score .sc-st"); ok("the cheer shows on the other phone", !!n); await tap(b, '#score [data-action="lb-open"]', 300); await snap(b, "7-cheered"); await tap(b, '.tab[data-tab="today"]'); }
  // What's at stake: both write a line, one agrees, and it's the same on both from then on
  const race = async (p) => { if (!(await p.page.$("#main .rc-sb"))) await tap(p, '.tab[data-tab="race"]', 400); }, line = async (p) => { await race(p); return (await text(p, "#main .stake")).replace(/\s+/g, " ").trim(); };
  await race(a); await race(b); await tap(b, "#main button.stake", 300); await b.page.fill("#stake-in", "Loser washes the car"); await tap(b, '#sheet [type="submit"]', 500); ok("waiting for the other one", (await line(b)) === "Loser washes the car Alex hasn't agreed yet", await line(b));
  await tap(a, "#main button.stake", 300); await tap(a, '[data-action="stake-pick"]', 100); await snap(a, "6-stake"); await tap(a, '#sheet [type="submit"]', 500); await back(a); await back(b); ok("each sees the other's line", (await line(a)) === "Loser washes the car Agree" && (await line(b)) === "Loser cooks dinner Agree", [await line(a), await line(b)]);
  await tap(b, '[data-action="stake-ok"]', 500); await back(a); await back(b); ok("agreed: the same on both, and it stays", (await line(a)) === "Loser cooks dinner" && (await line(b)) === "Loser cooks dinner" && !(await a.page.$("#main button.stake")), [await line(a), await line(b)]); ok("nothing readable of it leaves the phones", ![...a.sent, ...b.sent].join().includes("dinner"));
  await tap(a, '.tab[data-tab="today"]'); await tap(b, '.tab[data-tab="today"]');
  // Backups never carry the key
  const bk = await a.page.evaluate(() => { let t = ""; const f = window.AndroidBridge.shareBackup; window.AndroidBridge.shareBackup = (x) => { t = x; }; document.querySelector("#plate").click(); return new Promise((ok) => setTimeout(() => { const b = document.querySelector('[data-action="set-page"][data-p="backup"]'); if (b) b.click(); setTimeout(() => { const s = document.querySelector('[data-action="save-backup"]'); if (s) s.click(); window.AndroidBridge.shareBackup = f; ok(t); }, 200); }, 200)); }); ok("the key is never in a backup", bk.length > 1000 && !bk.includes(da.key) && !/"duo"/.test(bk));
  // Killed and opened again: still paired
  await a.page.reload({ waitUntil: "load" }); await a.page.waitForTimeout(500); ok("still paired after a restart", (await score(a)).includes("Dad"));
  // The next Monday
  const keep = async (p) => p.page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) o[localStorage.key(i)] = localStorage.getItem(localStorage.key(i)); return o; }), later = async (p, now) => { const o = await keep(p), q = await phone(p.name, { now, days: 40 }); await q.page.evaluate((o) => { localStorage.clear(); Object.entries(o).forEach(([k, v]) => localStorage.setItem(k, v)); localStorage.setItem("hundred-days-hard.lastOpen", "2027-01-03"); }, o); await q.page.reload({ waitUntil: "load" }); await q.page.waitForTimeout(6800); return q; };
  const MON = Date.parse("2027-01-04T08:00:00-05:00"), b2 = await later(b, MON), a2 = await later(a, MON); await back(b2);
  ok("Monday: the replay opens by itself", /Week 2/.test(await text(a2)), await text(a2)); await a2.page.waitForTimeout(6500); await snap(a2, "8-replay"); await tap(a2, '[data-action="lb-winner"]', 600); await snap(a2, "9-winner"); const win = await text(a2); ok("then who won", /won by|Even/.test(win), win); await tap(a2, '[data-action="lb-start"]', 400); await snap(a2, "10-monday"); ok("everyone from 0, and the winner has the belt", !!(await a2.page.$("#main .belt")) || /Even/.test(win), await text(a2, "#main")); await tap(a2, "#main .belt", 300); await snap(a2, "12-belt"); ok("with that week and what was at stake on it", /Week 2/.test(await text(a2)) && (/Even/.test(win) || /(Alex|Dad) cooks dinner/.test(await text(a2))), await text(a2)); await tap(a2, '[data-action="lb-back"]', 300); ok("nothing at stake yet this week", !!(await a2.page.$("#main button.stake > i")));
  ok("the other phone tells the same story", await b2.page.evaluate(() => /Week 2/.test(document.querySelector("#sheet").innerText + document.querySelector("#main").innerText + document.querySelector("#score").innerText)));
  // Leaving, without a connection first
  await a2.page.evaluate(() => window.__appBack()); await tap(a2, ".gear"); await tap(a2, '[data-action="set-page"][data-p="you"]'); await a2.page.evaluate(() => document.querySelector("#st-board .st-main").click()); await a2.page.waitForTimeout(150); await snap(a2, "11-settings"); a2.offline = true; await tap(a2, '[data-action="lb-leave"]'); ok("it asks once more", !!(await store(a2))); await tap(a2, '[data-action="lb-leave"]', 100); ok("a double tap doesn't end it", !!(await store(a2))); await a2.page.waitForTimeout(1000); await tap(a2, '[data-action="lb-leave"]', 300); ok("left at once on this phone", !(await store(a2)));
  await back(b2); ok("no connection: the other one doesn't know yet", !!(await store(b2))); a2.offline = false; await a2.page.reload({ waitUntil: "load" }); await a2.page.waitForTimeout(6800);
  ok("then both boxes are gone", db.prepare("SELECT box0, box1, gone FROM pairs WHERE id = ?").all(JSON.parse(a2.sent.find((x) => x.startsWith("/two")).slice(5)).id).every((r) => !r.box0 && !r.box1 && r.gone)); await b2.page.evaluate(() => { if (!document.querySelector("#sheet").hidden) window.__appBack(); }); await back(b2); ok("and the other phone is told", !(await store(b2)));
  await stop(a, b, a2, b2);
};
await Promise.all([
  honest(),
  (async () => { // not the same Wi-Fi
    const [a, b] = await Promise.all([phone("Far", { ip: "1.2.3.4" }), phone("Away", { ip: "5.6.7.8" })]); await goPair(a); await goPair(b); await a.page.waitForTimeout(4000); ok("different networks never meet", /Now tap Pair/.test(await text(a)) && /Now tap Pair/.test(await text(b))); await stop(a, b);
  })(),
  (async () => { // large text on a small phone: all six digits on the screen
    const big = async (p) => { await p.page.setViewportSize({ width: 360, height: 740 }); await p.page.evaluate(() => { const e = document.createElement("style"); e.textContent = "html{-webkit-text-size-adjust:150%!important}"; document.head.appendChild(e); dispatchEvent(new Event("resize")); }); };
    const [a, b] = await Promise.all([phone("Big", { ip: "4.4.4.4" }), phone("Small", { ip: "4.4.4.4" })]); await big(a); await goPair(a); await goPair(b); await number(a); const r = await a.page.evaluate(() => { const g = document.createRange(); g.selectNodeContents(document.querySelector(".pr-num")); const q = g.getBoundingClientRect(); return [q.left, q.right, innerWidth, document.scrollingElement.scrollWidth]; }); ok("large text: the whole number fits", r[0] >= 0 && r[1] <= r[2] && r[3] <= r[2], r); await snap(a, "big-number"); await stop(a, b);
  })(),
  (async () => { // one says it's different
    const [a, b] = await Promise.all([phone("Yes", { ip: "2.2.2.2" }), phone("No", { ip: "2.2.2.2" })]); await goPair(a); await goPair(b); await number(a); await number(b); await tap(a, '[data-action="pr-yes"]'); await tap(b, '[data-action="pr-no"]'); await a.page.waitForTimeout(2500); ok("one no undoes it on both", !(await store(a)) && !(await store(b)) && /again/.test(await text(a)), await text(a)); await stop(a, b);
  })(),
  (async () => { // a phone that sends nonsense: shown as text, or not at all
    const [a, b] = await Promise.all([phone("<b>Eve</b>", { ip: "5.5.5.5" }), phone("Fay", { ip: "5.5.5.5" })]); await goPair(a); await goPair(b); await number(a); await number(b); await tap(a, '[data-action="pr-yes"]'); await tap(b, '[data-action="pr-yes"]', 2500);
    await a.page.evaluate(() => { const d = JSON.parse(localStorage.getItem("hundred-days-hard.duo")), bad = "<img src=x onerror=window.__hit=1>"; d.mine.past = { "2026-12-21": { d: [["x", bad]], w: [{ k: "best", n: bad, v: bad, r: bad, u: bad, d: bad }, { k: "run", v: bad }, null, 7], c: { k: "__proto__", v: bad } }, [bad]: 5 }; d.mine.sc = { "2026-12-21": bad }; d.mine.cheers = { [bad]: bad }; localStorage.setItem("hundred-days-hard.duo", JSON.stringify(d)); }); await a.page.reload({ waitUntil: "load" }); await back(a); await back(b); const t = await text(b, "#main"); ok("nonsense from the other phone stays text", /<b>Eve<\/b>/.test(t) && !(await b.page.evaluate(() => window.__hit || document.querySelectorAll("#sheet img, #score img, #main img").length)), t.slice(0, 200)); await stop(a, b);
  })(),
  (async () => { // both say yes, then one cancels before it has heard the other
    const [a, b] = await Promise.all([phone("Kim", { ip: "3.3.3.3" }), phone("Lou", { ip: "3.3.3.3" })]); await goPair(a); await goPair(b); await number(a); await number(b); await tap(a, '[data-action="pr-yes"]', 1500); a.offline = true; await tap(b, '[data-action="pr-yes"]', 2500); a.offline = false; await a.page.evaluate(() => document.querySelector('[data-action="pr-stop"]').click()); await a.page.waitForTimeout(600); await back(b); ok("a late cancel reaches the other phone", !(await store(a)) && !(await store(b)), await store(b)); await stop(a, b);
  })(),
  (async () => { // a server that puts itself in the middle: it makes its own keys and passes each phone one of them
    const nacl = {}; new Function("module", "self", (await import("node:fs")).readFileSync(ROOT + "/app.html", "utf8").match(/<script>\/\* TweetNaCl[^\n]*\n([\s\S]*?)<\/script>/)[1])({ exports: nacl }, { crypto: globalThis.crypto });
    const hx = (u) => Buffer.from(u).toString("hex"), mk = () => { const k = nacl.box.keyPair(), r = nacl.randomBytes(32), show = Buffer.concat([k.publicKey, r]); return { show: hx(show), c: hx(nacl.hash(show)).slice(0, 64) }; };
    const mitm = (swap) => { const m = mk(), m2 = mk(); return async (path, t) => (path !== "/pair" ? null : { status: 200, body: JSON.stringify({ ok: true, peer: { c: m.c, ...(JSON.parse(t).show ? { show: swap ? m2.show : m.show } : {}) } }) }); };
    const [a, b, d] = await Promise.all([phone("Ann", { evil: mitm() }), phone("Ben", { evil: mitm() }), phone("Cat", { evil: mitm(true) })]); await goPair(a); await goPair(b); const x = await number(a), y = await number(b); ok("a server in the middle: the numbers give it away", x !== y, x + " " + y);
    await goPair(d); await d.page.waitForTimeout(1500); ok("a key that breaks its promise is refused", /again/.test(await text(d)), await text(d)); await stop(a, b, d);
  })(),
]);
await browser.close(); s.close(); c.drop(); console.log(bad ? bad + " problems" : "All good"); process.exit(bad ? 1 : 0);
