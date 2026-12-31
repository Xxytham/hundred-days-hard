// The red edge burns (v1.32): only today, only where some of it is red, only while it can be seen, never more than 30 pictures a second. node burn.mjs
import * as L from "../lib.mjs"; import { OUT } from "./out.mjs"; const c = L.checkout(process.env.REF || "work"), s = await L.serve(c.out), b = await L.chromium.launch(); let bad = 0, n = 0;
const ok = (t, v, x) => { n++; if (!v) { bad++; console.log("BAD ", t, x === undefined ? "" : JSON.stringify(x).slice(0, 300)); } }, at = Date.parse("2026-12-23T12:30:00-05:00"), NM = ["Whole foods", "Stretch", "Read", "Walk", "Water", "Nap", "Cold shower"];
const data = (days) => (d) => { Object.values(d.days).forEach((x) => { x.habits = {}; x.workout = null; if (x.health) x.health = null; }); d.settings.habits = NM.map((name, i) => ({ id: "abcdefg"[i], name })); d.settings.startDate = "2026-12-01"; Object.entries(days).forEach(([k, v]) => { const x = d.days["2026-12-" + k]; if (x) v.split("").forEach((h) => { x.habits[h] = true; }); }); };
const run = async (nm, x, f) => {
  const o = await L.open(b, s.url, { days: 34, frozen: at, runs: true, theme: "onyx", edit: data({ 21: "abcdefg", 22: "abcdefg", 23: "abc" }), ...x, more: { "hundred-days-hard.seenHistory": "1", "hundred-days-hard.seenTray": "1" } }), p = o.page;
  await o.ctx.addInitScript(() => { const o = WebGLRenderingContext.prototype.drawArrays; window.__n = 0; WebGLRenderingContext.prototype.drawArrays = function () { if (this.canvas.className === "eg-f") __n++; return o.apply(this, arguments); }; });
  await p.goto(s.url); await p.waitForTimeout(1300);
  const q = { p, w: (ms) => p.waitForTimeout(ms), rate: () => p.evaluate(async () => { const a = __n, t = performance.now(); await new Promise((r) => setTimeout(r, 700)); return Math.round((__n - a) / (performance.now() - t) * 1000); }), on: () => p.$$eval(".eg-f", (l) => l.length), click: (k) => p.evaluate((k) => { const e = [...document.querySelectorAll(k)].find((x) => x.getClientRects().length); e.click(); }, k) };
  try { await f(q); } catch (e) { ok(nm + " ran", false, String(e).slice(0, 300)); } ok(nm + ": no errors", !o.errors.length, o.errors[0]); await o.close();
}, going = (r) => r >= 12 && r <= 34;
const all = {
  today: () => run("today", { size: { width: 412, height: 560 } }, async (q) => {
    ok("it burns, 30 a second at most", going(await q.rate()), await q.rate()); await q.p.evaluate(() => window.scrollTo(0, 500)); await q.w(300); ok("out of sight: it stands still", (await q.rate()) === 0); await q.p.evaluate(() => window.scrollTo(0, 0)); await q.w(300); ok("back: it goes on", going(await q.rate()));
    await q.click(".nav button:nth-child(2)"); await q.w(600); ok("the Leaderboard: nothing left", (await q.on()) === 0 && (await q.rate()) === 0); await q.click(".nav button"); await q.w(600); ok("Now again: one, and going", (await q.on()) === 1 && going(await q.rate()));
    await q.click('.wk7 [data-date="2026-12-22"]'); await q.w(500); ok("yesterday: out", (await q.on()) === 0); await q.click('.wk7 [data-date="2026-12-23"]'); await q.w(500); ok("today: lit", (await q.on()) === 1);
    await q.click(".nav button"); await q.w(1200); ok("under the training sheet it stands still", (await q.rate()) <= 4, await q.rate());
  }),
  none: () => run("none", { edit: data({ 22: "abc" }) }, async (q) => { ok("nothing done yet: nothing burns", (await q.on()) === 0); await q.p.evaluate(() => { const e = document.querySelector('[data-action="toggle-habit"][data-id="a"]'); e.click(); }); await q.w(1200); ok("the first task lights it", (await q.on()) === 1 && going(await q.rate())); }),
  calm: () => run("calm", { reduced: true }, async (q) => ok("less movement: plain red", (await q.on()) === 0 && (await q.p.$eval("#day-sheet .eg b", (e) => getComputedStyle(e).backgroundImage !== "none")))),
  lost: () => run("lost", {}, async (q) => { await q.p.evaluate(() => document.querySelector(".eg-f").getContext("webgl").getExtension("WEBGL_lose_context").loseContext()); await q.w(300); ok("the graphics let go: plain red, never an empty edge", (await q.on()) === 0 && (await q.p.$eval("#day-sheet .eg b", (e) => getComputedStyle(e).backgroundImage !== "none"))); await q.click(".nav button:nth-child(2)"); await q.w(500); await q.click(".nav button"); await q.w(600); ok("and lit again next time", (await q.on()) === 1); }),
};
await Promise.all(Object.keys(all).map((k) => all[k]())); console.log(n - bad + " of " + n + " fine"); await b.close(); s.close(); c.drop();
