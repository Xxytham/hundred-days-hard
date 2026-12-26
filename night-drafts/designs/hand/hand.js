/* The Hand: the table, the cards on it and what happens when you play them.
   Everything that moves is a card on springs, moved with transforms only. When nothing moves,
   nothing runs. Sample data, nothing is saved. */
(() => {
'use strict';

const $ = id => document.getElementById(id);
const stage = $('stage'), table = $('cards');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dpr = clamp(window.devicePixelRatio || 1, 1, 3);
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
const noise = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
let W = 412, H = 915;
/* How much larger than normal the person's text is: the browser's setting and any text zoom together. */
let big = 1;
function textSize() {
  const e = document.createElement('span'); e.textContent = 'Seven weeks of water'; e.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:600 1rem Besley';
  document.body.append(e); const c = document.createElement('canvas').getContext('2d'); c.font = '600 16px Besley';
  big = clamp(e.getBoundingClientRect().width / c.measureText(e.textContent).width, 1, 1.4); e.remove();
}

/* ================= the day ================= */

const PARTLY = { 5: 8, 6: 6, 13: 8, 14: 5, 20: 8, 27: 6 };
const WEEKDAY = ['Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'];
const weekday = d => WEEKDAY[((d - 34) % 7 + 7) % 7];
const TODAY = 34;

const EXERCISES = [
  { name: 'Lat pulldown', ground: INK.red, last: [[120, 10], [120, 9], [120, 8]], plan: [[125, 10], [125, 9], [125, 8]] },
  { name: 'Seated cable row', ground: INK.yellow, last: [[110, 10], [110, 10], [110, 10]], plan: [[110, 10], [110, 10], [110, 10]] },
  { name: 'Dumbbell curl', ground: INK.pink, last: [[25, 10], [25, 10], [25, 10]], plan: [[25, 10], [25, 10], [25, 10]] },
  { name: 'Face pull', ground: INK.blue, last: [[40, 15], [40, 15], [40, 15]], plan: [[40, 15], [40, 15], [40, 15]] }
];
const score = (w, r) => w * (1 + r / 30);

const HAND = ['protein', 'steps', 'water', 'read', 'workout'];
let S;                       // the state of the day, see fresh()
const fresh = () => ({
  scene: 'today', hand: [...HAND], played: ['sleep'], lifted: null, hover: -1,
  peek: null, pad: null, turning: false, home: false, kcal: 1480, lb: 201.4, own: [], loggedAt: 0, progress: { workout: .5, protein: 118 / 180, steps: .7412, sleep: 1, water: 1, read: 1 },
  evening: false, finished: false, done: false, nudged: false, ex: 0, sets: [[125, 10]], logged: 0, restFrom: 0, cheered: false, look: TODAY
});

/* The backs of the cards still to come: the table's own colour, a little darker, edged a little lighter. */
const TABLE = { back: ['#DF8A58', '#D27C49', '#F9CBA9'], night: ['#542A42', '#48223A', '#70425C'] };

/* ================= the clock ================= */

const live = new Set();
let raf = 0, last = 0;
function wake(o) { live.add(o); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, .034); last = now;
  for (const o of live) if (!o.step(dt)) live.delete(o);
  raf = live.size ? requestAnimationFrame(frame) : 0;
}
let hurry = 1;               // a tap while the evening goes by makes it go by faster
let run = 0;                 // starting over ends every running sequence
function tween(ms, draw, ease) {
  const mine = run;
  return new Promise(ok => {
    let t = 0; if (calm && draw) ms = 1;
    wake({ step(dt) {
      if (mine !== run) return false;
      t = Math.min(1, t + dt * 1000 / ms * hurry);
      if (draw) draw(ease ? ease(t) : t);
      if (t < 1) return true;
      ok(); return false;
    } });
  });
}
const wait = ms => tween(calm ? ms * .5 : ms);
const inOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const out = t => 1 - Math.pow(1 - t, 3);

/* ================= a card ================= */

const shadow = (() => {
  const c = document.createElement('canvas'); c.width = 192; c.height = 252;      // 112 × 172 of card, 40 of room to fade
  const x = c.getContext('2d'); x.fillStyle = '#000'; x.shadowOffsetX = 500;
  for (const [blur, ink] of [[34, .5], [9, .5]]) { x.shadowBlur = blur; x.shadowColor = `rgba(52,18,8,${ink})`; x.fillRect(-500 + 40, 40, 112, 172); }
  return { cv: c, url: `url(${c.toDataURL()})` };
})();
const sun = { x: 3, y: 8, v: 0 };

/* Stiffness and damping for each kind of move; the turn of a card is always a little looser. */
const FEEL = { hand: [330, 31], lift: [250, 27], table: [215, 24], snap: [900, 54], slow: [110, 20], drop: [420, 26] };
const KEYS = ['x', 'y', 'r', 's', 'rx', 'ry', 'z'];

class Card {
  constructor(w, h, label) {
    this.w = w; this.h = h; this.keys = KEYS; this.feel = FEEL.hand; this.held = false;
    this.p = { x: 0, y: 0, r: 0, s: 1, rx: 0, ry: 0, z: 0 }; this.t = { ...this.p }; this.v = {};
    for (const k of KEYS) this.v[k] = 0;
    this.el = document.createElement('div'); this.el.className = 'card';
    this.el.innerHTML = '<div class="sh"></div><div class="body"></div>';
    [this.sh, this.body] = this.el.children;
    this.body.style.cssText = `width:${w}px;height:${h}px;left:${-w / 2}px;top:${-h / 2}px`;
    /* The shadow is a small blurred picture stretched to size: cheap to keep, and nobody can tell. */
    this.sh.style.cssText = `width:96px;height:126px;left:-48px;top:-63px;background-image:${shadow.url}`;
    this.sw = w * 192 / 112 / 96; this.shh = h * 252 / 172 / 126;
    if (label) { this.el.tabIndex = 0; this.el.setAttribute('role', 'button'); this.el.setAttribute('aria-label', label); }
    this.el.card = this; this.body.card = this;
    table.append(this.el);
  }
  html(s) { this.body.insertAdjacentHTML('beforeend', s); return this.body.lastElementChild; }
  /* A picture on the card, drawn at the screen's own sharpness. */
  picture(x, y, w, h, art, top = 1) {
    if (!this.cv) { this.cv = document.createElement('canvas'); this.body.prepend(this.cv); }
    const q = dpr * top;
    this.cv.width = Math.round(w * q); this.cv.height = Math.round(h * q);
    this.cv.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
    this.art = { w, h, q, draw: art }; this.redraw();
  }
  redraw() {
    const a = this.art, c = this.cv.getContext('2d');
    c.setTransform(a.q, 0, 0, a.q, 0, 0); c.clearRect(0, 0, a.w, a.h);
    c.save(); a.draw(c, a.w, a.h); c.restore(); grain(c);
  }
  at(o) { for (const k in o) { this.p[k] = this.t[k] = o[k]; this.v[k] = 0; } this.place(); return this; }
  to(o, feel) {
    Object.assign(this.t, o); if (feel) this.feel = feel;
    if (calm) { Object.assign(this.p, this.t); for (const k of this.keys) this.v[k] = 0; this.place(); } else wake(this);
    return this;
  }
  level(n) { if (this.n !== n) this.el.style.zIndex = this.n = n; return this; }
  step(dt) {
    let moving = false; const [k0, c0] = this.feel, n = 4, h = dt / n;
    for (const k of this.keys) {
      if (this.held && (k === 'x' || k === 'y')) continue;
      let p = this.p[k], v = this.v[k]; const t = this.t[k];
      const loose = k === 'r', kk = loose ? k0 * .75 : k0, cc = loose ? c0 * .6 : c0;
      for (let i = 0; i < n; i++) { v += ((t - p) * kk - v * cc) * h; p += v * h; }
      const fine = k === 's' || k === 'squat' || k === 'roll' ? .0006 : .04;
      if (Math.abs(t - p) < fine && Math.abs(v) < fine * 12) { p = t; v = 0; } else moving = true;
      this.p[k] = p; this.v[k] = v;
    }
    this.place();
    return moving || this.held;
  }
  place() {
    const p = this.p, z = Math.max(0, p.z), up = z + 2;
    this.body.style.transform = `translate3d(${p.x.toFixed(2)}px,${(p.y - z * .15).toFixed(2)}px,0) perspective(900px) rotateX(${p.rx.toFixed(2)}deg) rotateY(${p.ry.toFixed(2)}deg) rotateZ(${p.r.toFixed(2)}deg) scale(${(p.s * (1 + z * .0006)).toFixed(4)})${this.thick ? ` translateZ(${this.thick}px)` : ''}`;
    this.sh.style.transform = `translate3d(${(p.x + sun.x * up * .1).toFixed(2)}px,${(p.y + sun.y * up * .1).toFixed(2)}px,0) rotate(${p.r.toFixed(2)}deg) scale(${(p.s * this.sw * Math.max(.05, Math.abs(Math.cos(p.ry * Math.PI / 180))) * (1 + z * .001)).toFixed(4)},${(p.s * this.shh * (1 + z * .001)).toFixed(4)})`;
    this.sh.style.opacity = (.6 / (1 + z * .01)).toFixed(3);
  }
  /* Follow the finger exactly; lean into the movement. */
  drag(x, y, vx, vy) {
    this.p.x = this.t.x = x; this.p.y = this.t.y = y; this.v.x = vx; this.v.y = vy;
    this.t.ry = clamp(vx * .016, -20, 20); this.t.rx = clamp(-vy * .013, -22, 22); this.t.r = clamp(vx * .008, -9, 9);
    wake(this);
  }
  hop(height = 260) { if (!calm) { this.v.z += height; wake(this); } }
  show(on) { this.el.hidden = !on; return this; }
  remove() { live.delete(this); this.el.remove(); }
}

/* ================= the six cards of the day ================= */

const suit = {}, byHand = id => id === 'water' || id === 'read';
function sideText(id) {
  const p = S.progress[id];
  if (id === 'workout') return p >= 1 ? ['2', 'done'] : ['1 done', 'Pull day'];
  if (id === 'protein') return [Math.round(p * 180) + ' g', p >= 1 ? 'eaten' : 'so far'];
  if (id === 'steps') return [Math.round(p * 10000).toLocaleString('en-US'), p >= 1 ? 'walked' : 'so far'];
  if (id === 'sleep') return ['8 h 12 m', 'slept'];
  return ['', ''];
}
function paintSuit(id) {
  const c = suit[id], [b, i] = sideText(id);
  c.side.innerHTML = `<b>${b}</b><i>${i}</i>`;
  c.redraw();
}
function foodLines(c) { c.food.innerHTML = `<span><b>${S.kcal.toLocaleString('en-US')}</b> of 2,300–2,500 kcal</span><span><b>${S.lb}</b> lb this morning</span>`; }
function makeSuits() {
  for (const id of ORDER) {
    const s = SUIT[id], c = suit[id] = new Card(250, 400, `${s.value} ${s.name}`);
    c.id = id; c.clock = 0;
    c.html(`<div class="ix"><b>${s.value}</b><i>${s.name}</i></div>`);
    c.side = c.html('<div class="ix r more"></div>');
    c.floor = c.html('<div class="floor"></div>'); c.html('<div class="ix r home"><b>Today</b></div>');
    if (id === 'protein') { c.food = c.html('<button class="food"></button>'); foodLines(c); }
    if (id === 'steps') c.el.classList.add('long');
    c.frame = up => { const last = S.hand.length === 1 && S.hand[0] === id && S.progress[id] >= 1, floor = up && (last || byHand(id) || (id === 'workout' && S.progress.workout < 1)), food = up && id === 'protein' && !floor, band = Math.round(70 * big), h = (floor ? 334 : food ? 322 : 390) - band; c.el.classList.toggle('up', up); c.el.classList.toggle('act', !!floor); c.el.classList.toggle('eat', !!food); c.floor.classList.toggle('long', last); c.floor.textContent = last ? 'Cross off the day' : S.peek === id ? 'Put it back' : id === 'workout' ? 'Carry on' : 'Done'; if (h !== c.high) { c.high = h; c.picture(10, band, 230, h, (x, w, q) => s.art(x, w, q, S.progress[id], c.clock)); } };
    c.frame(false); paintSuit(id);
  }
}

/* ================= the hundred ================= */

const IDLE = -1e9;
const hundred = {
  cv: $('hundred'), items: [], name: '', shake: 0, dusk: 0,
  build() {
    this.items = [];
    for (let d = 1; d <= 100; d++) this.items.push({ d, x: 0, y: 0, s: .5, tx: 0, ty: 0, ts: .5, vx: 0, vy: 0, vs: 0, late: 0, kick: IDLE, hop: 0, vh: 0, lift: 0, pic: null });
    this.back = this.paint((c, w, h) => backArt(c, w, h, TABLE.back[0], TABLE.back[1]), TABLE.back[2]);
    this.backNight = this.paint((c, w, h) => backArt(c, w, h, TABLE.night[0], TABLE.night[1]), TABLE.night[2]);
    this.items.forEach(i => this.ink(i.d));
  },
  paint(art, edge = INK.stock) {
    const c = document.createElement('canvas'), q = dpr * 1.05; c.width = Math.round(34 * q); c.height = Math.round(54.4 * q);
    const x = c.getContext('2d'); x.scale(q, q);
    x.fillStyle = edge; x.fillRect(0, 0, 34, 54.4);
    x.beginPath(); x.rect(1.7, 1.7, 30.6, 51); x.save(); x.clip(); x.translate(1.7, 1.7); art(x, 30.6, 51); x.restore();
    return c;
  },
  worth(d) { return d < TODAY ? (PARTLY[d] || 10) : d === TODAY ? (S.done ? 10 : Math.max(3, Math.round(S.played.length / 6 * 10))) : 0; },
  ink(d) { const i = this.items[d - 1], v = this.worth(d); i.pic = v ? this.paint((c, w, h) => dayArt(c, w, h, d, v >= 10 ? 1 : v / 10)) : null; i.full = v >= 10; },
  /* Two ways to lie: five rows of twenty on Today, ten rows of ten when you look closer. */
  layout(name, from) {
    this.name = name; const g = L[name], cols = g.cols;
    for (const i of this.items) {
      const c = (i.d - 1) % cols, r = Math.floor((i.d - 1) / cols);
      i.tx = g.x + (c + .5) * g.px; i.ty = g.y + (r + .5) * g.py; i.ts = g.w / 34;
      if (from) { const f = this.items[from - 1], fc = (from - 1) % 10, fr = Math.floor((from - 1) / 10); i.late = Math.hypot((i.d - 1) % 10 - fc, Math.floor((i.d - 1) / 10) - fr) * .042; }
      else if (from === undefined) { i.x = i.tx; i.y = i.ty; i.s = i.ts; i.vx = i.vy = i.vs = 0; }
      else i.late = r * .012;
    }
    if (calm) for (const i of this.items) { i.x = i.tx; i.y = i.ty; i.s = i.ts; i.late = 0; }
    this.touch();
  },
  /* The wave: every day that's crossed off runs a stride as it passes. */
  wave(from) {
    if (calm) return;
    const fc = (from - 1) % 10, fr = Math.floor((from - 1) / 10);
    for (const i of this.items) { i.kick = -Math.hypot((i.d - 1) % 10 - fc, Math.floor((i.d - 1) / 10) - fr) * .055; }
    this.touch();
  },
  touch() { wake(this); },
  size() {
    this.cv.width = Math.round(W * dpr); this.cv.height = Math.round(H * dpr);
  },
  step(dt) {
    let moving = false;
    const spring = (i, p, t, v, k, c, eps) => {
      let a = i[p], b = i[v]; const h = dt / 3;
      for (let n = 0; n < 3; n++) { b += ((i[t] - a) * k - b * c) * h; a += b * h; }
      if (Math.abs(i[t] - a) < eps && Math.abs(b) < eps * 10) { a = i[t]; b = 0; } else moving = true;
      i[p] = a; i[v] = b;
    };
    for (const i of this.items) {
      if (i.late > 0) { i.late -= dt; moving = true; continue; }
      spring(i, 'x', 'tx', 'vx', 190, 22, .05); spring(i, 'y', 'ty', 'vy', 190, 22, .05); spring(i, 's', 'ts', 'vs', 190, 24, .002);
      if (i.kick !== IDLE) { i.kick += dt; if (i.kick > .62) i.kick = IDLE; else moving = true; }
      const up = i.d === S.look && this.name === 'big' && looking ? 1 : 0;
      if (Math.abs(i.lift - up) > .01) { i.lift += (up - i.lift) * Math.min(1, dt * 22); moving = true; } else i.lift = up;
    }
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 5); moving = true; }
    this.draw(moving);
    return moving;
  },
  draw(moving) {
    const c = this.cv.getContext('2d'), night = this.dusk > .5;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    c.imageSmoothingQuality = moving ? 'low' : 'high';
    const streak = S.done ? 34 : 33;
    /* The days in a row stand on one line, the way you'd mark a run of cards. */
    c.fillStyle = night ? INK.stock : INK.black;
    for (const i of this.items) if (i.d > 27 && i.d <= streak && i.pic && Math.abs(i.x - i.tx) + Math.abs(i.y - i.ty) < 3) { const w = 34 * i.s, g = L[this.name].px * i.s / (L[this.name].w / 34); c.fillRect(i.x - g / 2, i.y + 27.2 * i.s + (this.name === 'small' ? 1.2 : 2), g + .5, this.name === 'small' ? 2 : 2.4); }
    const one = i => {
      const k = i.kick > 0 && i.kick < .62 ? i.kick / .62 : 0, hop = Math.sin(k * Math.PI) * (i.full ? 15 : 7) + (this.shake ? Math.abs(noise(i.d)) * 5 * Math.sin(this.shake * Math.PI) : 0) + i.lift * 10;
      const s = i.s * (1 + hop * .012 + i.lift * .32), w = 34 * s, h = 54.4 * s, y = i.y - hop, z = hop;
      if (z > 1) { c.globalAlpha = .75 / (1 + z * .03); c.drawImage(shadow.cv, i.x - w * .857 + z * .3, i.y - h * .733 + z * .6, w * 1.714, h * 1.465); c.globalAlpha = 1; }
      else { c.fillStyle = 'rgba(38,14,4,.32)'; c.fillRect(i.x - w / 2, i.y - h / 2 + 1.6, w, h); }
      if (k && i.full) {
        c.save(); c.translate(i.x - w / 2, y - h / 2); c.scale(s, s);
        c.fillStyle = INK.stock; c.fillRect(0, 0, 34, 54.4);
        c.beginPath(); c.rect(1.7, 1.7, 30.6, 51); c.clip(); c.translate(1.7, 1.7); dayArt(c, 30.6, 51, i.d, 1, i.d + k * 20); c.restore();
      } else {
        c.drawImage(i.pic || (this.dusk < 1 ? this.back : this.backNight), i.x - w / 2, y - h / 2, w, h);
        if (!i.pic && this.dusk > 0 && this.dusk < 1) { c.globalAlpha = this.dusk; c.drawImage(this.backNight, i.x - w / 2, y - h / 2, w, h); c.globalAlpha = 1; }
      }
    };
    /* Face-down cards first, then the days that are done, then the one you're holding up. */
    for (const i of this.items) if (!i.lift && !i.pic) one(i);
    for (const i of this.items) if (!i.lift && i.pic) one(i);
    for (const i of this.items) if (i.lift) one(i);
  },
  hit(x, y) {
    const g = L[this.name], c = Math.floor((x - g.x) / g.px), r = Math.floor((y - g.y) / g.py);
    return c >= 0 && c < g.cols && r >= 0 && r < 100 / g.cols ? r * g.cols + c + 1 : 0;
  }
};
let looking = false;

