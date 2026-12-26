/* The prototype: sample data, four screens, and what a touch does. The stone itself lives in world.js and gym.js. */
import { createWorld, mixPose, T, PLINTH, PARTLY } from './world.js';
import { buildGym } from './gym.js';
import { buildMoment } from './moment.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const stage = $('#stage'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = { io: (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, out: (t) => 1 - Math.pow(1 - t, 3), sine: (t) => 0.5 - Math.cos(Math.PI * t) / 2, in: (t) => t * t, lin: (t) => t };
const buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* not allowed here */ } };
const say = (n) => n.toLocaleString('en-US');

/* ---------- the loop: it only runs while something moves ---------- */
const running = new Set(); let dirty = false, raf = 0, last = 0, W = null;
const wake = () => { if (!raf && !window.__manual) { last = 0; raf = requestAnimationFrame(loop); } };
export const draw = () => { dirty = true; wake(); };
const frames = [];
function loop(now) {
  raf = 0; const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60; if (last) judge(now - last); last = now;
  for (const f of [...running]) if (f(dt) === false) running.delete(f);
  if (dirty && W) { dirty = false; follow(); W.render(); }
  if ((running.size || dirty) && !window.__manual) raf = requestAnimationFrame(loop);
}
const play = (secs, fn, e = ease.io) => new Promise((ok) => {
  if (calm) { fn(1); draw(); ok(); return; }
  let t = 0; const f = (dt) => { t = Math.min(1, t + dt / secs); fn(e(t), t); dirty = true; if (t >= 1) { ok(); return false; } }; running.add(f); wake();
});
const wait = (ms) => new Promise((ok) => setTimeout(ok, calm ? 0 : ms));
/* a value that settles without bouncing */
function spring(v, k, fn) {
  const s = { v, to: v, u: 0 }; const f = (dt) => {
    const w = k, x = s.v - s.to, e = Math.exp(-w * dt), q = (s.u + w * x) * dt; s.v = s.to + (x + q) * e; s.u = (s.u - w * q) * e; dirty = true;
    if (Math.abs(s.v - s.to) < 0.0006 && Math.abs(s.u) < 0.006) { s.v = s.to; s.u = 0; fn(s.v); return false; } fn(s.v);
  };
  s.go = (to) => { s.to = to; if (calm) { s.v = to; s.u = 0; fn(to); draw(); return; } running.add(f); wake(); };
  s.jump = (to) => { s.v = s.to = to; s.u = 0; running.delete(f); fn(to); draw(); };
  return s;
}

/* ---------- a slower phone gets fewer pixels, not fewer frames ---------- */
let dpr = Math.min(2, window.devicePixelRatio || 1);
function judge(ms) {
  frames.push(ms); if (frames.length < 24) return;
  const m = [...frames].sort((a, b) => a - b)[14]; frames.length = 0;
  if (m > 24 && dpr > 1 && W && !W.flat && !window.__still) { dpr = Math.max(1, dpr * 0.78); W.size(w, h, dpr); dirty = true; }
}

/* ---------- the sample day ---------- */
const fresh = () => ({ work: 1, protein: 118, steps: 7412, sleep: 8.2, water: 0, read: 0, kcal: 1480, hour: 0, evening: false, crossed: false, logged: 0, cheered: false });
let day = fresh();
const TASKS = [
  { id: 'work', name: '2 workouts', at: () => day.work / 2, val: () => (day.work >= 2 ? '2' : Math.floor(day.work)) + ' of 2' },
  { id: 'protein', name: '180 g of protein', at: () => day.protein / 180, val: () => Math.round(day.protein) + ' g' },
  { id: 'steps', name: '10,000 steps', at: () => day.steps / 10000, val: () => say(Math.round(day.steps)) },
  { id: 'sleep', name: '8 hours of sleep', at: () => 1, val: () => '8 h 12 m' },
  { id: 'water', name: '3 L of water', hand: true, at: () => day.water, val: () => day.crossed ? 'done' : '' },
  { id: 'read', name: 'Read 10 pages', hand: true, at: () => day.read, val: () => day.crossed ? 'done' : '' },
];
const OUT = 0, LOW = 2300, HIGH = 2500;                // out: a stone still waiting to be pushed
const meal = (k) => { const a = 1 - P.rackAt.AIM; if (k < LOW) return k / LOW * a; const t = (k - LOW) / (HIGH - LOW), on = clamp(t * 5); return Math.min(1.04, a + (1 - a) * (0.7 * on * on * (3 - 2 * on) + 0.3 * t)); };
const HANDS = TASKS.map((t, i) => i).filter(i => TASKS[i].hand);
const EX = () => [
  { name: 'Lat pulldown', kind: 'stack', last: [[120, 10], [120, 9], [120, 8]], sets: [[125, 10], [125, 9], [125, 8]], done: 1 },
  { name: 'Seated cable row', kind: 'stack', last: [[110, 10], [110, 9], [110, 9]], sets: [[110, 10], [110, 10], [110, 10]], done: 0 },
  { name: 'Dumbbell curl', kind: 'bell', last: [[25, 10], [25, 9], [25, 8]], sets: [[25, 10], [25, 10], [25, 9]], done: 0 },
];
let exs = EX(), ei = 0, restFrom = Date.now() - 72000;
const score = ([w, r]) => w * (1 + r / 30), WIRE = 0.8;
const reach = (set, was) => clamp(WIRE + (score(set) / score(was) - 1) * 3.6, 0.3, 1);

