/* ink.js: the brush and the figure.
   Everything in the film is drawn from here: strokes with a pressing hand (thick, thin, dry at the
   end), and a figure posed by where its hips, neck, hands and feet are. Knees and elbows are worked
   out. Stage units: x to the right from the middle of the stage, y up from the ground. */
'use strict';

const PAGE_W = 350, PAGE_H = 330;     // one page, in its own units
const GROUND = 284, CENTRE = 198, SCALE = 1.3;     // where the stage sits on it (right of the middle: the left is lost in the gutter)

// ---------- small maths ----------
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rad = d => d * Math.PI / 180;
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const len = a => Math.hypot(a[0], a[1]);
const unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
const perp = a => [-a[1], a[0]];
const turn = (a, deg) => { const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)); return [a[0] * c - a[1] * s, a[0] * s + a[1] * c]; };

function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function wobble(seed) {                // smooth noise, -1 to 1
  const r = rng(seed), v = []; for (let i = 0; i < 64; i++) v.push(r() * 2 - 1);
  return t => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return lerp(v[i & 63], v[(i + 1) & 63], u); };
}

// a smooth line through the points, sampled every `step` units
function spline(pts, closed, step) {
  const n = pts.length, out = [];
  if (n < 2) return pts.slice();
  const at = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    const m = Math.max(2, Math.ceil(len(sub(c, b)) / step));
    for (let j = 0; j < m; j++) {
      const t = j / m, t2 = t * t, t3 = t2 * t;
      const k0 = -0.5 * t3 + t2 - 0.5 * t, k1 = 1.5 * t3 - 2.5 * t2 + 1, k2 = -1.5 * t3 + 2 * t2 + 0.5 * t, k3 = 0.5 * t3 - 0.5 * t2;
      out.push([a[0] * k0 + b[0] * k1 + c[0] * k2 + d[0] * k3, a[1] * k0 + b[1] * k1 + c[1] * k2 + d[1] * k3]);
    }
  }
  if (!closed) out.push(pts[n - 1].slice());
  return out;
}
const poly = (pts, step) => {          // straight runs, sampled
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) { const m = Math.max(1, Math.ceil(len(sub(pts[i + 1], pts[i])) / step)); for (let j = 0; j < m; j++) out.push(mix(pts[i], pts[i + 1], j / m)); }
  out.push(pts[pts.length - 1].slice()); return out;
};

// two bones from a to b; `bend` +1 or -1 picks the side the joint goes to
function joint(a, b, l1, l2, bend) {
  let d = sub(b, a), L = len(d); const max = (l1 + l2) * 0.999;
  if (L > max) { L = max; }
  if (L < Math.abs(l1 - l2) + 0.5) L = Math.abs(l1 - l2) + 0.5;
  const u = unit(d), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  return add(add(a, mul(u, x)), mul(perp(u), h * bend));
}
const reach = (a, b, max) => { const d = sub(b, a), L = len(d); return L > max ? add(a, mul(d, max / L)) : b; };

