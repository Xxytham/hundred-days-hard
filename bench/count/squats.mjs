import { rng, Tracks, alive, feel, phoneOf, HZ } from "./body.mjs";
// The seconds before "go": the phone comes from in front of the face to the chest, then they wait
export function ready(r, T) { T.at.pitch = r.u(-45, -10); T.at.z = r.u(-0.05, 0.15); T.at.x = r.u(0.1, 0.25); T.hold(r.u(0.2, 1)); T.go(r.u(0.5, 1), { pitch: 0, z: 0, x: 0 }); T.hold(r.u(2.2, 4)); }
// A set of squats by somebody: returns the samples, how many there were, and when each ended
export function squats(seed, o = {}) {
  const dad = o.dad, r = rng(seed), T = new Tracks(r), N = o.n || Math.round(r.u(3, 20)), who = dad ? "dad" : o.who || r.pick(["young", "mid", "old", "old", "slow"]);
  const D = o.deep || dad && r.u(0.2, 0.42) || (who === "young" ? r.u(0.3, 0.6) : who === "mid" ? r.u(0.25, 0.5) : r.u(0.22, 0.42)), lean = r.u(5, 40) * Math.min(1, D / 0.35);
  let down = dad ? r.u(1.5, 3.5) : who === "young" ? r.u(0.5, 1.2) : who === "mid" ? r.u(0.7, 1.8) : who === "old" ? r.u(1, 2.6) : r.u(1.6, 3), up = down * r.pick([r.u(0.55, 1.05), r.u(0.8, 1.5)]); up = Math.max(0.45, D * 1.15, up); down = Math.max(down, D * 1.15);
  const bot = dad ? r.pick([0, r.u(0.2, 2.2)]) : r.p(0.5) ? 0 : r.u(0, who === "slow" ? 1.8 : 1), top = r.p(0.35) ? r.u(0, 0.15) : r.u(0.1, who === "young" ? 0.8 : 1.8), vary = r.u(0.04, 0.14), tired = r.u(0, 0.5), drift = r.u(-6, 6), L = r.u(0.35, 0.55);
  const pitch0 = 0; { const all = (down + bot + up) * (1 + tired / 2), k = dad ? r.u(4.5, 8) / all : Math.min(1, 6.5 / all); down *= k; up *= k; } if (o.pre) o.pre(r, T); /* what they did before, in the rest (rest.mjs) */ ready(r, T); const go = 1000 + T.n / HZ * 1000; T.hold(o.lead || r.u(0.3, 2.5)); const ends = [];
  for (let k = 0; k < N; k++) {
    const h = 1 + tired * (k / Math.max(8, N)), v = () => Math.max(0.65, 1 + r.n(vary)), d = Math.max(0.2, D * Math.min(1.25, v())), ln = lean * v(), base = T.at.z, p0 = T.at.pitch;
    const drop = d, fwd = L * Math.sin(ln * 0.01745) - d * 0.35;
    T.go(down * h * v(), { z: base - drop, pitch: p0 + ln, x: T.at.x + fwd }); if (bot) T.hold(bot * v() * h); else if (r.p(0.3)) T.hold(r.u(0, 0.15));
    T.go(up * h * v(), { z: base + r.n(0.008), pitch: drift * (k + 1) / N + r.n(1.5), x: T.at.x - fwd }); ends.push(T.n / HZ * 1000 + 1000);
    const from = T.n; T.hold(top * v() * h * (r.p(0.06) ? r.u(2, 5) : 1));
    // now and then: a new grip, a cough, a small step, a wobble at the top
    if (r.p(0.08)) T.go(r.u(0.3, 0.8), { pitch: T.at.pitch + r.n(8), roll: r.n(6), z: T.at.z + r.n(0.015) });
    if (r.p(0.04)) { const c = T.n; T.hold(0.8); for (let q = 0, m = r.pick([1, 2, 3]); q < m; q++) T.wave("x", c + q * 60, c + q * 60 + 50, r.u(0.003, 0.01), 4); }
    if (r.p(0.05)) { const c = T.n; T.go(1, { x: T.at.x + r.n(0.12), y: T.at.y + r.n(0.08) }); T.wave("z", c, T.n, r.u(0.01, 0.025), 2); }
    if (r.p(0.06)) { const c = T.n; T.hold(r.u(0.6, 1.2)); T.wave("y", c, T.n, r.u(0.01, 0.04), r.u(0.5, 1)); T.wave("roll", c, T.n, r.u(1, 4), r.u(0.5, 1)); }
  }
  T.hold(o.tail || r.u(1, 3)); alive(r, T, 0, { hard: r.u(0.3, 1.2) });
  // Held to the chest: screen out or in, portrait or on its side, tipped a bit so it can be read
  const mount = [90 + r.u(-35, 15), r.n(8), (r.p(0.3) ? 180 : 0) + r.n(6) + (r.p(0.15) ? 90 : 0)], ph = Object.assign(phoneOf(r, o.harsh || 1), o.ph || {}), out = feel(r, T, mount, ph);
  return Object.assign(out, { go, n: N, ends, who, D, down, up, bot, top, ph, mount });
}
