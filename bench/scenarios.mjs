// What a person does in the app, step by step. Every version is driven the same way, by tapping what's on screen.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const metrics = async (cdp) => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));

// One step: run fn in the page, then wait for the work it leaves behind (saving, backup, widget).
//   tap  = ms from the tap until the new screen is ready to paint (script + style + layout)
//   cpu  = ms of main-thread work in all, the leftovers included
//   kb   = what got written: phone storage plus what's handed to Android (backup file, widget)
export async function step(p, fn, arg, wait = 0) {
  const before = await metrics(p.cdp), w0 = await p.page.evaluate(() => window.__b.bytes + window.__b.bridge);
  const tap = await p.page.evaluate(([src, a]) => { const f = (0, eval)("(" + src + ")"); const t = performance.now(); f(a); document.body.offsetHeight; return performance.now() - t; }, [String(fn), arg]);
  await p.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  if (wait) await sleep(wait);
  const after = await metrics(p.cdp), w1 = await p.page.evaluate(() => window.__b.bytes + window.__b.bridge);
  return { tap, cpu: (after.TaskDuration - before.TaskDuration) * 1000, kb: (w1 - w0) / 1024 };
}
export const click = (sel) => { const el = document.querySelector(sel); if (!el) throw new Error("nothing at " + sel); el.click(); };
// The places, in this layout and the one before v1.9-beta.10 (Stats, Progress, Goals and Rowing had tabs of their own)
const tab = (t) => ({ history: '.tab[data-tab="history"], .tab[data-tab="stats"]', strength: '.hg[data-k="strength"], .hl-row[data-k="strength"], .tab[data-tab="progress"]', goals: '.hg[data-k="goals"], .hl-row[data-k="goals"], .tab[data-tab="goals"]', rowing: '.hg[data-k="rowing"], .hl-row[data-k="rowing"], .tab[data-tab="rowing"]' }[t] || `.tab[data-tab="${t}"]`);
const otherDay = (i) => { const old = document.querySelector('[data-action="' + (i % 2 ? "next" : "prev") + '-day"]'); if (old) { old.click(); return; } const l = [...document.querySelectorAll(".wk7 button:not(:disabled):not(.on)")]; if (l.length) l[l.length - 1].click(); else { const e = document.querySelector(".wk7"), go = (t, x) => e.dispatchEvent(new TouchEvent(t, { bubbles: true, touches: t === "touchend" ? [] : [new Touch({ identifier: 1, target: e, clientX: x, clientY: 5 })], changedTouches: [new Touch({ identifier: 1, target: e, clientX: x, clientY: 5 })] })); go("touchstart", 50); go("touchend", 200); } };
// History's first page: since v1.13 its tab brings back the page you left, and a second tap goes to the first
const first = () => { const t = document.querySelector('.tab[data-tab="history"]'); if (t && !document.querySelector(".hg[data-k], .hl-row")) t.click(); };
const median = (l) => l.slice().sort((a, b) => a - b)[l.length >> 1];
const mid = (l) => Object.fromEntries(Object.keys(l[0]).map((k) => [k, median(l.map((x) => x[k]))]));

export async function load(p, url) { // a cold open: tap the icon until Today is drawn
  await p.cdp.send("Performance.enable", { timeDomain: "timeTicks" });
  await p.page.goto(url, { waitUntil: "load" });
  const m = await metrics(p.cdp);
  const t = await p.page.evaluate(() => new Promise((ok) => { const go = () => { const f = performance.getEntriesByName("first-contentful-paint")[0]; if (f) ok({ fcp: f.startTime, dom: performance.getEntriesByType("navigation")[0].domContentLoadedEventEnd }); else requestAnimationFrame(go); }; go(); }));
  return { tap: Math.max(t.fcp, t.dom), script: m.ScriptDuration * 1000, layout: (m.LayoutDuration + m.RecalcStyleDuration) * 1000 };
}

