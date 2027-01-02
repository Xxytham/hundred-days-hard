import { boot } from "./h.mjs";
const { p, mk, end } = await boot();
const T = "2026-12-30", log = (...a) => console.log(...a);
const fmt = (w) => w && w.type + (w.saved ? " saved" : " draft") + "\n" + w.exercises.map((e) => "  " + e.name + ": " + e.setList.map((x) => (x.done === false ? "(" : "") + x.w + "x" + x.r + (x.kind ? x.kind[0] : "") + (x.rir != null ? "/" + x.rir : "") + (x.done === false ? ")" : "")).join(" ")).join("\n");
const sets = async (d = T) => fmt((await p.day(d)).workout);
await p.start("pull");
// tick 2 sets of the first exercise, finish
await p.tap('[data-action="set-tick"]', 300); await p.tap('[data-action="set-tick"]', 300, 1);
await p.tap('[data-action="wl-menu"]'); await p.shot("t3-menu"); await p.tap('.wl-menu [data-action="wl-finish"]', 300); await p.shot("t3-ask"); log(await p.txt(".wl5-ask"));
await p.tap('.wl5-ask [data-action="w-save"]', 6500); await p.shot("t3-breakdown"); log((await p.txt()).slice(0, 900));
await p.tap('#sheet [data-action="close-sheet"]', 800); log(await sets());
log("=== reopen, look at another exercise, close");
await p.tap('[data-action="open-workout"]', 400); await p.shot("t3-reopen"); log((await p.txt()).slice(0, 500));
await p.tap('.wl5-x [data-action="focus-ex"]', 500); await p.shot("t3-extra"); log((await p.txt(".wl5-ex")));
await p.tap('#sheet [data-action="close-sheet"]', 800); log(await sets());
await p.page.evaluate(() => document.querySelector(".z-wk").scrollIntoView()); await p.w(200); await p.shot("t3-card"); log(await p.txt(".z-wk"));
// tick something so it saves
await p.tap('[data-action="toggle-habit"][data-id="water"]', 400); log("after a save:", await sets());
await p.tap('[data-action="open-breakdown"]', 500); log((await p.txt()).slice(0, 700)); await p.shot("t3-bd2"); await p.tap('#sheet [data-action="close-sheet"]', 500);
log("=== stats/progress see it?");
await p.kill(); log("after kill:", await sets());
log("=== remove everything from a saved workout");
await p.tap('[data-action="open-workout"]', 400);
for (let i = 0; i < 4; i++) { const n = await p.page.evaluate(() => [...document.querySelectorAll('.wl5-dots')].length); if (!n) break; await p.tap('.wl5-dots', 200); const t = await p.page.$('.wl5-menu [data-action="wl-skip"]'); const lab = t && await t.innerText(); log("menu:", lab); if (!/Remove/.test(lab)) { await p.tap('.wl5-menu [data-action="wl-skip"]', 300); continue; } await p.tap('.wl5-menu [data-action="wl-skip"]', 300); }
log((await p.txt()).slice(0, 300)); log(await sets()); await p.tap('[data-action="wl-menu"]'); await p.shot("t3-empty"); log("menu:", await p.txt(".wl-menu")); await p.tap('[data-action="wl-menu"]');
await p.back(); await p.page.evaluate(() => document.querySelector(".z-wk") && document.querySelector(".z-wk").scrollIntoView()); await p.w(200); log("card:", await p.txt(".z-wk")); await p.shot("t3-emptycard");
log(p.errors);
await end();
