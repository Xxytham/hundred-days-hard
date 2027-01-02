// The squares. Every day is one, and there is only ever one set of them: they lie in the grid, stand up as bars, line up as a
// chart, or stack up for the week. The camera (Z) goes from all of them (0) to one of them filling the screen (1).
"use strict";
const $ = (id) => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* no motor */ } };
const DAYS = 100, TODAY = 34;

class Spring {
  constructor(p, k = 190, d = 25, eps = .04) { this.p = this.t = p; this.v = 0; this.k = k; this.d = d; this.eps = eps; }
  to(t) { this.t = t; return this; }
  set(p) { this.p = this.t = p; this.v = 0; return this; }
  step(h) {
    if (this.p === this.t && this.v === 0) return false;
    this.v += (-this.k * (this.p - this.t) - this.d * this.v) * h; this.p += this.v * h;
    if (Math.abs(this.p - this.t) < this.eps && Math.abs(this.v) < this.eps * 12) { this.p = this.t; this.v = 0; return false; }
    return true;
  }
}

/* ---------- colours, read from the stylesheet so the theme decides ---------- */
const C = {};
function readColours() {
  const s = getComputedStyle(document.documentElement);
  for (const n of ["ground", "cell", "missed", "red", "ink", "dim", "best"]) { const h = s.getPropertyValue("--" + n).trim().replace("#", ""); C[n] = [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16)); }
}
const css = (c, a = 1) => "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + a + ")";

/* ---------- the squares ---------- */
// x y w h, f = how much of it is red (from the top), a = there or not, c = its colour under the red
const day = [null], extra = [];
function actor() { return { x: new Spring(0), y: new Spring(0), w: new Spring(0), h: new Spring(0), f: new Spring(0, 130, 17, .0006), a: new Spring(0, 260, 32, .01), c: [0, 0, 0], tc: "cell", q: null, tag: "", val: "", tcol: null }; }
const ALL = () => day.slice(1).concat(extra);
function put(o, t, wait, snap) {
  if (snap || calm) { apply(o, t); for (const k of ["x", "y", "w", "h", "f", "a"]) o[k].set(o[k].t); o.c = C[o.tc].slice(); o.q = null; return; }
  if (wait > 0) o.q = { at: performance.now() + wait, t }; else { o.q = null; apply(o, t); }
  kick();
}
function apply(o, t) { for (const k in t) if (k === "c") o.tc = t.c; else if (o[k] instanceof Spring) o[k].to(t[k]); else o[k] = t[k]; }

/* ---------- the camera ---------- */
const Z = new Spring(1, 95, 19.5, .0006);
let focus = TODAY, W = 412, H = 892, dpr = 1;
let mapX = (x) => x, mapY = (y) => y, SX = 1, SY = 1;
function aim() {
  const F = day[focus], s1 = W / Math.max(1, F.w.p), s2 = H / Math.max(1, F.h.p), z = Z.p;
  SX = Math.pow(s1, z); SY = Math.pow(s2, z);
  const cx = Math.abs(s1 - 1) < 1e-6 ? 0 : F.x.p * s1 / (s1 - 1), cy = Math.abs(s2 - 1) < 1e-6 ? 0 : F.y.p * s2 / (s2 - 1), kx = SX, ky = SY;
  mapX = (x) => (x - cx) * kx + cx; mapY = (y) => (y - cy) * ky + cy;
}

/* ---------- what the red does when something lands in it ---------- */
const bulge = new Spring(0, 420, 17, .05), shake = new Spring(0, 900, 34, .05);
let bulgeX = 0;
const flyers = []; // things on their way into the red: {x, y, w, h, vx, vy, held, home, done}
function throwUp(f) { f.held = false; f.home = null; f.vy = Math.min(f.vy || 0, -700); if (calm) land(f); kick(); }
function land(f) { const i = flyers.indexOf(f); if (i >= 0) flyers.splice(i, 1); bulgeX = f.x + f.w / 2; if (!calm) { bulge.v = clamp(f.vy * .24, -620, -200) * (f.w > 100 ? .35 : 1); } buzz(f.w > 100 ? 24 : 12); f.done && f.done(); }
const edge = () => day[focus].f.p * H;