/* ================= where everything lies ================= */

let L = {};
/* Text that must stay on one line gives way a little instead of running into its neighbour. */
function fit(e, room) { e.style.fontSize = ''; const w = e.scrollWidth; if (w > room) e.style.fontSize = parseFloat(getComputedStyle(e).fontSize) * room / w + 'px'; }
/* Where it would have to shrink a lot, it says it shorter first. */
function fitSay(e, room, long, short) { e.style.fontSize = ''; e.textContent = long; if (e.scrollWidth > room) e.textContent = short; fit(e, room); }
function fitLines() {
  const wide = W - 36, link = $('mine');
  fit($('title').firstElementChild, wide - (S && S.done ? $('again').offsetWidth - 28 : $('dow').offsetWidth) - 14);
  $('run').style.fontSize = '';
  if (S && S.scene !== 'hundred') return fit($('run'), wide);
  link.textContent = 'Your own tasks'; if ($('run').scrollWidth + link.offsetWidth - 28 + 14 > wide) link.textContent = 'Own tasks';
  fit($('run'), wide - (link.offsetWidth - 28) - 14);
}
function measure() {
  const b = stage.getBoundingClientRect(); W = Math.round(b.width); H = Math.round(b.height);
  const css = getComputedStyle(document.documentElement), sat = parseFloat(css.getPropertyValue('--sat')) || 0;
  const top = sat + 14, m = 18, low0 = Math.round(26 + 18 * big);      // low0: how much of your lowered hand shows
  const tall = id => $(id).offsetHeight;
  const put = (id, y) => { $(id).style.top = Math.round(y) + 'px'; };
  const wide = id => $(id).offsetWidth, room0 = W - m * 2;
  textSize();
  L = { m, top, low: low0 };

  /* Today, from the top down */
  fitLines();
  let y = top; put('title', y); put('dow', y + tall('title') - tall('dow') - 4); y += tall('title') + 12;
  const px = (W - m * 2 + 2.5) / 20, w = px - 2.5;
  L.small = { cols: 20, x: m - 1.25, y, px, w, py: w * 1.6 + 3.5 };
  y += L.small.py * 5 + 8; put('run', y); L.runToday = y; y += tall('run') + 10;
  put('note', y); y += tall('note');
  const hs = clamp((H * .345) / 400, .56, .73);
  L.hand = { s: hs, w: 250 * hs, h: 400 * hs, show: Math.min(400 * hs * .84, H * .305) };
  L.handTop = H - L.hand.show - 12; L.loneS = Math.min(.9, H * .375 / 400);
  L.ib = Math.max(1.7, 18.4 / hs / 16); L.ii = Math.max(1.25, 14.2 / hs / 16); stage.style.setProperty('--ib', L.ib); stage.style.setProperty('--ii', L.ii);
  const spare = L.handTop - y > tall('hint') + 160, hint = spare ? tall('hint') : -14, room = L.handTop - y; $('hint').style.visibility = spare ? '' : 'hidden';
  put('hint', L.handTop - hint - 14);
  /* The cards you've played and the score card are the same size, side by side. */
  L.slot = { s: clamp(room - hint - 34, 76, 190) / 400, y: y + (L.handTop - hint - 14 - y) / 2 };

  /* The hundred, close up */
  const low = clamp(H * .285, 196, 262);
  const gy = top + tall('title') + 14, gh = H - low - gy - tall('run') - 14;
  const py = gh / 10, bh = py - 4, bw = Math.min(bh / 1.6, (W - m * 2) / 10 - 3.5), bpx = Math.min((W - m * 2 + 3.5) / 10, bw + 5);
  L.big = { cols: 10, x: (W - bpx * 10) / 2, y: gy, px: bpx, w: bw, py };
  L.runBig = gy + gh + 6;
  { const a = L.runBig + tall('run') + 8, b = H - low0 - 14; L.peekS = (b - a) / 400; L.peekY = (a + b) / 2; stage.style.setProperty('--db', (S && !S.done ? Math.max(2.05, 14.4 / L.peekS / 16) : 2.05) + 'rem'); stage.classList.toggle('tight', big > 1.12 || L.peekS * 16 * 2.05 < 13); }
  L.look = { s: (low - 26) / 400, y: H - (low - 26) / 2 - 12 };

  /* The set */
  const ss = Math.min(clamp(H * .44 / 420, .85, 1.04), (W - 26) / 356), floor0 = H - low0 - 9;
  L.set = { s: ss, y: floor0 - 420 * ss / 2 };
  const setTop = floor0 - 420 * ss - 20, col = (W - 20) / 3;
  L.setTop = setTop;
  put('place', top); fitSay($('left'), room0 - wide('place') - 14, '2 days 9 hours left', '2 days left'); fit($('togo'), room0 - wide('place') - 14);
  $('rest').classList.remove('big'); for (const e of $('exname').children) fit(e, room0 - wide('rest') - 12);
  put('exname', setTop - tall('exname') - 6); put('rest', setTop - tall('exname') - 6);
  const upper = setTop - tall('exname') - 14, barY = upper - 40;
  const ms = Math.min((col - 8) / 356, Math.max(.27, (barY - 86 - 76) / 420), (barY - 70 - 28) / 420);
  L.mini = { s: ms, x: k => 10 + col * (k + .5), y: barY - 420 * ms / 2 - 2 };
  /* The rest clock is read from the bench, so it's as big as the room above the sets allows. */
  const above0 = top + 36, roomR = barY - 420 * ms - 28 - above0, high = roomR > 66; $('rest').classList.toggle('big', high); $('rest').style.setProperty('--high', roomR * .98 + 'px');
  if (high) put('rest', above0 + (roomR - tall('rest')) / 2);
  put('bar', barY); put('was', barY + 9);

  /* Head to head: his side is further away, so it's a little smaller */
  const col7 = (W - 22) / 7, low7 = Math.min(H * .33, (W * .455) / 250 * 330 + 34), free = H - low7 - low0 - top - 30, far = .9;
  const near = Math.min(col7 - 5, free * .125), dc = near * 1.6;
  const lay7 = Math.min(col7, near + 9); $('you').style.zoom = ''; const youRoom = W - 18 - 11 - lay7 * (S.done ? 4 : 3) - 10; if (wide('you') > youRoom) $('you').style.zoom = youRoom / wide('you');
  const d = L.duel = { near, far, col: lay7 }, sb = tall('you') * (+$('you').style.zoom || 1), sd = tall('dad'), rest = Math.max(0, free - (sb + sd + dc * far + dc + 30));
  let q = top + 38 + rest * .1;
  d.dadY = q; put('dad', q); q += sd + 8 + rest * .16;
  d.dadRow = q + dc * far / 2; q += dc * far + 6 + rest * .06;
  put('week', q); q += 26 + rest * .06;
  d.youRow = q + dc / 2; q += dc + 10 + rest * .2;
  d.youY = q; $('you').style.top = q / (+$('you').style.zoom || 1) + 'px'; $('you').style.left = 18 / (+$('you').style.zoom || 1) + 'px';
  d.dadMid = d.dadY + sd / 2; d.youMid = d.youY + sb / 2; d.low = H - low7 - low0; d.lowH = low7; d.floor = floor0;
  put('again', top + tall('title') / 2 - 25); put('mine', L.runBig + tall('run') / 2 - 24);

  /* Your own tasks: two by two */
  { const a = top + 44, b = floor0 - 4, cw = (W - m * 2 - 14) / 2, sc = Math.min(cw / 250, (b - a - 14) / 2 / 400), h = 400 * sc, x0 = W / 2 - 250 * sc / 2 - 7, y0 = a + ((b - a) - h * 2 - 14) / 2 + h / 2;
    L.own = { s: sc, at: i => ({ x: x0 + (i % 2) * (250 * sc + 14), y: y0 + (i > 1 ? h + 14 : 0) }) };
    const p = L.own.at(0); $('write').style.cssText = `left:${p.x - 125 * sc}px;top:${p.y - h / 2}px;width:${250 * sc}px;height:${h}px`; $('task').style.fontSize = Math.min(20 * big, (250 * sc - 24) / 5.4) + 'px'; }
}