// ---------- the sheet of strokes ----------
// Strokes are kept as a list, in the order a hand would make them, so a page can be drawn live.
class Sheet {
  constructor(seed) { this.seed = seed; this.n = 0; this.ops = []; this.boil = 0.5; this.stage({}); }
  stage(o) { this.px = CENTRE + (o.x || 0); this.py = GROUND - (o.y || 0); this.s = SCALE * (o.s || 1); this.r = o.r || 0; return this; }
  at(p) { const q = this.r ? turn(p, this.r) : p; return [this.px + q[0] * this.s, this.py - q[1] * this.s]; }
  line(pts, o) {                       // sample, move to the page, and let it wobble like a hand
    const w = wobble(this.seed * 131 + (++this.n) * 17), w2 = wobble(this.seed * 71 + this.n * 29), b = (o.boil == null ? this.boil : o.boil) * Math.sqrt(this.s);
    const src = o.straight ? poly(pts, 5) : spline(pts, o.closed, 3.2);
    return src.map((p, i) => { const q = this.at(p); return [q[0] + w(i * 0.22) * b, q[1] + w2(i * 0.22) * b]; });
  }
  // one stroke of the brush. w = width, a/b = how much of it tapers in and out
  ink(pts, w, o = {}) {
    const p = this.line(pts, o), n = p.length; if (n < 2) return this;
    const wn = wobble(this.seed * 37 + this.n * 53), W = w * Math.pow(this.s, 0.85), a = o.a == null ? 0.18 : o.a, b = o.b == null ? 0.3 : o.b;
    const L = [], R = []; let run = 0; const lens = [0]; for (let i = 1; i < n; i++) lens.push(run += len(sub(p[i], p[i - 1])));
    for (let i = 0; i < n; i++) {
      const t = run ? lens[i] / run : 0, d = unit(sub(p[Math.min(n - 1, i + 1)], p[Math.max(0, i - 1)]));
      const nib = o.flat ? 1 : 0.68 + 0.52 * Math.abs(Math.sin(Math.atan2(d[1], d[0]) + 0.62));
      const tip = (a ? clamp(0.16 + 0.84 * Math.pow(t / a, 0.7), 0, 1) : 1) * (b ? clamp(0.1 + 0.9 * Math.pow((1 - t) / b, 0.75), 0, 1) : 1);
      const h = W * 0.5 * nib * tip * (1 + 0.16 * wn(lens[i] / (9 * this.s + W * 1.6))) * (o.press ? o.press(t) : 1);
      const q = perp(d); L.push([p[i][0] + q[0] * h, p[i][1] + q[1] * h]); R.push([p[i][0] - q[0] * h, p[i][1] - q[1] * h]);
    }
    const shape = L.concat(R.reverse()), fat = o.press ? W * Math.max(o.press(0), o.press(0.5), o.press(0.8)) : W;
    if (o.halo) this.ops.push({ k: 'bare', shape, halo: o.halo * this.s });
    this.ops.push({ k: 'ink', shape, path: p, w: fat * 1.3, len: run, red: !!o.red, tone: o.tone || 1 });
    if (o.dry && W > 5) this.dry(p, lens, run, W, o);
    if (o.grain) this.grain(p, lens, run, o);
    return this;
  }
  dry(p, lens, run, W, o) {            // the brush runs out: bare streaks along the end of the stroke
    const r = rng(this.seed * 91 + this.n), k = Math.round(W * 0.9);
    for (let i = 0; i < k; i++) {
      const off = (r() * 2 - 1) * W * 0.5, t0 = 1 - o.dry * (0.35 + r() * 0.65), t1 = Math.min(1, t0 + 0.12 + r() * o.dry), pts = [];
      for (let j = 0; j < p.length; j++) { const t = lens[j] / run; if (t < t0 || t > t1) continue; const d = unit(sub(p[Math.min(p.length - 1, j + 1)], p[Math.max(0, j - 1)])), q = perp(d); pts.push([p[j][0] + q[0] * off, p[j][1] + q[1] * off]); }
      if (pts.length > 2) this.ops.push({ k: 'streak', path: pts, w: 0.35 + r() * 1.1 });
    }
  }
  grain(p, lens, run, o) {             // the bristles leave a few light hairs along a wide stroke
    const r = rng(this.seed * 57 + this.n), k = Math.round(3 + 4 * o.grain);
    for (let i = 0; i < k; i++) {
      const off = (r() * 2 - 1) * 0.42, t0 = r() * 0.6, t1 = t0 + 0.2 + r() * 0.45, pts = [];
      for (let j = 0; j < p.length; j++) { const t = lens[j] / run; if (t < t0 || t > t1) continue; const d = unit(sub(p[Math.min(p.length - 1, j + 1)], p[Math.max(0, j - 1)])), q = perp(d), h = off * o.press(t) * this.s; pts.push([p[j][0] + q[0] * h, p[j][1] + q[1] * h]); }
      if (pts.length > 2) this.ops.push({ k: 'streak', path: pts, w: (0.25 + r() * 0.55) * this.s });
    }
  }
  hairs(path, width, amount) {
    const p = this.line(path, { boil: 0.3 }), lens = [0]; let run = 0; for (let i = 1; i < p.length; i++) lens.push(run += len(sub(p[i], p[i - 1])));
    if (run) this.grain(p, lens, run, { grain: amount, press: width });
  }
  fill(pts, o = {}) {                  // solid black
    const p = this.line(pts, { closed: true, ...o }); let run = 0; for (let i = 1; i < p.length; i++) run += len(sub(p[i], p[i - 1]));
    this.ops.push({ k: 'fill', shape: p, path: p, len: run * 0.6, red: !!o.red, tone: o.tone || 1 }); return this;
  }
  bare(pts, o = {}) {                  // bare paper, so what's in front hides what's behind
    this.ops.push({ k: 'bare', shape: this.line(pts, { closed: true, ...o, boil: 0 }), halo: (o.halo || 0) * this.s }); return this;
  }
  hoop(pts, w, o = {}) { this.bare(pts, o); const c = pts.concat([pts[0]]); return this.ink(o.straight ? c : ringOpen(pts), w, { a: 0.08, b: 0.12, ...o, closed: false }); }
  // several shapes with one outline round them all: ink first, a little fat and a little low and to
  // the right (so the line is thin where the light is and thick in the shade), then bare paper on top
  outline(shapes, w, o = {}) {
    const P = shapes.map(s => this.line(s, { closed: true, ...o })), dx = (o.dx == null ? 0.75 : o.dx) * this.s, dy = (o.dy == null ? 0.8 : o.dy) * this.s;
    for (const p of P) this.ops.push({ k: 'bare', shape: p, halo: ((o.halo == null ? 1.3 : o.halo) + w) * this.s });
    for (const p of P) { let run = 0; for (let i = 1; i < p.length; i++) run += len(sub(p[i], p[i - 1])); const q = p.map(v => [v[0] + dx, v[1] + dy]); this.ops.push({ k: 'fill', shape: q, path: q.concat([q[0]]), len: run, fat: w * 2 * this.s, w: (w * 2 + 4) * this.s }); }
    for (const p of P) this.ops.push({ k: 'bare', shape: p, halo: 0 });
    return this;
  }
  dot(p, r) { const c = []; for (let i = 0; i < 7; i++) c.push(add(p, turn([r, 0], i * 360 / 7))); return this.fill(c); }
}
const ringOpen = pts => { const n = pts.length, c = pts.concat([pts[0], mix(pts[0], pts[1], 0.35)]); return c; };
const oval = (c, rx, ry, deg = 0, n = 10) => { const o = []; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; o.push(add(c, turn([Math.cos(t) * rx, Math.sin(t) * ry], deg))); } return o; };

