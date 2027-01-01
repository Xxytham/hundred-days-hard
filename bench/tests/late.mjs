// Yesterday's row in the morning: when it's there, what it says, that it opens that day, and that it's gone after: node late.mjs
import { env, app, sheet } from "./moves/h.mjs";
const e = await env(); let bad = 0, n = 0; const ok = (t, v, x) => { n++; if (!v) { bad++; console.log("BAD", t, x === undefined ? "" : JSON.stringify(x)); } };
const Y = "2026-12-23", T = "2026-12-24", at = (h) => Date.parse("2026-12-24T" + h + ":00-05:00"), row = async (a) => (await a.txt('.nr[data-r="late"]')).replace(/\s+/g, " ").trim();
const own = (st, d) => Object.keys(st.days[d].habits || {}).filter((k) => !["steps", "sleep", "protein", "workout", "calories"].includes(k));
const miss = (k) => (st) => { const h = st.days[Y].habits || (st.days[Y].habits = {}); Object.keys(h).forEach((i) => (h[i] = true)); (st.settings.habits || []).forEach((x) => (h[x.id] = true)); own(st, Y).slice(0, k).forEach((i) => delete h[i]); };
const run = async (nm, x, f) => { const a = await app(e, { ...x }); try { await f(a); } catch (q) { ok(nm + " ran", false, String(q).slice(0, 200)); } await a.shot("late-" + nm); ok(nm + " errors", !a.errors.length, a.errors[0]); await a.close(); };
await Promise.all([
  run("one", { frozen: at("08:10"), zoom: 130, edit: miss(1) }, async (a) => { const t = await row(a); ok("one left", t === "Yesterday 1 task left", t); ok("fits", !(await a.wide()).length, await a.wide()); await a.shot("late-one0"); await a.p.click('.nr[data-r="late"]'); await a.p.waitForTimeout(700); ok("opens that day", /23/.test(await a.txt("#day-sheet .sh-date")), await a.txt("#day-sheet .sh-date")); await a.p.click('.wk7 [data-date="' + T + '"]'); await a.p.waitForTimeout(700); ok("looked at once: gone", (await row(a)) === ""); }),
  run("two", { frozen: at("09:30"), zoom: 150, size: { width: 360, height: 780 }, edit: miss(2) }, async (a) => { const t = await row(a); ok("two left", t === "Yesterday 2 tasks left", t); ok("fits a small phone", !(await a.wide()).length, await a.wide()); await a.shot("late-two0"); await a.p.reload(); await a.p.waitForTimeout(1500); ok("still there, not looked at", (await row(a)) !== ""); await a.p.click('.wk7 [data-date="' + Y + '"]'); await a.p.waitForTimeout(600); await a.p.click('.wk7 [data-date="' + T + '"]'); await a.p.waitForTimeout(600); ok("looked at from the week too: gone", (await row(a)) === ""); }),
  run("full", { frozen: at("08:10"), edit: miss(0) }, async (a) => ok("crossed off: nothing", (await row(a)) === "", await row(a))),
  run("evening", { frozen: at("15:10"), edit: miss(1) }, async (a) => ok("not in the afternoon", (await row(a)) === "", await row(a))),
  run("unused", { frozen: at("08:10"), edit: (st) => { st.days[Y] = { habits: {} }; } }, async (a) => ok("nobody was there: nothing", (await row(a)) === "", await row(a))),
  run("first", { frozen: at("08:10"), edit: (st) => { miss(1)(st); st.settings.startDate = T; } }, async (a) => ok("day 1: nothing", (await row(a)) === "", await row(a))),
]);
await sheet(e, ["late-one0", "late-one", "late-two0", "late-two"], "late", 300); console.log(n - bad + " of " + n + " fine"); await e.end(); process.exit(bad ? 1 : 0);
