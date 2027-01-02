import { boot, at, fmtW, later, X, flat, seed, finishAll, skip } from "./h.mjs";
const log = (...a) => console.log(...a);
const { p, mk, end } = await boot({ vp: { width: 360, height: 740 } });
const over = (q) => q.page.evaluate(() => { const o = []; document.querySelectorAll("#sheet *").forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && r.right > innerWidth + 1 && !e.closest(".wl5-groups, svg, .wl5-ghost")) o.push((e.className && e.className.baseVal == null ? e.className : e.tagName) + " " + Math.round(r.left) + "→" + Math.round(r.right)); }); return [innerWidth, document.getElementById("sheet").scrollWidth, ...o.slice(0, 8)]; });
for (const [n, o] of [["360", {}], ["384", { vp: { width: 384, height: 832 } }], ["412-130", { text: 130 }], ["412-150", { text: 150 }], ["360-130", { vp: { width: 360, height: 740 }, text: 130 }]]) {
  const q = n === "360" ? p : await mk(o);
  await q.start("push"); await q.tap('.wl5-row [data-action="wl-cell"][data-f="w"]', 300); await q.shot("t22-" + n); log(n, "pad:", await over(q));
  await q.tap('.wl5-pad [data-k="next"]', 200); log(n, "reps:", await over(q)); await q.tap('.wl5-pad [data-k="hide"]', 200); await q.shot("t22b-" + n); log(n, "log:", await over(q)); await q.close();
}
await end();