// a limb: a tube with a width along it. Gives both sides.
function tube(path, width) {
  const L = [], R = [], n = path.length;
  for (let i = 0; i < n; i++) { const d = unit(sub(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)])), q = perp(d), h = width(i / (n - 1)); const a = Array.isArray(h) ? h : [h, h]; L.push(add(path[i], mul(q, a[0]))); R.push(add(path[i], mul(q, -a[1]))); }
  return { L, R, all: L.concat(R.slice().reverse()) };
}
const bent = (a, j, b, soft = 0.2) => spline([a, mix(a, j, 1 - soft), mix(j, mix(mix(a, j, 1 - soft), mix(j, b, soft), 0.5), 0.35), mix(j, b, soft), b], false, 4);
const ramp = (...k) => t => { const x = t * (k.length - 1), i = Math.min(k.length - 2, Math.floor(x)); return lerp(k[i], k[i + 1], x - i); };

// ---------- the figure ----------
// A brush figure: every part is one stroke, pressed and lifted. What's behind is painted in thinned
// ink, what's in front in black, and the strokes don't quite touch where they'd meet.
const BODY = { thigh: 31, shin: 30, ankle: 4, upper: 23, fore: 23, head: 9.5 };

/* pose:
   hip, neck       where they are
   bow             how much the back bends (+ hunches toward the front)
   f               which way it faces: 1 right, -1 left, 0 toward us
   head            tilt in degrees (+ clockwise), nod 0..1 = the face goes down, the hair comes forward
   L, R            hands; EL, ER elbow side (+1/-1) or a point; GL, GR or grip: 'open' 'fist' 'palm' 'none'
   FL, FR          soles of the feet; KL, KR knee side or a point; TL, TR = foot tilt; DL, DR = where the toes point (-1..1)
   b               how strong it has become, 0..1
   tuft, hem       how far the hair and the shirt trail behind
   old             the older one: round, thinned ink, a cap
   mid(sheet)      something drawn between the body and the hands (the bar) */
