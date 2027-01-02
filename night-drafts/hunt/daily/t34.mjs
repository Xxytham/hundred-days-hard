import { boot, at, fmtW, later, X, flat, seed, finishAll, skip } from "./h.mjs";
const T = "2026-12-30", log = (...a) => console.log(...a);
const { p, mk, end } = await boot({ reduced: true });
const y = () => p.page.evaluate(() => Math.round(scrollY));
for (const id of ["workout", "protein", "water", "steps"]) await p.tap(`[data-action="toggle-habit"][data-id="${id}"]`, 150);
log("before last tick, scroll", await y(), "all but", JSON.stringify((await p.day(T)).habits)); 
const D = JSON.parse(JSON.stringify((await p.day(T)).habits)); log(Object.values(D).every(Boolean) ? "crossed at scroll " + (await y()) : "not yet"); await p.w(800); log("sheet on screen?", await p.page.evaluate(() => { const r = document.getElementById("day-sheet").getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom), innerHeight, document.getElementById("day-sheet").className]; })); await p.shot("t34-red");
await seed(p, (v) => { v.settings.food = false; v.settings.calorieAim = "build"; }); log("food off:", flat(await p.txt("#main")).slice(0, 260)); await p.shot("t34-nf"); await p.tap('.tab[data-tab="stats"]', 400); log(await p.page.evaluate(() => [...document.querySelectorAll('[data-action="stat-tab"]')].map((x) => x.innerText).join())); await p.tap('[data-action="stat-tab"][data-k="energy"]', 800); log(flat(await p.txt("#main")).slice(60, 300)); await p.tap('.tab[data-tab="progress"]', 400); await p.page.evaluate(() => [...document.querySelectorAll("h2")].find((x) => /The 100/.test(x.innerText)).scrollIntoView()); await p.shot("t34-nfp"); await p.start?.toString;
log(p.errors.filter((e) => !/Security/.test(e))); await end();
