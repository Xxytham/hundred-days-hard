import { boot, at, fmtW, later, X, flat, seed, finishAll, skip } from "./h.mjs";
const log = (...a) => console.log(...a);
const { p, mk, end } = await boot({ days: 360, theme: "dark" });
const full = async (q, n) => { await q.w(500); await q.page.screenshot({ path: `/tmp/claude-0/s/281947574795/scratchpad/hunt/daily/shots/${n}.png`, fullPage: true }); };
log(flat(await p.txt("#main")).slice(0, 500));
await p.tap('.tab[data-tab="stats"]', 900);
const tabs = await p.page.evaluate(() => [...document.querySelectorAll('[data-action="stat-tab"]')].map((x) => x.dataset.k)); log(tabs);
for (const t of tabs) { await p.tap(`[data-action="stat-tab"][data-k="${t}"]`, 900); log("== " + t, flat(await p.txt("#main")).slice(0, 900)); await full(p, "t20-" + t); const w = await p.page.evaluate(() => document.scrollingElement.scrollWidth); if (w > 412) log("WIDE", w); }
for (const t of ["progress", "goals", "rowing"]) { await p.tap(`.tab[data-tab="${t}"]`, 700); log("== " + t, flat(await p.txt("#main")).slice(0, 1200)); await full(p, "t20-" + t); }
log(p.errors); await end();