/* ---------- screens ---------- */
let w = 412, h = 915, view = 'today', pose = {}, P, gym, moment, busy = false;
const box = (el) => { const a = el.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { x: a.left - s.left, y: a.top - s.top, w: a.width, h: a.height }; };
const show = (id, on) => { $('#v-' + id).hidden = !on; };

/* rows of stone: the words are set twice, dark where the stone is and pale where it isn't yet */
function buildRows() {
  const food = $('#food'), rack = $('#rack');
  food.innerHTML = '<div class="row food"><span class="lit"><b></b><i>2,300&ndash;2,500</i></span></div>';
  rack.innerHTML = TASKS.map((t, i) => `<button class="row" data-i="${i}"${t.hand ? ' aria-pressed="false"' : ''}><span class="lit"><b>${t.name}</b><b class="n"></b></span><span class="dim" aria-hidden="true"><b>${t.name}</b><b class="n"></b></span></button>`).join('');
  $('#pushes').innerHTML = HANDS.map(i => `<svg class="face push" data-i="${i}" viewBox="0 0 40 28"><path d="M38 14H5M16 3 5 14l11 11"/></svg>`).join('');
  $('#sets').innerHTML = [0, 1, 2].map(i => `<button class="set" data-i="${i}"><span class="lit"></span><span class="dim" aria-hidden="true"></span></button>`).join('');
  for (const [id, list] of [['#f-you', P.week.you], ['#f-dad', P.week.dad]]) $(id).innerHTML = list.map(o => `<p><span>${o.name}</span><b>${o.pts}</b></p>`).join('');
}
const split = (el, v) => { const a = el.querySelector('.lit').style, b = el.querySelector('.dim').style, p = (v * 100).toFixed(2); a.clipPath = `inset(-6px ${100 - p}% -6px -40px)`; b.clipPath = `inset(-6px -6px -6px ${p}%)`; };

const PPU = 88, LEAN = 0.4;
const seat = TASKS.map((t, i) => spring(t.hand ? OUT : t.at(), 13, (v) => sit(i, v)));
function sit(i, v) {
  if (!P) return; const R = P.rackAt, el = $(`#rack [data-i="${i}"]`), hand = TASKS[i].hand; if (day.crossed) v = 0; else if (hand) R.wait(i, v); else R.slide(i, v); W.shadows();
  if (!hand) { split(el, (R.BW * v + (R.RW - R.BW) / 2 - 0.03 * (1 - v)) / R.RW); return; }
  const p = day.crossed ? 100 : R.REST * (1 - v) * 100, a = el.querySelector('.lit').style, b = el.querySelector('.dim').style; a.clipPath = `inset(-6px -6px -6px ${p}%)`; b.clipPath = `inset(-6px ${100 - p}% -6px -40px)`;
}
function words(i) { const t = TASKS[i], el = $(`#rack [data-i="${i}"]`), v = t.val(); el.querySelectorAll('.n').forEach(n => { n.textContent = v; }); if (t.hand) el.setAttribute('aria-pressed', t.at() >= 1); }
function food() { P.rackAt.food(meal(day.kcal)); $('#food b').textContent = say(Math.round(day.kcal / 10) * 10) + ' kcal'; W.shadows(); }

