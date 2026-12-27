// Tasks ticked in the widget or a notification reach the day they were ticked on, once, and the app is told
import { OUT } from "./out.mjs"; import * as L from "../lib.mjs"; const O = OUT + "tick-";
const c = L.checkout("work"), s = await L.serve(c.out), b = await L.chromium.launch(), at = Date.parse("2026-12-24T16:40:00-05:00"); let bad = 0, n = 0;
const ok = (t, v, x) => { n++; if (!v) { bad++; console.log("BAD ", t, x === undefined ? "" : JSON.stringify(x)); } };
const st = (p) => p.evaluate(() => { const v = JSON.parse(localStorage["hundred-days-hard.v1"]), j = JSON.parse(localStorage["hundred-days-hard.v1.new"] || "{}"); return { ...v.days, ...(j.days || {}) }; });
const go = async (name, ticks, x, f) => { const o = await L.open(b, s.url, { days: 34, frozen: at, runs: true, more: { "hundred-days-hard.seenHistory": "1" }, ...x }), p = o.page; p.setDefaultTimeout(3000);
  await o.ctx.addInitScript((t) => { const B = window.AndroidBridge; window.__t = t; B.ticks = () => JSON.stringify(window.__t); B.ticksTaken = (j) => { window.__took = j; const g = JSON.parse(j).map((y) => JSON.stringify(y)); window.__t = window.__t.filter((y) => !g.includes(JSON.stringify(y))); }; }, ticks);
  try { await p.goto(s.url); await p.waitForTimeout(1500); await f(p, o); } catch (e) { ok(name + " stopped " + e.message.split("\n")[0], false); } await p.screenshot({ path: O + name + ".png" }); ok(name + " no errors", !o.errors.length, o.errors[0]); await o.close(); };
const row = (p, id) => p.$('.nr-list:not(.nr-done) > .nr[data-r="' + id + '"]');
await Promise.all([
  go("open", [{ d: "2026-12-24", i: "water" }, { d: "2026-12-22", i: "read" }, { d: "2026-12-24", i: "nope" }, { d: "2027-01-01", i: "water" }, null, { d: "x", i: "water" }], { edit: (d) => { d.days["2026-12-22"].habits.read = false; } }, async (p) => {
    const d = await st(p); ok("today's tick is in", d["2026-12-24"].habits.water === true, d["2026-12-24"].habits); ok("and Tuesday's, on Tuesday", d["2026-12-22"].habits.read === true, d["2026-12-22"].habits); ok("nothing for a day that hasn't come", !d["2027-01-01"]); ok("an unknown task isn't made up", !("nope" in d["2026-12-24"].habits)); ok("the app was told", await p.evaluate(() => window.__t.length === 0), await p.evaluate(() => window.__t));
    await p.waitForTimeout(3500); ok("water left the list", !(await row(p, "water")));
    await p.evaluate(() => { window.__t = [{ d: "2026-12-24", i: "read" }]; window.__onResume(); }); await p.waitForTimeout(900); ok("one made while it was in the background", (await st(p))["2026-12-24"].habits.read === true);
    await p.click(".nr-fold"); await p.click('.nr-done [data-id="water"]'); await p.waitForTimeout(400); await p.evaluate(() => window.__onResume()); await p.waitForTimeout(700); ok("a tick taken back in the app stays back", !(await st(p))["2026-12-24"].habits.water); }),
  go("last", [{ d: "2026-12-24", i: "water" }], { edit: (d) => { const h = d.days["2026-12-24"].habits; d.settings.habits.forEach((x) => { if (x.id !== "water") h[x.id] = true; }); h.water = false; } }, async (p) => { await p.waitForTimeout(3800); ok("the last one crosses the day off", await p.$("#day-sheet.done")); }),
  go("none", [], {}, async (p) => { await p.evaluate(() => window.__shortcut("race")); await p.waitForTimeout(500); ok("the score in the widget opens the leaderboard", await p.$('.tab[data-tab="race"][aria-current="page"]')); ok("nothing was sent back", (await p.evaluate(() => window.__took)) === undefined);
    const snap = await p.evaluate(() => { const l = window.__b.calls.filter((x) => x.startsWith("widgetUpdate")); return l[l.length - 1] || ""; }); console.log(snap.slice(0, 1400)); }),
]);
console.log(n - bad + " of " + n + " fine"); await b.close(); s.close(); c.drop();
