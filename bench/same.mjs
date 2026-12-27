#!/usr/bin/env node
// "Nothing changed" check for speed work. Walks two versions of the app through the same taps, with the clock stopped
// and the dice loaded, and compares everything: the HTML of every screen, every call to Android (widget, backup, coach
// prompts), and what's left in storage. Any difference fails.
//   node bench/same.mjs --base=<git ref> [--only=long,short,...]
import { chromium, checkout, serve, open } from "./lib.mjs";
const arg = (k, d) => { const x = process.argv.find((a) => a.startsWith("--" + k + "=")); return x ? x.slice(k.length + 3) : d; };
const at = (s) => Date.parse(s + "-05:00");
const RUNS = {
  long: { days: 400, frozen: at("2026-11-18T20:10:00"), ai: true },
  short: { days: 100, frozen: at("2026-12-05T08:30:00"), ai: true },
  install: { days: 1, fresh: true, duo: false, frozen: at("2026-12-05T09:10:00"), reduced: true },
  first: { days: 3, frozen: at("2026-12-05T12:30:00") },
  onyx: { days: 140, frozen: at("2026-03-08T22:40:00"), ai: true, theme: "onyx", reduced: true }, // the night the clocks change
};
const only = arg("only", Object.keys(RUNS).join(",")).split(","), refs = [arg("base", "HEAD"), "work"];