/* ---------- composing each screen ---------- */
const V = () => new W.THREE.Vector3(), up = { v: 0 };
function layout() {
  const s = stage.getBoundingClientRect(); w = s.width; h = s.height; W.size(w, h, dpr); lift(true);
  for (const v of ['today', 'lift', 'duel', 'tower']) show(v, true);
  const R = P.rackAt, rig = W.rig;
  /* today: the slab in reach, the tower beyond it */
  const v0 = $('#v-today'), measure = () => { const hd = $('#v-today header'); up.n = $('#run-note'); up.nh = up.n.offsetHeight; up.nw = up.n.offsetWidth; up.head = hd.offsetTop + hd.offsetHeight; up.lh = parseFloat(getComputedStyle($('#coach')).lineHeight); up.k = ''; };
  for (const [step, merge] of [[1, 0], [1, 1], [0.95, 1], [0.9, 1], [0.86, 1], [0.82, 1]]) {
    const f = 1.5 * w * Math.min(1, h / w / 2.2) * step, eye = { x: -3.9, y: 2.5, z: 21.1 }, st = box($('#to-lift')), p = { ...eye, f, px: w / 2, py: 0 };
    P.rack.rotation.x = -LEAN; P.rack.position.set(eye.x, W.YARD + R.RH / 2 * Math.cos(LEAN) + 0.04, 14.15); P.rack.updateMatrixWorld(true);
    rig.set(p); const foot = rig.to(new W.THREE.Vector3(0, -R.RH / 2, 0.1).applyMatrix4(P.rack.matrixWorld)).y; p.py = st.y - 17 - foot; pose.today = p; rig.set(p);
    W.fit('step', p, st, (2.5 - W.YARD) * f / (st.y + st.h - p.py), { deep: 0.17, seed: 4, grain: 6.55 });
    const o = P.days[32], x = Math.min(...[-1, 1].map(k => rig.to(V().set(-o.w / 2, o.y, k * o.dd / 2).applyMatrix4(P.tower.matrixWorld)).x));
    v0.classList.remove('tight', 'merge'); v0.classList.toggle('merge', !!merge); v0.classList.toggle('tight', !!merge || 34 + $('#v-today h1').offsetWidth > x); measure(); place();
    const c = $('#coach'), top = rig.to(V().set(0, P.week.you.top, 0).applyMatrix4(P.duel.matrixWorld)).y; c.style.webkitLineClamp = 'none'; if (c.offsetTop + c.offsetHeight <= top - 6) break;
    if (step < 0.83) c.style.webkitLineClamp = Math.max(2, Math.floor((top - 6 - c.offsetTop) / up.lh));   // a very long note on a very small screen: the rest is a tap away
  }
  {
    const RW = R.RW * PPU, RH = R.RH * PPU, row = (R.ROW * PPU);
    Object.assign($('#rack').style, { width: RW + 'px', height: RH + 'px' }); Object.assign($('#food').style, { width: RW + 'px', height: RH + 'px' });
    $$('#rack .row').forEach((el, i) => { el.style.top = RH / 2 - R.rowY(i) * PPU - row / 2 + 'px'; el.style.height = row + 'px'; });
    const fr = $('#food .row'); fr.style.top = RH / 2 - R.foodY * PPU - R.FOOD * PPU / 2 + 'px'; fr.style.height = R.FOOD * PPU + 'px';
    fr.querySelector('i').style.width = R.AIM * R.BW * PPU + 'px';
  }
  /* logging: laid out by the page, then cut in stone */
  { const f = 1.94 * w, L = { x: 0, y: -200, z: 9, f, px: w * 0.5, py: h * 0.27 }, dn = box($('#done'));
    $('#v-lift').classList.remove('short'); const hl = box($('#v-lift header')), spare = dn.y - 14 - $('#versus').offsetHeight - 26 - 24 - 138 - 34 - (hl.y + hl.h); let kh = Math.min(184, h * 0.2); if (spare < kh) { kh = Math.max(116, spare); if (spare < 116) $('#v-lift').classList.add('short'); } const keys = $('.keys'); keys.style.height = kh + 'px'; keys.style.top = dn.y - kh - 14 + 'px'; $$('.key output').forEach(o => { o.style.lineHeight = kh + 'px'; });
    const ve = $('#versus'), vh = ve.offsetHeight; ve.style.top = dn.y - kh - 14 - vh - 12 + 'px'; const lip = dn.y - kh - 14 - vh - 26;
    const head = box($('#v-lift header')), rh = Math.min(58, Math.max(46, (lip - 26 - (head.y + head.h + 34)) / 3)), tw = w * 0.52, tx = w - 14 - tw, ty = lip - 24 - rh * 3;
    Object.assign($('#sets').style, { left: tx + 'px', top: ty + 'px', width: tw + 'px', height: rh * 3 + 'px' });
    $$('#sets .set').forEach((el, i) => { el.style.top = i * rh + 'px'; el.style.height = rh + 'px'; });
    $('#wire').style.left = tx + tw * WIRE + 'px'; $('#wire').style.top = ty - 30 + 'px'; $('#stackdrag').style.height = lip + 'px';
    pose.lift = L; gym.fit(L, { lip, stackX: w * 0.2, stackW: w * 0.37, pinY: ty + rh * 1.5, bellX: w * 0.19, bellY: ty + rh * 0.4, bellW: w * 0.56, tray: { x: tx, y: ty, w: tw, h: rh * 3 }, rows: [0, 1, 2].map(i => ({ x: tx, y: ty + i * rh, w: tw, h: rh })), wire: WIRE,
      keys: { weight: box($('#k-weight')), reps: box($('#k-reps')), done: dn } });
    gym.pitch = gym.PH * gym.stack.scale.x * f / 8;
  }
  /* head to head */
  { const st = box($('#cheer')), c = $('.contest'); c.style.top = st.y - c.offsetHeight - 21 + 'px'; const ct = box(c), yaw = P.duel.rotation.y + 0.24, D = 8.2, hb = box($('#v-duel header')), sh = $('#s-you').offsetHeight, f = Math.min((w - 40) / 4.75 * D, (ct.y - 60 - hb.y - hb.h - sh - 26) / P.week.you.top * (D - 0.85));
    const g = P.duel.position, p = { x: g.x + Math.sin(yaw) * D, y: 1.55, z: g.z + Math.cos(yaw) * D, yaw, f, px: w / 2, py: 0 };
    p.py = ct.y - 60 - 1.55 * f / (D - 1.2); pose.duel = p;
    const on = (r) => 1.55 * f / (r.y + r.h - p.py); W.fit('cheer', p, st, on(st), { deep: 0.13, seed: 5, grain: 5.75 });
    const a = box($('#p-dad')), b = box($('#p-you')); b.w = a.w * 64 / 81; W.fit('plank-dad', p, a, on(a), { mat: W.materials.clay, deep: 0.08, seed: 6 }); W.fit('plank-you', p, b, on(b), { deep: 0.08, seed: 8, grain: 5.45 }); $('#p-you').style.width = b.w + 'px';
  }
  pose.tower = orbitPose(); W.rig.set(pose[view]); stageProps(view);
  for (const v of ['today', 'lift', 'duel', 'tower']) show(v, v === view);
  refresh(); draw();
}
const setLight = (v = view) => { const room = v === 'lift'; W.light(room ? 0 : day.hour, room); stage.classList.toggle('eve', !room && day.hour > 0.55); };
function stageProps(v) {
  if (v !== 'cross') setLight(v);
  const plaza = v !== 'lift'; gym.gym.visible = !plaza; P.tower.visible = P.duel.visible = plaza; P.rack.visible = v === 'today' || v === 'cross';
  if (day.crossed) W.dusk(v === 'tower' ? moment.shade : null); stage.classList.toggle('dusk', day.crossed && v === 'tower');
  for (const [n, s] of Object.entries(W.fitted)) s.mesh.visible = n === 'step' ? v === 'today' : v === 'duel';
}
const SHADE = { today: { x: -3, y: 3, z: 3, ext: 17 }, lift: { x: 0, y: -202, z: 1, ext: 8.5 }, duel: { x: -10.4, y: 1.5, z: -6.5, ext: 8 }, tower: { x: 0, y: 8, z: -3.2, ext: 19 } };

