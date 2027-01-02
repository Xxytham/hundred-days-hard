import { boot, at, fmtW, later, X, flat } from "./h.mjs";
const { p, mk, end } = await boot();
const T = "2026-12-30", log = (...a) => console.log(...a);
await p.start("pull"); await p.tap('[data-action="set-tick"]', 300);
await p.tap('[data-action="wl-menu"]'); await p.tap('.wl-menu [data-action="wl-finish"]', 300); await p.tap('.wl5-ask [data-action="w-save"]', 6500); await p.tap(X, 800);
await p.tap('[data-action="open-workout"]', 400); await p.tap('.wl5-x [data-action="focus-ex"]:has-text("Assisted")', 500); await p.tap(X, 500);
await p.tap('[data-action="toggle-habit"][data-id="water"]', 400);
// 2h later: edit and save changes
const q = await later(p, mk, "2026-12-30T21:00:00"); 
await q.tap('.tab[data-tab="progress"]', 400); const lst = await q.txt("#main"); log("progress:", flat(lst).slice(0, 700)); 
await q.tap('[data-action="str-sel"]:has-text("Assisted")', 400); await q.shot("t6-prog"); log(flat(await q.txt(".tick-focus")).slice(0, 900));
const r = await later(q, mk, "2027-01-01T17:00:00");
await r.start("pull"); await r.shot("t6-next"); log("next session:", flat(await r.txt()).slice(0, 900)); log(fmtW((await r.day("2027-01-01")).workout));
log(p.errors, q.errors, r.errors);
await end();
