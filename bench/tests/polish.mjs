// What was put right in v1.22 and mustn't come back, watched frame by frame: nothing jumps, blinks or gives a moment away, a
// tap hits what was under the finger, and what moves is over soon and still under reduced motion.  node polish.mjs [names]
import { OUT } from "./out.mjs"; import * as L from "../lib.mjs"; const O = OUT + "polish-";
const c = L.checkout("work"), s = await L.serve(c.out), b = await L.chromium.launch(), at = Date.parse("2026-12-24T16:40:00-05:00"), only = process.argv[2] && process.argv[2].split(","); let bad = 0, n = 0;
const ok = (t, v, x) => { n++; if (!v) { bad++; console.log("BAD ", t, x === undefined ? "" : JSON.stringify(x)); } };
const run = async (name, x, f) => {
  if (only && !only.includes(name)) return;
  const o = await L.open(b, s.url, { days: 34, frozen: at, runs: true, ai: true, theme: "onyx", ...x, more: { "hundred-days-hard.seenHistory": "1", "hundred-days-hard.seenTray": "1", ...(x.more || {}) } }), p = o.page; p.setDefaultTimeout(5000);
  if (x.init) await o.ctx.addInitScript(x.init, x.arg);
  await p.goto(s.url); await p.waitForTimeout(x.settle ?? 2400);
  const q = { p, o, w: (ms) => p.waitForTimeout(ms), ev: (f, a) => p.evaluate(f, a), has: async (sel) => !!(await p.$(sel)), txt: (sel) => p.$eval(sel, (e) => e.innerText.replace(/\s+/g, " ").trim()).catch(() => null), ls: (k) => p.evaluate((k) => localStorage.getItem("hundred-days-hard." + k), k),
    click: async (sel, ms = 300) => { const r = await p.evaluate((sel) => { const e = document.querySelector(sel); if (e) e.click(); return !!e; }, sel); await p.waitForTimeout(ms); return r; }, shot: (k) => p.screenshot({ path: O + name + (k ? "-" + k : "") + ".png" }),
    back: async (ms = 300) => { await p.evaluate(() => window.__appBack()); await p.waitForTimeout(ms); },
    // What `see` returns, once a frame from before `act` until ms after it
    frames: async (see, act, ms, arg) => { await p.evaluate(([see, arg]) => { const f = eval("(" + see + ")"), l = (window.__fr = []), t0 = performance.now(); window.__frOn = true; const t = () => { if (!window.__frOn) return; l.push([Math.round(performance.now() - t0), f(arg)]); requestAnimationFrame(t); }; requestAnimationFrame(t); }, [String(see), arg]); await act(); await p.waitForTimeout(ms); return p.evaluate(() => { window.__frOn = false; return window.__fr; }); },
    down: async (x, y) => o.cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }), up: async () => o.cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }),
    mid: (sel) => p.$eval(sel, (e) => { const r = e.getBoundingClientRect(); return [r.left + Math.min(150, r.width / 2), r.top + r.height / 2]; }),
    log: async () => { await q.click('.tab[data-tab="today"]', 400); await q.click('#tray [data-action="start-workout"]', 700); for (let i = 0; i < 9 && !(await q.has('[data-action="plan-start"]')); i++) await q.click('[data-action="plan-next"]', 200); await q.click('[data-action="plan-start"]', 900); },
    pad: async (t) => { for (const k of t) await q.click('#numpad [data-action="np-key"][data-k="' + k + '"]', 60); } };
  try { await f(q); } catch (e) { bad++; console.log("BAD ", name, "stopped:", e.message.split("\n")[0]); await q.shot("stop"); } ok(name + ": no errors", !o.errors.length, o.errors[0]); await o.close();
};
const NOTE = "Yesterday's bench felt heavy because you slept five hours, and tonight is the easy fix. Push day hasn't happened yet, and the last one went well, so there's something to build on this evening, and a walk after dinner brings the steps home too.";
const slowly = (t) => { const B = window.AndroidBridge; if (B) B.aiGenerate = () => { const w = t.split(" "); let i = 0; const go = () => { i += 3; if (i < w.length) { window.__aiChunk(w.slice(0, i).join(" ")); setTimeout(go, 70); } else window.__aiResult({ ok: true, text: t }); }; setTimeout(go, window.__late || 900); }; };
const atOnce = (t) => { const B = window.AndroidBridge; if (B) B.aiGenerate = () => { window.__land = () => window.__aiResult({ ok: true, text: t }); }; };
const LAST = (d) => { d.settings.habits = d.settings.habits.filter((h) => !["workout", "protein", "steps"].includes(h.id)); }; // only water left to tick
const waterY = () => { const e = document.querySelector('.nr [data-id="water"]'); return e ? e.getBoundingClientRect().top : null; }, jumps = (l) => l.slice(1).map((x, i) => Math.abs(x[1] - l[i][1])).reduce((a, v) => Math.max(a, v), 0);
const J = [
  // The finish sequence ends without the page behind it showing through, by itself or by a tap, and so does the second look
  () => run("breakdown", {}, async (q) => {
    await q.log(); for (let i = 0; i < 3; i++) await q.click('#sheet .wl5-row:not(.done) [data-action="set-tick"]', 250); await q.w(300);
    const see = () => { const e = document.getElementById("sheet"); return e.hidden ? 1 : +getComputedStyle(e).opacity; }, r = await q.mid(".wl-key.hold");
    const l = await q.frames(see, async () => { await q.p.mouse.move(r[0], r[1]); await q.p.mouse.down(); await q.w(850); await q.p.mouse.up(); await q.w(1200); await q.p.mouse.click(200, 300); }, 1500);
    ok("the breakdown never lets Now through", Math.min(...l.map((x) => x[1])) > 0.99, l.filter((x) => x[1] < 1).slice(0, 3)); ok("it's up", (await q.txt("#sheet .ws-head h2")) === "Push day done"); ok("counted from Monday", / 4th this week$/.test(await q.txt(".bd-cheer")), await q.txt(".bd-cheer"));
    await q.click('[data-action="close-sheet"]', 400); ok("closed for good", !(await q.ev(() => document.getElementById("sheet").classList.contains("bd-intro"))));
  }),
  // The coach's note: the list keeps its place while it's written, and glides if the note came out longer
  () => run("room", { settle: 20, more: { "hundred-days-hard.ai": "1", "hundred-days-hard.coachRoom": "412|108" }, init: slowly, arg: NOTE }, async (q) => { const l = await q.frames(waterY, async () => {}, 4500), y = l.map((x) => x[1]).filter((v) => v != null); ok("the note's there", /walk after dinner/.test(await q.txt("#coach-body"))); ok("the list doesn't move for it", Math.max(...y) - Math.min(...y) < 12, [Math.min(...y), Math.max(...y)]); await q.shot(""); ok("its height is kept for the next one", /^412\|1\d\d$/.test(await q.ls("coachRoom")), await q.ls("coachRoom")); }),
  () => run("longer", { settle: 20, more: { "hundred-days-hard.ai": "1", "hundred-days-hard.coachRoom": "412|54" }, init: slowly, arg: NOTE }, async (q) => { const l = (await q.frames(waterY, async () => {}, 4500)).filter((x) => x[1] != null); ok("it glides, line by line", jumps(l) < 22 && l[l.length - 1][1] - l[0][1] > 40, [jumps(l), l[l.length - 1][1] - l[0][1]]); }),
  () => run("reading", { settle: 20, more: { "hundred-days-hard.ai": "1" }, size: { width: 412, height: 480 }, init: slowly, arg: NOTE }, async (q) => { await q.w(300); await q.ev(() => window.scrollTo(0, 9999)); const l = (await q.frames(waterY, async () => {}, 4500)).filter((x) => x[1] != null); ok("further down nothing moves", jumps(l) < 2, jumps(l)); }),
  // The finger comes down on one row, the note lands and pushes the rows down, the finger goes up over another
  () => run("finger", { init: atOnce, arg: NOTE }, async (q) => {
    const on = () => q.ev(() => [...document.querySelectorAll('.nr [data-action="toggle-habit"][aria-pressed="true"]')].map((e) => e.dataset.id).join()), was = await on(), m = await q.mid('.nr [data-id="water"]');
    await q.down(...m); await q.w(40); await q.ev(() => window.__land()); await q.w(700); const now = await q.mid('.nr [data-id="water"]'); await q.up(); await q.w(400);
    ok("the row did move", now[1] - m[1] > 40, [m[1], now[1]]); ok("the row that was pressed is ticked, no other", (await on()) === [was, "water"].filter(Boolean).join() || (await on()) === "water", [was, await on()]); ok("nothing opened", !(await q.has("#tray-wrap.open")) && (await q.ev(() => document.getElementById("numpad").hidden)));
    const k = await q.mid('.nr [data-id="read"], .nr:last-child [data-action]'); await q.down(...k); await q.w(50); await q.up(); await q.w(200); ok("an ordinary tap still works", (await on()).split(",").length === (was ? was.split(",").length : 0) + 2 || !(await q.has('.nr [data-id="read"]')), await on());
  }),
  // The weigh-in answers in its own place, then leaves
  () => run("weigh", {}, async (q) => {
    await q.click("#weight-box", 350); await q.pad(["2", "0", "9", "."]); await q.pad("4"); await q.ev(() => document.querySelector('#numpad [data-k="next"]').click()); await q.w(500);
    ok("still first", (await q.p.$eval(".nr-list > .nr", (e) => e.dataset.r)) === "weight"); ok("it says how you did", /^Weight −1\.3 since day 33 209\.4 lb$/.test(await q.txt("#weight-box")), await q.txt("#weight-box")); ok("the way you want: green", await q.has("#weight-box .good")); ok("no toast over the list", !(await q.ev(() => { const t = document.getElementById("toast"); return t && !t.hidden && t.classList.contains("show"); }))); await q.shot("");
    await q.w(1700); ok("then it leaves", !(await q.has('.nr-list:not(.nr-done) .nr[data-r="weight"]'))); await q.click(".nr-fold", 300); ok("and waits under Done", await q.has('.nr-done .nr[data-r="weight"]') && !(await q.has("#weight-box.fresh")));
  }),
  () => run("weigh up", {}, async (q) => { await q.click("#weight-box", 350); await q.pad(["2", "1", "3"]); await q.ev(() => document.querySelector('#numpad [data-k="next"]').click()); await q.w(300); ok("the other way: ink", !(await q.has("#weight-box .good")) && /\+2\.3 since/.test(await q.txt("#weight-box")), await q.txt("#weight-box")); }),
  // After an exercise's last set its name never runs through the group boxes
  () => run("last set", {}, async (q) => {
    await q.log(); await q.click('.wl5-row:not(.done) [data-action="wl-cell"][data-f="r"]', 350); await q.click(".wl5-key.log", 300); await q.click(".wl5-key.log", 400); await q.click(".wl5-row.sel [data-f=r]", 200);
    const l = await q.frames(() => { const g = document.querySelector(".wl5-groups"), t = document.querySelector(".wl5-eh"); return g && t ? [+getComputedStyle(g).opacity, g.getBoundingClientRect().bottom - t.getBoundingClientRect().top] : null; }, () => q.click(".wl5-key.log", 0), 600), over = l.filter((x) => x[1] && x[1][0] > 0.1 && x[1][1] > 4);
    ok("the name is never over the boxes", !over.length, over.slice(0, 3)); ok("they're all there after", l[l.length - 1][1][0] === 1); ok("next one's whole name", (await q.txt(".wl-btns .wl-key.ink")) === "Incline dumbbell press", await q.txt(".wl-btns .wl-key.ink")); ok("and it fits", await q.p.$eval(".wl-kt", (e) => e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1)); await q.shot("");
  }),
  // The last day: what the round came to waits for the stroke
  () => run("last day", { days: 100, edit: LAST }, async (q) => {
    const l = await q.frames(() => [!!document.querySelector(".finish"), !!document.querySelector("#day-sheet.done")], () => q.click('.nr [data-id="water"]', 0), 4200), stroke = l.find((x) => x[1][1]), fin = l.find((x) => x[1][0]);
    ok("crossed off first", stroke && fin && fin[0] - stroke[0] > 400, [stroke, fin]); ok("then the round", /^100 days\. Done\.$/.test(await q.txt("#h-fin"))); await q.shot("");
  }),
  () => run("last day, still", { days: 100, edit: LAST, reduced: true }, async (q) => { await q.click('.nr [data-id="water"]', 1500); ok("reduced motion: it's there too", (await q.has("#day-sheet.done")) && (await q.has(".finish"))); }),
  // The room the sounds ring in is worked out ahead, so the marker never waits for it
  () => run("sounds", { settle: 100, init: () => { const A = window.AudioContext; window.__ac = []; if (A) window.AudioContext = class extends A { constructor(...a) { super(...a); window.__ac.push(performance.now()); } }; } }, async (q) => { await q.w(5200); ok("made while nothing goes on", (await q.ev(() => window.__ac.length)) === 1); const t = await q.ev(() => { const t0 = performance.now(); window.SND.play("day"); return performance.now() - t0; }); ok("nothing left to work out", t < 25, t); ok("one is enough", (await q.ev(() => window.__ac.length)) === 1); }),
  () => run("sounds off", { settle: 5200, edit: (d) => { d.settings.sounds = false; }, init: () => { const A = window.AudioContext; window.__ac = 0; if (A) window.AudioContext = class extends A { constructor(...a) { super(...a); window.__ac++; } }; } }, async (q) => { ok("off: not even made", (await q.ev(() => window.__ac)) === 0); }),
];
for (let i = 0; i < J.length; i += 2) await Promise.all(J.slice(i, i + 2).map((f) => f()));
console.log(n - bad + " of " + n + " fine"); await b.close(); s.close(); c.drop(); process.exit(bad ? 1 : 0);