/* words that belong to something in the scene are pinned to it every frame */
function place() {
  const rig = W.rig, R = P.rackAt;
    const top = day.crossed ? { w: R.BW, dd: R.BD, y: P.days[32].y + T } : P.days[32], bot = P.days[27], cor = (o, y) => [-1, 1].map(k => rig.to(V().set(-o.w / 2, o.y + y, k * o.dd / 2).applyMatrix4(P.tower.matrixWorld))).sort((p, q) => p.x - q.x)[0];
    const a = cor(top, T / 2), b = cor(bot, -T / 2), x = a.x - 12, { n, nh, nw, head } = up, mid = Math.max((a.y + b.y) / 2, head + 6 + nh / 2);
    const merged = $('#v-today').classList.contains('merge'), low = merged ? head : mid + nh / 2; n.style.left = '20px'; n.style.top = mid - nh / 2 + 'px';
    $('#ink-pale').setAttribute('d', view === 'today' && !up.v ? `M${x + 6} ${a.y.toFixed(1)}H${x}V${b.y.toFixed(1)}H${x + 6}` + (merged ? '' : `M${x} ${mid.toFixed(1)}H${20 + nw + 8}`) : '');
    const base = rig.to(P.duel.position), hi = Math.min(100, w * 0.24), tag = $('#to-duel'); tag.style.cssText = `left:0;top:${base.y - hi}px;width:${w * 0.5}px;height:${hi + 27}px`;
    const co = $('#coach'), y0 = low + 9; if (!up.v) { co.style.top = y0.toFixed(1) + 'px'; if (up.k !== (x | 0)) { up.k = x | 0; co.style.width = x - 24 + 'px'; } }
    const tt = $('#to-tower'), lo = rig.to(V().set(0, 0, R ? -3.2 : 0)); tt.style.cssText = `left:${x - 8}px;top:0;right:0;height:${lo.y}px`;
}

function follow() {
  const rig = W.rig, R = P.rackAt;
  if (!$('#v-today').hidden) {
    const m = P.rack.matrixWorld; $('#rack').style.transform = rig.css(m, PPU, R.RW * PPU, R.RH * PPU, T); $('#food').style.transform = rig.css(m, PPU, R.RW * PPU, R.RH * PPU, 0.2);
    for (const e of $$('.push')) {                                    // the arrow is cut into the stone and rides with it
      const i = +e.dataset.i, o = P.bars.items[i], v = seat[i].v; e.style.opacity = day.crossed ? 0 : clamp(1 - v * 3);
      if (v < 0.34) e.style.transform = rig.css(new W.THREE.Matrix4().copy(m).multiply(new W.THREE.Matrix4().makeTranslation(o.p.x - R.BW / 2 + 0.6, o.p.y, o.p.z + T / 2)), PPU, 40, 28, 0.004);
    }
    place();
  } else if (view === 'today' || ($('#v-duel').hidden && $('#v-tower').hidden)) $('#ink-pale').setAttribute('d', '');
  if (!$('#v-duel').hidden) {
    const D = P.duel.matrixWorld, wk = P.week, ppu = 80, M = new W.THREE.Matrix4();
    for (const [id, x, z, list, top, s, n] of [['#f-you', -wk.gap, P.WW * 0.46, wk.you, wk.you.top, '#s-you', '#n-you'], ['#f-dad', wk.gap, P.WW * 0.53, wk.dad, wk.dad.top, '#s-dad', '#n-dad']]) {
      const el = $(id), W1 = P.WW * (id === '#f-you' ? 1 : 0.86) * ppu, H1 = top * ppu; el.style.width = W1 + 'px'; el.style.height = H1 + 'px';
      M.copy(D).multiply(new W.THREE.Matrix4().makeTranslation(x, top / 2, 0)); el.style.transform = rig.css(M, ppu, W1, H1, z);
      [...el.children].forEach((p, i) => { const o = list[i]; p.style.top = (top - o.y0 - o.h) * ppu + 'px'; p.style.height = o.h * ppu + 'px'; });
      if (id === '#f-you') { const r = rig.to(V().set(x + P.WW / 2, top, P.WW * 0.46).applyMatrix4(D)), e = rig.to(V().set(wk.gap + P.WW * 0.5, top, 0).applyMatrix4(D)), g = rig.to(V().set(wk.gap + P.WW * 0.5, wk.dad.top, 0).applyMatrix4(D)); $('#ink-pale').setAttribute('d', view === 'duel' ? `M${r.x + 6} ${r.y.toFixed(1)}L${e.x + 7} ${e.y.toFixed(1)}M${e.x} ${(e.y + 1).toFixed(1)}V${(g.y - 3).toFixed(1)}M${e.x - 7} ${(g.y - 3).toFixed(1)}H${e.x + 7}` : ''); }
      const a = rig.to(V().set(x, top, id === '#f-you' ? 0.2 : 0).applyMatrix4(D)), b = rig.to(V().set(x, 0, 1.0).applyMatrix4(D)); $(s).style.left = a.x + 'px'; $(s).style.top = a.y - (id === '#f-you' ? 21 : 14) + 'px'; $(n).style.left = b.x + 'px'; $(n).style.top = b.y + 24 + 'px';
    }
  }
  if (!$('#v-tower').hidden) {
    for (const [id, d] of [['#m50', 50], ['#m100', 100]]) { const p = rig.to(V().set(P.pole.x, PLINTH + d * T, P.pole.z).applyMatrix4(P.tower.matrixWorld)), e = $(id); e.style.left = p.x + 15 + 'px'; e.style.top = p.y + 'px'; }
    let line = ''; if (picked) {
      const o = picked, c = [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([i, k]) => rig.to(V().set(i * o.w / 2, o.y, k * o.dd / 2).applyMatrix4(P.tower.matrixWorld))).sort((p, q) => p.x - q.x)[0], n = $('#pick'), x = Math.max(16, c.x - n.offsetWidth - 46);
      n.style.left = x + 'px'; n.style.top = c.y - n.offsetHeight / 2 + 'px'; line = `M${(x + n.offsetWidth + 8).toFixed(1)} ${c.y.toFixed(1)}H${(c.x - 8).toFixed(1)}`;
    }
    $('#ink-pale').setAttribute('d', line);
  }
}

