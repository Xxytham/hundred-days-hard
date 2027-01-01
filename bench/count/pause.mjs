// Push-ups with the phone left on the floor (hfHit() and what's around it in app.html): made-up people do three sets each
// over a phone, breathe at the top, fight for the last one, lie down on it, walk past it in a rest and come back early or
// late. How often is a set cut in two, a rep lost or made up, a set begun by a shadow? usage: node pause.mjs [people]
import fs from "node:fs";
const src = fs.readFileSync(new URL("../../app.html", import.meta.url), "utf8"), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error("not found: " + a); return src.slice(i, j + b.length); };
const code = cut("  function repSense(onRep) {", "\n  }\n") + cut("  const HF_GRACE", "\n").replace(/HF_BAR = '[^\n]*?<\/button>'/, 'HF_BAR = ""') + cut("  function hfWait(at) {", "// ---- the pause bar.").replace("// ---- the pause bar.", "");
const N = +process.argv[2] || 400;
let seed = 5; const R = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }, rnd = (a, b) => a + R() * (b - a), gauss = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R()), long = (m, s) => m * Math.exp(s * gauss());
// The app around it, as little as it needs
function app(clock, rest) {
  const e = { id: "a", name: "Push-ups", unit: "lb", setList: [0, 1, 2].map(() => ({ w: 0, r: 12, done: false })), last: [] }, log = [], X = {};
  const hits = [], env = { rest_: hits, Date: { now: () => clock.t }, document: { hidden: false, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] }, reduceMotion: true, e, log, rest, cancelAnimationFrame() {}, clearTimeout() {}, setTimeout() {} };
  const f = new Function(...Object.keys(env), "X", 'let rep = null, np = null, wRest = null, restT = 0; const curSet = {}, zeroAsked = new Set(), viewDate = "", sheet = { hidden: true }, sheetMode = "", GOLD = [];' + ["feel", "tone", "save", "syncEx", "drawWorkout", "repForget", "repDraw", "hfDraw", "hfLevel", "hfGo", "hfSec", "fxEnd", "fxNext", "fxGlare", "fxShow", "hfBar", "restReady", "repShow", "repTxt"].map((n) => "const " + n + " = () => {};").join("") +
    'const findEx = () => e, ensureSets = () => e.setList, isDone = (x) => x.done !== false, lastSetsOf = () => [{ r: 12 }, { r: 12 }, { r: 12 }], bestOf = () => 99, trackBest = (x, n) => n, trackUp = () => {}, isBest = () => false, fxOk = () => false, nextSet = () => ({ w: 0, r: 10 }), restFor = () => rest, fmtW = String, hfBlocks = () => "";' +
    "const tickSet = (q, k, l, at) => { delete q.setList[k].done; log.push({ k, n: q.setList[k].r, at, t: Date.now() }); }, repClose = () => { rep = null; }, repLifted = () => {}, peekDay = () => ({});" +
    "const repHit = (t) => { rep.n++; rep.at.push(t); rest_.push([t, rep.ph]); };" + code +
    'X.go = (t) => { rep = { id: "a", k: 0, name: "", n: 0, at: [], best: 99, ph: "count", near: false, was: false, lux: -1, flat: 1, flatAt: -9e9, t0: t, sense: repSense(hfHit) }; rep.hf = hfNew(e, 0); return rep; };' +
    "X.read = (near, lux, t) => { if (!rep) return; rep.near = near; rep.lux = lux; rep.read = t; if (near && !rep.was) rep.nearAt = t; if (!near && rep.was) rep.nearOff = t; rep.was = near; rep.sense(t, near, lux); }; X.tick = (t) => { if (rep) hfTick(t); }; X.rep = () => rep;");
  f(...Object.values(env), X); return { ...X, e, log, hits };
}
// One person, three sets. kind: how they do them
function person(kind, prox, lux0) {
  const top = rnd(26, 42), shirt = rnd(0.05, 0.5), lum = Math.PI * rnd(250, 600) * rnd(0.1, 0.36), T = kind === "slow" ? rnd(4, 9) : rnd(1, 3), rest = 60, clock = { t: 1e6 }, A = app(clock, rest), ev = [], truth = []; let t = clock.t + rnd(800, 2500);
  const body = [[clock.t - 1e4, top]]; // [when, how high the chest is over the phone, in cm; 99 = gone], straight lines between
  const cos = (t0, a, b, ms) => { for (let i = 1; i <= 12; i++) body.push([t0 + (ms * i) / 12, a + (b - a) * (1 - Math.cos((Math.PI * i) / 12)) / 2]); return t0 + ms; };
  for (let s = 0; s < 3; s++) {
    const n = Math.round(rnd(4, 18)), mine = []; body.push([t, top]);
    for (let i = 0; i < n; i++) {
      const tired = Math.pow(i / Math.max(1, n - 1), 4), bot = rnd(1.5, 3.5), up = T * 420 * rnd(0.85, 1.2) * (1 + (kind === "fighter" ? 3 : 0.8) * tired), down = T * 450 * rnd(0.85, 1.2);
      t = cos(t, top, bot, down); body.push([(t += rnd(0, 120)), bot]); t = cos(t, bot, top, Math.min(up, 4200)); mine.push(t);
      if (i < n - 1) { const breath = kind === "fighter" ? (i > n * 0.6 ? long(2.6, 0.55) : 0.1) : kind === "steady" ? 0.05 : R() < 0.1 + 0.3 * tired ? long(1.5, 0.6) : 0.05; body.push([(t += Math.min(12, breath) * 1000), top + Math.sin(t) * 0.7]); }
    }
    const last = t; truth.push({ n, from: mine[0], to: last, at: mine });
    body.push([(t += rnd(200, 1500)), top]);
    if (R() < 0.35) { t = cos(t, top, 1, rnd(500, 1200)); body.push([(t += long(6, 0.5) * 1000), 1]); body.push([(t += rnd(400, 900)), 99]); } else body.push([(t += rnd(500, 1200)), 99]); // down on the phone, or up on their knees
    if (s === 2) break; const back = last + rest * 1000 + rnd(-12, 14) * 1000; // early or late
    let w = t + rnd(3000, 9000); while (w < back - 9000) { ev.push([w, rnd(300, 1200), rnd(0.25, 0.8)]); w += rnd(2000, 15000); } // someone's shadow over it: how long, how much light is left
    t = back - rnd(1500, 5000); body.push([t, 99]); body.push([(t += rnd(600, 1200)), top]); t = Math.max(t, back); body.push([t, top]);
  }
  const end = t + 30000; let i = 0; A.go(clock.t); let near = false, sent = 0, tick = 0;
  for (let x = clock.t; x < end; x += 20) {
    clock.t = x; while (i < body.length - 2 && body[i + 1][0] <= x) i++; const [a, u] = body[i], [b, v] = body[Math.min(i + 1, body.length - 1)], h = b > a ? u + (v - u) * Math.max(0, Math.min(1, (x - a) / (b - a))) : v;
    const F = h > 90 ? 0 : 484 / (484 + h * h), S = ev.find((q) => x >= q[0] && x < q[0] + q[1]), dark = S && h > 90 ? 1 - (1 - S[2]) * Math.sin((Math.PI * (x - S[0])) / S[1]) : 1, lux = lux0 * (1 - F) * dark * rnd(0.97, 1.03) + (h > 90 ? 0 : shirt * lum * (105 / (105 + Math.PI * h * h)) * F * 0.35), is = prox && h < 5, ch = is !== near; near = is;
    if (ch || x - sent >= 60) { sent = x; A.read(near, lux0 ? lux : -1, x); } if (x - tick >= 100) { tick = x; A.tick(x); }
  }
  // What came of it: the sets as they're in the log, each with its last count
  const got = A.e.setList.filter((q) => q.done !== false).map((q) => q.r), want = truth.map((q) => q.n);
  const why = process.env.WHY ? A.hits.filter(([x]) => !truth.some((q) => x > q.from - 4000 && x < q.to + 300)).map(([x]) => { const q = truth.filter((z) => z.to < x).pop(), k = body.findIndex((b) => b[0] > x); return "+" + Math.round(x - (q ? q.to : 0)) + "ms h=" + body[Math.max(0, k - 1)][1].toFixed(0) + (ev.some((v) => x > v[0] - 300 && x < v[0] + v[1] + 500) ? " shadow" : ""); }).join("; ") : "";
  return { got, want, ends: A.log.length, why: why + (process.env.WHY && got.some((g, k) => g < want[k]) ? " missed some" : "") };
}
console.log(N + " people a line, three sets each: sets right / within one; too few sets, too many; reps lost, made up; picked up again after the bar ran out");
let bad = 0; const MIN = { steady: 0.9, mixed: 0.85, fighter: 0.8, slow: 0.85 };
for (const [name, prox, lux] of [["proximity and light", 1, 300], ["proximity in the dark", 1, 3], ["light alone", 0, 300]]) for (const kind of ["steady", "mixed", "fighter", "slow"]) {
  seed = 77; let right = 0, near1 = 0, few = 0, many = 0, lost = 0, more = 0, reps = 0, again = 0, sets = 0;
  for (let i = 0; i < N; i++) { const s0 = seed, r = person(kind, prox, lux); seed = (s0 * 16807 + 13) % 2147483647; if (process.env.WHY && String(r.got) !== String(r.want)) console.log(kind, r.want.join(), "->", r.got.join(), r.why || ""); if (r.got.length < 3) few++; if (r.got.length > 3) many++; again += r.ends - r.got.length; r.want.forEach((n, k) => { const g = r.got[k] || 0; sets++; reps += n; if (g === n) right++; if (Math.abs(g - n) < 2) near1++; lost += Math.max(0, n - g); more += Math.max(0, g - n); }); }
  const pc = (a, b) => (100 * a / b).toFixed(1) + "%", low = right / sets < MIN[kind] || few + many > N * 0.02; if (low && prox) bad++;
  console.log((name + ", " + kind).padEnd(34), pc(right, sets), "/", pc(near1, sets), "|", few, many, "|", pc(lost, reps), pc(more, reps), "|", again);
}
console.log(bad ? "BAD " + bad + " lines under what they should be" : "fine");