function figure(S, p) {
  const f = p.f || 0, side = Math.sqrt(Math.max(0, 1 - f * f)), dir = f < 0 ? -1 : 1, b = p.b || 0, old = p.old, prof = Math.abs(f) > 0.35;
  const spine = sub(p.neck, p.hip), up = unit(spine), out = [up[1], -up[0]];     // out = screen right when upright
  const sw = lerp(9, 12.5, b) * side + (old ? 1 : 0), hw = 5 * side;
  const sh = add(p.neck, mul(up, -4));
  const sL = add(sh, mul(out, -sw + (prof ? -1 * dir : 0))), sR = add(sh, mul(out, sw + (prof ? 1.5 * dir : 0)));
  const hL = add(p.hip, mul(out, -hw)), hR = add(p.hip, mul(out, hw));
  const near = f > 0.35 ? 'L' : f < -0.35 ? 'R' : null, far = near === 'L' ? 'R' : near === 'R' ? 'L' : null;
  const hem = p.hem || [0, 0], tuft = p.tuft || [0, 0];
  const B = BODY, st = p.stretch || 1, armL = (B.upper + B.fore) * st, legL = B.thigh + B.shin;
  const tone = k => old ? (k === far ? 0.34 : 0.62) : (k === far ? 0.5 : 1);

  const arm = {}, leg = {};
  for (const k of ['L', 'R']) {
    const s = k === 'L' ? sL : sR, h = reach(s, p[k], armL), e = p['E' + k];
    let elbow = Array.isArray(e) ? e : joint(s, h, B.upper * st, B.fore * st, e == null ? 1 : e);
    if (e == null && !prof) {          // from the front an elbow points away from the body
      const o = joint(s, h, B.upper * st, B.fore * st, -1), w = v => (v[0] * out[0] + v[1] * out[1]) * (k === 'L' ? -1 : 1); if (w(o) > w(elbow)) elbow = o;
    }
    arm[k] = { s, h, e: elbow };
    const q = k === 'L' ? hL : hR, sole = p['F' + k], tilt = p['T' + k] || 0, d = p['D' + k] == null ? (prof ? dir : (k === 'L' ? -0.55 : 0.55)) : p['D' + k];
    const an = p['A' + k] || add(sole, turn([0, B.ankle], tilt * (d < 0 ? -1 : 1))), a = reach(q, an, legL), kn = p['K' + k];
    leg[k] = { q, a, tilt, d, k: Array.isArray(kn) ? kn : joint(q, a, B.thigh, B.shin, kn == null ? (prof ? dir : (k === 'L' ? -1 : 1)) : kn) };
  }
  // a stroke with its own thickness along the way
  const stroke = (pts, w, t, o = {}) => S.ink(pts, 1, { a: 0, b: 0, flat: 1, press: w, tone: t, ...o });

  // a whole limb in one go. `w` are the widths along it, evenly spaced from the root to the tip
  const limb = (path, w, k, grain) => {
    const t = tube(path, x => ramp(...w)(x) / 2), a = path[0], z = path[path.length - 1], n = path.length, d0 = unit(sub(a, path[1])), d1 = unit(sub(z, path[n - 2]));
    const shape = t.L.concat([add(z, mul(d1, w[w.length - 1] * 0.4))], t.R.slice().reverse(), [add(a, mul(d0, w[0] * 0.42))]);
    if (k !== far) S.bare(shape, { halo: old ? 1.1 : 1.3 }); else S.bare(shape);
    S.fill(shape, { boil: 0.4, tone: tone(k) });
    if (grain && k !== far) S.hairs(path, x => ramp(...w)(x) * 0.8, grain);
  };
  const drawLeg = (k) => {
    const g = leg[k], t = tone(k), m = 1 + b * 0.2, d = g.d, s = d < 0 ? -1 : 1, wd = Math.abs(d), P = (x, y) => add(g.a, turn([x * s, y], g.tilt * s));
    const sd = unit(sub(g.a, g.k)), bulge = mul(perp(sd), (prof ? -dir : (k === 'L' ? 1 : -1)) * -1.4);
    // foot: a heavy dab, heel to toe
    const foot = wd < 0.3 ? [P(-3, 1), P(-5, -3.4), P(0, -4.4), P(5, -3.4), P(3, 1)] : [P(-2.6, 1.8), P(-4.8, -2), P(-3.6, -4.4), P(2, -4.4), P(lerp(5, 12.6, wd), -4.6), P(lerp(6.4, 14.4, wd), -2.8), P(lerp(4, 9, wd), -0.4), P(2.4, 1.8)];
    S.bare(foot, { halo: k === far ? 0 : 0.8 }); S.fill(foot, { boil: 0.35, tone: t });
    const path = spline([g.q, mix(g.q, g.k, 0.5), mix(g.q, g.k, 0.9), add(mix(g.k, g.a, 0.16), mul(bulge, 0.5)), add(mix(g.k, g.a, 0.42), bulge), mix(g.k, g.a, 0.75), g.a], false, 3.2);
    limb(path, old ? [13, 14, 13.4, 12, 11.4, 11, 10.4, 10] : [10 + b * 3, 11 + b * 4.6, 11.6 + b * 4, 8.6 + b * 3, 5.2 + b * 1.6, 5.8 + b * 2.6, 6 + b * 3, 4.2 + b * 1.6, 3 + b * 0.6, 2.9 + b * 0.6], k, 0);
    if (!old && k !== far) S.hairs([g.q, mix(g.q, g.k, 0.5), mix(g.q, g.k, 0.86)], () => 9 + b * 3, 0.3);
  };
  const drawArm = (k) => {
    const a = arm[k], m = 1 + b * 0.6, path = spline([a.s, mix(a.s, a.e, 0.5), mix(a.s, a.e, 0.92), mix(a.e, a.h, 0.1), mix(a.e, a.h, 0.4), a.h], false, 3);
    limb(path, old ? [9, 9.4, 9, 8.4, 8, 7.4, 6] : [5.6 + b * 4.4, 6 + b * 6, 5 + b * 4, 3.8 + b * 2.6, 4.8 + b * 4, 3.8 + b * 2.4, 2.5 + b], k, 0);
  };
  const hand = (k) => {                // a dab of ink
    const a = arm[k], t = tone(k), d = unit(sub(a.h, a.e)), g = p['G' + k] || p.grip || 'open', q = perp(d), s = (k === 'L' ? 1 : -1) * (p['H' + k] || 1);
    if (g === 'none') return;
    if (g === 'fist') { const o = oval(add(a.h, mul(d, 1.8)), 4, 4.3, 0, 8); S.bare(o, { halo: 1.1 }); S.fill(o, { boil: 0.3, tone: t }); return; }
    if (g === 'palm') {                // fingers spread
      const o = add(a.h, mul(d, 1.5)); S.fill(oval(o, 3, 3.8, Math.atan2(d[1], d[0]) * 57.3 - 90, 8), { boil: 0.3, tone: t });
      for (const e of [-0.8, -0.1, 0.6]) S.ink([o, add(o, add(mul(d, 9.6 - Math.abs(e) * 1.6), mul(q, e * 7)))], 2.6, { a: 0, b: 0.5, tone: t, halo: 0.01 });
      S.ink([o, add(o, add(mul(q, 6.6 * s), mul(d, 2)))], 2.6, { a: 0, b: 0.5, tone: t, halo: 0.01 }); return;
    }
    const o = [add(a.h, mul(q, 1.4)), add(a.h, add(mul(d, 3.4), mul(q, 2.6))), add(a.h, add(mul(d, 7.6), mul(q, 0.4))), add(a.h, add(mul(d, 4), mul(q, -2.6))), add(a.h, mul(q, -1.4))];
    S.bare(o, { halo: k === far ? 0 : 0.9 }); S.fill(o, { boil: 0.3, tone: t }); S.ink([add(a.h, mul(d, 1)), add(a.h, add(mul(q, 4 * s), mul(d, 4)))], 2, { a: 0, b: 0.5, tone: t, halo: 0.01 });
  };

  const torso = () => {
    const mid = add(mix(p.hip, p.neck, 0.5), mul(out, -(p.bow || 0) * dir * (prof ? 1 : 0.4)));
    const top = add(p.neck, mul(up, 0.5)), low = add(add(p.hip, mul(up, -4)), mul(hem, 0.4));
    if (old) {
      const c = prof ? 2.5 * dir : 0, path = spline([top, mix(p.neck, mid, 0.5), add(mid, mul(out, c)), add(mix(mid, low, 0.6), mul(out, c)), low], false, 3);
      const t = tube(path, x => ramp(3.4, lerp(8.6, 11, side), lerp(12.6, 14.5, side), lerp(14.4, 16.4, side), lerp(13.6, 15.6, side), lerp(9, 11, side))(x)), sh_ = t.L.concat(t.R.slice().reverse());
      S.bare(sh_, { halo: 1.4 }); S.fill(sh_, { boil: 0.4, tone: 0.62 }); return;
    }
    const path = spline([top, mix(p.neck, mid, 0.5), mid, mix(mid, low, 0.55), low], false, 3);
    const wf = ramp(2.4, lerp(6.4, 9.4, side) + b * 3, lerp(7.6, 9.8, side) + b * 4.4, lerp(7.2, 8.8, side) + b * 3, lerp(6.4, 7.8, side) + b * 1.4, lerp(7, 8.6, side) + b * 0.6, lerp(7, 8.6, side) + b * 0.6), t = tube(path, wf);
    const shape = t.L.concat(t.R.slice().reverse()); S.bare(shape, { halo: 1.4 }); S.fill(shape, { boil: 0.4 }); S.hairs(path, x => wf(x) * 1.7, 1.2);
    // the shirt tail
    const tail = prof ? -dir : 1; S.ink([add(p.hip, mul(out, 6 * tail)), add(add(p.hip, mul(out, 8.5 * tail)), add(mul(up, -4), mul(hem, 0.6))), add(add(p.hip, mul(out, 9 * tail)), add(mul(up, -8), hem))], 5, { a: 0, b: 0.8, flat: 1 });
  };

  const headC = add(add(p.neck, mul(up, 2)), turn([0, B.head + 1.5], -(p.head || 0)));
  const head = () => {
    const a = -(p.head || 0), nod = p.nod || 0, H = (x, y) => add(headC, turn([x, y], a)), hf = p.hf == null ? f : p.hf, g = Math.abs(hf) > 0.35 ? (hf < 0 ? -1 : 1) : 0;
    S.ink([add(p.neck, mul(up, -1)), H(g ? -1.6 * g : 0, -B.head + 3)], old ? 6 : 4.6, { a: 0, b: 0, flat: 1, tone: old ? 0.62 : 1 });
    const skull = g ? [H(-7.8 * g, 3), H(-7 * g, -3.6), H(-2 * g, -8), H(4.4 * g, -10.6), H(8 * g, -7), H(7.6 * g, -0.5), H(7.4 * g, 5.6), H(2 * g, 9.8), H(-4.6 * g, 8.8)]
      : [H(-7.4, 2), H(-6, -5.6), H(-2.2, -10), H(2.2, -10), H(6, -5.6), H(7.4, 2), H(6, 8), H(0, 10.2), H(-6, 8)];
    S.bare(skull, { halo: 1.6 });
    // the face is bare paper: one thin line, a little heavier under the jaw
    if (g) S.ink([H(-7.4 * g, 2), H(-7 * g, -3.6), H(-2 * g, -8), H(4.4 * g, -10.6), H(8 * g, -7), H(7.6 * g, -0.5), H(7.6 * g, 6)], 1.9, { a: 0.2, b: 0.2, press: x => 0.75 + 0.6 * Math.sin(x * 3.1) });
    else S.ink([H(-7, 4), H(-7.2, -1), H(-5.4, -6.6), H(0, -10.2), H(5.4, -6.6), H(7.2, -1), H(7, 4)], 1.8, { a: 0.2, b: 0.2, press: x => 0.7 + 0.6 * x });
    if (old) {                         // a flat cap
      const l = -nod * 5;
      if (g) S.fill([H(-9.4 * g, 2), H(-9.6 * g, 8.4), H(-3 * g, 12.8), H(6 * g, 11.4), H(9.6 * g, 7), H(16.4 * g, 4.2), H(16.2 * g, 2), H(8.5 * g, 3), H(0, 3.6)]);
      else { S.fill([H(-9.6, 5 + l), H(-10, 9 + l * 0.4), H(-4, 13), H(4, 13), H(10, 9 + l * 0.4), H(9.6, 5 + l), H(0, 4 + l)]); const v = [H(-9, 4 + l), H(0, 3 + l), H(9, 4 + l), H(6.5, -0.6 + l), H(0, -2 + l), H(-6.5, -0.6 + l)]; S.bare(v, { halo: 0.8 }); S.fill(v); }
      return;
    }
    // hair: a mop that goes where the head has just been
    const T = k => mul(tuft, k), low = nod < 0 ? 5 - nod * 4 : lerp(5, -11, nod);
    if (g) S.fill([H(-8.6 * g, 0), H(-9.6 * g, 6), H(-5.5 * g, 11.6), H(2.5 * g, 12), H(7.6 * g, 8.8), H(8.4 * g, 4 - nod * 5), H(4.2 * g, 6 - nod * 5), H(-0.4 * g, 4.4), H(-3.4 * g, 3.8), H(-5 * g, 1), H(-6.4 * g, -3.6)], { boil: 0.6 });
    else if (nod > 0.85) S.fill([H(-8.4, 0), H(-8.6, 7), H(-4, 11.6), H(4, 11.6), H(8.6, 7), H(8.4, 0), H(6.4, -6), H(2.4, -10.6), H(-2.4, -10.6), H(-6.4, -6)], { boil: 0.6 });
    else S.fill([H(-8.4, 0), H(-8.6, 7), H(-4, 11.6), H(4, 11.6), H(8.6, 7), H(8.4, 0), H(6.6, low), H(2.8, low - 1.8), H(-1.4, low + 1.4), H(-4.4, low - 1), H(-6.8, low + 0.4)], { boil: 0.6 });
    const lk = (rx, x, y, w, k) => S.ink([g ? H(rx * g, 8) : H(rx * 0.8, 8), add(H(g ? (x * 0.6 + rx * 0.4) * g : x * 0.6 + rx * 0.3, 9 + y * 0.66), T(0.4 * k)), add(H(g ? x * g : x, 8 + y), T(k))], w, { a: 0, b: 0.95, flat: 1 });
    if (g) { lk(3, 4, 9, 6, 0.8); lk(-1, -4, 13, 7, 1.1); lk(-4, -12, 9, 7, 1); lk(-6, -15, 2.5, 6, 0.9); S.ink([H(-7 * g, 4), add(H(-12 * g, 0), T(0.4)), add(H(-14 * g, -5), T(0.7))], 5, { a: 0, b: 0.9, flat: 1 }); }
    else { lk(-4, -11, 7, 6, 0.9); lk(-1, -4, 12.5, 7, 1.1); lk(3, 6, 10.5, 6.4, 1); lk(5, 12, 4.5, 5.4, 0.8); }
  };

  const order = p.order || (near ? ['arm' + far, 'hand' + far, 'leg' + far, 'leg' + near, 'torso', 'head', 'mid', 'arm' + near, 'hand' + near]
    : ['legL', 'legR', 'torso', 'head', 'armL', 'armR', 'mid', 'handL', 'handR']);
  for (const o of order) {
    if (o === 'torso') torso(); else if (o === 'head') head(); else if (o === 'mid') { if (p.mid) p.mid(S, arm); }
    else if (o.startsWith('arm')) drawArm(o.slice(3)); else if (o.startsWith('hand')) hand(o.slice(4)); else drawLeg(o.slice(3));
  }
  return { arm, leg, headC, sh };
}