/* ---------- filling in the words ---------- */
function refresh() {
  TASKS.forEach((t, i) => { words(i); sit(i, seat[i].v); }); food();
  const n = day.crossed ? 7 : 6; $('#tower-run').textContent = day.crossed ? '7 in a row,\nyour longest yet' : '6 in a row'; $('#run-note').textContent = n + ' in a row'; $('[data-run]').textContent = n;
  lift(true); after();
}
const clock = () => { const s = Math.max(0, Math.floor((Date.now() - restFrom) / 1000)), t = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); $$('[data-rest]').forEach(e => { if (e.textContent !== t) e.textContent = t; }); };
setInterval(clock, 1000);

/* ---------- moving between screens ---------- */
async function go(to, secs = 0.95) {
  if (busy || to === view) return; busy = true; if (look.to) { $('#run-note').hidden = false; look.jump(0); } const from = view, a = { ...W.rig.pose }, b = to === 'tower' ? (pose.tower = orbitPose(orbit = { ...HOME })) : pose[to], sa = { ...W.shade }, sb = SHADE[to];
  $('#v-' + from).classList.add('out'); $('#ink').style.opacity = 0; unpick();
  const arrive = () => { show(from, false); $('#v-' + from).classList.remove('out'); view = to; const el = $('#v-' + to); el.classList.add('out'); show(to, true); el.offsetWidth; el.classList.remove('out'); };
  if (calm) { await new Promise(r => setTimeout(r, 130)); stageProps(to); W.rig.set(b); W.shadeAt(sb); arrive(); }
  else if (to === 'lift' || from === 'lift') {                        // down into the pulley room, or back up
    const dir = to === 'lift' ? 1 : -1, k = h * 0.6;
    await play(0.17, (t) => W.rig.set({ ...a, py: a.py - dir * k * t }), ease.in);
    const el = to === 'lift' ? $('#v-lift') : $('#to-lift'); el.style.transform = `translateY(${dir * k}px)`;   // the words ride in on their stones
    stageProps(to); W.shadeAt(sb); W.rig.set({ ...b, py: b.py + dir * k }); arrive();
    await play(0.42, (t) => { const y = dir * k * (1 - t); W.rig.set({ ...b, py: b.py + y }); el.style.transform = y ? `translateY(${y.toFixed(1)}px)` : ''; }, ease.out); el.style.transform = '';
  } else {
    let done = false; P.rack.visible = true;
    await play(secs, (t, r) => { const q = mixPose(a, b, t); q.y += Math.sin(Math.PI * t) * 1.2; W.rig.set(q); if (r < 0.5 && !done) { /* the shadow map follows once, half way */ } else if (!done) { done = true; stageProps(to); W.shadeAt(sb); } if (r > 0.72 && view !== to) arrive(); }, ease.io);
    if (view !== to) arrive();
  }
  W.rig.set(b); $('#ink').style.opacity = 1; draw(); busy = false;
  if (to === 'today' && !finish()) maybeEvening();
}
$$('[data-go]').forEach(b => b.addEventListener('click', () => go(b.dataset.go)));
$('#to-lift').addEventListener('click', () => go('lift')); $('#to-duel').addEventListener('click', () => go('duel')); $('#to-tower').addEventListener('click', () => go('tower'));

/* anything pressed goes in a little and comes back */
const pushed = {}; for (const [id, n] of [['#to-lift', 'step'], ['#cheer', 'cheer']]) { const s = pushed[n] = spring(0, 34, (v) => { W.press(n, v); W.shadows(); }); hold($(id), () => s.go(1), () => s.go(n === 'cheer' && day.cheered ? 0.7 : 0)); }
function hold(el, down, up) { el.addEventListener('pointerdown', down); for (const e of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(e, up); }

/* ---------- today: push the stones home ---------- */
$('#rack').addEventListener('pointerdown', (e) => {
  const el = e.target.closest('.row'); if (!el || busy || day.crossed) return; const i = +el.dataset.i, t = TASKS[i]; if (!t.hand) return;
  const x0 = e.clientX, v0 = t.at() >= 1 ? 1 : OUT; let v = v0, moved = false; seat[i].go(v0 === 1 ? 0.985 : 0.05);
  const mv = (m) => { const dx = m.clientX - x0; if (Math.abs(dx) > 8) moved = true; if (moved) { v = clamp(v0 - dx / (w * 0.62), OUT, 1); seat[i].jump(v); } };
  const up = (m) => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); if (m.type === 'pointercancel') { seat[i].go(v0); return; } tick(i, moved ? (v0 === 1 ? v > 0.7 : v > 0.35) : v0 !== 1); };
  try { el.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ } el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
});
$('#rack').addEventListener('click', (e) => {
  const el = e.target.closest('.row'); if (!el || busy || day.crossed) return; const t = TASKS[+el.dataset.i];
  if (t.hand) { if (e.detail === 0) tick(+el.dataset.i, t.at() < 1); return; }   // keyboard
  if (t.id === 'work' && day.work < 2) go('lift'); else if (t.at() < 1) evening();
});
function tick(i, on) { const t = TASKS[i], was = day[t.id]; day[t.id] = on ? 1 : 0; seat[i].go(on ? 1 : OUT); words(i); if (on && !was) setTimeout(() => buzz(22), calm ? 0 : 130); if (!finish()) maybeEvening(700); }
const left = () => TASKS.filter(t => t.at() < 1), ready = () => day.water && day.read;
function maybeEvening(ms = 500) { if (!day.evening && ready() && day.logged) { setTimeout(() => { if (view === 'today' && !busy) evening(); }, ms); } }
function finish() { if (left().length || day.crossed || busy || view !== 'today') return false; if (look.to) look.jump(0); setTimeout(cross, calm ? 60 : 420); busy = true; return true; }

