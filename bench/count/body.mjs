// A person with a phone, made up: how the chest moves and turns, then what a phone there would report.
export function rng(seed) { let a = seed >>> 0; const r = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.u = (a, b) => a + (b - a) * r(); r.n = (s = 1) => s * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); r.pick = (l) => l[Math.floor(r() * l.length)]; r.p = (x) => r() < x; r.log = (a, b) => Math.exp(r.u(Math.log(a), Math.log(b))); return r; }
export const HZ = 200, DT = 1 / HZ, G = 9.80665, RAD = Math.PI / 180;

// One move from 0 to 1 in n steps: how people really do it varies, so the shape does too
export function profile(r, n, rough = 1) {
  const kind = r(), v = new Float64Array(n), skew = r.u(0.35, 0.65), flat = r.u(0.15, 0.6);
  for (let i = 0; i < n; i++) {
    let u = (i + 0.5) / n; u = u < skew ? (u / skew) * 0.5 : 0.5 + ((u - skew) / (1 - skew)) * 0.5;
    v[i] = kind < 0.4 ? u * u * (1 - u) * (1 - u) : kind < 0.65 ? Math.sin(Math.PI * u) ** 2 : kind < 0.85 ? Math.min(1, u / ((1 - flat) / 2), (1 - u) / ((1 - flat) / 2)) : Math.sin(Math.PI * u);
  }
  // Slow moves aren't smooth: small speeding up and slowing down, and a sticking point
  const T = n * DT, bumps = rough * 0.12 * Math.min(2.5, T);
  const f1 = r.u(0.8, 2), f2 = r.u(2, 4), p1 = r.u(0, 6.28), p2 = r.u(0, 6.28), st = r.u(0.3, 0.7), sd = r.p(0.3) ? r.u(0.1, 0.5) : 0;
  let s = 0; for (let i = 0; i < n; i++) { const u = i / n, t = i * DT; v[i] *= Math.max(0.05, 1 + bumps * (0.7 * Math.sin(6.28 * f1 * t + p1) + 0.4 * Math.sin(6.28 * f2 * t + p2)) - sd * Math.exp(-(((u - st) / 0.08) ** 2))); s += v[i]; }
  const x = new Float64Array(n); let c = 0; for (let i = 0; i < n; i++) { c += v[i] / s; x[i] = c; } return x;
}
export function smooth(x, sec) { // round the corners a body can't make (box twice)
  const w = Math.max(1, Math.round(sec * HZ / 2)), n = x.length; let a = x;
  for (let k = 0; k < 3; k++) { const o = new Float64Array(n); let s = 0; for (let i = -w; i <= w; i++) s += a[Math.min(n - 1, Math.max(0, i))]; for (let i = 0; i < n; i++) { o[i] = s / (2 * w + 1); s += a[Math.min(n - 1, i + w + 1)] - a[Math.max(0, i - w)]; } a = o; }
  return a;
}
// The tracks: z height (m), x forward (m), y sideways (m), pitch, roll, yaw (degrees) of the phone. Written piece by piece.
export class Tracks {
  constructor(r) { this.r = r; this.k = ["z", "x", "y", "pitch", "roll", "yaw"]; this.at = { z: 0, x: 0, y: 0, pitch: 0, roll: 0, yaw: 0 }; this.d = { z: [], x: [], y: [], pitch: [], roll: [], yaw: [] }; this.marks = []; this.n = 0; }
  hold(sec) { return this.go(sec, {}); }
  go(sec, to, rough = 1) { // each channel gets its own slightly different timing
    const n = Math.max(1, Math.round(sec * HZ)), r = this.r;
    for (const c of this.k) {
      const a = this.at[c], b = to[c] == null ? a : to[c]; if (a === b) { for (let i = 0; i < n; i++) this.d[c].push(a); continue; }
      const p = profile(r, n, rough); for (let i = 0; i < n; i++) this.d[c].push(a + (b - a) * p[i]); this.at[c] = b;
    }
    this.n += n; return this;
  }
  add(c, i, v) { if (i >= 0 && i < this.n) this.d[c][i] += v; }
  wave(c, from, to, amp, f, ph = 0) { for (let i = Math.max(0, from); i < Math.min(this.n, to); i++) { const e = Math.min(1, (i - from) / 40, (to - i) / 40); this.d[c][i] += e * amp * Math.sin(6.2832 * f * (i - from) * DT + ph); } }
  mark(k) { this.marks.push([this.n * DT * 1000, k]); }
}
const mul = (A, B) => A.map((_, i) => B[0].map((_, j) => A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j]));
const Rx = (a) => { const c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, -s], [0, s, c]]; }, Ry = (a) => { const c = Math.cos(a), s = Math.sin(a); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; }, Rz = (a) => { const c = Math.cos(a), s = Math.sin(a); return [[c, -s, 0], [s, c, 0], [0, 0, 1]]; };
const tv = (M, v) => [M[0][0] * v[0] + M[1][0] * v[1] + M[2][0] * v[2], M[0][1] * v[0] + M[1][1] * v[1] + M[2][1] * v[2], M[0][2] * v[0] + M[1][2] * v[1] + M[2][2] * v[2]]; // M' v
const X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// What a phone reports. mount = how it's held against the chest (degrees), ph = the phone's own habits.
export function phoneOf(r, harsh = 1) {
  return { bias: [r.n(0.05 * harsh), r.n(0.05 * harsh), r.n(0.07 * harsh)].map((x) => Math.max(-0.2, Math.min(0.2, x))), scale: 1 + r.n(0.004), noise: r.log(0.02, 0.08), gyro: [r.n(0.2), r.n(0.2), r.n(0.2)], gnoise: r.log(0.05, 0.3),
    fuse: r.p(0.75) ? "gyro" : r.p(0.7) ? "late" : "slow", tau: r.log(1, 6), late: r.u(0.04, 0.25), slow: r.log(0.15, 0.6), hz: r.pick([50, 50, 50, 60, 52]), jitter: r.u(0, 6), drop: r.p(0.5) ? r.u(0, 0.05) : 0, skew: r.u(0, 12), flip: r.p(0.3) ? -1 : 1, tremor: r.log(0.05, 0.6), tf: r.u(7.5, 12), tdeg: r.log(0.05, 0.4) };
}
export function feel(r, T, mount, ph) {
  const n = T.n, sw = T.soft || 0.05, s = (c, w) => smooth(Float64Array.from(T.d[c]), w), z = s("z", sw), x = s("x", 0.05), y = s("y", 0.05), pi = s("pitch", 0.05), ro = s("roll", 0.05), ya = s("yaw", 0.05);
  const M = mul(mul(Rz(mount[2] * RAD), Rx(mount[0] * RAD)), Ry(mount[1] * RAD)); // the phone in the body's frame
  const acc = (p, i) => (i < 1 || i >= n - 1 ? 0 : (p[i + 1] - 2 * p[i] + p[i - 1]) * HZ * HZ);
  let g = null, late = [], P = null, out = [], next = 0, trem = [r.u(0, 6), r.u(0, 6), r.u(0, 6)], amp = 1;
  const lp = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const t = i * DT; amp += (1 + r.n(0.6) - amp) * 0.02;
    const w = (k) => ph.tremor * Math.max(0, amp) * Math.sin(6.2832 * ph.tf * t * (1 + k * 0.03) + trem[k]), wd = (k) => ph.tdeg * Math.max(0, amp) * Math.sin(6.2832 * ph.tf * t * (1 - k * 0.04) + trem[k] * 2);
    // body axes: X right, Y up along the trunk... standing: Z up in the world. pitch leans forward about X
    const R = mul(mul(mul(Rz(ya[i] * RAD), Rx(-(pi[i] + wd(0)) * RAD)), Ry((ro[i] + wd(1)) * RAD)), M);
    const aw = [acc(y, i) + w(0), acc(x, i) + w(1), acc(z, i) + w(2) + G], f = tv(R, aw).map((v, k) => v * ph.scale + ph.bias[k] + r.n(ph.noise * 2)), up = tv(R, [0, 0, 1]);
    // the phone's own idea of which way is up
    if (!g) { g = up.slice(); lp.splice(0, 3, ...f); P = R; }
    if (ph.fuse === "gyro") {
      const D = mul([[P[0][0], P[1][0], P[2][0]], [P[0][1], P[1][1], P[2][1]], [P[0][2], P[1][2], P[2][2]]], R); // turned since the last step
      let om = [(D[2][1] - D[1][2]) / 2, (D[0][2] - D[2][0]) / 2, (D[1][0] - D[0][1]) / 2].map((v, k) => v + (ph.gyro[k] + r.n(ph.gnoise * 3)) * RAD * DT);
      const c = X(om, g), fl = Math.hypot(...f), k = DT / ph.tau; g = g.map((v, q) => v - c[q] + (f[q] / fl - v) * k); const l = Math.hypot(...g); g = g.map((v) => v / l);
    } else if (ph.fuse === "late") { late.push(up); const q = late[Math.max(0, late.length - 1 - Math.round(ph.late * HZ))]; g = g.map((v, k) => v + (q[k] - v) * 0.15); }
    else { const k = DT / ph.slow; for (let q = 0; q < 3; q++) lp[q] += (f[q] - lp[q]) * k; g = lp.map((v) => v / G); }
    P = R;
    if (t * 1000 >= next) {
      next += 1000 / ph.hz; if (r.p(ph.drop)) { if (r.p(0.15)) next += r.u(20, 120); continue; }
      const q = g.map((v) => v * G), a = f.map((v, k) => v - q[k]); out.push([1000 + t * 1000 + r.u(0, ph.jitter), q[0] * ph.flip, q[1] * ph.flip, q[2] * ph.flip, a[0] * ph.flip, a[1] * ph.flip, a[2] * ph.flip]);
    }
  }
  const mid = (z.reduce ? z : z); return { s: out, z: mid, pitch: pi };
}
// Life in the background: breathing, swaying, and heavier breathing as it gets hard
export function alive(r, T, from = 0, o = {}) {
  const n = T.n, f = r.u(0.2, 0.35), a = r.u(0.002, 0.006), bp = r.u(0.3, 1.2), sw = r.u(0.1, 0.4), sp = r.u(0.2, 1); let ph = r.u(0, 6), s1 = r.u(0, 6), s2 = r.u(0, 6);
  for (let i = 0; i < n; i++) {
    const hard = o.hard ? Math.min(1, (i / n) * o.hard) : 0; ph += 6.2832 * (f + hard * 0.35) * DT; s1 += 6.2832 * sw * DT; s2 += 6.2832 * sw * 1.7 * DT;
    const b = Math.sin(ph), k = 1 + hard * 2.2; T.d.z[i] += a * k * b; T.d.x[i] += a * 1.2 * k * b + 0.006 * sp * Math.sin(s1); T.d.pitch[i] += -bp * k * b * 0.7 + sp * Math.sin(s1 + 1); T.d.y[i] += 0.005 * sp * Math.sin(s2); T.d.roll[i] += sp * 0.6 * Math.sin(s2 + 2);
  }
}
