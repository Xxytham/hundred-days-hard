// Chair stands, made up: MOVE's own body model (night/move/body.mjs), with a seat that stops you
import { rng, Tracks, alive, feel, phoneOf, HZ } from "./body.mjs";
import { ready } from "./squats.mjs";
import { load } from "./lib.mjs";
export function chairs(seed, o = {}) {
  const r = rng(seed), T = new Tracks(r), D = o.D || r.u(0.3, 0.46), lean = r.u(20, 45), per = o.per || r.log(1.15, 3.2), share = r.u(0.42, 0.58), sit = r.p(0.5) ? r.u(0, 0.12) : r.u(0.1, 0.45), stand = r.p(0.6) ? r.u(0, 0.1) : r.u(0.1, 0.4), L = r.u(0.35, 0.55), vary = r.u(0.04, 0.12), tired = r.u(0, 0.3);
  ready(r, T); const go = 1000 + T.n / HZ * 1000; T.hold(r.u(0.2, 0.7)); const ends = [], t0 = T.n;
  let k = 0; while ((T.n - t0) / HZ < 29.5) {
    const h = 1 + tired * ((T.n - t0) / HZ / 30), v = () => Math.max(0.7, 1 + r.n(vary)), move = Math.max(0.85, per - sit - stand), ln = lean * v(), base = T.at.z, fwd = L * Math.sin(ln * 0.01745) - D * 0.4, dn = Math.max(0.42, move * share * h * v()), up = Math.max(0.42, move * (1 - share) * h * v());
    // down onto the seat: they lean, drop, and the last of the speed goes in the cushion (a knock)
    T.go(dn, { z: base - D, pitch: lean * 0.6, x: T.at.x + fwd }); const c = T.n, hit = r.u(0.002, 0.008); T.wave("z", c - 6, c + 30, hit, r.u(5, 9)); T.go(Math.max(0.06, sit * v()), { pitch: r.u(-6, 12) });
    T.go(up, { z: base + r.n(0.008), pitch: r.n(2), x: T.at.x - fwd }); ends.push(T.n / HZ * 1000 + 1000); T.hold(Math.max(0.02, stand * v())); k++;
  }
  T.hold(1.5); alive(r, T, 0, { hard: r.u(0.3, 1.2) });
  const mount = [90 + r.u(-35, 15), r.n(8), (r.p(0.3) ? 180 : 0) + r.n(6) + (r.p(0.15) ? 90 : 0)], ph = phoneOf(r, 1), out = feel(r, T, mount, ph);
  return Object.assign(out, { go, n: k, ends, D, per, sit, stand, ph });
}
if (process.argv[1].endsWith("chair.mjs")) { const M = load(process.env.APP), runs = +(process.argv[2] || 200); let ex = 0, err = 0, reps = 0, over = 0, under = 0, bad = [];
for (let k = 1; k <= runs; k++) {
  const s = chairs(k), at = []; const feed = M.sense("squat", { rep: (t) => at.push(t), depth() {}, note() {} }); for (const q of s.s) if (q[0] >= s.go) feed(...q);
  reps += s.n; const c = at.length; if (c === s.n) ex++; else bad.push(k + ":" + c + "/" + s.n + " per" + s.per.toFixed(1) + " D" + s.D.toFixed(2) + " sit" + s.sit.toFixed(2) + " st" + s.stand.toFixed(2)); err += Math.abs(c - s.n); if (c > s.n) over += c - s.n; else under += s.n - c;
}
console.log("sets", runs, "exact", (100 * ex / runs).toFixed(1) + "%", "reps right", (100 - 100 * err / reps).toFixed(2) + "%", "missed", under, "extra", over, "of", reps); console.log(bad.slice(0, 25).join("\n"));
}