/* the evening goes by: the sun drops, the numbers run up, the stones slide home by themselves */
async function evening() {
  if (day.evening || busy) return; day.evening = true; const a = { ...day }, done = {};
  const to = { work: [0.30, 0.46, 2], protein: [0.12, 0.72, 183], steps: [0.05, 0.9, 10240], kcal: [0.12, 0.72, 2410] };
  await play(calm ? 0 : 4.4, (t, r) => {
    day.hour = ease.sine(r); setLight(); for (const [k, [s, e, v]] of Object.entries(to)) day[k] = lerp(a[k], v, ease.sine(clamp((r - s) / (e - s))));
    TASKS.forEach((q, i) => { if (q.hand || q.id === 'sleep') return; const v = clamp(q.at()); seat[i].jump(v); words(i); if (v >= 1 && !done[i]) { done[i] = 1; buzz(18); } }); food();
  }, ease.lin);
  day.hour = 1; setLight(); food(); after(); finish();
}

/* what the evening leaves behind: the workout is done, and the coach has seen the whole day */
function after() {
  $('#to-lift').classList.toggle('over', day.evening); if (day.evening) $('#step-now').textContent = 'Finished, 7 exercises'; else lift(true);
  $('#coach').textContent = day.crossed ? 'Your longest run yet. Same bedtime tonight.' : 'Best sleep this week. Chicken tonight covers the protein.';
}

/* ---------- logging a set ---------- */
const ex = () => exs[ei], cur = () => ex().sets[ex().done];
const load = spring(25, 16, (n) => { if (ex().kind === 'stack') gym.load(n, raise.v); else gym.bellSet(n); W.shadows(); }), raise = { v: 0 };
const bars3 = [0, 1, 2].map(i => spring(i ? 0.06 : 0.9, 12, (v) => { gym.row(i, v); W.shadows(); const el = $(`#sets [data-i="${i}"]`); if (el) split(el, v); }));
function lift(still) {
  const e = ex(), k = e.done, c = cur(), i = Math.min(k, 2); const bell = e.kind === 'bell'; gym.stack.visible = !bell; gym.bell.visible = gym.pier.visible = bell; $('#stackdrag').hidden = bell;
  $('#lift-name').textContent = e.name; $('#lift-left').textContent = `Pull day, ${4 - ei} of 7 to go`;
  e.sets.forEach((s, j) => { const el = $(`#sets [data-i="${j}"]`); el.querySelectorAll('span').forEach(q => { q.textContent = `${s[0]} × ${s[1]}`; }); el.querySelector('.dim').style.opacity = j === k ? 1 : 0.72; el.disabled = j >= k;
    el.setAttribute('aria-label', `Set ${j + 1}, ${s[0]} by ${s[1]}` + (j < k ? ', done. Tap to change it' : '')); const v = j < k ? reach(s, e.last[j]) : 0.05; still ? bars3[j].jump(v) : bars3[j].go(v); });
  const s = c || e.sets[2]; $('#k-weight b').textContent = s[0]; $('#k-reps b').textContent = s[1];
  const n = bell ? s[0] / 5 : s[0] / 5; still ? load.jump(n) : load.go(n);
  const [va, vb] = $('#versus').children; if (c) { const d = score(c) / score(e.last[i]) - 1; va.textContent = `Last time ${e.last[i][0]} × ${e.last[i][1]}`; vb.textContent = d > 0.004 ? 'You’re ahead' : d < -0.004 ? 'You’re behind' : 'Level'; }
  else { const up = e.sets.filter((q, j) => score(q) > score(e.last[j]) * 1.004).length; va.textContent = up === 3 ? 'Ahead on all three sets' : up ? `Ahead on ${up} of 3 sets` : 'Level with last time'; vb.textContent = ''; }
  const nx = exs[ei + 1]; $('#done b').textContent = c ? `Set ${k + 1} done` : nx ? nx.name : 'Back to today'; $('#next').textContent = c && nx ? 'Next: ' + nx.name : ''; $('#next').hidden = !(c && nx);
  if (!day.evening) $('#step-now').textContent = c ? `${e.name}, set ${k + 1} of 3` : nx ? `${nx.name} is next` : 'Three exercises done';
}
const change = (what, d) => { const c = cur(); if (!c) return false; const i = what === 'weight' ? 0 : 1, v = clamp(c[i] + d * (i ? 1 : 5), i ? 1 : 5, i ? 40 : 200); if (v === c[i]) return false; c[i] = v; if (i === 0) for (let j = ex().done + 1; j < 3; j++) ex().sets[j][0] = v; buzz(6); lift(); return true; };

