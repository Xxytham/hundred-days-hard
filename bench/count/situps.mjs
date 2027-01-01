import { rng, Tracks, alive, feel, phoneOf, HZ } from "./body.mjs";
const arc = (T, L) => { for (let i = 0; i < T.n; i++) { const p = T.d.pitch[i] * 0.0174533; T.d.z[i] += L * Math.cos(p); T.d.x[i] += L * Math.sin(p); } };
export const holdOf = (r) => [90 + (r.p(0.25) ? r.u(-60, 25) : r.u(-25, 12)), r.n(8), (r.p(0.3) ? 180 : 0) + r.n(8) + (r.p(0.2) ? 90 : 0)];
// pitch: -90 lying on the back, 0 sitting straight, more = leaning over the knees
export function situps(seed, o = {}) {
  const r = rng(seed * 3 + 5), T = new Tracks(r), N = o.n || Math.round(r.u(3, 25)), who = r.pick(["full", "full", "old", "crunch", "fast"]);
  const lie = -90 + r.u(0, 18), range = who === "crunch" ? r.u(27, 45) : who === "old" ? r.u(45, 85) : r.u(60, 110), vary = r.u(0.04, 0.14), tired = r.u(0, 0.5), L = r.u(0.32, 0.5);
  let up = who === "fast" ? r.u(0.45, 0.8) : who === "old" ? r.u(1, 2.6) : r.u(0.7, 1.7), down = up * r.u(0.7, 1.5); const top = r.p(0.5) ? r.u(0, 0.2) : r.u(0.1, 1.5), bot = r.p(0.4) ? r.u(0, 0.15) : r.u(0.1, 1.6), short = r.p(0.25) ? r.u(0.08, 0.28) * range : 0; // some never go all the way back down
  T.at.pitch = lie; if (o.pre) o.pre(r, T, lie); /* the rest before it (rest.mjs) */ const go = 1000 + T.n / HZ * 1000; T.hold(o.lead || r.u(0.4, 2.5)); const ends = [], endsUp = r.p(0.2), slip = r.n(12); let ro = 0;
  for (let k = 0; k < N; k++) {
    const h = 1 + tired * (k / Math.max(8, N)), v = () => Math.max(0.7, 1 + r.n(vary)), a = range * Math.min(1.2, v()) * (1 - 0.12 * tired * k / N), last = k === N - 1;
    T.go(up * h * v(), { pitch: Math.max(T.at.pitch + 20, lie + a + slip * k / N), roll: ro + r.n(3), y: r.n(0.01) }); T.hold(top * v() * h * (r.p(0.05) ? r.u(2, 4) : 1));
    if (last && endsUp) { T.hold(r.u(2, 4)); ends.push(1000 + T.n / HZ * 1000 - 1500); break; }
    T.go(down * h * v(), { pitch: lie + slip * k / N + (last ? 0 : short) + r.n(1.5), roll: ro + r.n(1.5) }); ends.push(1000 + T.n / HZ * 1000);
    T.hold(bot * v() * h * (r.p(0.07) ? r.u(2, 4) : 1));
    if (!last && r.p(0.06)) { ro = r.n(5); T.go(r.u(0.3, 0.8), { pitch: T.at.pitch + r.n(5), roll: ro, yaw: r.n(6) }); }
    if (r.p(0.04)) { const c = T.n; T.hold(0.9); for (let q = 0; q < 2; q++) T.wave("pitch", c + q * 70, c + q * 70 + 60, r.u(3, 9), 3); }
  }
  // Done: a rest, then often they sit up to get to the phone, and stay up
  T.hold(r.u(1.5, 4)); if (!endsUp && r.p(0.6)) { T.hold(r.u(1, 4)); T.go(r.u(0.8, 1.8), { pitch: r.u(-25, 10), roll: r.n(6) }); T.hold(r.u(1, 4)); }
  alive(r, T, 0, { hard: r.u(0.3, 1.4) }); const P = Float64Array.from(T.d.pitch); arc(T, L);
  const ph = phoneOf(r), out = feel(r, T, holdOf(r), ph), tr = P.map((p) => Math.max(0, Math.min(1, (p - lie) / range)));
  return Object.assign(out, { go, n: N, ends, who, D: range, true: tr, ph, info: { up: +up.toFixed(1), down: +down.toFixed(1), top: +top.toFixed(1), bot: +bot.toFixed(1), short: +short.toFixed(0), endsUp } });
}
export const SIT = ["lie", "breathe", "cough", "grip", "roll", "peek", "getup", "table", "shake", "laugh", "seated", "stretch"];
export function nosit(seed, kind) {
  const r = rng(seed * 11 + 3), T = new Tracks(r), L = r.u(0.32, 0.5), lie = -90 + r.u(0, 18); kind = kind || SIT[seed % SIT.length]; T.at.pitch = lie; T.hold(r.u(0.4, 2));
  if (kind === "lie" || kind === "breathe") T.hold(40);
  if (kind === "cough") for (let i = 0; i < 6; i++) { const c = T.n; T.hold(1.3); for (let q = 0; q < 3; q++) { T.wave("pitch", c + q * 75, c + q * 75 + 65, r.u(3, 12), 3); T.wave("z", c + q * 75, c + q * 75 + 65, r.u(0.005, 0.02), 4); } T.hold(r.u(1, 5)); }
  if (kind === "grip") for (let i = 0; i < 8; i++) { T.go(r.u(0.3, 1), { pitch: lie + r.n(9), roll: r.n(8), yaw: r.n(12) }); T.hold(r.u(0.4, 4)); }
  if (kind === "roll") { T.go(r.u(1, 2), { roll: r.pick([-1, 1]) * r.u(60, 100) }); T.hold(12); }
  if (kind === "peek") for (let i = 0; i < 3; i++) { T.hold(r.u(2, 5)); const c = T.n; T.go(r.u(0.4, 0.8), { pitch: lie + r.u(8, 18) }); T.hold(r.u(0.5, 2)); T.go(r.u(0.4, 0.8), { pitch: lie }); }
  if (kind === "getup") { T.hold(r.u(1, 4)); T.go(r.u(1, 2), { pitch: r.u(-10, 20) }); T.hold(r.u(0.5, 2)); T.go(r.u(1, 2), { z: 0.7, pitch: 25 }); T.go(0.6, { pitch: 0 }); const c = T.n; T.go(8, { x: 6 }); T.wave("z", c, T.n, r.u(0.015, 0.03), r.u(1.6, 2.2)); T.go(1, { pitch: -90 + r.n(3), z: 0.4 }); T.hold(6); }
  if (kind === "table") { T.go(r.u(1, 1.6), { pitch: r.u(-10, 20) }); T.hold(r.u(6, 20)); T.hold(8); }
  if (kind === "shake") for (let i = 0; i < 4; i++) { const c = T.n; T.hold(r.u(0.8, 1.6)); T.wave("pitch", c, T.n, r.u(10, 35), r.u(3, 6)); T.wave("roll", c, T.n, r.u(10, 35), r.u(3, 6)); T.wave("z", c, T.n, r.u(0.01, 0.05), r.u(3, 6)); T.hold(r.u(1, 3)); }
  if (kind === "laugh") for (let i = 0; i < 3; i++) { const c = T.n; T.hold(r.u(2, 5)); T.wave("pitch", c, T.n, r.u(1, 5), r.u(3, 5)); T.wave("z", c, T.n, r.u(0.003, 0.01), r.u(3, 5)); T.hold(r.u(2, 5)); }
  if (kind === "seated") { T.go(1.4, { pitch: r.u(-15, 15) }); for (let i = 0; i < 6; i++) { T.go(r.u(0.5, 1.5), { pitch: r.u(-25, 15), roll: r.n(8) }); T.hold(r.u(0.5, 4)); } }
  if (kind === "stretch") for (let i = 0; i < 3; i++) { T.go(r.u(1, 3), { pitch: lie - r.u(0, 6), roll: r.n(12), yaw: r.n(20) }); T.hold(r.u(1, 4)); }
  T.hold(r.u(1, 3)); alive(r, T, 0, { hard: kind === "breathe" ? 1.6 : r.u(0, 0.8) }); for (let i = 0; i < T.n; i++) { const p = T.d.pitch[i] * 0.0174533; T.d.z[i] += L * Math.cos(p); T.d.x[i] += L * Math.sin(p); }
  const ph = phoneOf(r), out = feel(r, T, holdOf(r), ph); return Object.assign(out, { n: 0, ends: [], who: kind, ph });
}
