import * as L from "../lib.mjs";
// The three places keep what they show; nothing plays again when a tab brings one back
const c = L.checkout("work"), s = await L.serve(c.out), b = await L.chromium.launch(), at = Date.parse("2026-12-24T16:40:00-05:00");
let bad = 0, n = 0; const ok = (t, v, x) => { n++; if (!v) { bad++; console.log("BAD ", t, x === undefined ? "" : JSON.stringify(x)); } };
const zoomed = (z) => addEventListener("DOMContentLoaded", () => { const e = document.createElement("style"); e.textContent = "html{-webkit-text-size-adjust:" + z + "%!important}"; document.head.append(e); dispatchEvent(new Event("resize")); });
const J = { onyx: { theme: "onyx", zoom: 130 }, web: { web: true }, small: { size: { width: 360, height: 640 }, zoom: 150 } };
await Promise.all(Object.keys(J).map(async (k) => {
  const x = J[k], o = await L.open(b, s.url, { days: 34, frozen: at, runs: true, ai: true, more: { "hundred-days-hard.seenHistory": "1" }, ...x }), p = o.page; p.setDefaultTimeout(3000);
  if (x.zoom) await o.ctx.addInitScript(zoomed, x.zoom);
  await o.ctx.addInitScript(() => { window.__an = []; const A = Element.prototype.animate; Element.prototype.animate = function (...a) { window.__an.push("js " + (this.className || this.id || this.tagName)); return A.apply(this, a); }; addEventListener("animationstart", (e) => window.__an.push(e.animationName + " " + (e.target.className || e.target.tagName)), true); });
  const tab = async (t) => { await p.evaluate(() => (window.__an = [])); await p.click('.tab[data-tab="' + t + '"]'); await p.waitForTimeout(50); const y0 = await p.evaluate(() => scrollY); await p.waitForTimeout(500); return { y0, y: await p.evaluate(() => scrollY), an: await p.evaluate(() => __an), len: await p.evaluate(() => document.querySelector("#main").innerText.slice(0, 60)) }; };
  const to = async (y) => { await p.evaluate((v) => scrollTo(0, v), y); await p.waitForTimeout(250); return p.evaluate(() => scrollY); };
  const sel = (q) => p.evaluate((v) => !!document.querySelector(v), q);
  try {
    await p.goto(s.url); await p.waitForTimeout(2600);
    let yn = await to(140); await tab("race"); const yr = await to(200);
    await p.click(".rc-day:nth-child(2), [data-action='rc-day']"); await p.waitForTimeout(250); const day = await p.evaluate(() => (document.querySelector('[data-action="rc-day"][aria-pressed="true"], [data-action="rc-day"].on, [data-action="rc-day"][aria-current]') || {}).dataset);
    const yr2 = await p.evaluate(() => scrollY);
    await tab("history"); await p.click('.hg[data-k="strength"]'); await p.waitForTimeout(400); const part = await p.$$('[data-action="hist-part"]'); if (part[1]) { await part[1].click(); await p.waitForTimeout(300); }
    const yh = await to(300), title = await p.evaluate(() => document.querySelector("#main").innerText.slice(0, 80));
    let r = await tab("today"); ok(k + " Now where it was", Math.abs(r.y0 - yn) < 2 && Math.abs(r.y - yn) < 2, [yn, r.y0, r.y]); ok(k + " Now plays nothing", !r.an.length, r.an);
    r = await tab("race"); ok(k + " Leaderboard where it was", Math.abs(r.y0 - yr2) < 2, [yr2, r.y0]); ok(k + " Leaderboard plays nothing", !r.an.length, r.an);
    ok(k + " and its day", JSON.stringify(await p.evaluate(() => (document.querySelector('[data-action="rc-day"][aria-pressed="true"], [data-action="rc-day"].on, [data-action="rc-day"][aria-current]') || {}).dataset)) === JSON.stringify(day), day);
    r = await tab("history"); ok(k + " History where it was", Math.abs(r.y0 - yh) < 2, [yh, r.y0]); ok(k + " the same page", (await p.evaluate(() => document.querySelector("#main").innerText.slice(0, 80))) === title, title); ok(k + " History plays nothing", !r.an.length, r.an);
    await tab("history"); ok(k + " again: its first page", await sel('.hg[data-k="strength"]')); r = await tab("history"); ok(k + " once more: still, nothing plays", !r.an.length, r.an);
    // A number on Now opens its history: a look aside
    await tab("today"); await p.click('[data-action="hist-go"]'); await p.waitForTimeout(400); await tab("today"); await tab("history"); ok(k + " History's first page after a look aside", await sel('.hg[data-k="strength"]'));
    await tab("today"); await p.click('[data-action="hist-go"]'); await p.waitForTimeout(400); await p.evaluate(() => window.__appBack()); await p.waitForTimeout(300); ok(k + " Back from it: Now", await sel("#day-sheet")); yn = await p.evaluate(() => scrollY); await tab("history"); ok(k + " and again", await sel('.hg[data-k="strength"]'));
    // Energy: the heap doesn't pour in again
    await p.click('.hg[data-k="energy"]'); await p.waitForTimeout(2500); await tab("today"); r = await tab("history"); ok(k + " Energy plays nothing", !r.an.length, r.an);
    await p.evaluate(() => window.__appBack()); await p.waitForTimeout(250); ok(k + " Back: History's first page", await sel('.hg[data-k="strength"]')); await p.evaluate(() => window.__appBack()); await p.waitForTimeout(250); ok(k + " Back: Now", await sel("#day-sheet")); ok(k + " Back: where it was", Math.abs((await p.evaluate(() => scrollY)) - yn) < 2);
    // Settings goes back to where it was opened
    await tab("history"); await p.click("#plate"); await p.waitForTimeout(250); ok(k + " Settings", await sel(".set-home")); await p.evaluate(() => window.__appBack()); await p.waitForTimeout(250); ok(k + " back to History", await sel('.hg[data-k="strength"]'));
    // A day from the hundred, then the tabs
    await p.click('[data-action="hist"][data-k="days"]'); await p.waitForTimeout(300); await p.click('[data-action="open-day"]'); await p.waitForTimeout(400); r = await tab("history"); ok(k + " the hundred is still open", await sel('[data-action="open-day"]')); r = await tab("today"); ok(k + " Now is today", await p.evaluate(() => document.body.classList.contains("can-train")));
    await p.click('.tab[data-tab="today"]'); await p.waitForTimeout(450); ok(k + " the training sheet opens", await sel("#tray-wrap.open"));
    await tab("race"); r = await tab("race"); await p.waitForTimeout(500); ok(k + " Leaderboard again: its top", (await p.evaluate(() => scrollY)) === 0);
  } catch (e) { bad++; console.log("BAD ", k, "stopped:", e.message.split("\n")[0]); }
  ok(k + " no errors", !o.errors.length, o.errors[0]); await o.close();
}));
console.log(n - bad + " of " + n + " fine"); await b.close(); s.close(); c.drop();
