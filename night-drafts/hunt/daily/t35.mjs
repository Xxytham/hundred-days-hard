import { boot, at, fmtW, later, X, flat, seed, finishAll, skip } from "./h.mjs";
const T = "2026-12-30", log = (...a) => console.log(...a);
const { p, mk, end } = await boot();
await p.tap(".gear", 400); await p.tap('[data-action="unit"][data-unit="kg"]', 300);
await p.page.evaluate(() => window.__healthResult({ ok: true, days: { "2026-12-30": { weightKg: 94.7 } } })); await p.w(400); log("today synced:", (await p.day(T)).weight, "day 59:", (await p.day("2026-12-29")).weight, (await p.day("2026-12-27")).weight);
await p.tap('[data-action="unit"][data-unit="lb"]', 300); await p.tap('.tab[data-tab="stats"]', 300); await p.tap('[data-action="stat-tab"][data-k="body"]', 300); log("back in lb:", flat(await p.txt("#main")).slice(38, 130)); await p.shot("t35-kg");
// push-up reps etc: merge test again on a saved+warm-up workout, discard again
await p.tap('.tab[data-tab="today"]', 300); await p.start("legs"); await p.tap('[data-action="wl-menu"]', 100); await p.tap('.wl-menu [data-action="w-discard"]', 300); log("after Discard: menu open", await p.page.evaluate(() => document.querySelector(".wl-menu").classList.contains("open")), "toast:", JSON.stringify(await p.toast()), "sheet open", await p.page.evaluate(() => !document.getElementById("sheet").hidden));
await p.tap('.wl5-x:has-text("Leg press") .wl5-dots', 200); await p.tap('.wl5-menu [data-action="ex-rename"]', 200); await p.page.fill("#ex-rename-in", "squat"); await p.tap('[data-action="rename-save"]', 700); await p.tap('[data-action="rename-one"]', 500); log(fmtW((await p.day(T)).workout).split("\n").slice(0, 3).join("\n"));
await end();
