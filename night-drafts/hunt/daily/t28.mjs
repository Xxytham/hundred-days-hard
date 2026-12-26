import { boot, at, fmtW, later, X, flat, seed, finishAll, skip } from "./h.mjs";
const T = "2026-12-30", log = (...a) => console.log(...a);
const { p, mk, end } = await boot({ days: 100, theme: undefined });
await p.shot("t28-100"); log(flat(await p.txt("#main")).slice(0, 500));
for (const id of ["workout", "protein", "water", "steps", "sleep", "read"]) if (!(await p.day(T)).habits[id]) await p.tap(`[data-action="toggle-habit"][data-id="${id}"]`, 120);
await p.w(3500); await p.shot("t28-fin"); log("FIN:", flat(await p.txt("#main")).slice(0, 700));
const fc = await p.page.evaluate(() => [...document.querySelectorAll("[data-action]")].map((x) => x.dataset.action + ":" + x.innerText.replace(/\n/g, " ")).filter((x) => /round|finish/i.test(x))); log(fc);
await p.page.evaluate(() => { const b = document.querySelector('[data-action="round-view"]'); b && b.click(); }); await p.w(500); await p.shot("t28-rv"); log("breakdown:", flat(await p.txt()).slice(0, 700)); if (!(await p.page.evaluate(() => document.getElementById("sheet").hidden))) await p.back();
await p.tap('[data-action="round-setup"]', 500);
for (let i = 0; i < 9; i++) { await p.shot("t28-s" + i); log("step " + i, flat(await p.txt("#main")).slice(0, 260)); const btn = await p.page.$('[data-action="setup-next"]'); if (!btn) break; await p.tap('[data-action="setup-next"]', 400); if (!(await p.page.evaluate(() => document.getElementById("sheet").hidden))) { log("confirm:", flat(await p.txt())); await p.shot("t28-conf"); await p.tap('[data-action="round-go"]', 900); break; } }
await p.w(1000); await p.shot("t28-new"); log("NEW:", flat(await p.txt("#main")).slice(0, 500)); const s = await p.st(); log(s.settings.startDate, s.settings.totalDays, JSON.stringify(s.settings.rounds.map((r) => [r.startDate, r.endDate, r.totalDays])), s.settings.habits.map((h) => h.name + "|" + (h.addedOn || "") + "|" + (h.removedOn || "")));
await p.kill(); log("after kill:", flat(await p.txt("#main")).slice(0, 120)); await p.tap('.tab[data-tab="progress"]', 500); log(flat(await p.txt("#main")).slice(-300)); await p.page.evaluate(() => scrollTo(0, 99999)); await p.w(200); await p.shot("t28-rounds"); await p.tap('.tab[data-tab="stats"]', 500); await p.shot("t28-stats"); 
await p.tap('.tab[data-tab="today"]', 400); await p.shot("t28-today"); log("prev disabled:", await p.page.evaluate(() => { const b = document.querySelector('[data-action="prev-day"]'); return b && b.disabled; }));
log(p.errors.filter((e) => !/Security/.test(e))); await end();
