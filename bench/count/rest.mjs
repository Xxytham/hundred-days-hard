// The rest between two sets with the phone still listening (v1.35): the counter keeps MOVE running while they walk about, look at it, sit down and get up,
// and the next set starts with its first two reps. Does anything in the rest start one, and is the set after it counted as well as a first one?
// node rest.mjs [squat] [how many]
import { load } from "./lib.mjs"; import { squats } from "./squats.mjs"; import { situps } from "./situps.mjs";
const M = load(), N = +(process.argv[3] || 45), S0 = +(process.env.SEED || 0);
const pre = (r, T) => { // about half a minute to a minute, in any order
  const secs = r.u(25, 60) * 200, step = (n, f, amp) => { const c = T.n; T.go(n / f, { x: T.at.x + n * 0.6 * r.u(0.3, 1) }); T.wave("z", c, T.n, amp, f); T.wave("z", c, T.n, amp * 0.3, 2 * f, r.u(0, 6)); T.wave("y", c, T.n, 0.02, f / 2); T.wave("pitch", c, T.n, 1.5, f); }; T.hold(r.u(1, 3));
  while (T.n < secs) { const k = r.pick(["walk", "walk", "look", "stand", "sit", "shake", "down"]);
    if (k === "walk") { step(Math.round(r.u(5, 22)), r.u(1.4, 2.2), r.u(0.015, 0.03)); T.hold(r.u(0.3, 3)); if (r.p(0.4)) T.go(r.u(0.8, 1.6), { yaw: T.at.yaw + r.pick([90, 180, -90]) }); }
    if (k === "look") { T.go(r.u(0.4, 0.9), { z: r.u(-0.1, 0.12), x: T.at.x + r.u(0.05, 0.25), pitch: r.u(-45, 10) }); T.hold(r.u(1, 6)); } if (k === "stand") T.hold(r.u(3, 9));
    if (k === "sit") { T.go(r.u(1, 2.2), { z: -r.u(0.35, 0.5), pitch: 20 }); T.hold(r.u(5, 15)); T.go(r.u(1, 2), { z: r.n(0.02), pitch: 0 }); T.hold(r.u(1, 3)); }
    if (k === "shake") { const c = T.n; T.hold(r.u(2, 4)); T.wave(r.pick(["x", "y"]), c, T.n, r.u(0.01, 0.05), r.u(1, 3)); } // shaking out the legs
    if (k === "down") { T.go(r.u(0.6, 1.5), { z: -r.u(0.3, 0.7), pitch: r.u(40, 90) }); T.hold(r.u(4, 10)); T.go(r.u(0.6, 1.4), { z: 0, pitch: 0 }); T.hold(1); } } };
// The same for sit-ups: they stay down, sit up for a while, or get up and walk, and lie down again
const preSit = (r, T, lie) => { const secs = r.u(25, 60) * 200; T.hold(r.u(1, 3));
  while (T.n < secs) { const k = r.pick(["lie", "lie", "peek", "grip", "sit", "sit", "walk", "roll"]);
    if (k === "lie") T.hold(r.u(4, 15)); if (k === "grip") { T.go(r.u(0.3, 1), { pitch: lie + r.n(9), roll: r.n(8), yaw: r.n(12) }); T.hold(r.u(0.4, 4)); T.go(0.6, { pitch: lie, roll: 0 }); }
    if (k === "peek") { T.go(r.u(0.4, 0.8), { pitch: lie + r.u(8, 35) }); T.hold(r.u(0.5, 4)); T.go(r.u(0.4, 0.8), { pitch: lie }); T.hold(r.u(0.5, 2)); }
    if (k === "sit") { T.go(r.u(0.8, 1.8), { pitch: r.u(-25, 15) }); T.hold(r.u(2, 20)); if (r.p(0.5)) { T.go(r.u(0.5, 1), { pitch: r.u(-35, 20), roll: r.n(12) }); T.hold(r.u(1, 5)); } T.go(r.u(0.8, 2), { pitch: lie, roll: 0 }); T.hold(r.u(0.5, 3)); }
    if (k === "roll") { T.go(r.u(1, 2), { roll: r.pick([-1, 1]) * r.u(40, 90) }); T.hold(r.u(1, 4)); T.go(r.u(1, 2), { roll: 0 }); T.hold(1); }
    if (k === "walk") { T.go(r.u(1, 2), { pitch: r.u(-10, 20) }); T.hold(r.u(0.5, 2)); T.go(r.u(1, 2), { z: 0.7, pitch: 25 }); T.go(0.6, { pitch: 0 }); const c = T.n; T.go(r.u(3, 12), { x: T.at.x + 4 }); T.wave("z", c, T.n, r.u(0.015, 0.03), r.u(1.6, 2.2)); T.wave("pitch", c, T.n, 1.5, 2); T.go(r.u(1, 2), { z: 0, pitch: -10 }); T.hold(r.u(0.3, 2)); T.go(r.u(0.8, 2), { pitch: lie }); T.hold(r.u(0.5, 3)); } } };
const sit = process.argv[2] === "situp", make = (k, o) => (sit ? situps(k, o && { pre: preSit }) : squats(k, o && { pre }));
let early = 0, ex = 0, w1 = 0, reps = 0, err = 0, fex = 0, fw1 = 0; const bad = [];
for (let q = 1; q <= N; q++) { const k = q + S0;
  // As the counter does it: one listener all the way through, told when the rest begins
  const s0 = make(k), s = make(k, {}), at = [], e = s0.s[s0.s.length - 1][0] - 980; let on = false; let first = -1; const f = M.sense(sit ? "situp" : "squat", { rep: (t, o) => { if (!on) return; t -= e; at.push(t); if (process.env.SHOW && t < s.go) { const g = s.s.find((q) => q[0] >= t), c = s.s.find((q) => q[0] >= s.go), u = (v) => { const l = Math.hypot(v[1], v[2], v[3]); return [v[1] / l, v[2] / l, v[3] / l]; }, a = u(g), b = u(c); console.log(k, 'D', o.deep.toFixed(2), 'of', s.D.toFixed(2), 'ms', o.ms, 'of', Math.round((s.down + s.up + s.bot) * 1000), 'turned', Math.round(Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) * 57.3), 'at', Math.round((t - s.go) / 1000)); } if (first < 0) first = 0; }, depth() {}, note() {} }); for (const q of s0.s) f(...q); on = true; f.rest(true); // the set before, then the rest
  for (const q of s.s) { f(q[0] + e, ...q.slice(1)); }
  const early0 = first >= 0 && at[first + 1] < s.go, n = first >= 0 && !early0 ? at.length - first : 0; if (early0) early++; reps += s.n; err += Math.abs(n - s.n); if (n === s.n) ex++; else bad.push(k + ":" + n + "/" + s.n + (early0 ? "!" + Math.round((s.go - at[first]) / 1000) : "")); if (Math.abs(n - s.n) <= 1) w1++;
}
const pc = (v) => (100 * v / N).toFixed(1) + "%"; console.log("rests that started a set by themselves", early, "of", N, "| the set after: exact", pc(ex), "within 1", pc(w1), "reps right", (100 - 100 * err / reps).toFixed(1) + "%", ""); console.log("wrong:", bad.slice(0, 20).join(" ")); process.exit(early / N > 0.03 || w1 / N < 0.93 ? 1 : 0);
