// A finger on the charts: real touches through the browser, so scrolling and taps are the browser's own
import * as L from "../lib.mjs"; import { OUT } from "./out.mjs";
const O = OUT + "touch-"; let bad = 0, n = 0;
const ok = (t, v, x) => { n++; if (!v) { bad++; console.log("BAD ", t, x === undefined ? "" : JSON.stringify(x)); } };
const c = L.checkout("work"), s = await L.serve(c.out), b = await L.chromium.launch(), at = Date.parse("2026-12-24T16:40:00-05:00");
const zoomed = (z) => addEventListener("DOMContentLoaded", () => { const e = document.createElement("style"); e.textContent = "html{-webkit-text-size-adjust:" + z + "%!important}"; document.head.append(e); dispatchEvent(new Event("resize")); });
const go = async (name, x, f) => {
  const o = await L.open(b, s.url, { days: 34, frozen: at, runs: true, ai: true, more: { "hundred-days-hard.seenHistory": "1", "hundred-days-hard.seenTray": "1" }, ...x }), p = o.page; p.setDefaultTimeout(4000); if (x.zoom) await o.ctx.addInitScript(zoomed, x.zoom);
  const T = (type, x, y) => o.cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const q = { p, o, T, w: (m) => p.waitForTimeout(m), hero: (sel = ".s-hero") => p.$eval(sel, (e) => [e.children[0].innerText.replace(/\s+/g, " ").trim(), e.children[1].innerText]), box: () => p.$eval(".ch-p", (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }),
    page: async (k, part) => { await p.evaluate(() => { document.querySelector('.tab[data-tab="history"]').click(); }); await p.waitForTimeout(200); if (await p.$(".hp-back")) { await p.click(".hp-back"); await p.waitForTimeout(200); } await p.click('[data-action="hist"][data-k="' + k + '"]'); await p.waitForTimeout(350); if (part) { await p.click('[data-action="hist-part"][data-p="' + part + '"]'); await p.waitForTimeout(300); } },
    shot: (k) => p.screenshot({ path: O + name + "-" + k + ".png" }) };
  try { await p.goto(s.url); await p.waitForTimeout(1500); await f(q); } catch (e) { ok(name + " stopped " + e.message.split("\n")[0], false); await q.shot("stop"); }
  ok(name + " no errors", !o.errors.length, o.errors[0]); await o.close(); };
const run = async (q) => {
  for (const [k, part] of [["body"], ["food"], ["sleep"], ["strength"], ["energy"]]) {
    await q.page(k, part); const was = await q.hero(), r = await q.box(), y = r.y + r.h / 2;
    await q.p.evaluate(() => { window.__b.log = true; window.__b.calls = []; });
    await q.T("touchStart", r.x + r.w * 0.3, y); await q.T("touchMove", r.x + r.w * 0.33, y); await q.T("touchMove", r.x + r.w * 0.38, y); await q.w(60);
    const a = await q.hero(); ok(k + " reads a day", a[0] !== was[0] && /day, day \d+$/.test(a[1]), a); await q.shot(k);
    for (let i = 0; i < 20; i++) await q.T("touchMove", r.x + r.w * (0.38 + i * 0.03), y + i * 3); await q.w(60); const e = await q.hero(); ok(k + " and another, drifting down", /, day \d+$/.test(e[1]) && e[1] !== a[1], e); ok(k + " no scroll", (await q.p.evaluate(() => scrollY)) === 0);
    await q.T("touchEnd"); await q.w(420); const z = await q.hero(); ok(k + " comes back", z[0] === was[0] && z[1] === was[1], [z, was]);
    const calls = await q.p.evaluate(() => window.__b.calls.filter((x) => /^feel t/.test(x)).length); ok(k + " ticks", calls >= 5, calls);
    // held still
    await q.T("touchStart", r.x + r.w * 0.5, y); await q.w(260); ok(k + " held", /, day \d+$/.test((await q.hero())[1])); await q.T("touchEnd"); await q.w(420); ok(k + " a hold isn't a tap", (await q.hero())[1] === was[1]);
    // up and down scrolls
    await q.T("touchStart", r.x + r.w * 0.5, y); for (let i = 1; i < 12; i++) await q.T("touchMove", r.x + r.w * 0.5 + i / 3, y - i * 12); await q.w(50); const m = await q.hero(); await q.T("touchEnd"); await q.w(300);
    const sy = await q.p.evaluate(() => [scrollY, document.documentElement.scrollHeight - innerHeight]); ok(k + " scrolls", sy[1] < 5 || sy[0] > 10, sy); ok(k + " and says nothing while scrolling", m[1] === was[1], m);
  }
  // a tap still does what it did: a second stat chosen, tapping its chart goes back to the first
  await q.page("body"); await q.p.click('.hg[data-k="bodyFat"]'); await q.w(300); ok("a cell opens", (await q.hero())[1] === "body fat", await q.hero()); await q.p.tap(".ch"); await q.w(300); ok("a tap on its chart closes it", (await q.hero())[1] === "body weight", await q.hero());
  // a redraw in the middle
  const r = await q.box(); await q.T("touchStart", r.x + r.w * 0.3, r.y + 40); await q.T("touchMove", r.x + r.w * 0.4, r.y + 40); await q.w(40); await q.p.evaluate(() => window.__aiStatus("downloading")); await q.w(60); await q.T("touchMove", r.x + r.w * 0.6, r.y + 40); await q.w(40); ok("a redraw in between", /, day \d+$/.test((await q.hero())[1]), await q.hero()); await q.T("touchEnd"); await q.w(300); ok("and back", (await q.hero())[1] === "body weight", await q.hero());
  await q.page("strength", "push"); await q.p.click(".tick"); await q.w(300); const h = await q.hero(".tick-focus .s-hero"), rr = await q.box(); await q.T("touchStart", rr.x + rr.w * 0.6, rr.y + 40); await q.T("touchMove", rr.x + rr.w * 0.4, rr.y + 40); await q.w(40); const l = await q.hero(".tick-focus .s-hero"); ok("a lift's set that day", l[0] !== h[0] && /day, day/.test(l[1]), l); await q.shot("lift"); await q.T("touchEnd"); await q.w(420); ok("still open", !!(await q.p.$(".tick-focus")));
  await q.page("rowing"); if (await q.p.$(".ch")) { const r2 = await q.box(); await q.T("touchStart", r2.x + r2.w * 0.6, r2.y + 40); await q.T("touchMove", r2.x + r2.w * 0.3, r2.y + 40); await q.w(40); ok("rowing", /day \d+$/.test((await q.hero())[1]), await q.hero()); await q.shot("row"); await q.T("touchEnd"); }
};
await Promise.all([go("onyx", { theme: "onyx", zoom: 130 }, run), go("light", { theme: "light", days: 100, reduced: true }, run)]);
console.log(n - bad + " of " + n); await b.close(); s.close(); c.drop();
