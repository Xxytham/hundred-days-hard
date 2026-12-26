import { boot, at, fmtW, later, X, flat, seed, finishAll, skip } from "./h.mjs";
const T = "2026-12-30", log = (...a) => console.log(...a);
const { p, mk, end } = await boot({ days: 100 });
await seed(p, (v) => { v.settings.startDate = "2026-09-18"; }); // day 104
await p.shot("t29-104"); log("day 104:", flat(await p.txt("#main")).slice(0, 420)); 
await p.tap('.tab[data-tab="progress"]', 400); await p.page.evaluate(() => [...document.querySelectorAll("h2")].find((x) => /The 100/.test(x.innerText)).scrollIntoView()); await p.w(200); await p.shot("t29-prog"); await p.tap('.tab[data-tab="stats"]', 400); await p.tap('[data-action="stat-tab"][data-k="energy"]', 900); await p.shot("t29-en"); log(flat(await p.txt("#main")).slice(0, 300));
await p.tap('.tab[data-tab="today"]', 400); await p.start("push"); await p.tap('[data-action="set-tick"]', 200); await p.tap(X, 300); log(flat(await p.txt("#main")).slice(0, 200));
await p.page.evaluate(() => scrollTo(0, 0)); await p.tap('[data-action="finish-dismiss"]', 400); log("dismissed", flat(await p.txt("#main")).slice(0, 200)); await p.shot("t29-dis");
// 365-day challenge at day 360
const q = await mk({ days: 360 }); await seed(q, (v) => { v.settings.startDate = Object.keys(v.days).sort()[0]; v.settings.totalDays = 365; v.settings.rounds = []; }); await q.shot("t29-365"); log(flat(await q.txt("#main")).slice(0, 200)); await q.tap('.tab[data-tab="progress"]', 600); await q.page.evaluate(() => [...document.querySelectorAll("h2")].find((x) => /The 365/.test(x.innerText)).scrollIntoView()); await q.w(300); await q.shot("t29-365p"); await q.tap('.tab[data-tab="stats"]', 500); await q.tap('[data-action="stat-tab"][data-k="sleep"]', 500); await q.shot("t29-365s"); await q.tap('[data-action="stat-tab"][data-k="body"]', 500); await q.shot("t29-365b");
log(p.errors.filter((e) => !/Security/.test(e)), q.errors); await end();
