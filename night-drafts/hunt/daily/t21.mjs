import { boot, at, fmtW, later, X, flat, seed, finishAll, skip } from "./h.mjs";
const log = (...a) => console.log(...a);
const { p, mk, end } = await boot({ theme: "onyx", vp: { width: 360, height: 740 } });
const go = async (q, n) => {
  await q.shot(n + "-today"); await q.tap("#fab"); await q.shot(n + "-fab"); await q.tap('#fab-menu [data-type="pull"]', 400); await q.tap('[data-action="plan-tg"]', 150); await q.shot(n + "-plan"); await q.tap('[data-action="plan-tg-v"]', 100); for (let i = 0; i < 4 && !(await q.page.$('[data-action="plan-start"]')); i++) await q.tap('[data-action="plan-next"]', 120); await q.tap('[data-action="plan-start"]', 500); await q.shot(n + "-log");
  await q.tap('[data-action="wl-warm"]', 300); await q.shot(n + "-pad"); await q.tap('[data-action="wl-log"]', 200); await q.tap('.wl5-pad [data-action="set-rir"][data-v="4"]', 100); await q.tap('[data-action="wl-log"]', 200); await q.tap('.wl5-pad [data-k="hide"]', 300); await q.shot(n + "-done"); await q.tap('.wl5-ex .wl5-dots', 200); await q.shot(n + "-menu"); await q.tap(".wl5-t", 100); await finishAll(q); await q.w(6500); await q.shot(n + "-bd"); await q.page.evaluate(() => { const s = document.getElementById("sheet"); s.scrollTop = 700; }); await q.w(200); await q.shot(n + "-bdb"); await q.tap(X, 500); await q.page.evaluate(() => document.querySelector(".z-wk").scrollIntoView()); await q.w(300); await q.shot(n + "-card");
  log(n, q.errors, await q.wide());
};
await go(p, "o360");
const q = await mk({ theme: "dark" }); await go(q, "d412");
await end();