/* How wide each card's corner is, so cards can overlap and still show what they are. */
const ruler = document.createElement('canvas').getContext('2d');
function corners(ids, px, gap) { ruler.font = `900 ${px}px Besley`; return ids.map(id => ruler.measureText(SUIT[id].value).width * .97 + gap); }
const sum = a => a.reduce((x, y) => x + y, 0);
function stripOf(id) {
  const s = L.hand.s * 16 * big, v = corners([id], L.ib * s * (id === 'steps' ? .92 : 1), 0)[0];
  ruler.font = `700 ${L.ii * s}px Besley`; return Math.max(v, ruler.measureText(SUIT[id].name).width) + 16;
}

/* The fan: cards on a wide circle whose middle is far below the screen. The last card may hang
   over the right edge a little, as it does in a real hand, so the others can show their corners. */
function fan(feel, down = 0) {
  const ids = S.hand.filter(id => id !== S.lifted), n = ids.length, R = 760, w = L.hand.w, rim = R + L.hand.h / 2;
  const lone = S.hand.length === 1 && !down, at = S.hover, mid = W / 2 + (n > 3 ? 12 : 0);
  const need = ids.slice(0, -1).map(id => stripOf(id)), room = (W - 26 - w + (n > 3 ? 24 : 0)) * rim / R;
  const k = Math.min(room / (sum(need) || 1), 1.55), angle = []; let run0 = 0;
  ids.forEach((id, i) => { angle.push(run0 / rim); run0 += (need[i] || 0) * k; });
  const half = (angle[n - 1] || 0) / 2;
  if (lone && !S.lifted) {
    const c = suit[ids[0]]; c.el.classList.remove('small', 'low', 'dn'); c.frame(true);
    c.level(100).to({ x: W / 2, y: H - 14 - 200 * L.loneS, r: 0, s: L.loneS, rx: 0, ry: 0, z: 14 }, feel || FEEL.hand); return;
  }
  ids.forEach((id, i) => {
    const a = angle[i] - half, c = suit[id], d = i - at, near = at >= 0 && at < n;
    const push = near && d ? Math.sign(d) * 17 / Math.abs(d) : 0;
    c.level(100 + i).to({
      x: mid + Math.sin(a) * R + push, y: H - L.hand.show + L.hand.h / 2 + R * (1 - Math.cos(a)) + down - (near && !d ? 46 : 0),
      r: a * 180 / Math.PI * (near && !d ? .4 : 1), s: L.hand.s * (near && !d ? 1.05 : 1), rx: 0, ry: 0, z: near && !d ? 26 : 5
    }, feel || FEEL.hand);
    c.el.classList.remove('small', 'low', 'dn'); c.frame(false);
  });
}
/* What you've done today lies in one neat row, every corner showing, next to the score card. With one
   card left in the hand that card is bigger, so the row moves up to make room. */
function row() {
  let y = L.slot.y, s = L.slot.s;
  if (S.hand.length === 1 && !S.done) {
    const n = $('note'), a = n.offsetTop + n.offsetHeight, b = H - 14 - 400 * L.loneS;
    y = (a + b) / 2; s = Math.min(s, clamp(b - a - 24, 60, 190) / 400);
  }
  /* As big as it can be with what's on it; it draws in a little as more cards arrive. */
  const before = S.played.slice(0, -1), wide = W - L.m * 2 - 16; let px = 16.5 * Math.min(big, 1.25), gaps = corners(before, px, px * .75);
  while (px >= 14.5 && sum(gaps) + 500 * Math.min(s, .36) > wide) { px -= .5; gaps = corners(before, px, px * .75); }
  s = Math.min(s, Math.max(.3, (wide - sum(gaps)) / 500));
  const k = Math.min(1, (wide - 500 * s) / (sum(gaps) || 1));
  return { y, s, px, gaps: gaps.map(q => Math.min(q * k, 250 * s + 4)) };
}
function lay(feel) {
  const { y, s, px, gaps } = row(); let x = L.m + 125 * s;
  stage.style.setProperty('--sb', px / s + 'px'); 
  S.played.forEach((id, i) => {
    const at = x; x += gaps[i] || 0; if (id === S.peek) return;
    const c = suit[id]; c.el.classList.add('small'); c.el.classList.remove('low', 'dn'); c.frame(false);
    c.level(10 + i).to({ x: at, y: y + noise(i + 3) * 2, r: noise(i * 3 + 1) * 1.6, s, rx: 0, ry: 0, z: 0 }, feel || FEEL.table);
  });
  if (S.scene === 'today' && !S.winning) race.to(raceSpot());
}

/* Away from Today your hand is lowered, with its top edge still in sight. Tap it, or pull it up, and
   you're back. When the day is done there's no hand left, so the day's own card lies there. */
function lower(feel, up = 0) {
  if (S.done) { day.el.classList.add('low'); day.show(true).level(330).to({ x: W / 2, y: H - L.low - up + 200 * L.hand.s, r: 0, s: L.hand.s, rx: 0, ry: 0, z: 6 }, feel || FEEL.lift); return; }
  const ids = S.hand, s = L.hand.s, w = 250 * s, room = W - 16 - w;
  let px = 17.5 * Math.min(big, 1.25), gaps = corners(ids.slice(0, -1), px, 14 * s + 5); while (px >= 14.5 && sum(gaps) > room) { px -= .5; gaps = corners(ids.slice(0, -1), px, 14 * s + 5); }
  stage.style.setProperty('--dn', px / s + 'px');
  const k = Math.min(1, room / (sum(gaps) || 1)); let x = (W - sum(gaps) * k - w) / 2 + w / 2;
  ids.forEach((id, i) => {
    const c = suit[id], last = i === ids.length - 1; c.el.classList.remove('small'); c.el.classList.add('dn'); c.frame(false); c.el.classList.toggle('low', last);
    c.level(320 + i).to({ x, y: H - L.low - up + 200 * s + noise(i + 5) * 3, r: noise(i * 2 + 9) * 1.2, s, rx: 0, ry: 0, z: 4 }, feel || FEEL.lift); x += (gaps[i] || 0) * k;
  });
}
/* The first time away, it lifts a little, once. */
async function nudgeHome() {
  if (S.home || calm) return; S.home = true; const mine = run, at = S.scene;
  await wait(900); if (mine !== run || S.scene !== at || g || S.pad) return; lower(FEEL.lift, 24); buzz(4);
  await wait(300); if (mine === run && S.scene === at) lower(FEEL.lift);
}

/* ================= moving between the places ================= */

