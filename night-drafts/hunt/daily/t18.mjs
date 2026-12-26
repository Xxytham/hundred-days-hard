import { boot, at, fmtW, later, X, flat, seed } from "./h.mjs";
const T = "2026-12-30", log = (...a) => console.log(...a);
const { p, mk, end } = await boot({ ai: true });
const hb = async (q, d = T) => { const x = await q.day(d); return JSON.stringify(x.habits) + JSON.stringify(x.autoTicks); };
await seed(p, (v) => { const d = v.days["2026-12-30"]; d.health.sessions = [{ name: "Walking", strength: false, start: Date.parse("2026-12-30T09:00:00-05:00"), min: 40, walk: true, miles: 2, steps: 4000, auto: true }]; v.settings.targetLog.pop(); v.settings.targetLog.push({ from: "2026-11-20", calorieGoal: 2400, calorieAim: "lose", proteinGoal: 180, stepsTarget: 10000, sleepTarget: 8, workoutsTarget: 2 }); });
for (const id of ["protein", "water", "steps", "sleep", "read"]) if (!(await p.day(T)).habits[id]) await p.tap(`[data-action="toggle-habit"][data-id="${id}"]`, 150);
log(await hb(p));
await p.start("push");
await p.tap('.wl5-row [data-action="wl-cell"][data-f="w"]', 200); await p.keys("0"); await p.tap('[data-action="wl-log"]', 300); await p.tap('.wl5-pad [data-k="hide"]', 200); await p.tap('[data-action="set-tick"]', 200, 1); await p.tap('[data-action="set-tick"]', 200, 2);
// do all others quick
for (let i = 0; i < 40; i++) { const f = await p.page.$('.wl-foot [data-action="focus-ex"], .wl-foot [data-action="wl-group"], .wl-foot [data-action="wl-finish"]'); const un = await p.page.$('.wl5-tick:not(.on)'); if (un) { await p.tap('.wl5-tick:not(.on)', 60); continue; } if (!f) break; const a = await f.getAttribute("data-action"); if (a === "wl-finish") break; await p.tap(".wl-foot button", 420); }
await p.shot("t18-alldone"); log(flat(await p.txt()).slice(0, 400)); await p.tap(".wl-foot button", 700); await p.shot("t18-bd1"); await p.w(1500); await p.shot("t18-bd2"); await p.w(5000); await p.shot("t18-bd3"); log(flat(await p.txt()).slice(0, 700)); log("score/home hidden:", await hb(p));
await p.tap(X, 300); await p.shot("t18-after1"); await p.w(1600); await p.shot("t18-after2"); await p.w(3500); await p.shot("t18-after3"); log(flat(await p.txt("#main")).slice(0, 300)); 
log(p.errors); await end();
