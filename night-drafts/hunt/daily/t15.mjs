import { boot, at, fmtW, later, X, flat, seed } from "./h.mjs";
const log = (...a) => console.log(...a);
const { p, mk, end } = await boot({ frozen: at("2026-12-29T18:00:00") });
await p.hold("#fab", 700); await p.w(800); await p.shot("t15-a"); log(await p.page.evaluate(() => { const x = document.querySelector(".fab-prac"), c = getComputedStyle(x); return [c.color, c.backgroundColor, c.opacity, x.textContent]; })); await p.back();
await seed(p, (v) => { v.settings.code = "Ryans"; const d = "2026-12-28"; v.days[d].workout = null; });
await p.tap("#fab"); log("Tue (rest):", flat(await p.txt("#fab-menu")).slice(0, 120)); await p.back(); await p.tap('[data-action="prev-day"]', 500); log(await p.txt(".sh-day, .dsheet, #main").then((x) => flat(x).slice(0, 60))); await p.page.evaluate(() => scrollTo(0, 0)); await p.tap("#fab"); log("Mon (Cardio/Core planned):", flat(await p.txt("#fab-menu"))); await p.shot("t15-b");
log(p.errors); await end();
