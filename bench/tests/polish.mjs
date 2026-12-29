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
  () => run("reading", { settle: 20, more: { "hundred-days-hard.ai": "1" }, size: { width: 412, height: 480 }, init: slowly, arg: NOTE }, async (q) => { await q.w(300); await q.ev(() => window.scrollTo(0, 9999)); const l = (await q.frames(waterY, async () => {}, 4500)).filter((x) => x[1] != null); ok("further down nothing moves", jumps(l) < 5, [jumps(l), l.filter((x, i) => i && Math.abs(x[1] - l[i - 1][1]) > 0.5).slice(0, 6)]); }),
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
  () => run("the week", { edit: LAST }, async (q) => {
    const l = await q.frames(() => { const e = document.querySelector(".wk7 .on .mini-x"), d = document.querySelector("#day-sheet"); return [d.classList.contains("done"), getComputedStyle(e).visibility === "visible"]; }, () => q.click('.nr [data-id="water"]', 0), 3500), a = l.find((x) => x[1][0]), b = l.find((x) => x[1][1]); ok("the small number is struck after the big one, not before", a && b && b[0] - a[0] > 250, [a, b]);
  }),
  () => run("last day, still", { days: 100, edit: LAST, reduced: true }, async (q) => { await q.click('.nr [data-id="water"]', 1500); ok("reduced motion: it's there too", (await q.has("#day-sheet.done")) && (await q.has(".finish"))); }),
  // The room the sounds ring in is worked out ahead, so the marker never waits for it
  () => run("sounds", { settle: 100, init: () => { const A = window.AudioContext; window.__ac = []; if (A) window.AudioContext = class extends A { constructor(...a) { super(...a); window.__ac.push(performance.now()); } }; } }, async (q) => { await q.w(5200); ok("made while nothing goes on", (await q.ev(() => window.__ac.length)) === 1); const t = await q.ev(() => { const t0 = performance.now(); window.SND.play("day"); return performance.now() - t0; }); ok("nothing left to work out", t < 25, t); ok("one is enough", (await q.ev(() => window.__ac.length)) === 1); }),
  () => run("sounds off", { settle: 5200, edit: (d) => { d.settings.sounds = false; }, init: () => { const A = window.AudioContext; window.__ac = 0; if (A) window.AudioContext = class extends A { constructor(...a) { super(...a); window.__ac++; } }; } }, async (q) => { ok("off: not even made", (await q.ev(() => window.__ac)) === 0); }),
  // A set logged: the frame goes on to the next weight and is gone; a key cuts it short, and what's typed counts
  () => run("logged", {}, async (q) => {
    await q.log(); await q.click('.wl5-row:not(.done) [data-action="wl-cell"][data-f="r"]', 350);
    const l = await q.frames(() => { const f = document.querySelector(".wl5-frame"); return f ? f.getBoundingClientRect().left : 0; }, () => q.click(".wl5-key.log", 0), 500), seen = l.filter((x) => x[1]);
    ok("the frame travels", seen.length > 3 && Math.abs(seen[0][1] - seen[seen.length - 1][1]) > 30, seen.length); ok("and is over in a moment", seen[seen.length - 1][0] - seen[0][0] < 320 && !l[l.length - 1][1]); ok("next one's weight", (await q.has('.wl5-row[data-k="1"] .wl5-c.on[data-f="w"]')) && !(await q.has(".coming")));
    await q.click(".wl5-key.log", 30); await q.click('[data-action="np-key"][data-k="9"]', 20); ok("a key cuts it short", !(await q.has(".wl5-frame")) && (await q.txt(".wl5-c.on")) === "9", await q.txt(".wl5-c.on"));
  }),
  // Pages side by side: the bar goes along, what's under it comes in from its side, and it's all at rest soon after
  () => run("parts", {}, async (q) => {
    await q.click('.tab[data-tab="history"]', 400); await q.click('.hg[data-k="strength"]', 500); const x = () => { const e = document.querySelector("#main .s-hero"); return e ? e.getBoundingClientRect().left : null; };
    let l = await q.frames(x, () => q.click('[data-p="legs"]', 0), 500), end = l[l.length - 1][1]; ok("on: from the right", Math.max(...l.slice(2).map((v) => v[1])) - end > 5, l.slice(0, 5)); ok("at rest", l.filter((v) => Math.abs(v[1] - end) > 0.5).every((v) => v[0] < 420)); l = await q.frames(x, () => q.click('.parts [data-p=""]', 0), 500); end = l[l.length - 1][1]; ok("back: from the left", end - Math.min(...l.slice(2).map((v) => v[1])) > 5, l.slice(0, 5));
  }),
  // What's new draws itself, once; what isn't stays still
  () => run("drawn", { edit: LAST }, async (q) => {
    const n = () => { const b = document.querySelector(".hund.small p b"); return b ? b.textContent : ""; }, go = () => q.click('.tab[data-tab="history"]', 0), kinds = (l) => [...new Set(l.map((x) => x[1]).filter(Boolean))].join();
    ok("the first time it only remembers", kinds(await q.frames(n, go, 900)) === "29"); await q.click('.tab[data-tab="today"]', 300); await q.click('.nr [data-id="water"]', 4200);
    ok("the square, and 29 becomes 30", kinds(await q.frames(n, go, 900)) === "29,30"); ok("all red again", (await q.ev(() => document.querySelectorAll(".hund .cells .rd").length)) === 30 && !(await q.has(".cells u"))); await q.click('.tab[data-tab="today"]', 300); ok("once", kinds(await q.frames(n, go, 700)) === "30");
    const b = () => { const e = document.querySelector("#main .s-hero b"); return e ? e.firstChild.nodeValue : ""; }; await q.click('.hg[data-k="body"]', 700); await q.back(); await q.click('.tab[data-tab="today"]', 300); await q.click(".nr-fold", 200); await q.click("#weight-box", 300); await q.pad(["2", "0", "8", ".", "4"]); await q.ev(() => document.querySelector('#numpad [data-k="next"]').click()); await q.w(400); await go(); await q.w(300);
    const l = (await q.frames(b, () => q.click('.hg[data-k="body"]', 0), 1100)).map((x) => x[1]).filter(Boolean); ok("the number runs from the old one to the new", new Set(l).size > 4 && l[l.length - 1] === "208.4" && parseFloat(l[0]) > 210, [l[0], l[l.length - 1], new Set(l).size]); ok("nothing left over", !(await q.has(".ch clipPath"))); await q.back(); ok("once", new Set((await q.frames(b, () => q.click('.hg[data-k="body"]', 0), 700)).map((x) => x[1]).filter(Boolean)).size === 1);
  }),
  // A card on Now that's put away: it goes, and what's under it closes up
  () => run("card", { test: true, days: 25 }, async (q) => { const l = (await q.frames(() => { const e = document.querySelector(".z-coach"); return e ? e.getBoundingClientRect().top : null; }, () => q.click('[data-action="test-no"]', 0), 800)).filter((x) => x[1] != null); ok("the page closes up", l[0][1] - l[l.length - 1][1] > 100 && jumps(l) < 90, [l[0][1], l[l.length - 1][1], jumps(l)]); ok("and it's gone", !(await q.has(".tt-now"))); }),
  // A row in Settings makes room as it opens, and nothing blinks when something in it changes
  () => run("settings", {}, async (q) => {
    await q.click(".gear", 300); await q.click('[data-action="set-page"][data-p="targets"]', 350); const y = () => { const e = document.getElementById("st-protein"); return e ? e.getBoundingClientRect().top : null; };
    let l = await q.frames(y, () => q.click('#main [data-k="cal"]', 0), 400); ok("the next row glides down", jumps(l) < 75 && l[l.length - 1][1] - l[0][1] > 90, [jumps(l), l[l.length - 1][1] - l[0][1]]); const o = await q.frames(() => { const e = document.querySelector(".st-body"); return e ? +getComputedStyle(e).opacity : 1; }, () => q.click('[data-action="cal-aim"]:last-child', 0), 300); ok("no blinking", Math.min(...o.map((x) => x[1])) === 1);
    l = await q.frames(y, () => q.click('#main [data-k="steps"]', 0), 400); ok("and back up", jumps(l) < 75, jumps(l)); ok("one is open", (await q.ev(() => document.querySelectorAll(".st-body").length)) === 1);
  }),
  // A lift never done before: the first tap on its box asks what was lifted, a second logs it as it is; one you know isn't asked
  () => run("zero", { days: 1, duo: false, edit: (d) => { d.goals.list = []; Object.keys(d.days).forEach((k) => delete d.days[k]); } }, async (q) => {
    await q.log(); const row = () => q.p.$eval(".wl5-row", (e) => e.className), n = () => q.ev(() => document.querySelectorAll(".wl5-row.done").length); ok("0 lb to begin with", (await q.txt(".wl5-row .wl5-c")) === "0"); await q.click('#sheet [data-action="set-tick"]', 300); ok("not logged", (await n()) === 0, await row()); ok("the weight's asked", await q.has('.wl5-row[data-k="0"] .wl5-c.on[data-f="w"]'));
    await q.click('[data-action="np-key"][data-k="9"]', 40); await q.click('[data-action="np-key"][data-k="5"]', 40); await q.click(".wl5-key.log", 300); ok("then it's logged with it", (await n()) === 1 && /95/.test(await q.txt(".wl5-row.done")), await q.txt(".wl5-row")); ok("and the next sets follow", /95/.test(await q.txt('.wl5-row[data-k="1"]')));
  }),
  () => run("zero twice", { days: 1, duo: false, edit: (d) => { d.goals.list = []; Object.keys(d.days).forEach((k) => delete d.days[k]); } }, async (q) => { await q.log(); await q.click('#sheet [data-action="set-tick"]', 300); await q.click('#sheet [data-action="set-tick"]', 300); ok("a second tap logs it as it is", (await q.ev(() => document.querySelectorAll(".wl5-row.done").length)) === 1); }),
  // The test's page is its first screen already: Start keeps the bands, and a figure that has moved holds still again
  () => run("test page", {}, async (q) => {
    await q.click('.tab[data-tab="history"]', 400); ok("says it hasn't been taken", /Fitness test Not taken/.test(await q.txt('.hg[data-k="test"]')), await q.txt('.hg[data-k="test"]')); const pose = () => { const g = document.querySelector(".tt-new .me"); return g ? g.innerHTML : ""; };
    const l = await q.frames(pose, () => q.click('.hg[data-k="test"]', 0), 2600), first = l.find((x) => x[1])[1]; ok("the figure does one", new Set(l.map((x) => x[1])).size > 10); ok("and holds still", l[l.length - 1][1] === first || l.slice(-8).every((x) => x[1] === l[l.length - 1][1])); ok("it all fits, Start by the thumb", (await q.ev(() => document.documentElement.scrollHeight <= innerHeight + 1 && document.querySelector(".tt-new .btn").getBoundingClientRect().bottom < document.querySelector(".nav").getBoundingClientRect().top)));
    const y = await q.frames(() => { const e = document.querySelector("#test .tt-r") || document.querySelector(".tt-new .tt-r"); return e ? e.getBoundingClientRect().top : null; }, () => q.click('[data-action="test-open"]', 0), 600); ok("the bands move, they don't jump", jumps(y) < 90, jumps(y)); ok("the test is up", await q.has("#test [data-action=test-go]"));
  }),
  // Setup: one key by the thumb, Back as an arrow, and day 1 grows out of the small sheet
  () => run("setup", { fresh: true, duo: false, theme: undefined, more: {} }, async (q) => {
    ok("Get started by the thumb", (await q.ev(() => document.querySelector(".setup-actions").getBoundingClientRect().bottom)) > 880); await q.click('[data-action="setup-next"]', 350); ok("one key", (await q.ev(() => document.querySelectorAll(".setup-actions .btn").length)) === 1); ok("Back is an arrow", await q.has('.setup-top .hp-back')); await q.click(".hp-back", 350); ok("it goes back", /Welcome/.test(await q.txt("#main")));
    for (let i = 0; i < 9 && !/Start day/.test(await q.txt(".setup-actions")); i++) { for (const a of ["su-aim", "su-sex", "su-activity"]) await q.click('[data-action="' + a + '"]', 40); await q.click('[data-action="setup-next"]', 300); }
    const w = await q.frames(() => { const e = document.querySelector("#day-sheet .dsheet"); return e ? e.getBoundingClientRect().width : 0; }, () => q.click('[data-action="setup-next"]', 0), 1200), g = w.filter((x) => x[1]).map((x) => x[1]); ok("the sheet grows into its place", g[0] < 130 && g[g.length - 1] > 370 && g.every((v, i) => !i || v >= g[i - 1] - 0.5), [g[0], g[g.length - 1]]); ok("nothing left over", (await q.ev(() => document.querySelectorAll("body > .su-sheet").length)) === 0); await q.shot("");
  }),
  // Reduced motion: none of it moves, all of it is there
  () => run("still", { reduced: true, edit: LAST }, async (q) => { const run = () => q.ev(() => document.getAnimations().filter((a) => a.playState === "running").length); await q.click('.tab[data-tab="history"]', 60); await q.click('.hg[data-k="strength"]', 30); await q.click('[data-p="legs"]', 20); ok("parts", (await run()) === 0); await q.click('.tab[data-tab="today"]', 60); await q.click('.nr [data-id="water"]', 900); await q.click('.tab[data-tab="history"]', 60); await q.back(60); ok("the square is red at once", (await q.txt(".hund.small p b")) === "30" && (await run()) === 0, await q.txt(".hund.small p b")); await q.click(".plate", 100); await q.click('[data-action="set-page"][data-p="targets"]', 100); await q.click('#main [data-k="cal"]', 20); ok("Settings", (await run()) === 0 && (await q.has(".st-body"))); }),
];
for (let i = 0; i < J.length; i += 2) await Promise.all(J.slice(i, i + 2).map((f) => f()));
console.log(n - bad + " of " + n + " fine"); await b.close(); s.close(); c.drop(); process.exit(bad ? 1 : 0);