const prints = [...document.querySelectorAll('.t')];
function print(scene) {
  stage.dataset.scene = scene;
  for (const e of prints) e.classList.toggle('on', e.dataset.in.split(' ').includes(scene) && !e.dataset.off);
}
const off = (id, on) => { if (on) $(id).dataset.off = 1; else delete $(id).dataset.off; };

const PLACE = { set: 'Pull day', duel: 'This week', own: 'Your own tasks' };
function go(scene) {
  if (S.winning) return;
  if (S.pad) shut(true);
  const was = S.scene; S.scene = scene; S.lifted = S.peek = null; S.hover = -1; looking = false;
  if (was === 'set' && scene !== 'set') leaveSet();
  if (was === 'duel' && scene !== 'duel') leaveDuel();
  if (was === 'own' && scene !== 'own') leaveOwn();
  if (scene === 'today' && S.done) { scene = S.scene = 'hundred'; }
  off('again', !S.done); off('dow', S.done); $('place').textContent = PLACE[scene] || ''; fitLines();
  $('run').style.top = (scene === 'hundred' ? L.runBig : L.runToday) + 'px';
  print(scene);

  const away = scene === 'set' || scene === 'duel' || scene === 'own';
  if (scene === 'today') { hundred.layout('small', was === 'today' ? undefined : null); fan(FEEL.lift); lay(FEEL.lift); }
  if (scene === 'hundred') hundred.layout('big', null);
  $('hundred').style.opacity = away ? 0 : 1;
  if (scene !== 'today') S.played.forEach((id, i) => suit[id].to({ y: -160, x: W * .2 + i * 30, z: 30 }, FEEL.lift));
  race.to(scene === 'today' || (scene === 'hundred' && S.done) ? raceSpot() : { x: W + 120, z: 20 }, FEEL.lift);
  if (scene === 'hundred') { look(TODAY); day.el.classList.remove('low'); day.show(true).level(110).to(lookSpot(), FEEL.lift); }
  else if (!S.done && day.t.y < H) day.to({ y: H + 260 }, FEEL.lift);
  if (scene === 'set') enterSet();
  if (scene === 'duel') enterDuel();
  if (scene === 'own') enterOwn();
  if (scene !== 'today' && !(scene === 'hundred' && S.done)) { if (S.done) look(TODAY); lower(); nudgeHome(); }
  if (scene === 'today') dusk();
}
$('hundred').style.transition = 'opacity .2s';

/* The figures on the score card keep their size on screen, however big the card is. */
const raceText = s => stage.style.setProperty('--rb', Math.max(14.2 / s, Math.min(46, (S.scene === 'hundred' ? 20.5 : 17) * Math.min(big, 1.2) / s)) + 'px');
const raceSpot = () => (raceText(S.scene === 'hundred' ? L.look.s : row().s), S.scene === 'hundred') ? { x: L.m + 125 * L.look.s, y: L.look.y, r: -1.4, s: L.look.s, z: 0, rx: 0, ry: 0 }
  : { x: W - L.m - 125 * row().s, y: row().y, r: 1.2, s: row().s, z: 0, rx: 0, ry: 0 };
const lookSpot = () => S.done ? ({ x: W - L.m - 125 * L.look.s, y: L.look.y, r: 0, s: L.look.s, rx: 0, ry: 0, z: 8 }) : ({ x: W / 2, y: L.peekY, r: 0, s: L.peekS, rx: 0, ry: 0, z: 8 });

/* ================= the small head to head card, and the day card ================= */

let race, day;
const points = () => S.done ? 68 : 56;
function makeOthers() {
  race = new Card(250, 400, 'Head to head with Dad'); race.level(9); race.el.classList.add('race');
  race.html('<div class="ix"><b>Dad</b></div>'); race.html('<div class="ix r"><b>48</b></div>');
  race.html('<div class="ix foot"><b>You</b></div>'); race.html('<div class="ix r foot"><b></b></div>');
  race.picture(10, 64, 230, 272, (c, w, h) => raceArt(c, w, h, points() - 48));
  race.text = () => { race.body.lastElementChild.textContent = ''; race.body.lastElementChild.innerHTML = `<b>${points()}</b>`; race.redraw(); };
  race.text();
  day = new Card(250, 400, 'The day'); day.face = { day: TODAY };
  day.el.classList.add('dayc'); day.html('<div class="ix"><b></b></div>'); day.html('<div class="ix r"><b></b></div>'); day.html('<div class="ix r home"><b>Today</b></div>');
  day.picture(10, 60 * big, 230, 390 - 60 * big, (c, w, h) => dayBig(c, w, h, day.face), 1.05);
  day.show(false);
}
function look(d) {             // hold one day up to see it
  S.look = d; const v = hundred.worth(d);
  day.face = { day: d, value: v || undefined, ink: v >= 10 ? 1 : v / 10 };
  const [a, b] = day.body.querySelectorAll('.ix');
  a.innerHTML = `<b>Day ${d}</b>`; b.innerHTML = `<b>${weekday(d).slice(0, 3)}</b>`;
  day.redraw(); hundred.touch();
}

/* ================= Today ================= */

function lift(id) {
  if (S.lifted) return; S.lifted = id; S.hover = -1; buzz(6);
  const s = Math.min(1.04, (H * .56) / 400);
  suit[id].frame(true); $('hint').classList.remove('on');
  suit[id].level(300).to({ x: W / 2, y: H - 200 * s - Math.max(20, H * .1), r: 0, s, z: 70, rx: 0, ry: 0 }, FEEL.lift);
  fan(FEEL.lift, 74);
}
function putBack(feel) { S.lifted = null; S.hover = -1; fan(feel || FEEL.hand); if (!$('hint').dataset.off && S.scene === 'today') $('hint').classList.add('on'); }

/* Playing a card: it keeps the speed of the flick, lands, turns a little and lies still. */
async function play(id, vx = 0, vy = -900) {
  const c = suit[id]; c.held = false; S.lifted = null; S.hover = -1; S.nudged = true;
  S.hand.splice(S.hand.indexOf(id), 1); S.played.push(id);
  off('hint', true); $('hint').classList.remove('on');
  if (!S.hand.length) { fan(); return win(c, vx, vy); }
  c.v.x += vx * .5; c.v.y += vy * .4; c.v.z = 420; c.v.r = clamp(vx * .4, -160, 160) + noise(S.played.length) * 120;
  lay(); c.level(40 + S.played.length); fan();
  await wait(250);
  buzz(12); hundred.ink(TODAY); hundred.touch();
  for (const o of S.played) if (o !== id) suit[o].hop(60);
  c.level(10 + S.played.length);
  dusk();
}
/* A card already played can be picked up to look at, and the ones you play by hand can go back. */
function peek(id) {
  S.peek = id; buzz(6); const s = Math.min(1.04, (H * .56) / 400), c = suit[id];
  c.el.classList.remove('small'); c.frame(true);
  c.level(300).to({ x: W / 2, y: H - 200 * s - Math.max(20, H * .1), r: 0, s, z: 70 }, FEEL.lift); fan(FEEL.lift, 74); $('hint').classList.remove('on');
}
function unpeek(undo) {
  const id = S.peek, c = suit[id]; S.peek = null;
  if (undo && byHand(id) && !S.done && S.hand.length) { S.played.splice(S.played.indexOf(id), 1); S.hand.push(id); S.hand.sort((a, b) => HAND.indexOf(a) - HAND.indexOf(b)); buzz(8); hundred.ink(TODAY); hundred.touch(); }
  lay(FEEL.lift); putBack();
}
function tryPlay(id, vx, vy) {
  if (id === 'workout' && S.progress.workout < 1) { S.lifted = null; suit.workout.held = false; go('set'); return; }
  if (S.progress[id] < 1) { suit[id].held = false; S.lifted = null; evening(id); return; }
  play(id, vx, vy);
}
/* The rest of the day goes by: the light drops, the watch counts on, and each card that fills
   plays itself. The last card is never played for you. */