// One walk through the app. Returns [what was done, what the app looked like after] for each step.
async function walk(browser, url, opt) {
  const p = await open(browser, url, opt), out = [], wait = (ms) => p.page.waitForTimeout(ms);
  await p.page.goto(url, { waitUntil: "load" });
  if (opt.fresh) { // through setup with everything as it comes, then the four tabs, empty
    await wait(400); const see = async (n) => { out.push([n, { main: await p.page.evaluate(() => document.getElementById("main").innerHTML) }]); }; await see("welcome");
    for (let i = 0; i < 8 && (await p.page.$('[data-action="setup-next"]')); i++) { await p.page.evaluate(() => { const k = [...document.querySelectorAll("#main button")], c = (re) => { const x = k.find((y) => re.test(y.innerText.trim())); if (x) x.click(); }; c(/^I know my numbers/); }); await p.page.evaluate(() => { const x = [...document.querySelectorAll("#main button")].find((y) => /^Lose fat/.test(y.innerText.trim())); if (x) x.click(); }); await wait(40); await see("setup " + i); await p.page.evaluate(() => document.querySelector('[data-action="setup-next"]').click()); await wait(120); }
    for (const t of ["history", "today"]) { await p.page.evaluate((t) => document.querySelector('.tab[data-tab="' + t + '"]').click(), t); await wait(80); await see("empty " + t); }
    const store = await p.page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) o[localStorage.key(i)] = localStorage.getItem(localStorage.key(i)); return o; }); if (!JSON.parse(store["hundred-days-hard.v1"] || "{}").settings) p.errors.push("setup never finished"); await p.close(); return { out, calls: [], store, errors: p.errors };
  } await p.page.evaluate(() => { window.__b.log = true; }); await p.page.waitForFunction(() => document.querySelectorAll("#score .sc-row > span").length > 1, null, { timeout: 12000 }); await wait(300); // the board is in
  const look = async (name) => {
    if (await p.page.evaluate(() => !document.getElementById("sheet").hidden)) await wait(90); // the page under a sheet may be drawn a moment later
    await p.page.waitForFunction(() => !document.querySelector(".coach-card.busy"), null, { timeout: 4000, polling: 30 }).catch(() => {}); // the coach has finished writing
    out.push([name, await p.page.evaluate(() => {
      const tidy = (h) => h.replace(/ style="[^"]*"/g, (s) => (/--p|opacity|transform/.test(s) ? "" : s)).replace(/<span style="opacity[^>]*>|<\/span>/g, "").replace(/(class="num tnt-n"[^>]*>)[\d,.]+/g, "$1").replace(/check meter full/g, "check meter").replace(/(class="tot-num[^>]*>)[\d,.]+/g, "$1").replace(/ (enter|bump|fast|hour|pop)(?=[ "])/g, ""); // caught mid-animation
      const o = { main: tidy(document.getElementById("main").innerHTML), body: document.body.className.replace(/\s*kb\b/, ""), score: tidy((document.getElementById("score") || { innerHTML: "" }).innerHTML), plate: document.getElementById("plate").innerHTML, sheet: document.getElementById("sheet").hidden ? "" : tidy(document.getElementById("sheet").innerHTML), toast: [...document.querySelectorAll(".toast")].map((x) => x.textContent).join("|") };
      return o;
    })]);
  };
  const tap = async (sel, ms = 60) => { const ok = await p.page.evaluate((s) => { const el = document.querySelector(s); if (el) el.click(); return !!el; }, sel); await wait(ms); await look((ok ? "" : "(not there) ") + sel); return ok; };
  const each = async (sel, ms, last) => { const n = await p.page.evaluate((s) => document.querySelectorAll(s).length, sel); for (let i = 0; i < n; i++) { await p.page.evaluate(([s, i]) => { const el = document.querySelectorAll(s)[i]; if (el) el.click(); }, [sel, i]); await wait(last && i === n - 1 ? last : ms || 40); await look(sel + " #" + i); } };
  const tab = (t) => tap(`.tab[data-tab="${t}"]`, 120), health = async (b) => { await p.page.evaluate(async (b) => { window.__healthResult({ ok: true, days: await window.__health("0000", "9999", b) }); }, b); await wait(1200); await look("health " + b); };
  await look("open");
  const line = async (k) => { await p.page.evaluate(() => { const b = document.querySelector(".hp-back"); if (b) b.click(); }); await tap(`[data-action="hist"][data-k="${k}"]`, 120); }, day = async (n) => { await tab("history"); await line("days"); await p.page.evaluate((n) => { const l = [...document.querySelectorAll('.grid100 [data-action="open-day"]')]; l[Math.max(0, l.length - 1 - n)].click(); }, n); await wait(60); await look("day -" + n); };
  await each('.wk7 [data-action="open-day"]:not(:disabled)', 20); for (let i = 1; i < 9; i++) await day(i);
  await tab("today"); await tap('[data-action="now-done"]'); await tap('[data-action="now-done"]');
  await tab("history"); for (const k of ["body", "heart", "sleep", "food", "energy"]) { await line(k); await tap('[data-action="stat-more"]'); await each('.body-tile, .cells2 .hg', 30); }
  await line("strength"); await tap('[data-p="pull"]'); await each('[data-action="str-sel"]', 20); await tap('[data-p="cmp"]'); await each('[data-action="cmp-sel"]', 20);
  await line("energy"); await tap('[data-p="fuel"]');
  await line("rounds"); await each('[data-action="round-view"]'); await tap('[data-action="close-sheet"]', 500);
  await line("goals"); await each('[data-action="open-goal"]'); await wait(350); await tap('[data-action="goal-tick"]', 500);
  await line("rowing"); await each('[data-action="row-view"]'); await tap('[data-p="rows"]'); await tap('[data-p="cmp"]');
  await tab("race"); await each('[data-action="rc-day"]:not(:disabled)');
  await p.page.evaluate(() => { const b = document.getElementById("plate"); if (b) b.click(); }); await wait(60); await look("settings"); await each('[data-action="st-open"]', 25);
  await tab("today"); await health(0); await health(1); await health("all");
  await each('.nr-list [data-action="toggle-habit"]', 120, 3500); // the day may cross itself off
  // A workout, start to breakdown, then changed afterwards, plus an older one reopened
  await tap((await p.page.$("#fab")) ? "#fab" : '.tab[data-tab="today"]', 300); await tap((await p.page.$("#fab")) ? '#fab-menu [data-type="legs"]' : '#tray [data-type="legs"]', 100);
  for (let i = 0; i < 6 && !(await p.page.$('[data-action="plan-start"]')); i++) await tap('[data-action="plan-next"]');
  await tap('[data-action="plan-start"]', 300);
  for (let i = 0; i < 12; i++) {
    const at = '.wl5-row:not(.done) [data-action="wl-cell"][data-f="r"]';
    if (!(await p.page.$(at))) await tap('.wl5-foot [data-action="focus-ex"], [data-action="focus-ex"]', 380);
    if (!(await p.page.$(at))) break;
    await tap(at); await tap(`.wl5-pad [data-action="np-key"][data-k="${(i % 8) + 1}"]`, 20); await tap('.wl5-pad [data-action="np-key"][data-k="2"]', 20); if (i % 3 === 0) await tap('.wl5-pad [data-action="ex-step"][data-d="1"]', 20); await tap('[data-action="wl-log"]', 380);
  }
  await tap('[data-action="wl-add-open"]'); await p.page.evaluate(() => { const i = document.getElementById("wl5-add-in"); if (i) { i.value = "pull"; i.dispatchEvent(new Event("input", { bubbles: true })); } }); await wait(50); await look("search"); await tap('[data-action="wl-add-pick"]', 400);
  // Finish is held since v1.11, in the menu before
  if (await p.page.$(".wl-key.hold")) { await p.page.evaluate(() => document.querySelector(".wl-key.hold").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))); await wait(6700); }
  else { await tap('[data-action="wl-menu"]'); await tap('[data-action="wl-finish"]', 300); await tap('.wl5-ask [data-action="wl-finish"], [data-action="w-save"]', 6000); } await tap('[data-action="close-sheet"]', 2500);
  await tap('[data-action="now-done"]'); await tap('[data-action="open-workout"]', 200); await tap('[data-action="set-tick"]', 200); await tap('[data-action="close-sheet"]', 600);
  for (let i = 1; i < 5; i++) { await day(i); if (await p.page.$('[data-action="open-workout"]')) break; } await tap('[data-action="open-workout"]', 200); await tap('[data-action="close-sheet"]', 500); await tap('[data-action="open-breakdown"]', 400); await tap('[data-action="close-sheet"]', 500);
  await tab("today"); await tap('[data-action="np-food"][data-k="weight"]'); for (const k of ["1", "9", "9"]) await tap(`#numpad [data-k="${k}"]`, 20); await tap('#numpad [data-k="hide"], #numpad [data-k="next"]', 200);
  await tab("history"); await line("strength"); await tap('[data-action="lb-open"]', 500); await tap('[data-action="lb-how"]', 200); await p.page.evaluate(() => window.__appBack()); await wait(300); await p.page.evaluate(() => window.__appBack()); await wait(300);
  await p.page.evaluate(() => window.__onResume()); await wait(2500); await look("resume");
  // Kill it without warning and open it again: everything must still be there
  const calls = await p.page.evaluate(() => window.__b.calls);
  await p.page.reload({ waitUntil: "load" }); await p.page.evaluate(() => { window.__b.log = true; }); await wait(1500); await look("opened again"); await tab("history"); await line("strength"); await line("food");
  // One more tap, then leave the app: the backup file and the widget must have it
  await tab("today"); await tap('[data-action="now-done"]'); await tap('[data-action="toggle-habit"][data-id="read"]', 1800);
  await p.page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); document.dispatchEvent(new Event("visibilitychange")); }); await wait(300);
  calls.push(...(await p.page.evaluate(() => window.__b.calls)));
  const store = await p.page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k !== "__seeded") o[k] = localStorage.getItem(k); } return o; });
  await p.close(); return { out, calls, store, errors: p.errors };
}
const cut = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return "\n      was  …" + a.slice(Math.max(0, i - 60), i + 140).replace(/\n/g, " ") + "\n      now  …" + b.slice(Math.max(0, i - 60), i + 140).replace(/\n/g, " "); };
const apps = await Promise.all(refs.map(async (r) => { const c = checkout(r); return { ...c, ...(await serve(c.out)) }; })), browser = await chromium.launch();
let bad = 0, n = 0;
await Promise.all(only.map(async (name) => {
  const [a, b] = await Promise.all(apps.map((x) => walk(browser, x.url, RUNS[name]))), say = (t) => { if (bad++ < 12) console.log("DIFFERENT  " + name + ": " + t); };
  if (a.errors.length) console.log(name + ": the old version has page errors", a.errors.slice(0, 2)); if (b.errors.length) say("page errors " + b.errors.slice(0, 3));
  const missing = a.out.filter(([t]) => t.startsWith("(not there)")).length; console.log(name + ": " + a.out.length + " screens" + (missing ? ", " + missing + " taps with nothing to tap: " + [...new Set(a.out.filter(([t]) => t.startsWith("(not there)")).map(([t]) => t.slice(12)))].join("; ") : ""));
  if (a.out.length !== b.out.length) say("a different number of steps, " + a.out.length + " and " + b.out.length);
  a.out.forEach(([t, x], i) => { const y = (b.out[i] || [])[1] || {}; Object.keys(x).forEach((k) => { n++; if (x[k] !== y[k]) say("step " + i + ", " + t + ", " + k + cut(x[k], y[k] || "")); }); });
  // What's stored, read the way the app reads it: the saved copy plus any newer changes kept beside it
  const read = (s) => { const v = JSON.parse(s["hundred-days-hard.v1"]), j = JSON.parse(s["hundred-days-hard.v1.new"] || "null"); if (j) { if (j.settings) v.settings = j.settings; if (j.goals) v.goals = j.goals; Object.assign(v.days, j.days || {}); } return v; };
  const flat = (v) => JSON.stringify({ s: v.settings, g: v.goals, d: Object.keys(v.days).sort().map((k) => [k, v.days[k]]) }), x = flat(read(a.store)), y = flat(read(b.store)); n++;
  if (x !== y) say("saved data" + cut(x, y));
  // What Android was told. The last widget and backup must match; the coach's questions must match one by one
  for (const k of ["widgetUpdate", "saveBackup", "boardFacts"]) { const l = (c) => (c.filter((z) => z.startsWith(k + " ")).pop() || "").replace(/"exportedAt":"[^"]*"/, ""); n++; if (l(a.calls) !== l(b.calls)) say("last " + k + cut(l(a.calls), l(b.calls))); }
  const ask = (c) => c.filter((z) => z.startsWith("aiGenerate ")).join("\n"); n++; if (ask(a.calls) !== ask(b.calls)) say("coach questions" + cut(ask(a.calls), ask(b.calls)));
}));
await browser.close(); apps.forEach((x) => { x.close(); x.drop(); });
console.log(bad ? bad + " differences" : "The same: " + n + " comparisons"); process.exit(bad ? 1 : 0);