const keyAt = {}; for (const n of ['weight', 'reps', 'done']) { const s = keyAt[n] = { push: 0, tip: 0 }; const put = () => { gym.press(n, s.push, s.tip); W.shadows(); }; s.p = spring(0, 38, (v) => { s.push = v; put(); }); s.t = spring(0, 38, (v) => { s.tip = v; put(); }); }
for (const key of $$('.key')) {
  const what = key.dataset.k, K = keyAt[what]; let id = null, y0 = 0, base = 0, dir = 0, drag = false, timer = 0, rate = 0;
  const stop = () => { clearTimeout(timer); id = null; K.p.go(0); K.t.go(0); };
  key.addEventListener('pointerdown', (e) => {
    if (id !== null || !cur()) return; id = e.pointerId; try { key.setPointerCapture(id); } catch (x) { /* synthetic */ }
    const r = key.getBoundingClientRect(), y = (e.clientY - r.top) / r.height; dir = y < 0.5 ? 1 : -1; y0 = e.clientY; drag = false; base = cur()[what === 'weight' ? 0 : 1];
    K.p.go(0.5); K.t.go(dir); change(what, dir); rate = 130; const again = () => { change(what, dir); rate = Math.max(55, rate * 0.9); timer = setTimeout(again, rate); }; timer = setTimeout(again, 420);
  });
  key.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return; const dy = y0 - e.clientY; if (!drag && Math.abs(dy) > 14) { drag = true; clearTimeout(timer); K.t.go(0); }
    if (drag) { const k = what === 'weight' ? 5 : 1, n = Math.round((dy - Math.sign(dy) * 8) / 20), now = cur()[what === 'weight' ? 0 : 1], want = base + n * k; if (want !== now) change(what, (want - now) / k); }
  });
  key.addEventListener('pointerup', stop); key.addEventListener('pointercancel', stop); key.addEventListener('contextmenu', (e) => e.preventDefault());
  key.addEventListener('click', (e) => { if (e.detail === 0 && e.target.dataset.d) change(what, +e.target.dataset.d); });
}
/* the stack itself is a dial: drag it past the pin */
{ const el = $('#stackdrag'); let id = null, y0 = 0, n0 = 0;
  el.addEventListener('pointerdown', (e) => { if (!cur()) return; id = e.pointerId; try { el.setPointerCapture(id); } catch (x) { /* synthetic */ } y0 = e.clientY; n0 = cur()[0] / 5; });
  el.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const want = clamp(Math.round(n0 - (e.clientY - y0) / gym.pitch), 1, 40), d = want - cur()[0] / 5; if (d) change('weight', d); });
  for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, () => { id = null; }); }

hold($('#done'), () => keyAt.done.p.go(1), () => keyAt.done.p.go(0));
let logged = 0;
$('#done').addEventListener('click', () => {
  const now = performance.now(); if (busy || now - logged < 450) return; logged = now; const e = ex();   // a wet thumb that lands twice counts once
  if (e.done > 2) { if (exs[ei + 1]) nextUp(); else go('today'); return; }
  e.done++; day.logged++; restFrom = Date.now(); clock(); buzz(24); lift(); rep();
});
$('#sets').addEventListener('click', (e) => { const el = e.target.closest('.set'); if (!el || busy) return; const j = +el.dataset.i; if (j < ex().done) { ex().done = j; buzz(10); lift(); } });
$('#next').addEventListener('click', nextUp);
/* one rep, there and back, so the weight you set is seen to be heavy */
function rep() { if (calm || ex().kind !== 'stack') return; play(0.85, (t, r) => { raise.v = 1.15 * (r < 0.42 ? ease.sine(r / 0.42) : 1 - Math.pow((r - 0.42) / 0.58, 1.9)); gym.load(load.v, raise.v); W.shadows(); }, ease.lin).then(() => buzz(10)); }
async function nextUp() { if (busy || !exs[ei + 1]) return; ei++; const o = $('#v-lift header'); o.style.opacity = 0; lift(); await wait(140); o.style.opacity = 1; }

/* ---------- cheering ---------- */
$('#cheer').addEventListener('click', async () => {
  if (day.cheered || busy) return; day.cheered = true; buzz([12, 40, 12]); $('#cheer').innerHTML = '<span><b>Cheered</b><i>for his squat, 145 × 8</i></span>'; $('#cheer').disabled = true; moment.flag(play, draw);
});

