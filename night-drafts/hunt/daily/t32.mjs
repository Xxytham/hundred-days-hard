import { boot, at, fmtW, later, X, flat, seed, finishAll, skip } from "./h.mjs";
const T = "2026-12-30", log = (...a) => console.log(...a);
const { p, mk, end } = await boot();
await p.hold("#fab", 700); await p.tap('#fab-menu [data-type="legs"]', 400); for (let i = 0; i < 4 && !(await p.page.$('[data-action="plan-start"]')); i++) await p.tap('[data-action="plan-next"]', 120); await p.tap('[data-action="plan-start"]', 400); await p.tap('[data-action="set-tick"]', 300); await p.tap(X, 600);
await p.start("push"); log("new workout after a practice run, nothing logged:", flat(await p.txt(".ws-head"))); await p.shot("t32-rest"); await p.tap(X, 300);
log("== kg"); await p.tap(".gear", 400); log(await p.page.evaluate(() => [...document.querySelectorAll("[id^=st-]")].map((x) => x.id).join())); await p.tap('#st-unit .st-main', 300); await p.shot("t32-set"); await p.tap('[data-action="unit"][data-unit="kg"]', 400); await p.shot("t32-kg"); log(flat(await p.txt("#st-unit"))); await p.tap('.tab[data-tab="today"]', 500); log(flat(await p.txt("#main")).match(/Weight.*/)[0]); await p.tap('.tab[data-tab="stats"]', 400); await p.tap('[data-action="stat-tab"][data-k="body"]', 400); log(flat(await p.txt("#main")).slice(40, 200)); await p.shot("t32-kgstats"); await p.tap('[data-action="stat-tab"][data-k="strength"]', 400); log(flat(await p.txt("#main")).slice(0, 700));
await p.tap('.tab[data-tab="progress"]', 500); log(flat(await p.txt("#main")).slice(0, 500));
log((await p.day("2026-12-29")).weight, (await p.day("2026-12-28")).weight);
log(p.errors); await end();