// The rest in groups, so they can be run one by one (bench.mjs --only=...). Each starts from a fresh open.
export const GROUPS = {
  async tabs(p, R, many, reps) {
    for (const t of ["history", "strength", "goals", "rowing", "today"]) await many("Open " + t[0].toUpperCase() + t.slice(1), async () => { await p.page.evaluate(click, tab(t === "today" ? "history" : "today")); await sleep(250); if (!/today|history/.test(t)) { await p.page.evaluate(click, tab("history")); await p.page.evaluate(first); await sleep(250); } return step(p, click, tab(t), 250); });
    await p.page.evaluate(click, tab("today"));
    await many("Open Settings", async () => { const r = await step(p, click, ".gear", 250); await p.page.evaluate(click, tab("today")); await sleep(200); return r; });
    await many("Open the training sheet", async () => { const r = await step(p, click, '.tab[data-tab="today"]', 400); await p.page.evaluate(click, '.tab[data-tab="today"]'); await sleep(400); return r; });
    await many("Another day", (i) => step(p, otherDay, i, 250), reps + 1);
  },
  async taps(p, R, many) {
    await many("Tick a task", async () => { await p.page.evaluate(() => { const f = document.querySelector('.nr-fold[aria-expanded="false"]'); if (f && !document.querySelector('[data-action="toggle-habit"][data-id="water"]')) f.click(); }); return step(p, click, '[data-action="toggle-habit"][data-id="water"]', 2000); });
  },
  // Health Connect: nothing new, today changed, every day changed; and coming back to the app
  async health(p, R, many) {
    const sync = () => step(p, () => window.__healthResult({ ok: true, days: window.__days }), null, 2000);
    const give = (b) => p.page.evaluate(async (b) => { const d = new Date(), iso = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); window.__days = await window.__health("0000", iso, b); }, b);
    await give(0); await sync();
    await many("Health sync, nothing new", sync, 3);
    await many("Health sync, today changed", async (i) => { await give(i + 1); return sync(); }, 3);
    await give(0); await sync();
    await many("Health sync, every day new", async (i) => { await give(i % 2 ? 0 : "all"); return sync(); }, 3);
    await many("Come back to the app", () => step(p, () => window.__onResume(), null, 2000), 3);
  },
  async workout(p, R, many) {
    await p.page.evaluate(click, (await p.page.$("#fab")) ? "#fab" : tab("today")); await sleep(300);
    R["Plan a workout"] = await step(p, click, '[data-action="start-workout"]', 400);
    for (let i = 0; i < 9 && !(await p.page.$('[data-action="plan-start"]')); i++) await p.page.evaluate(click, '[data-action="plan-next"]');
    R["Start the workout"] = await step(p, click, '[data-action="plan-start"]', 2000);
    const cell = () => { const at = '.wl5-row:not(.done) [data-action="wl-cell"][data-f="r"]'; if (!document.querySelector(at)) (document.querySelector('.wl5-foot [data-action="focus-ex"], [data-action="focus-ex"]')).click(); document.querySelector(at).click(); };
    await many("Log a set", async () => { await p.page.evaluate(cell); await sleep(300); return step(p, click, '[data-action="wl-log"]', 2000); });
    await p.page.evaluate(cell); await sleep(300);
    await many("Type a number", (i) => step(p, click, '.wl5-pad [data-action="np-key"][data-k="' + (i + 1) + '"]', 200));
    await many("Tap plus on the weight", () => step(p, click, '.wl5-pad [data-action="ex-step"][data-d="1"]', 200));
  },
  async scroll(p, R) {
    await sleep(12000); // what opening leaves for later (the whole copy at 3 s, the head to head at 5 s, the backup at 10 s) isn't scrolling
    for (const t of ["today", "history", "strength"]) { // a fling down the page and back
      if (t === "strength") await p.page.evaluate(first); await p.page.evaluate(click, tab(t)); await sleep(700);
      const a = await metrics(p.cdp);
      for (const d of [-1, 1]) await p.cdp.send("Input.synthesizeScrollGesture", { x: 200, y: 450, yDistance: d * 2400, speed: 3000, gestureSourceType: "touch" });
      const b = await metrics(p.cdp); R["Scroll " + t] = { cpu: (b.TaskDuration - a.TaskDuration) * 1000 };
    }
    await p.page.evaluate(click, tab("today")); await sleep(300);
    await p.cdp.send("HeapProfiler.enable"); await p.cdp.send("HeapProfiler.collectGarbage");
    const m = await metrics(p.cdp); R["Memory in use"] = { mb: m.JSHeapUsedSize / 1048576 };
  },
};
export async function run(p, only, reps = 5) {
  const R = {}, many = async (name, f, n = reps) => { const l = []; for (let i = 0; i < n; i++) l.push(await f(i)); R[name] = mid(l); };
  await sleep(1800); // the open's own leftovers
  await GROUPS[only](p, R, many, reps);
  return R;
}