function dusk() {
  if (S.evening || S.done || S.passing || S.scene !== 'today') return;
  if (S.logged && !S.hand.includes('water') && !S.hand.includes('read')) wait(500).then(() => S.scene === 'today' && !S.lifted && !S.passing && !g && S.hand.length && evening());
}
async function evening(first) {
  if (S.evening) return; S.evening = S.passing = true; hurry = 1;
  const mine = run;
  if (S.lifted) putBack();
  off('hint', true); $('hint').classList.remove('on');
  night(true);
  const order = ['steps', 'workout', 'protein'].filter(id => S.hand.includes(id));
  if (first) order.sort((a, b) => (b === first) - (a === first));
  if (!first) await wait(450);
  for (const id of order) if (await fillUp(id) === false || mine !== run) return;
  S.passing = false; hurry = 1;
}
/* One card comes forward, its drawing fills as the number climbs, and it plays itself. */
async function fillUp(id) {
  const mine = run, c = suit[id], from = S.progress[id], ate = S.kcal, s = Math.min(.92, (H * .5) / 400);
  S.passing = true; S.lifted = id; fan(FEEL.lift, 60); c.frame(true);
  c.level(300).to({ x: W / 2, y: H - 200 * s - 70, r: 0, s, z: 70, rx: 0, ry: 0 }, FEEL.lift);
  await wait(260);
  if (id === 'workout') { await wait(260); S.progress[id] = 1; c.frame(true); paintSuit(id); c.hop(200); buzz(14); await wait(200); }
  else await tween(id === 'steps' ? 1150 : 900, t => { S.progress[id] = lerp(from, 1, t); c.clock = t * 2.8; paintSuit(id); if (id === 'protein') eaten(lerp(ate, Math.max(2380, ate), t)); }, t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  c.clock = 0; paintSuit(id); buzz(10);
  await wait(240);
  if (mine !== run) return false;
  if (S.hand.length === 1) { S.lifted = null; fan(FEEL.lift); lay(FEEL.lift); S.passing = false; hurry = 1; await wait(450); if (mine === run && !g) c.hop(420); return false; }
  await play(id, 60 * noise(ORDER.indexOf(id) + 5), -1100);
  await wait(120);
}
function eaten(kcal) {
  S.kcal = Math.round(kcal / 10) * 10; foodLines(suit.protein);
  if (S.kcal >= 2380) $('coach').innerHTML = '<b>Coach</b> Dinner covered the protein, and ' + (S.finished ? 'pull day' : 'a walk') + ' made it two workouts.';
}
const MORNING = $('coach').innerHTML;
function night(on) {
  stage.classList.toggle('night', on); document.documentElement.classList.toggle('night', on); if (on) { $('dow').textContent = 'Evening'; fitLines(); }
  const x = sun.x, y = sun.y, tx = on ? -12 : 3, ty = on ? 11 : 8;
  tween(1100, t => { sun.x = lerp(x, tx, t); sun.y = lerp(y, ty, t); hundred.dusk = on ? t : 1 - t; hundred.touch(); for (const o of [...Object.values(suit), race]) o.place(); }, inOut);
}

/* ================= the last card ================= */

async function win(c, vx, vy) {
  S.winning = true; const mine = run, cx = W / 2, cy = H * .53, s = clamp(L.slot.s * 1.35, .42, .6);
  for (const e of ['note', 'hint', 'run']) $(e).classList.remove('on');
  race.to({ x: W + 130 }, FEEL.lift);
  /* it lands in the middle */
  c.frame(false);
  c.level(60); c.v.x = vx * .5; c.v.y = vy * .5; c.v.z = 640; c.v.r = 260;
  c.to({ x: cx, y: cy, r: 5, s, rx: 0, ry: 0, z: 0 }, FEEL.table);
  await wait(205); buzz(18);
  /* the others are swept in under it */
  const all = S.played.map(id => suit[id]);
  all.slice(0, -1).forEach((o, i) => { o.level(20 + i); wait(calm ? 0 : i * 34).then(() => o.to({ x: cx + noise(i + 7) * 16, y: cy + noise(i + 2) * 14, r: noise(i + 9) * 13, s, z: i * 2 }, FEEL.table)); });
  await wait(320);
  /* squared up, two taps */
  for (const n of [1, 2]) {
    all.forEach((o, i) => o.to({ y: cy - 15 / n, x: cx + (n === 1 ? noise(i) * 4 : 0), r: n === 1 ? noise(i + 4) * 4 : 0, z: 14 }, FEEL.snap));
    await wait(70);
    all.forEach((o, i) => o.to({ y: cy + (5 - i) * 1.6, z: i * 1.5 }, FEEL.snap)); buzz(9);
    await wait(65);
  }
  if (mine !== run) return;
  /* turned over in one go: six cards on this side, one on the other */
  S.done = true; stage.style.setProperty('--db', '2.05rem'); stage.classList.toggle('tight', big > 1.12);
  day.face = { day: TODAY, value: 10, stamp: 0, pose: LEAP, up: 0 };
  const [ia, ib] = day.body.querySelectorAll('.ix'); ia.innerHTML = '<b>Day 34</b>'; ib.innerHTML = '<b>Fri</b>';
  day.redraw(); day.level(80).at({ x: cx, y: cy, r: 0, s, rx: 0, ry: -90, z: 40 }).show(false);
  const S1 = Math.min(1.14, (H * .58) / 400), y1 = H * .5, edge = document.createElement('div');
  edge.className = 'edge'; edge.style.transform = 'translate(-999px,0)'; table.append(edge); edge.style.zIndex = 79;
  day.thick = c.thick = 14;
  buzz([6, 60, 6]);
  await tween(calm ? 1 : 660, t => {
    const e = t * t * t * (t * (t * 6 - 15) + 10), turn = lerp(t, e, .75) * 180, k = Math.sin(t * Math.PI), sz = lerp(s, S1, e), y = lerp(cy, y1, e) - k * 64 + Math.sin(Math.min(1, t * 5) * Math.PI) * 9;
    const o = { x: cx, y, rx: k * 17, s: sz, z: 14 + k * 100, r: -k * 7 };
    if (turn < 90) all.forEach((q, i) => q === c ? q.at({ ...o, ry: turn }) : q.show(false)); else { c.show(false); day.show(true).at({ ...o, ry: turn - 180, r: k * 7 * (t - .5) * -2 }); }
    edge.style.transform = `translate3d(${cx}px,${y}px,0) perspective(900px) rotateX(${o.rx}deg) rotateY(${turn}deg) rotateZ(${turn < 90 ? o.r : -day.p.r}deg) scale(${sz * (1 + o.z * .0006)}) translateX(-125px) rotateY(-90deg)`;
  });
  edge.remove(); all.forEach(q => q.show(false)); day.thick = c.thick = 0;
  if (mine !== run) return;
  day.at({ x: cx, y: y1, ry: 0, rx: 0, r: 0, s: S1, z: 14 });
  await wait(150);
  /* the ten: it comes down hard, the table jumps, and the legs land on it */
  await tween(125, t => { day.face.stamp = lerp(2.4, 1, t * t); day.face.up = t * -4; day.redraw(); });
  buzz(50);
  day.p.s = S1 * .92; day.v.z = -240; day.to({ s: S1 }, FEEL.drop);
  jolt(8); hundred.shake = 1; hundred.touch();
  day.face.up = 0; day.face.stamp = 1;
  await tween(110, t => { day.face.pose = mixPose(LEAP, LAND, t); day.redraw(); }, out);
  await tween(210, t => { day.face.pose = mixPose(LAND, STAND, t); day.redraw(); }, inOut);
  await wait(290);
  if (mine !== run) return;
  /* dealt into its place, and the hundred feels it */
  const spot = hundred.items[TODAY - 1];
  day.level(400); day.v.r = 0;
  const from = { ...day.p };
  await tween(350, t => { const e = t * t * (3 - 2 * t); day.at({ x: lerp(from.x, spot.x, e) + Math.sin(t * Math.PI) * 40, y: lerp(from.y, spot.y, e), s: lerp(from.s, spot.s * 34 / 250, Math.pow(t, .8)), r: e * 360, z: 60 * (1 - t) }); });
  buzz(14); day.show(false).at({ r: 0 }); hundred.ink(TODAY);
  S.scene = 'hundred'; S.winning = false; S.look = TODAY; day.el.classList.remove('low');
  hundred.layout('big', TODAY); hundred.wave(TODAY);
  $('run').textContent = '28 crossed off, 7 in a row'; $('run').style.top = L.runBig + 'px';
  race.text();
  await wait(420);
  if (mine !== run) return;
  off('again', false); off('dow', true); fitLines(); print('hundred');
  day.face = { day: TODAY, value: 10, pose: STAND }; day.redraw();
  day.show(true).level(110).at({ ...lookSpot(), y: H + 220, r: 5 }).to(lookSpot(), FEEL.lift);
  race.at({ x: -160, y: H - 74, r: -14 }).to(raceSpot(), FEEL.lift);
  await wait(420); if (mine === run) film();
}
/* The hundred is a flipbook. Once, by itself, it runs from day 1 to today. */
async function film() {
  if (calm) return; const mine = run; looking = true; let shown = 0;
  await tween(1700, t => { if (g || S.scene !== 'hundred') return; const d = Math.max(1, Math.round(1 + (TODAY - 1) * t)); if (d !== shown && looking) { shown = d; look(d); } }, t => t < .8 ? t * 1.1 : 1 - .12 * Math.pow((1 - t) / .2, 1.8));
  if (mine !== run || g) return; looking = false; hundred.touch(); look(TODAY); heelClick();
}
async function heelClick() {
  if (calm || S.scene !== 'hundred' || day.busy || S.look !== TODAY) return; day.busy = true;
  const step = (a, b, ms, up0, up1, e) => tween(ms, t => { if (S.look !== TODAY) return; day.face = { day: TODAY, value: 10, pose: mixPose(a, b, t), up: lerp(up0, up1, t) }; day.redraw(); }, e);
  await step(STAND, LAND, 110, 0, 0, inOut); await step(LAND, CLICK, 170, 0, 26, out);
  buzz([6, 30, 6]); await wait(90);
  await step(CLICK, LAND, 150, 26, 0, t => t * t); await step(LAND, STAND, 170, 0, 0, inOut);
  day.busy = false;
}
function jolt(px) {
  if (calm) return;
  tween(170, t => { const y = Math.sin(t * Math.PI * 2.5) * px * (1 - t); $('print').style.transform = $('hundred').style.transform = t < 1 ? `translateY(${y.toFixed(1)}px)` : ''; });
}

/* ================= a set ================= */

let setCards = [], restClock = 0;
class SetCard extends Card {
  constructor(ex, k, w, r) {
    super(356, 420); this.ex = ex; this.k = k; this.val = { w, r };
    this.keys = [...KEYS, 'squat', 'dx', 'rx2', 'roll']; for (const q of ['squat', 'dx', 'rx2', 'roll']) { this.p[q] = this.t[q] = q === 'squat' ? 1 : 0; this.v[q] = 0; }
    this.el.classList.add('set');
    const g = EXERCISES[ex].ground, light = g === INK.yellow || g === INK.pink;
    this.body.style.setProperty('--sign', light ? INK.red : INK.stock);
    this.html(`<div class="ix"><b>Set ${k + 1}</b><i>of ${EXERCISES[ex].plan.length}</i></div>`); this.html('<div class="ix r"></div>'); this.html('<div class="big"></div>');
    const pm = (which, plus, top, h) => this.html(`<button class="pm ${plus ? 'plus' : ''}" data-which="${which}" data-by="${plus ? 1 : -1}" aria-label="${plus ? 'More' : 'Less'} ${which === 'w' ? 'weight' : 'reps'}" style="${plus ? 'right' : 'left'}:10px;top:${top}px;height:${h}px"></button>`);
    const top = this.band = Math.round(60 * big), half = (346 - top) / 2; for (const [q, y] of [['w', top], ['r', top + half]]) { pm(q, 0, y, half); pm(q, 1, y, half); }
    this.html('<button class="done">Done</button>'); this.body.style.setProperty('--g', g); this.body.style.setProperty('--kt', light ? INK.black : INK.stock);
    this.inHand();
  }
  inHand() {
    this.el.classList.remove('played');
    this.picture(10, this.band, 336, 346 - this.band, (c, w, h) => setArt(c, w, h, { w: this.val.w, r: this.val.r, ground: EXERCISES[this.ex].ground, text: true, squat: this.p.squat, dx: this.p.dx, rx: this.p.rx2, roll: this.p.roll, stand: 128 }), 1.04);
    this.words();
  }
  onTable() {
    this.el.classList.add('played');
    this.picture(10, 92, 336, 318, (c, w, h) => setArt(c, w, h, { w: this.val.w, r: this.val.r, ground: EXERCISES[this.ex].ground, squat: this.p.squat, stand: 150, roll: this.p.roll }), .5);
    const t = this.body.querySelector('.big'), n = `${this.val.w}×${this.val.r}`; t.textContent = n; t.style.fontSize = n.length > 6 ? `min(${(4.1 * 6 / n.length).toFixed(2)}rem, ${Math.round(74 * 6 / n.length)}px)` : '';
  }
  ahead() { const l = EXERCISES[this.ex].last[this.k]; return score(this.val.w, this.val.r) / score(l[0], l[1]) - 1; }
  words() {
    const l = EXERCISES[this.ex].last[this.k], a = this.ahead();
    this.body.querySelector('.ix.r').innerHTML = a > .004 ? `<b>Ahead</b><i>of ${l[0]}×${l[1]}</i>` : a < -.004 ? `<b>Behind</b><i>${l[0]}×${l[1]}</i>` : `<b>Level</b><i>with ${l[0]}×${l[1]}</i>`;
    this.body.querySelector('.done').setAttribute('aria-label', `Done with set ${this.k + 1}, ${this.val.w} pounds for ${this.val.r}`);
  }
  place() {
    super.place(); const p = this.p, now = p.squat.toFixed(3) + p.dx.toFixed(1) + p.rx2.toFixed(1) + p.roll.toFixed(2);
    if (this.cv && now !== this.seen) { this.seen = now; this.redraw(); }
  }
  change(which, by) {
    const v = this.val, old = v[which], n = which === 'w' ? clamp(old + by * 5, 0, 600) : clamp(old + by, 1, 60);
    if (n === old) return; v[which] = n; buzz(7); this.words();
    if (which === 'w') { this.v.roll += by * 5; this.v.squat += .8 * Math.sign(by); } else this.v.squat -= 1.6;
    this.seen = ''; wake(this);
  }
}
const now = () => setCards[S.sets.length];
function planned(k) {          // last time's plan, moved by however much you changed the set before
  const e = EXERCISES[S.ex], p = e.plan[k], prev = S.sets[k - 1], pp = e.plan[k - 1];
  return prev && pp ? [Math.max(0, p[0] + prev[0] - pp[0]), Math.max(1, p[1] + prev[1] - pp[1])] : p;
}
const above = c => clamp(c.ahead() * 420, -24, 26);            // how far past last time, in the open
function miniSpot(c) { return { x: L.mini.x(c.k), y: L.mini.y - above(c), s: L.mini.s, r: noise(c.k + S.ex * 3 + 2) * 2.6, rx: 0, ry: 0, z: 0, squat: 0, dx: 0, rx2: 0 }; }
function placeSets(feel) {
  const n = S.sets.length;
  setCards.forEach((c, i) => {
    const d = i - n;
    if (d < 0) c.level(20 + i).to(miniSpot(c), feel || FEEL.table);
    else c.level(200 - d).to({ x: W / 2 + [0, 6, -6, 4][Math.min(d, 3)], y: L.set.y - [0, 6, 9, 13][Math.min(d, 3)], r: [0, 2.6, -2.4, 4.2][Math.min(d, 3)], s: L.set.s, rx: 0, ry: 0, z: d ? -2 : 8, squat: 1 }, feel || FEEL.lift);
  });
}
function dealSets() {
  const e = EXERCISES[S.ex];
  setCards.forEach(c => c.remove()); setCards = [];
  for (let k = 0; k < e.plan.length; k++) {
    const v = S.sets[k] || planned(k), c = new SetCard(S.ex, k, v[0], v[1]);
    if (k < S.sets.length) { c.p.squat = 0; c.onTable(); c.at({ x: L.mini.x(k), y: -200, s: L.mini.s }); } else c.at({ x: W / 2, y: H + 330, s: L.set.s, r: k * 4 });
    setCards.push(c);
  }
  const nx = EXERCISES[S.ex + 1];
  if (nx) { const c = new SetCard(S.ex + 1, 0, nx.plan[0][0], nx.plan[0][1]); c.at({ x: W / 2, y: H + 330, s: L.set.s }); c.under = true; setCards.push(c); }
  $('exname').innerHTML = `<h2>${e.name}</h2><p>${nx ? 'then ' + nx.name : 'the last one'}</p>`; measure();
  $('togo').textContent = `${4 - S.ex} of 7 to go`;
  $('stage').style.setProperty('--was', W / 3 * .128 + 'px');
  $('was').innerHTML = e.last.map((l, k) => `<i style="left:${L.mini.x(k) - 178 * L.mini.s}px;width:${356 * L.mini.s}px;height:${420 * L.mini.s}px;top:${-420 * L.mini.s - 10}px"></i><span style="left:${L.mini.x(k)}px">was ${l[0]}×${l[1]}</span>`).join('');
}
function enterSet() {
  if (S.ex >= EXERCISES.length) S.ex = EXERCISES.length - 1;
  dealSets(); placeSets();
  if (!S.restFrom) S.restFrom = performance.now() - 72000;
  clearInterval(restClock); tickRest(); restClock = setInterval(tickRest, 1000);
}
function leaveSet() {
  clearInterval(restClock);
  setCards.forEach((c, i) => c.to(i < S.sets.length ? { y: -240 } : { y: H + 360 }, FEEL.lift));
  const old = setCards; setCards = []; setTimeout(() => old.forEach(c => c.remove()), 700);
}
function tickRest() { const s = Math.floor((performance.now() - S.restFrom) / 1000); $('rest').innerHTML = `<b>${Math.floor(s / 60)}:<u>${Math.floor(s % 60 / 10)}</u><u>${s % 60 % 10}</u></b> <span>rest</span>`; }

/* Playing the set. The flick is the lift: the legs stand up as the card leaves your hand. */
async function playSet(vx = 0, vy = -900) {
  const c = now(); if (!c || c.under || S.moving) return;
  c.held = false; S.sets.push([c.val.w, c.val.r]); S.logged++;
  buzz(10); c.onTable();
  c.v.x += vx * .35; c.v.y += vy * .35; c.v.z = 420; c.v.r = noise(S.logged + 4) * 150 + clamp(vx * .3, -120, 120);
  /* the sets still to come move with what you changed */
  for (let k = S.sets.length; k < EXERCISES[S.ex].plan.length; k++) { const p = planned(k), n = setCards[k]; [n.val.w, n.val.r] = p; n.words(); n.redraw(); }
  placeSets(); c.level(260); c.to(miniSpot(c), FEEL.table);
  S.loggedAt = S.restFrom = performance.now(); tickRest(); clearInterval(restClock); restClock = setInterval(tickRest, 1000);
  await wait(270); buzz(16); c.level(20 + c.k); for (const o of setCards) if (o !== c && o.k < c.k && !o.under) o.hop(70);
  if (S.sets.length >= EXERCISES[S.ex].plan.length && !setCards[S.sets.length - 1].gone) { S.moving = true; const mine = run; await wait(650); S.moving = false; if (mine === run && S.scene === 'set' && S.sets.length >= EXERCISES[S.ex].plan.length) nextExercise(); }
}
async function nextExercise() {
  const done = setCards.slice(0, S.sets.length);
  done.forEach((c, i) => setTimeout(() => c.to({ x: W - 60, y: -170, r: 20, s: L.mini.s * .8, z: 40 }, FEEL.lift), i * 50));
  setCards = setCards.slice(S.sets.length); setTimeout(() => done.forEach(c => c.remove()), 700);
  if (S.ex >= EXERCISES.length - 1) {          // pull day is over, and it makes two workouts
    S.finished = true; await wait(300); go('today'); await wait(500);
    if (S.hand.includes('workout') && S.scene === 'today' && await fillUp('workout') !== false) { S.passing = false; hurry = 1; dusk(); }
    return;
  }
  S.ex++; S.sets = [];
  const keep = setCards[0], from = { ...keep.p }; dealSets(); setCards[0].at(from); placeSets();
}
function takeBackSet(c) {
  if (c.k !== S.sets.length - 1 || S.moving) { c.hop(); return; }
  S.sets.pop(); buzz(8); c.p.squat = 1; c.inHand(); placeSets(FEEL.lift);
}

/* ================= head to head ================= */

let duelCards = [], winCard, plankCard;
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
function enterDuel() {
  const you = [10, 10, 8, 10, S.done ? 10 : 3], dad = [10, 8, 10, 10, 5];
  $('you').querySelector('b').textContent = points();
  $('stage').dataset.lead = points() >= 48 ? 'you' : 'dad'; measure(); const d = L.duel;
  $('stage').style.setProperty('--day', d.col * .37 + 'px');
  const x = (i, his) => W / 2 + (i - 3) * d.col * (his === undefined ? .95 : his ? d.far : 1);
  $('week').innerHTML = WEEK.map((n, i) => `<span style="left:${x(i)}px;${i > 4 ? 'opacity:.74' : ''}">${n}</span>`).join('');
  duelCards.forEach(c => c.remove()); duelCards = [];
  const mini = (v, i, his) => {
    const c = new Card(100, 160); c.picture(5, 5, 90, 150, (q, w, h) => dayBig(q, w, h, { day: 30 + i, value: v, ink: v / 10, ground: his ? INK.blue : INK.red, dad: his, frame: his ? 63 + i * 3 : 31 + i * 3 }), .62);
    c.spot = { x: x(i, his), y: his ? d.dadRow : d.youRow, s: (his ? d.far : 1) * d.near / 100, r: noise(i + (his ? 20 : 0)) * 2, z: 0 }; duelCards.push(c); c.level(10 + i); return c;
  };
  dad.forEach((v, i) => mini(v, i, true)); you.forEach((v, i) => mini(v, i, false));
  const extra = (kind, his, i, n) => {
    const c = new Card(100, 160); c.picture(5, 5, 90, 150, (q, w, h) => {
      if (kind === 'best') dayBig(q, w, h, { day: 1, value: 5, pose: LEAP, ground: INK.yellow, dad: his, up: -8 });
      else { q.fillStyle = his ? INK.blue : INK.red; q.fillRect(0, 0, w, h); dayBig(q, w, h, { day: 1, value: 5, pose: { ...LAND, y: 74, back: [12, 126, 0], front: [70, 126, 0] }, ground: his ? INK.blue : INK.red, dad: his }); plate(q, w * .47, h * .2, w * .25, INK.red, true); }
    }, .62);
    const ew = d.near * (his ? d.far : 1);
    c.spot = { x: x(6, his) - (n - 1 - i) * (his ? d.far : 1) * d.col, y: his ? d.dadMid : d.youMid, s: ew / 100, r: noise(i + 40) * 4, z: 0 }; duelCards.push(c); c.level(10 + i);
  };
  extra('workout', true, 0, 1);
  const mineX = S.done ? ['workout', 'workout', 'workout', 'best'] : ['workout', 'workout', 'best']; mineX.forEach((k, i) => extra(k, false, i, mineX.length));

  /* In reach of the thumb: his newest win, and the side contest */
  const ws = Math.min((W - 34) / 2 / 250, (d.lowH - 26) / 330), wy = d.floor - 4 - 330 * ws / 2;
  winCard = new Card(250, 330, 'Cheer Dad’s squat'); winCard.pose = 1;
  winCard.html('<div class="ix"><b>Squat</b><i>145×8</i></div>'); winCard.html('<div class="ix r"><i style="margin-top:0">Dad’s</i><i>new win</i></div>'); winCard.note = winCard.html(`<div class="floor">${S.cheered ? 'Cheered' : 'Cheer'}</div>`); winCard.el.classList.add('win'); winCard.el.classList.toggle('did', S.cheered);
  winCard.keys = [...KEYS, 'squat']; Object.assign(winCard.p, { squat: 1, toss: 0, roll: 0 }); winCard.t.squat = 1; winCard.v.squat = 0;
  winCard.picture(10, 76, 230, 188, (c, w, h) => setArt(c, w, h, { w: 145, r: 8, ground: INK.blue, dad: true, squat: winCard.p.squat, stand: 150, plate: true, toss: winCard.p.toss, roll: winCard.p.roll }));
  winCard.place = function () { Card.prototype.place.call(this); const q = this.p.squat.toFixed(3); if (q !== this.seen) { this.seen = q; this.redraw(); } };
  winCard.spot = { x: W / 2 - 3 - 125 * ws, y: wy, s: ws, r: -1.6, z: 0 }; duelCards.push(winCard); winCard.level(30);
  plankCard = new Card(250, 330, 'Longest plank this week');
  plankCard.el.classList.add('wide'); plankCard.html('<div class="ix"><b>Plank</b><i>longest this week</i></div>');
  plankCard.picture(10, 76, 230, 244, (c, w, h) => plankArt(c, w, h, 64, 81));
  plankCard.html('<div class="ix pl" style="top:86px"><i>Dad 1:21</i></div>'); plankCard.html('<div class="ix pl" style="top:208px"><i>You 1:04</i></div>');
  plankCard.spot = { x: W / 2 + 3 + 125 * ws, y: wy + 3, s: ws, r: 1.4, z: 0 }; duelCards.push(plankCard); plankCard.level(29);
  duelCards.forEach((c, i) => { c.at({ x: c.spot.x + noise(i) * 60, y: i < 5 ? -120 : H + 200, s: c.spot.s, r: noise(i) * 30 }); setTimeout(() => c.to(c.spot, FEEL.lift), calm ? 0 : i * 16); });
}
function leaveDuel() { const old = duelCards; duelCards = []; old.forEach(c => c.to({ y: c.spot.y < H * .3 ? -180 : H + 240 }, FEEL.lift)); setTimeout(() => old.forEach(c => c.remove()), 600); }
/* A knock on the table, the way card players say well done. Dad throws the plate up and catches it. */
async function cheer() {
  if (S.knocking) return; S.knocking = true; const c = winCard, mine = run;
  for (const n of [1, 2]) { buzz(18); jolt(5); duelCards.forEach(o => o !== c && o.hop(330 + 160 * noise(o.n * 3 + n))); await wait(170); }
  S.cheered = true; c.note.textContent = 'Cheered'; c.el.classList.add('did');
  c.to({ squat: 1.12 }, FEEL.drop); await wait(110);
  c.to({ squat: 0 }, FEEL.drop); c.hop(420);
  await tween(620, t => { c.p.toss = c.t.toss = Math.sin(t * Math.PI) * 150; c.p.roll = c.t.roll = t * TAU; c.seen = ''; c.place(); });
  if (mine !== run) return;
  buzz(22); c.p.roll = c.t.roll = 0; c.v.squat = 11; c.to({ squat: 1 }, FEEL.lift);
  duelCards.forEach(o => o !== c && o.hop(140)); await wait(400); S.knocking = false;
}

/* ================= the pad ================= */

/* Every number you can change has a pad printed on the back of its card. Tap the number and the card
   turns over, the same turn the day makes; OK turns it back. */
function turn(c, half) {
  if (calm) { half(); return Promise.resolve(); }
  S.turning = true; let over = false; const z = c.t.z;
  return tween(330, t => {
    const a = (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2) * 180;
    if (a >= 90 && !over) { over = true; half(); }
    c.p.ry = c.t.ry = a < 90 ? a : a - 180; c.p.z = c.t.z = z + Math.sin(t * Math.PI) * 70; c.v.ry = c.v.z = 0; c.place(); if (t > .55) S.turning = false;
  });
}
const FIELDS = {
  set: c => [['w', 'lb', () => c.val.w, v => { c.val.w = clamp(v, 0, 999); }, 1], ['r', 'reps', () => c.val.r, v => { c.val.r = clamp(Math.round(v), 1, 99); }, 0]],
  food: () => [['k', 'kcal', () => S.kcal, v => { S.kcal = clamp(Math.round(v), 0, 9999); }, 0], ['l', 'lb', () => S.lb, v => { S.lb = clamp(v, 50, 999); }, 1]]
};
function openPad(c, kind, field) {
  if (S.pad || S.turning) return; buzz(8); S.nudged = true;
  const f = FIELDS[kind](c), pad = document.createElement('div'); pad.className = 'pad pad-' + kind;
  const key = (k, cls = '', label) => `<button class="pk ${cls}" data-k="${k}"${label ? ` aria-label="${label}"` : ''}>${k === 'del' ? '<svg viewBox="0 0 34 24"><path d="M0 12 12 1v7h22v8H12v7z"/></svg>' : k}</button>`;
  pad.innerHTML = f.map(q => `<button class="pf" data-f="${q[0]}"><b></b><i>${q[1]}</i></button>`).join('') + '123'.split('').map(k => key(k)).join('') + key('del', '', 'Delete') + '456'.split('').map(k => key(k)).join('') + key('OK', 'ok') + '789'.split('').map(k => key(k)).join('') + key('.', 'dot', 'Point') + key('0', 'wide');
  S.pad = { c, f, kind, pad, at: f.findIndex(q => q[0] === field), buf: null };
  turn(c, () => { c.body.append(pad); c.el.classList.add('turned'); padShow(); });
}
function padShow() {
  const p = S.pad; [...p.pad.querySelectorAll('.pf')].forEach((e, i) => {
    const on = i === p.at, n = on && p.buf !== null ? p.buf : p.f[i][2]().toLocaleString('en-US', { maximumFractionDigits: 2 }), b = e.firstElementChild;
    e.classList.toggle('on', on); b.textContent = n || '0'; b.classList.toggle('faint', on && p.buf === ''); if (p.kind === 'set') b.style.fontSize = n.length > 4 ? '2rem' : n.length > 3 ? '2.4rem' : '';
  });
  p.pad.querySelector('.dot').disabled = !p.f[p.at][4];
}
function padKey(k) {
  const p = S.pad; if (!p) return; const f = p.f[p.at];
  if (k === 'OK') return shut();
  buzz(6);
  let b = p.buf === null ? '' : p.buf;
  if (k === 'del') b = p.buf === null ? '' : b.slice(0, -1);
  else if (k === '.') { if (!f[4] || b.includes('.')) return; b = (b || '0') + '.'; }
  else if (b.replace('.', '').length < (p.kind === 'food' ? 4 : 3) + (b.includes('.') ? 1 : 0)) b = b === '0' ? k : b + k;
  p.buf = b; const v = parseFloat(b); if (b !== '' && v > 0) f[3](v);
  padShow();
}
function shut(now) {
  const p = S.pad; if (!p) return; S.pad = null; buzz(8);
  const back = () => { p.pad.remove(); p.c.el.classList.remove('turned'); if (p.kind === 'set') { p.c.words(); p.c.redraw(); } else foodLines(p.c); };
  if (now) { back(); p.c.p.ry = p.c.t.ry = 0; S.turning = false; } else turn(p.c, back);
}

/* ================= your own tasks ================= */

let ownCards = [];
const OWN = ['Stretch 10 minutes', 'Call home', 'No phone in bed'];
function ownCard(name, spot) {
  const c = new Card(250, 400, name), look = ownLook(name, ownCards.map(o => o.look)), [v, n] = ownCorner(name);
  c.look = look; c.name = name; c.clock = 0; c.spot = spot; c.el.classList.add('own');
  c.html(`<div class="ix"><b></b><i></i></div>`); const [b, i] = c.body.querySelector('.ix').children; b.textContent = v; i.textContent = n;
  const w = Math.max(b.offsetWidth, 1); if (b.scrollWidth > 222) b.style.fontSize = 28 * big * 222 / b.scrollWidth + 'px'; if (i.scrollWidth > 222) i.style.fontSize = 21 * big * 222 / i.scrollWidth + 'px';
  const band = Math.round(72 * Math.min(big, 1.25)); c.picture(10, band, 230, 390 - band, (x, w2, h) => ownArt(x, w2, h, look, c.clock), .8);
  ownCards.push(c); return c;
}
function enterOwn() {
  ownCards.forEach(c => c.remove()); ownCards = []; $('task').value = '';
  OWN.forEach((n, i) => { const p = L.own.at(i + 1), c = ownCard(n, { ...p, s: L.own.s, r: noise(i + 31) * 1.6 }); c.level(20 + i).at({ x: W / 2, y: H + 240, s: L.own.s, r: 12 }); wait(i * 70).then(() => c.to(c.spot, FEEL.lift)); });
}
function leaveOwn() { const old = ownCards; ownCards = []; $('task').blur(); old.forEach(c => c.to({ y: H + 260 }, FEEL.lift)); setTimeout(() => old.forEach(c => c.remove()), 600); }
/* Write a task and its card is drawn and dealt on the spot. */
function writeOwn() {
  const name = $('task').value.trim(); if (!name || S.scene !== 'own' || ownCards.some(c => c.mine)) return;
  const c = ownCard(name, { ...L.own.at(0), s: L.own.s, r: -1.2 }); c.mine = true; buzz(10);
  c.level(40).at({ x: W / 2, y: H + 240, s: L.own.s, r: 20 }).to(c.spot, FEEL.lift); wait(320).then(() => { buzz(12); wiggle(c); });
}
function wiggle(c) { if (c.busy || calm) { return; } c.busy = true; tween(950, t => { c.clock = t < 1 ? t : 0; c.redraw(); }).then(() => { c.busy = false; }); }
$('write').addEventListener('submit', e => { e.preventDefault(); $('task').blur(); });
$('task').addEventListener('blur', writeOwn);

/* ================= fingers ================= */

let g = null;
const spotOf = e => { const b = stage.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
const cardAt = e => { const b = e.target.closest && e.target.closest('.body'); return b ? b.card : null; };
function speed() {
  const h = g.path, b = h[h.length - 1], a = h.find(p => b[2] - p[2] < 90) || h[0], dt = Math.max(8, b[2] - a[2]) / 1000;
  return [(b[0] - a[0]) / dt, (b[1] - a[1]) / dt];
}
stage.addEventListener('pointerdown', e => {
  if (g || S.winning || e.target.closest('input')) return;
  if (S.passing) { hurry = 3.5; return; }
  const btn = e.target.closest('button'), card = cardAt(e); if (btn && !card) return;
  const [x, y] = spotOf(e);
  g = { id: e.pointerId, x0: x, y0: y, x, y, t0: e.timeStamp, path: [[x, y, e.timeStamp]], card, btn, mode: '' };
  try { stage.setPointerCapture(e.pointerId); } catch (_) {}
  if (S.turning) { g.mode = 'dead'; return; }
  if (S.pad) {                                 // keys answer on the way down; anywhere else turns the card back
    g.mode = 'dead'; const p = S.pad;
    if (btn && btn.dataset.k) { btn.classList.add('hit'); setTimeout(() => btn.classList.remove('hit'), 110); padKey(btn.dataset.k); }
    else if (btn && btn.dataset.f) { p.at = p.f.findIndex(q => q[0] === btn.dataset.f); p.buf = null; buzz(6); padShow(); }
    else if (card !== p.c) shut();
    return;
  }
  /* A thumb that slips just past Done still means Done. */
  if (S.scene === 'set' && inFan(card) && y < H - L.low + 14 && now() && !now().under) { g.card = now(); g.btn = g.card.body.querySelector('.done'); g.mode = 'press'; return; }
  const away = S.scene !== 'today' && !(S.scene === 'hundred' && S.done);
  if (away && (inFan(card) || (card === day && day.el.classList.contains('low')) || (!card && y > H - L.low))) { g.mode = 'home'; return; }
  (DOWN[S.scene] || (() => {}))();
});
stage.addEventListener('pointermove', e => {
  if (!g || e.pointerId !== g.id) return;
  [g.x, g.y] = spotOf(e); g.path.push([g.x, g.y, e.timeStamp]); if (g.path.length > 12) g.path.shift();
  g.far = Math.max(g.far || 0, Math.hypot(g.x - g.x0, g.y - g.y0));
  (MOVE[S.scene] || (() => {}))();
});
const end = e => {
  if (!g || e.pointerId !== g.id) return;
  const [vx, vy] = e.timeStamp - g.path[g.path.length - 1][2] > 80 ? [0, 0] : speed();
  clearTimeout(g.hold); clearInterval(g.rep);
  const was = g; if (g.mode === 'home') { g = null; if (((was.far || 0) < 14 || vy < -150) && performance.now() - S.loggedAt > 450) go('today'); return; }
  try { (UP[S.scene] || (() => {}))(vx, vy, (was.far || 0) < 9, e.type === 'pointercancel'); } finally { g = null; }
};
stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
stage.addEventListener('contextmenu', e => e.preventDefault());

const inFan = c => c && c.id && S.hand.includes(c.id);
function nearest(x) { const ids = S.hand; let b = 0, d = 1e9; ids.forEach((id, i) => { const q = Math.abs(suit[id].p.x - (i === ids.length - 1 ? 0 : L.hand.w * .3) - x); if (q < d) { d = q; b = i; } }); return b; }
function grab(c) { g.card = c; g.mode = 'drag'; g.ox = c.p.x - g.x; g.oy = c.p.y - g.y; c.held = true; c.level(300); c.to({ z: 60, r: 0 }, FEEL.hand); buzz(5); }
function carry() { const [vx, vy] = speed(); g.card.drag(g.x + g.ox, g.y + g.oy, vx, vy); }
const flicked = (vx, vy) => vy < -420 || (g.y0 - g.y > H * .13 && vy < 260);

const DOWN = {
  today() {
    if (S.peek) { const on = g.card === suit[S.peek]; g.mode = on ? 'peek' : 'dead'; if (!on) unpeek(); return; }
    if (S.lifted) { if (g.card === suit[S.lifted]) { g.mode = 'press'; return; } putBack(); if (!inFan(g.card)) { g.mode = 'dead'; return; } }
    if (S.hand.length === 1 && inFan(g.card)) { g.mode = 'press'; return; }
    if (inFan(g.card)) { g.mode = 'fan'; S.hover = S.hand.indexOf(g.card.id); fan(); }
    else g.mode = 'tap';
  },
  hundred() {
    const d = hundred.hit(g.x, g.y);
    if (d) { g.mode = 'look'; MOVE.hundred(); } else if (g.card === day) { g.mode = 'riffle'; g.from = S.look; } else g.mode = 'tap';
  },
  set() {
    if (g.card && g.card === now() && !g.card.under) {
      g.mode = 'press';
      if (g.btn && g.btn.dataset.which) { const b = g.btn, c = g.card; g.hold = setTimeout(() => { g.held = true; let n = 0; g.rep = setInterval(() => { if (!g) return; if (++n % (n > 14 ? 1 : 2) === 0) c.change(b.dataset.which, +b.dataset.by); }, 55); }, 380); }
    } else g.mode = 'tap';
  },
  duel() { g.mode = 'tap'; },
  own() { g.mode = 'tap'; }
};
const MOVE = {
  today() {
    if (g.mode === 'press' && g.far > 7) grab(g.card);
    if (g.mode === 'drag') return carry();
    if (g.mode !== 'fan') return;
    const [vx, vy] = speed(), c = suit[S.hand[S.hover]];
    if (vy < -60 && Math.abs(vy) > Math.abs(vx) * .8 && g.y0 - g.y > 12) { S.lifted = c.id; grab(c); S.hover = -1; fan(); return; }
    if (g.far > 9) { const n = nearest(g.x); if (n !== S.hover) { S.hover = n; buzz(4); fan(); } }
    if (Math.abs(vx) > Math.abs(vy)) g.y0 = g.y;
  },
  hundred() {
    let d = 0;
    if (g.mode === 'look') d = hundred.hit(g.x, g.y); else if (g.mode === 'riffle') d = Math.round(g.from + (g.x - g.x0) / 8);
    if (!g.mode || g.mode === 'tap' || !d && g.mode === 'look') return;
    d = clamp(d, 1, TODAY); looking = true;
    if (d !== S.look || g.mode === 'look') { if (d !== S.look) buzz(3); look(d); }
  },
  set() {
    const c = g.card; if (g.mode === 'press' && g.far > 8 && !g.held) {
      clearTimeout(g.hold); const dx = Math.abs(g.x - g.x0), dy = Math.abs(g.y - g.y0), low = (g.y0 - (c.p.y - 210 * c.p.s)) / c.p.s;
      if (dx > dy && low > c.band && low < 346) { g.mode = 'scrub'; g.which = low < (346 + c.band) / 2 ? 'w' : 'r'; g.start = g.x; g.steps = 0; } else if (dy >= dx) grab(c);
    }
    if (g.mode === 'drag') { carry(); c.p.squat = c.t.squat = 1 - clamp((g.y0 - g.y) / 150, 0, 1); }
    if (g.mode === 'scrub') {
      const px = g.which === 'w' ? 24 : 32, d = g.x - g.start, n = Math.round(d / px);
      while (g.steps !== n) { const s = Math.sign(n - g.steps); c.change(g.which, s); g.steps += s; }
      const left = d - n * px; if (g.which === 'w') { c.p.dx = c.t.dx = left * .7; c.p.roll = c.t.roll = d / 88; } else c.p.rx2 = c.t.rx2 = left * .7;
      c.v.roll = 0; wake(c);
    }
  }
};
const UP = {
  today(vx, vy, tap, cancelled) {
    if (g.mode === 'fan') { const id = S.hand[S.hover]; if (tap) lift(id); else { S.hover = -1; fan(); } return; }
    if (g.mode === 'peek') { unpeek(tap && byHand(S.peek)); return; }
    if (g.mode === 'press') {
      if (!tap) return;
      if (g.btn && g.btn.classList.contains('food')) return openPad(g.card, 'food', (g.y - g.btn.getBoundingClientRect().top + stage.getBoundingClientRect().top) > g.btn.getBoundingClientRect().height / 2 ? 'l' : 'k');
      return tryPlay(g.card.id);
    }
    if (g.mode === 'drag') { const c = g.card; c.held = false; if (!cancelled && flicked(vx, vy)) tryPlay(c.id, vx, vy); else putBack(); return; }
    if (g.mode !== 'tap' || !tap) return;
    if (g.card === race) return go('duel');
    if (g.card && g.card.id) return peek(g.card.id);
    if (g.y < L.runToday + 20 && g.y > L.small.y - 60) go('hundred');
  },
  hundred(vx, vy, tap) {
    if (g.mode === 'look' || g.mode === 'riffle') { looking = false; hundred.touch(); if (g.mode === 'riffle' && tap) S.look === TODAY && S.done ? heelClick() : look(TODAY); return; }
    if (!tap) return;
    if (g.card === race) return go('duel');
    if (!S.done) go('today');
  },
  set(vx, vy, tap, cancelled) {
    const c = g.card;
    if (g.mode === 'press') { if (!tap || g.held) return; if (g.btn && g.btn.dataset.which) return c.change(g.btn.dataset.which, +g.btn.dataset.by); if (g.btn) return playSet(); const low = (g.y - (c.p.y - 210 * c.p.s)) / c.p.s; if (low > c.band && low < 346) openPad(c, 'set', low < (346 + c.band) / 2 ? 'w' : 'r'); else c.hop(160); return; }
    if (g.mode === 'scrub') { c.to({ dx: 0, rx2: 0 }, FEEL.hand); return; }
    if (g.mode === 'drag') { c.held = false; if (!cancelled && flicked(vx, vy)) return playSet(vx, vy); placeSets(FEEL.hand); if (vy > 700 && g.y - g.y0 > 60) go('today'); return; }
    if (tap && c && setCards.indexOf(c) < S.sets.length && setCards.includes(c)) takeBackSet(c); else if (!tap && vy > 700) go('today');
  },
  own(vx, vy, tap) {
    if (!tap) { if (vy > 700) go('today'); return; }
    const c = g.card; if (!c || !ownCards.includes(c)) return;
    if (c.mine) { ownCards.splice(ownCards.indexOf(c), 1); c.to({ y: H + 260, r: 12 }, FEEL.lift); setTimeout(() => c.remove(), 500); $('task').value = ''; return; }
    buzz(6); c.hop(200); wiggle(c);
  },
  duel(vx, vy, tap) { if (tap && g.card === winCard) cheer(); else if (tap && g.card) g.card.hop(); else if (!tap && vy > 700) go('today'); }
};
$('mine').addEventListener('click', () => go('own'));
$('again').addEventListener('click', start);
/* Keyboard and screen readers: a card is a button. */
stage.addEventListener('click', e => {
  if (e.detail) return; const b = e.target.closest('button'), c = b && b.closest('.body') && b.closest('.body').card;
  if (!c) return; if (b.dataset.k) return padKey(b.dataset.k); if (b.dataset.f) { S.pad.at = S.pad.f.findIndex(q => q[0] === b.dataset.f); S.pad.buf = null; return padShow(); }
  if (b.classList.contains('food')) return openPad(c, 'food', 'k'); if (b.dataset.which) c.change(b.dataset.which, +b.dataset.by); else playSet();
});
stage.addEventListener('keydown', e => {
  if (e.target.closest('input')) return;
  if (e.key !== 'Enter' && e.key !== ' ') return; const c = e.target.card; if (!c) return; e.preventDefault();
  if (c === race) return go('duel'); if (c === winCard) return cheer();
  if (S.scene !== 'today' && (inFan(c) || c === day)) return go('today');
  if (inFan(c) && S.scene === 'today') S.lifted === c.id ? tryPlay(c.id) : (S.lifted && putBack(), lift(c.id));
});

addEventListener('keydown', e => {
  if (!S || !S.pad) return;
  if (/^[0-9.]$/.test(e.key)) padKey(e.key); else if (e.key === 'Backspace') padKey('del'); else if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); shut(); }
});