// ---------- putting a sheet on a canvas ----------
const INK = '#17161a', RED = '#d3202b';
// a finished page is kept as plain rows of numbers: small, and quick to draw again
const pack = S => { for (const o of S.ops) { const f = a => { const n = new Float32Array(a.length * 2); a.forEach((p, i) => { n[i * 2] = p[0]; n[i * 2 + 1] = p[1]; }); return n; }; const same = o.path === o.shape; if (o.shape) o.shape = f(o.shape); if (o.path) o.path = same ? o.shape : f(o.path); } return S; };
const pairs = n => { const a = []; for (let i = 0; i < n.length; i += 2) a.push([n[i], n[i + 1]]); return a; };
function trace(ctx, pts) {
  ctx.beginPath(); if (pts.BYTES_PER_ELEMENT) { ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); return; }
  ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
}
function put(ctx, S, flat) {          // flat = all black, to check that the pose reads as a shape
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const o of S.ops) {
    if (o.k === 'bare') { if (flat) { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = INK; } else { ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; }
      trace(ctx, o.shape); ctx.closePath(); ctx.fill(); if (o.halo && !flat) { ctx.lineWidth = o.halo * 2; ctx.strokeStyle = '#000'; ctx.stroke(); } }
    else if (o.k === 'streak') { if (flat) continue; ctx.globalCompositeOperation = 'destination-out'; ctx.strokeStyle = 'rgba(0,0,0,.92)'; ctx.lineWidth = o.w; trace(ctx, o.path); ctx.stroke(); }
    else if (o.k === 'pencil') { ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = o.c || 'rgba(58,56,64,.8)'; ctx.lineWidth = o.w; trace(ctx, o.path); ctx.stroke(); }
    else { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = o.red ? RED : INK; ctx.globalAlpha = flat ? 1 : o.tone || 1; trace(ctx, o.shape); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; if (o.fat) { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = o.fat; ctx.stroke(); } }
  }
  ctx.globalCompositeOperation = 'source-over';
}
