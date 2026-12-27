import { rng, Tracks, alive, feel, phoneOf, HZ, G } from "./body.mjs"; import { ready } from "./squats.mjs";
// Everything that must not count while the squat counter runs
export const KINDS = ["stand", "breathe", "walk", "turn", "pickup", "putdown", "jump", "shake", "look", "sit", "fidget", "march", "cough", "lean"];
export function nothing(seed, kind) {
  const r = rng(seed * 7 + 13), T = new Tracks(r), ph = phoneOf(r); kind = kind || KINDS[seed % KINDS.length]; ready(r, T); const go = 1000 + T.n / HZ * 1000; T.hold(r.u(0.3, 2));
  const step = (n, f, amp) => { const c = T.n; T.go(n / f, { x: T.at.x + n * 0.6 * r.u(0.3, 1) }); T.wave("z", c, T.n, amp, f); T.wave("z", c, T.n, amp * 0.3, 2 * f, r.u(0, 6)); T.wave("y", c, T.n, 0.02, f / 2); T.wave("pitch", c, T.n, 1.5, f); T.wave("roll", c, T.n, 2, f / 2); };
  if (kind === "stand") T.hold(40);
  if (kind === "breathe") T.hold(40);
  if (kind === "walk") for (let i = 0; i < 3; i++) { step(Math.round(r.u(6, 24)), r.u(1.4, 2.2), r.u(0.015, 0.03)); T.hold(r.u(0.2, 3)); if (r.p(0.4)) T.go(r.u(0.8, 1.6), { yaw: T.at.yaw + r.pick([90, 180, -90]) }); }
  if (kind === "turn") for (let i = 0; i < 6; i++) { const c = T.n; T.go(r.u(0.8, 2.5), { yaw: T.at.yaw + r.pick([90, 180, -90, -180]), x: T.at.x + r.n(0.15), y: T.at.y + r.n(0.15) }); T.wave("z", c, T.n, r.u(0.005, 0.015), 1.8); T.hold(r.u(0.5, 3)); }
  if (kind === "pickup") for (let i = 0; i < 3; i++) { T.go(r.u(0.5, 1.4), { z: T.at.z + r.u(0.25, 0.7), pitch: r.n(25), roll: r.n(15), x: T.at.x + r.u(-0.2, 0.2) }); T.hold(r.u(2, 5)); }
  if (kind === "putdown") for (let i = 0; i < 2; i++) { T.go(r.u(0.6, 1.5), { z: T.at.z - r.u(0.3, 0.7), pitch: T.at.pitch + r.u(40, 90), x: T.at.x + 0.3 }); T.hold(r.u(7, 12)); }
  if (kind === "jump") for (let i = 0; i < 4; i++) { // dip, fly, land
    const dip = r.u(0.12, 0.3), H = r.u(0.08, 0.35), t1 = r.u(0.35, 0.6), v0 = Math.sqrt(2 * G * H), tp = 2 * dip / v0 * 1.15; T.go(t1, { z: -dip, pitch: r.u(8, 25) }, 0.2);
    const z0 = -dip, n1 = Math.round(tp * HZ); for (let k = 1; k <= n1; k++) { const u = k / n1, z = z0 + (dip + 0.02) * (u * u * (1.3 - 0.3 * u)); T.d.z.push(z); for (const c of ["x", "y", "roll", "yaw"]) T.d[c].push(T.at[c]); T.d.pitch.push(T.at.pitch * (1 - u)); } T.n += n1; T.at.pitch = 0;
    const zt = T.d.z[T.n - 1], n2 = Math.round(2 * v0 / G * HZ); for (let k = 1; k <= n2; k++) { const t = k / HZ; T.d.z.push(zt + v0 * t - G * t * t / 2); for (const c of ["x", "y", "pitch", "roll", "yaw"]) T.d[c].push(T.at[c]); } T.n += n2; T.at.z = T.d.z[T.n - 1];
    T.go(r.u(0.15, 0.3), { z: -r.u(0.08, 0.25), pitch: r.u(5, 20) }, 0.2); T.go(r.u(0.4, 0.9), { z: 0, pitch: 0 }); T.hold(r.u(0.8, 3)); }
  if (kind === "shake") for (let i = 0; i < 4; i++) { const c = T.n; T.hold(r.u(0.8, 1.6)); T.wave(r.pick(["z", "x", "y"]), c, T.n, r.u(0.03, 0.09), r.u(3, 6)); T.wave("z", c, T.n, r.u(0.01, 0.06), r.u(3, 6)); T.wave("roll", c, T.n, r.u(5, 30), r.u(3, 6)); T.hold(r.u(1, 3)); }
  if (kind === "look") for (let i = 0; i < 5; i++) { T.go(r.u(0.4, 0.9), { z: r.u(-0.1, 0.12), x: r.u(0.05, 0.25), pitch: r.u(-45, 10) }); T.hold(r.u(0.8, 3)); T.go(r.u(0.4, 0.9), { z: 0, x: 0, pitch: r.n(3) }); T.hold(r.u(1, 4)); }
  if (kind === "sit") { T.go(r.u(1, 2.2), { z: -r.u(0.35, 0.5), pitch: 20, x: -0.2 }); T.go(0.6, { pitch: -8 }); T.hold(r.u(14, 25)); }
  if (kind === "fidget") for (let i = 0; i < 9; i++) { T.go(r.u(0.3, 0.9), { z: r.n(0.03), x: r.n(0.05), y: r.n(0.04), pitch: r.n(10), roll: r.n(8), yaw: r.n(10) }); T.hold(r.u(0.4, 3)); }
  if (kind === "march") for (let i = 0; i < 2; i++) { const c = T.n; T.hold(r.u(5, 10)); T.wave("z", c, T.n, r.u(0.015, 0.035), r.u(1.5, 2.6)); T.wave("y", c, T.n, 0.03, 0.9); T.hold(2); }
  if (kind === "cough") for (let i = 0; i < 5; i++) { const c = T.n; T.hold(1.2); for (let q = 0; q < 3; q++) { T.wave("x", c + q * 70, c + q * 70 + 50, r.u(0.005, 0.015), 4); T.wave("z", c + q * 70, c + q * 70 + 50, r.u(0.003, 0.01), 4); T.wave("pitch", c + q * 70, c + q * 70 + 60, r.u(2, 8), 3); } T.hold(r.u(1, 5)); }
  if (kind === "lean") for (let i = 0; i < 4; i++) { const a = r.u(15, 35), L = 0.45; T.go(r.u(0.8, 1.6), { pitch: a, x: L * Math.sin(a / 57.3), z: -L * (1 - Math.cos(a / 57.3)) }); T.hold(r.u(0.3, 2)); T.go(r.u(0.8, 1.6), { pitch: 0, x: 0, z: 0 }); T.hold(r.u(1, 3)); }
  T.hold(r.u(1, 3)); alive(r, T, 0, { hard: kind === "breathe" ? 1.6 : r.u(0, 0.6) });
  const mount = [90 + r.u(-35, 15), r.n(8), (r.p(0.3) ? 180 : 0) + r.n(6)], out = feel(r, T, mount, ph); return Object.assign(out, { go, n: 0, ends: [], who: kind, ph });
}
