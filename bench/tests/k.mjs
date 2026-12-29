// Kinds of people: every screen drawn for each, looking for errors, things wider than the screen, and pictures to look at
import { OUT } from "./out.mjs"; import * as L from "../lib.mjs"; const O = OUT + "k-";
const c = L.checkout("work"), s = await L.serve(c.out), b = await L.chromium.launch(), at = Date.parse("2026-12-24T16:40:00-05:00"); let bad = 0, n = 0;
const ok = (t, v, x) => { n++; if (!v) { bad++; console.log("BAD ", t, x === undefined ? "" : JSON.stringify(x)); } };
const day = (d) => d.days["2026-12-24"], seen = { "hundred-days-hard.seenHistory": "1" };
const strip = (d) => Object.values(d.days).forEach((x) => { x.health = null; x.kcalSrc = "manual"; });
const K = {
  web: { web: true, duo: false, edit: (d) => { strip(d); d.settings.rowing = undefined; const t = day(d); t.kcal = t.protein = null; t.habits = {}; } },
  nofood: { edit: (d) => { d.settings.food = false; } },
  notasks: { edit: (d) => { d.settings.habits = []; } },
  noprotein: { edit: (d) => { d.settings.habits = d.settings.habits.filter((h) => h.id !== "protein"); } },
  build: { edit: (d) => { d.settings.calorieAim = "build"; } },
  over: { edit: (d) => { day(d).kcal = 2700; }, more: seen },
  ryan: { edit: (d) => { d.settings.code = "Ryans"; d.settings.workoutsTarget = 1; }, frozen: Date.parse("2026-12-22T12:00:00-05:00"), ai: false },
  over1: { days: 100, edit: (d) => { d.settings.totalDays = 99; } }, new1: { web: true, duo: false, days: 1, edit: (d) => { d.goals.list = []; Object.keys(d.days).forEach((k) => delete d.days[k]); } }, finish: { days: 101 }, last: { days: 100 }, long: { days: 230, edit: (d) => { d.settings.totalDays = 365; } },
  rounds: { edit: (d) => { d.settings.rounds = [{ startDate: "2026-07-01", totalDays: 100, endDate: "2026-10-08", goals: [], split: "ppl" }]; } },
  first: { days: 1, edit: (d) => { d.goals.list = []; Object.keys(d.days).forEach((k) => delete d.days[k]); } },
  kg: { edit: (d) => { d.settings.unit = "kg"; } }, dark: { theme: "dark" }, onyx: { theme: "onyx" },
  big: { zoom: 130 }, huge: { zoom: 150, size: { width: 360, height: 740 } }, small: { size: { width: 360, height: 640 } }, calm: { reduced: true },
};
const only = process.argv[2] && process.argv[2].split(",");
const one = async ([k, x]) => {
  const o = await L.open(b, s.url, { days: 34, frozen: at, runs: true, ai: true, more: seen, ...x }), p = o.page, W = (x.size || { width: 412 }).width;
  if (x.zoom) await o.ctx.addInitScript((z) => addEventListener("DOMContentLoaded", () => { const e = document.createElement("style"); e.textContent = "html{-webkit-text-size-adjust:" + z + "%!important}"; document.head.append(e); dispatchEvent(new Event("resize")); }), x.zoom);
  await p.goto(s.url); await p.waitForTimeout(2600);
  const wide = async (at) => { const w = await p.evaluate(() => { const W = innerWidth; const l = [...document.querySelectorAll("#main *, .nav *, #tray *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > W + 1 && !e.closest("svg, .xglass, .gstrip") && getComputedStyle(e).visibility !== "hidden"; }).slice(0, 2).map((e) => e.className + " " + Math.round(e.getBoundingClientRect().right)); const cut = [...document.querySelectorAll(".sc-row, .tab, .tr-row, .tr-row > b, .bind, .tk2, .hg, .hg-v, .nr-b, .figs, .nr-w, .bo-in em, .bo-r > em, .secs")].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1).slice(0, 3).map((e) => "cut " + e.className + " " + e.innerText.slice(0, 30)); return l.concat(cut); }); ok(k + " " + at + " fits", !w.length, w); };
  try {
    await wide("now"); await p.screenshot({ path: O + k + "-now.png" }); await p.click('.tab[data-tab="today"]'); await p.waitForTimeout(500); await wide("sheet"); ok(k + " the sheet opens", await p.$("#tray-wrap.open")); await p.screenshot({ path: O + k + "-tray.png" }); await p.evaluate(() => window.__appBack()); await p.waitForTimeout(350);
    await p.evaluate(() => document.querySelector(".nr-fold")?.click()); await p.waitForTimeout(250); await wide("done");
    await p.evaluate(() => document.querySelector('.wk7 button:not(:disabled)').click()); await p.waitForTimeout(250); await wide("past");
    await p.click('.tab[data-tab="history"]'); await p.waitForTimeout(500); await wide("history"); await p.screenshot({ path: O + k + "-hist.png" });
    const tall = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight); if (!x.zoom && !(x.size && x.size.height < 700)) ok(k + " history home fits the screen", tall <= 60, tall);
    for (const l of await p.$$eval(".hg, .hund.small", (l) => l.map((e) => e.dataset.k))) { await p.evaluate((l) => document.querySelector('[data-action="hist"][data-k="' + l + '"]').click(), l); await p.waitForTimeout(200); await wide(l); for (const y of await p.$$eval('[data-action="hist-part"]', (l) => l.map((e) => e.dataset.p).slice(1))) { await p.evaluate((y) => document.querySelector('[data-action="hist-part"][data-p="' + y + '"]').click(), y); await p.waitForTimeout(150); await wide(l + " " + y); } await p.evaluate(() => window.__appBack()); await p.waitForTimeout(100); }
    if (await p.$('.tab[data-tab="race"]:not([hidden])')) { await p.click('.tab[data-tab="race"]'); await p.waitForTimeout(500); await wide("race"); await p.screenshot({ path: O + k + "-race.png" }); await p.click('.tab[data-tab="history"]'); await p.waitForTimeout(200); }
    await p.click(".plate"); await p.waitForTimeout(300); await wide("settings"); await p.screenshot({ path: O + k + "-set.png" }); { const h = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight); if (!x.zoom && !(x.size && x.size.height < 700)) ok(k + " settings fits the screen", h <= 0, h); }
    for (const y of await p.$$eval('[data-action="set-page"]', (l) => l.map((e) => e.dataset.p))) { await p.evaluate((y) => document.querySelector('[data-action="set-page"][data-p="' + y + '"]').click(), y); await p.waitForTimeout(200); await wide("settings " + y); if (k !== "notasks" || y !== "tasks") ok(k + " " + y + " has something", (await p.innerText("#main")).length > 20); for (const r of await p.$$eval("#main .st-main", (l) => l.map((e, i) => i))) { await p.evaluate((r) => { const e = document.querySelectorAll("#main .st-main")[r]; if (e) e.click(); }, r); await p.waitForTimeout(60); await wide("settings " + y + " row " + r); } for (let i = 0; i < 3 && !(await p.$(".set-home")); i++) { await p.evaluate(() => window.__appBack()); await p.waitForTimeout(120); } ok(k + " Back from " + y, await p.$(".set-home")); }
  } catch (e) { bad++; console.log("BAD ", k, "stopped:", e.message.split("\n")[0]); }
  ok(k + " no errors", !o.errors.length, o.errors[0]); await o.close();
};
const list = Object.entries(K).filter(([k]) => !only || only.includes(k)), next = async () => { for (let x; (x = list.shift()); ) await one(x); };
await Promise.all([1, 2, 3, 4, 5, 6].map(next)); console.log(n - bad + " of " + n + " fine"); await b.close(); s.close(); c.drop();
