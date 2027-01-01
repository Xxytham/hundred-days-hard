// Can the light of the shaft (window.FX, past your best) throw the push-up count off? Made-up bodies over a phone, in rooms from 5 to 2000 lux.
// old = the counter before this update, with its plain gold room; now = with the shaft, from two reps before the best on, going by the body as it does in the app. usage: node light.mjs [sessions]
import fs from "node:fs"; import { execSync } from "node:child_process";
const W = new URL("../../", import.meta.url).pathname, src = fs.readFileSync(W + "app.html", "utf8");
const cut = (s) => { const a = s.indexOf("  function repSense(onRep) {"), b = s.indexOf("\n  }\n", a); return s.slice(a, b + 4); };
const now = new Function(cut(src) + "\nreturn repSense;")(), old = new Function(cut(execSync("git show 5380c3d:app.html", { cwd: W, maxBuffer: 1 << 26 }).toString()) + "\nreturn repSense;")();
let seed = 7; const R = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }, rnd = (a, b) => a + R() * (b - a), pick = (l) => l[Math.floor(R() * l.length)];
// The room's light as it was measured (lit.mjs): standing still, by how low they are and how strained, and for 1.3 s after each count. MADE=1: made-up light instead, wilder than it is
const J = JSON.parse(fs.readFileSync(new URL("light.json", import.meta.url), "utf8")), HOWS = ["normal", "calm"], BY = [-2, -1, 0, 1, 2, 6, 14], in1 = (v) => Math.max(0, Math.min(1, v)), mix = (a, b, k) => a + (b - a) * k;
const at = (c, t) => { if (t <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (t <= c[i][0]) { const [a, v] = c[i - 1], [b, w] = c[i]; return v + ((w - v) * (t - a)) / Math.max(1, b - a); } return c[c.length - 1][1]; };
const made = (calm) => { const c = [[0, 0.1]]; for (let t = 60; t < 1300; t += rnd(40, 160)) c.push([t, calm ? 0.1 * rnd(0.88, 1.12) : rnd(0.03, 0.3)]); return c; };
const close = (by) => BY.reduce((a, b) => (Math.abs(b - by) < Math.abs(a - by) ? b : a)), rest = (calm, by, load, str) => { const R = J[HOWS[+calm]].rest, k = close(by), g = (l, s) => R[[k, l, s].join()] ?? R[[k - 1, l, s].join()]; return mix(mix(g(0, 0), g(1, 0), load), mix(g(0, 1), g(1, 1), load), str); };
const usual = (at) => { const g = at.slice(1).map((v, i) => v - at[i]).sort((a, b) => a - b); return g.length > 1 ? g[Math.floor((g.length - 1) * 0.4)] : 2600; }; // fxUsual() in the app
function session(sense, fx, lux0, prox) {
  const best = Math.floor(rnd(3, 9)), n = best + Math.floor(rnd(2, 14)), top = rnd(26, 44), bot = prox === 1 ? rnd(1.5, 3.6) : rnd(3, 9), T = rnd(0.8, 4), shirt = rnd(0.05, 0.5), nits = rnd(250, 600), leak = rnd(0, 0.02); // leak: the screen's light the sensor sees without any reflection
  const reps = []; let t = 1200; for (let i = 0; i < n; i++) { const d = T * 1000 * rnd(0.82, 1.2) * (1 + (0.5 * i) / n), rest = R() < 0.12 ? rnd(300, 3000) : rnd(0, 120); reps.push([t, d, bot * rnd(0.8, 1.6), R() < prox]); t += d + rest; }
  const end = t + 2500; let got = 0, over = 0, play = null, before = 0; const times = [];
  const s = sense((tt) => { got++; times.push(tt); const by = got - best; if (fx && by >= -2) { const calm = s.needsLight(), str = in1((tt - (times[times.length - 2] || 1200) - usual(times.slice(0, -1)) * 1.05) / (usual(times.slice(0, -1)) * 1.15)), G = J[HOWS[+calm]].go, a = G[close(by) + ",0"], b = G[close(by) + ",1"]; play = { t0: tt, c: process.env.MADE ? made(calm) : a.l.map(([t, v], i) => [t, mix(v, b.l[i][1], str)]), calm, by }; if (a.ms) s.play(tt, a.ms); } });
  let near = false; // the sensor reports changes, plus a beat every 250 ms; light about every 60 ms with changes
  let lastSent = -1e9;
  for (let x = 0; x < end; x += 20) {
    const r = reps.find((y) => x >= y[0] && x < y[0] + y[1]); let h = top + Math.sin(x / 900) * 1.2;
    if (r) { const p = (x - r[0]) / r[1]; h = top - (top - r[2]) * (1 - Math.cos(2 * Math.PI * p)) / 2; }
    const F = (22 * 22) / (22 * 22 + h * h), low = r ? in1((top - h) / (top - r[2])) : 0, T = usual(times), m = play && x - play.t0 < 1300 ? at(play.c, x - play.t0) : play ? rest(play.calm, play.by, low, in1(((x - play.t0) / T - 1.05) / 1.15) * in1(1 - ((x - play.t0) / T - 6) / 3)) : got > best ? 0.36 : 0.1 + 0.28 * Math.min(1, got / best); // the red room fills up as they go
    const lum = Math.PI * nits * m, refl = shirt * lum * (105 / (105 + Math.PI * h * h)) * F * 0.35, L = lux0 * (1 - F) + refl + lum * leak * 0.2;
    const isNear = h < 6 && (!r || r[3]) && prox > 0 && !!r; // some reps go unseen when prox < 1
    const ch = isNear !== near; near = isNear;
    if (ch || x - lastSent >= 60) { lastSent = x; s(x, near, Math.max(0, L * rnd(0.96, 1.04)), 1); }
  }
  return { n, got };
}
const N = +process.argv[2] || 400; let bad = 0;
console.log((process.env.MADE ? "made-up light" : "the shaft's own light") + ", " + N + " sets a line; right / missed / made up (reps)");
for (const [name, prox] of [["proximity works", 1], ["light only", 0], ["proximity sees 1 in 3", 0.33], ["proximity sees 9 in 10", 0.9]]) for (const lux of [5, 40, 150, 500, 2000]) {
  const go = (f, fx) => { seed = 11 + lux; let ok = 0, miss = 0, more = 0, tot = 0; for (let i = 0; i < N; i++) { const s0 = seed; const r = session(f, fx, lux, prox); seed = (s0 * 16807 + 13) % 2147483647; tot += r.n; if (r.got === r.n) ok++; miss += Math.max(0, r.n - r.got); more += Math.max(0, r.got - r.n); } return [(100 * ok / N).toFixed(1) + "%", (100 * miss / tot).toFixed(2) + "%", (100 * more / tot).toFixed(2) + "%", more]; };
  const a = go(old, false), b = go(now, false), c = go(now, true); if (String(a) !== String(b)) { bad++; console.log("DIFFERENT without it"); }
  console.log((name + ", " + lux + " lux").padEnd(34), "before", a.slice(0, 3).join(" / ").padEnd(26), "with the shaft", c.slice(0, 3).join(" / "));
}
console.log(bad ? "NOT the same without it" : "without it: the same reps on every trace");