/* ---------- drawing ---------- */
const cv = $("c"), g = cv.getContext("2d");
const lines = new Spring(0, 200, 30, .01), words = new Spring(0, 260, 34, .01), ring = new Spring(0, 200, 30, .01);
let chart = { line: false, goal: null, notes: [] }, leader = null; // leader = [x, y1, y2]: from the number to the day it belongs to
function draw() {
  aim(); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = css(C.ground); g.fillRect(0, 0, W, H);
  if (lines.p > .01 && chart.goal != null) { g.fillStyle = css(C.ink, lines.p); g.fillRect(mapX(16), Math.round(mapY(chart.goal)), (W - 32) * SX, 1); }
  if (lines.p > .01 && chart.line) {
    g.strokeStyle = css(C.ink, lines.p); g.lineWidth = 2; g.lineJoin = "round"; g.beginPath();
    for (let d = 1; d <= TODAY; d++) { const o = day[d], x = mapX(o.x.p + o.w.p / 2), y = mapY(o.y.p + o.h.p / 2); d === 1 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
  }
  if (leader && lines.p > .01) { g.fillStyle = css(C.ink, lines.p * leader[3]); g.fillRect(Math.round(leader[0]), leader[1], 1, Math.max(0, leader[2] - leader[1])); }
  for (const o of ALL()) if (o !== day[focus]) square(o);
  square(day[focus], true);
  if (lines.p > .01) for (const n of chart.notes) { g.font = "600 14px 'Schibsted Grotesk'"; g.textAlign = n.end ? "right" : "left"; g.textBaseline = "alphabetic"; g.fillStyle = css(C.dim, lines.p * clamp(1 - Z.p * 4, 0, 1)); g.fillText(n.t, n.x, n.y); }
  for (const f of flyers) { g.fillStyle = css(C.red); g.fillRect(f.x, f.y, f.w, f.h); }
}
function square(o, first) {
  const a = o.a.p; if (a < .01) return;
  const x = mapX(o.x.p), y = mapY(o.y.p), w = o.w.p * SX, h = o.h.p * SY; if (x > W || y > H || x + w < 0 || y + h < 0) return;
  g.fillStyle = css(o.c, a); g.fillRect(x, y, w, h);
  const r = clamp(o.f.p, 0, 1.2) * h;
  if (r > .2) {
    g.fillStyle = css(o.rc ? C[o.rc] : C.red, a);
    if (first && Z.p > .97 && Math.abs(bulge.p) > .1) { // the edge gives where something hits it
      const n = 24; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y);
      for (let i = n; i >= 0; i--) { const px = i / n * W, q = (px - bulgeX) / 74; g.lineTo(px, y + r + bulge.p * Math.exp(-q * q)); }
      g.closePath(); g.fill();
    } else g.fillRect(x, y, w, Math.min(r, h));
  }
  if (first && ring.p > .02 && Z.p < .5) { const b = 2; g.strokeStyle = css(C.ink, ring.p * a); g.lineWidth = b; g.strokeRect(x - b / 2, y - b / 2, w + b, h + b); }
  if (words.p > .02 && o.tag && h > 13) {
    g.fillStyle = o.tcol ? css(C[o.tcol], words.p * a) : "rgba(255,255,255," + words.p * a + ")"; g.textBaseline = "middle"; g.font = "600 " + Math.min(15, h * .82) + "px 'Schibsted Grotesk'";
    if (o.val) { g.textAlign = "left"; g.fillText(o.tag, x + 10, y + h / 2 + 1); g.textAlign = "right"; g.fillText(o.val, x + w - 10, y + h / 2 + 1); }
    else { g.textAlign = "center"; g.font = "800 " + Math.min(20, h * .5) + "px 'Schibsted Grotesk'"; g.fillText(o.tag, x + w / 2, y + h / 2 + 1); }
  }
}

/* ---------- time ---------- */
let raf = 0, last = 0;
const running = new Set(); // functions of (dt) that return false once they're done
const after = []; // called every frame, once the squares are where they are
function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
function tick(now) {
  raf = 0; const dt = clamp((now - last) / 1000, .001, .05); last = now; let busy = false;
  if (calm) { for (const o of ALL()) for (const k of ["x", "y", "w", "h", "f", "a"]) o[k].set(o[k].t); for (const s of [Z, lines, words, ring]) s.set(s.t); }
  const n = Math.ceil(dt * 240), h = dt / n;
  for (const o of ALL()) if (o.q) { busy = true; if (now >= o.q.at) { apply(o, o.q.t); o.q = null; } }
  for (let i = 0; i < n; i++) {
    for (const o of ALL()) { if (o.x.step(h)) busy = true; if (o.y.step(h)) busy = true; if (o.w.step(h)) busy = true; if (o.h.step(h)) busy = true; if (o.f.step(h)) busy = true; if (o.a.step(h)) busy = true; }
    for (const s of [Z, bulge, shake, lines, words, ring]) if (s.step(h)) busy = true;
    for (const f of flyers.slice()) {
      if (f.held) continue; busy = true;
      if (f.home) { f.vx += (-300 * (f.x - f.home[0]) - 28 * f.vx) * h; f.vy += (-300 * (f.y - f.home[1]) - 28 * f.vy) * h; f.x += f.vx * h; f.y += f.vy * h; if (Math.abs(f.y - f.home[1]) < .5 && Math.abs(f.vy) < 8) { flyers.splice(flyers.indexOf(f), 1); f.back && f.back(); } continue; }
      f.vy -= 4200 * h; f.x += f.vx * h; f.y += f.vy * h; if (f.x < 0 || f.x + f.w > W) { f.x = clamp(f.x, 0, W - f.w); f.vx *= -.4; }
      if (f.y <= edge()) land(f);
    }
  }
  for (const o of ALL()) { const t = C[o.tc], e = 1 - Math.exp(-dt * 11); let far = 0; for (let i = 0; i < 3; i++) { o.c[i] = mix(o.c[i], t[i], e); far = Math.max(far, Math.abs(o.c[i] - t[i])); } if (far > .7) busy = true; else o.c = t.slice(); }
  for (const f of [...running]) if (f(dt) === false) running.delete(f); else busy = true;
  draw(); for (const f of after) f();
  if (busy && !raf) raf = requestAnimationFrame(tick);
}