/* ---------- the tower: walk round it, touch a day ---------- */
const HOME = { a: 0.12, e: -0.42, d: 1 }; let orbit = { ...HOME }, picked = null;
function orbitPose(o = orbit) {
  const R = 20 * o.d, low = clamp((o.e + 0.5) / 1.0), y = lerp(1.4, 24, low * low) , pitch = -o.e; // from the ground up to above the last slab
  return { x: Math.sin(o.a) * R, y, z: P.TZ + Math.cos(o.a) * R, yaw: o.a, pitch, f: 1.44 * w * Math.min(1, h / w / 2.2), px: w / 2, py: h * 0.522 };
}
{ const el = $('#orbit'), pts = new Map(); let va = 0, ve = 0, moved = 0, spread = 0, t0 = 0;
  const glide = (dt) => { orbit.a += va * dt; orbit.e = clamp(orbit.e + ve * dt, -0.5, 0.45); const k = Math.exp(-3.2 * dt); va *= k; ve *= k; W.rig.set(orbitPose()); dirty = true; if (Math.abs(va) + Math.abs(ve) < 0.02) return false; };
  el.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { el.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ } moved = 0; va = ve = 0; running.delete(glide); t0 = performance.now(); spread = 0; });
  el.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId); if (!p || busy) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (pts.size === 2) { const [a, b] = [...pts.values()], s = Math.hypot(a.x - b.x, a.y - b.y); if (spread) orbit.d = clamp(orbit.d * spread / s, 0.45, 1.5); spread = s; }
    else { const now = performance.now(), dt = Math.max(8, now - t0) / 1000; t0 = now; const da = -dx * 0.0062, de = dy * 0.0032; orbit.a += da; orbit.e = clamp(orbit.e + de, -0.5, 0.45); va = lerp(va, da / dt, 0.5); ve = lerp(ve, de / dt, 0.5); }
    W.rig.set(orbitPose()); draw();
  });
  const up = (e) => { pts.delete(e.pointerId); spread = 0; if (e.type === 'pointerup' && moved < 9) touch(e.clientX, e.clientY); else if (!pts.size && performance.now() - t0 < 60 && !calm) { running.add(glide); wake(); } };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', (e) => { orbit.d = clamp(orbit.d * (1 + e.deltaY * 0.001), 0.45, 1.5); W.rig.set(orbitPose()); draw(); }, { passive: true });
}
const pull = spring(0, 14, (v) => { if (!pulled) return; moment.pull(pulled, v); W.shadows(); }); let pulled = null;
function unpick() { if (picked) { pull.jump(0); picked = pulled = null; $('#pick').hidden = true; } }
function touch(cx, cy) {
  const s = stage.getBoundingClientRect(), o = moment.hit(cx - s.left, cy - s.top); if (!o || o === picked) { unpick(); draw(); return; }
  unpick(); picked = pulled = o; pull.jump(0); pull.go(1); buzz(8);
  const n = $('#pick'); n.hidden = false; n.innerHTML = `<b>Day ${o.d}</b>` + (PARTLY[o.d] ? `${PARTLY[o.d]} of 6 tasks` : 'crossed off'); draw();
}

/* ---------- the moment ---------- */
async function cross() {
  busy = true; day.crossed = true; $('#v-today').classList.add('out'); setTimeout(() => show('today', false), 150); $('#ink').style.opacity = 0;
  orbit = { ...HOME }; pose.tower = orbitPose();
  await moment.cross({ play, wait, buzz, ease, from: { ...W.rig.pose }, to: pose.tower, calm, shade: SHADE.tower, props: () => stageProps('cross'),
    arrive: () => { stage.classList.add('dusk'); show('today', false); $('#v-today').classList.remove('out'); refresh(); view = 'tower'; const el = $('#v-tower'); el.classList.add('out'); show('tower', true); el.offsetWidth; el.classList.remove('out'); $('#ink').style.opacity = 1; } });
  W.rig.set(pose.tower); draw(); busy = false;
}
$('#again').addEventListener('click', () => {
  if (busy) return; unpick(); day = fresh(); exs = EX(); ei = 0; restFrom = Date.now() - 72000; clock(); moment.reset(); after(); $('#cheer').disabled = false; $('#cheer').innerHTML = '<span><b>Cheer Dad</b><i>for his squat, 145 × 8</i></span>'; pushed.cheer.jump(0);
  TASKS.forEach((t, i) => seat[i].jump(t.hand ? OUT : t.at())); refresh(); if (view === 'today') draw(); else go('today');
});
/* when the coach has more to say than fits, a tap looks up: the tower slides down and the sky holds all of it */
const look = spring(0, 11, (v) => { up.v = v; $('#to-lift').style.transform = v ? `translateY(${v * h * 0.42}px)` : ''; if (view !== 'today') return; W.rig.set({ ...pose.today, py: pose.today.py + v * h * 0.42 }); });
$('#coach').addEventListener('click', () => { const c = $('#coach'), on = !look.to; if (busy || (on && c.scrollHeight <= c.clientHeight + 2)) return; if (on) { up.v = 0.001; Object.assign(c.style, { webkitLineClamp: 'none', width: w - 40 + 'px', top: $('#v-today header').offsetTop + $('#v-today header').offsetHeight + 14 + 'px' }); } $('#run-note').hidden = !!on; look.go(on ? 1 : 0); });

/* ---------- start ---------- */
W = await createWorld($('#gl')); P = W.parts; gym = buildGym(W); moment = buildMoment(W);
buildRows();
restFrom = Date.now() - 72000; clock(); W.shadeAt(SHADE.today); layout(); W.renderer.compile(W.scene, W.rig.cam); stage.classList.add('ready');
$('#gl').addEventListener('webglcontextrestored', () => { W.shadows(); draw(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) { clock(); draw(); } });
let rs = 0; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(layout, 80); });
/* handles for testing by script */
window.__app = { crossNow: cross, quiet(dt) { const r = W.render; W.render = () => {}; last = 1; loop(1 + dt * 1000); W.render = r; dirty = true; }, tick, settle() { TASKS.forEach((t, i) => seat[i].jump(t.hand ? (t.at() ? 1 : OUT) : Math.min(1, t.at()))); refresh(); }, W, go, evening, cross, layout, draw, get day() { return day; }, get view() { return view; }, get busy() { return busy; }, step: (dt) => { last = 1; loop(1 + dt * 1000); }, idle: () => !running.size && !dirty && !busy, moment, pose, orbitPose };