/* ================= begin ================= */

async function start() {
  run++; live.clear(); g = null; raf && cancelAnimationFrame(raf); raf = 0;
  clearInterval(restClock); table.textContent = ''; setCards = []; duelCards = []; ownCards = []; looking = false;
  S = fresh(); sun.x = 3; sun.y = 8; hundred.dusk = 0; stage.classList.remove('night'); document.documentElement.classList.remove('night');
  for (const id of ['note', 'hint', 'again', 'run', 'dow']) off(id, id === 'again');
  $('coach').innerHTML = MORNING; $('dow').textContent = 'Friday'; $('hint').textContent = 'Flick a card up when it’s done'; $('run').textContent = '27 crossed off, 6 in a row'; 
  measure(); makeSuits(); makeOthers(); hundred.size(); hundred.build(); hundred.layout('small');
  $('run').style.top = L.runToday + 'px';
  suit.sleep.at({ x: L.m, y: L.slot.y, s: L.slot.s }); lay();
  S.hand.forEach((id, i) => suit[id].at({ x: W / 2 + 40, y: H + 240 + i * 46, s: L.hand.s, r: 24 }));
  race.at({ ...raceSpot() });
  suit.sleep.at(suit.sleep.t);
  day.at({ x: W / 2, y: H + 260, s: L.look.s });
  print('today'); fan(FEEL.lift);
  const mine = run; await wait(1500);
  if (mine === run && !S.nudged && !S.lifted && S.scene === 'today' && !g && !calm) { suit.read.level(105).to({ y: suit.read.t.y - 62, z: 30, rx: 8 }, FEEL.lift); await wait(260); if (mine === run && !S.lifted && S.scene === 'today' && !g) fan(FEEL.lift); }
}
let late = 0;
addEventListener('resize', () => { clearTimeout(late); late = setTimeout(() => {
  if (document.activeElement === $('task')) return;                  // the phone's keyboard is up
  const b = stage.getBoundingClientRect(); if (Math.round(b.width) === W && Math.round(b.height) === H) return;
  measure(); hundred.size(); hundred.layout(hundred.name); $('run').style.top = (S.scene === 'hundred' ? L.runBig : L.runToday) + 'px';
  if (S.scene === 'today') { fan(); lay(); race.to(raceSpot()); } else go(S.scene);
}, 120); });

(document.fonts && document.fonts.load ? Promise.all([document.fonts.load('900 40px Besley', '10'), document.fonts.load('600 16px Besley', 'a')]) : Promise.resolve()).catch(() => {}).then(start);
/* For trying things from the console, and for the tests. */
window.__hand = { get state() { return S; }, go, start, evening, live,
  quick() { S.evening = true; off('hint', true); $('hint').classList.remove('on'); night(true); for (const id of ['steps', 'workout', 'protein']) { S.progress[id] = 1; paintSuit(id); } eaten(2380); S.hand = ['protein']; S.played = ['sleep', 'water', 'read', 'steps', 'workout']; hundred.ink(TODAY); lay(); fan(); } };
})();
