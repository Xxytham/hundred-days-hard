// The physical side: springs, the day sheet, the red marker, page edges, printed squares and charts.
"use strict";
const $ = (id) => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, DPR = Math.min(3, devicePixelRatio || 1);
const buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* no motor */ } };
const css = (n, el) => getComputedStyle(el || $("stage")).getPropertyValue(n).trim();
const rand = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const wait = (ms) => new Promise((ok) => setTimeout(ok, calm ? 0 : ms));

/* ---------- one clock for everything that moves; it stops when nothing does ---------- */
const moving = new Set(); let raf = 0, last = 0;
function run(f) { moving.add(f); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
function frame(now) { raf = 0; const dt = clamp((now - last) / 1000, .001, .034); last = now; for (const f of [...moving]) if (f(dt) === false) moving.delete(f); if (moving.size && !raf) raf = requestAnimationFrame(frame); }

// A set of numbers that follow their targets like things with weight. o.at = values, o.to = targets, o.v = speeds.
function springs(at, draw, k = 210, d = 25) {
  const o = { at: { ...at }, to: { ...at }, v: {}, k, d, on: false, done: null }; for (const n in at) o.v[n] = 0;
  o.go = (to, opt = {}) => new Promise((ok) => { Object.assign(o.to, to); if (opt.k) { o.k = opt.k; o.d = opt.d; } if (opt.v) Object.assign(o.v, opt.v); o.near = !!opt.near; if (o.done) o.done(); o.done = ok; if (calm) { Object.assign(o.at, o.to); draw(o.at); o.done = null; return ok(); } if (!o.on) { o.on = true; run(o.step); } });
  o.set = (to) => { Object.assign(o.at, to); Object.assign(o.to, to); for (const n in to) o.v[n] = 0; draw(o.at); };
  o.kick = (v) => { if (calm) return; for (const n in v) o.v[n] += v[n]; if (!o.on) { o.on = true; run(o.step); } };
  o.step = (dt) => { let far = 0; const n = Math.ceil(dt * 240), h = dt / n; for (const q in o.at) { for (let i = 0; i < n; i++) { o.v[q] += (-o.k * (o.at[q] - o.to[q]) - o.d * o.v[q]) * h; o.at[q] += o.v[q] * h; } const s = Math.abs(o.to[q]) < 4 && Math.abs(o.at[q]) < 4 ? .002 : .25; far = Math.max(far, Math.abs(o.at[q] - o.to[q]) / s, Math.abs(o.v[q]) / (s * 24)); } if (far < 1) { Object.assign(o.at, o.to); for (const q in o.v) o.v[q] = 0; } draw(o.at); if (o.near && far < 14 && o.done) { const f = o.done; o.done = null; f(); } if (far < 1) { o.on = false; const f = o.done; o.done = null; f && f(); return false; } };
  draw(o.at); return o;
}

/* ---------- the red marker ---------- */
// Seventy bristles, each with its own ink and its own place where it runs dry, drawn along one rising stroke. The paper
// shows the print through it, because the canvas multiplies.
function marker(cv, w, h, seed, scale = 1) {
  const S = Math.max(DPR * scale, .6), g = cv.getContext("2d"), r = rand(seed * 7919 + 11); cv.width = Math.round(w * S); cv.height = Math.round(h * S);
  const thin = scale < .5, N = thin ? 9 : 72, half = 17, b = []; for (let i = 0; i < N; i++) { const o = i / (N - 1) * 2 - 1; b.push({ o, a: thin ? .5 : .13 + r() * .2, s: r() * .012, e: 1 - Math.pow(r(), 3) * (.03 + .1 * Math.abs(o)), p: r() * 6.3, d: r() < .1 ? .3 + r() * .5 : 2 }); }
  const tilt = (r() - .5) * .05, at = (t) => { const x = w * mix(.015, .8, t), y = h * (mix(.71, .36, t) - Math.sin(t * Math.PI) * .035 + tilt * (t - .5)); return [x, y]; }, press = (t) => .86 + .16 * Math.sin(Math.min(1, t * 1.25) * Math.PI * .72) - Math.max(0, t - .9) * 1.3;
  return (t1, wet = 0) => {
    g.setTransform(S, 0, 0, S, 0, 0); g.clearRect(0, 0, w, h); if (t1 <= 0) return; g.lineCap = "round"; const M = Math.max(2, Math.ceil(t1 * (thin ? 14 : 46)));
    const line = (off, from, to, col, lw) => { if (to <= from) return; g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); for (let i = 0; i <= M; i++) { const t = mix(from, to, i / M), [x, y] = at(t), [x2, y2] = at(t + .01), l = Math.hypot(x2 - x, y2 - y) || 1, q = typeof off === "function" ? off(t) : off; const px = x - (y2 - y) / l * q, py = y + (x2 - x) / l * q; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); };
    g.lineCap = "butt"; line(0, .004, Math.min(t1, .985), "rgba(214,30,42,.62)", half * 1.86); g.lineCap = "round";
    for (const q of b) line((t) => (q.o * half + Math.sin(t * 9 + q.p) * .5) * press(t), q.s, Math.min(t1, q.e, q.d), "rgba(" + (196 + q.a * 60) + ",16,30," + q.a + ")", thin ? 5.4 : 1.15);
    if (!thin) for (const s of [-1, 1]) line((t) => s * half * .97 * press(t), .006, Math.min(t1, .975), "rgba(140,4,16,.34)", 1.5); // the ink gathers at the edges
    if (wet > 0) line((t) => -half * .36 * press(t), .02, Math.min(t1, .96), "rgba(255,255,255," + .5 * wet + ")", 3.2);
  };
}

/* ---------- a sheet of the calendar ---------- */
const WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
function calendar(d, o = {}) { // d = day of the hundred; o: { date, wd, done, on, of, edges, small }
  const el = document.createElement("div"); el.className = "cal hang"; el.dataset.d = d;
  el.innerHTML = '<div class="bind"></div><div class="page"><i class="light"></i><p class="date"><b>' + o.wd + "</b>" + o.date + '</p><div class="n' + (d > 99 ? " w3" : "") + '">' + d + '</div><p class="of">of 100</p><p class="tk">' + Array.from({ length: o.of || 6 }, (_, i) => "<i" + (i < (o.on || 0) ? ' class="on"' : "") + "></i>").join("") + '</p><canvas class="mk"></canvas></div><canvas class="edges"></canvas>';
  const h = o.h || 226; el.style.setProperty("--calh", h + "px"); el.ink = marker(el.querySelector(".mk"), 364, h, d, o.small ? .3 : 1); if (o.done) el.ink(1); edges(el.querySelector(".edges"), 100 - d, d, o.small);
  return el;
}
// What's left of the block under the top sheet: one line a page, none of them quite straight
function edges(cv, left, seed, small) {
  const n = Math.max(2, Math.round(left / 100 * 15)), h = n * 1.5 + 2, g = cv.getContext("2d"), S = small ? 1 : DPR, r = rand(seed * 31 + 5); cv.width = 364 * S; cv.height = h * S; cv.style.height = h + "px"; g.scale(S, S);
  for (let i = 0; i < n; i++) { const a = 1 + r() * 1.5 + i * .12, b = 1 + r() * 1.5 + i * .12, y = i * 1.5, v = 247 - r() * 14 - i * 1.6; g.fillStyle = "rgb(" + v + "," + (v - 3) + "," + (v - 9) + ")"; g.fillRect(a, y, 364 - a - b, 1.5); g.fillStyle = "rgba(70,56,38," + (.2 + r() * .22) + ")"; g.fillRect(a, y + 1, 364 - a - b, .5); }
}

/* ---------- the wall chart: a hundred printed squares, the finished ones stamped ---------- */
function printChart(cv, days, W, pop) { // days[i] = share done (null = still to come); pop = {i, s}: the one being stamped
  const g = cv.getContext("2d"), gap = 4, c = Math.floor((W - gap * 9) / 10), x0 = (W - c * 10 - gap * 9) / 2, H = c * 10 + gap * 9; if (cv.width !== W * DPR) { cv.width = W * DPR; cv.height = H * DPR; cv.style.height = H + "px"; } g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H);
  const r = rand(77), sq = css("--psq"), cell = (i) => [x0 + (i % 10) * (c + gap), Math.floor(i / 10) * (c + gap)];
  for (let i = 0; i < 100; i++) {
    const [x, y] = cell(i), v = days[i], jx = (r() - .5) * .7, jy = (r() - .5) * .7, seed = r(); g.fillStyle = sq; g.fillRect(x, y, c, c); if (v == null || !v) continue;
    const s = pop && pop.i === i ? pop.s : 1; if (s <= 0) continue; g.save(); g.translate(x + c / 2 + jx, y + c / 2 + jy); g.scale(s, s); g.globalAlpha = Math.min(1, 2 - s) * (v >= 1 ? 1 : .26); const q = g.createLinearGradient(-c / 2, -c / 2, c / 2, c / 2); q.addColorStop(0, "#d92935"); q.addColorStop(1, "#bd1824"); g.fillStyle = q; g.fillRect(-c / 2, -c / 2, c, c);
    if (v >= 1) { const t = rand(1 + Math.floor(seed * 9e6)); g.fillStyle = "rgba(255,250,240,.2)"; for (let k = 0; k < 16; k++) g.fillRect((t() - .5) * c, (t() - .5) * c, .6 + t() * .9, .6 + t() * .9); g.fillStyle = "rgba(110,0,10,.13)"; g.fillRect(-c / 2, c / 2 - 1.2, c, 1.2); } g.restore();
  }
  return { cell, c, H };
}
/* ---------- charts: thin lines, no grid ---------- */
function plot(cv, m, W, H, p, sel) { // m: {v: [], goal, bar}; p = how much is drawn; sel = the day under a finger
  const g = cv.getContext("2d"); if (cv.width !== Math.round(W * DPR) || cv.height !== Math.round(H * DPR)) { cv.width = W * DPR; cv.height = H * DPR; cv.style.height = H + "px"; } g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H);
  const v = m.v, n = v.length, ink = css("--ink", cv), dim = css("--dim", cv), hair = css("--hair", cv), top = 12, base = H - 26, X = (i) => 3 + i / (n - 1) * (W - 6); let lo = Math.min(...v), hi = Math.max(...v, m.bar && m.goal ? m.goal : -1e9); if (m.bar) lo = 0; else { const e = (hi - lo) * .12 || 1; lo -= e; hi += e; } const Y = (x) => base - (x - lo) / (hi - lo) * (base - top);
  g.lineJoin = "round"; g.lineCap = "round"; if (m.goal != null) { g.strokeStyle = hair; g.lineWidth = 1; g.beginPath(); const y = Math.round(Y(m.goal)) + .5; g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  if (m.bar) { g.lineCap = "butt"; for (let i = 0; i < n; i++) { const q = clamp(p * 1.7 - i / n * .7, 0, 1), e = 1 - Math.pow(1 - q, 3), ok = m.goal == null || v[i] >= m.goal; g.strokeStyle = ok || i === sel ? ink : dim; g.globalAlpha = sel != null && i !== sel ? .28 : ok ? 1 : .5; g.lineWidth = i === sel ? 3.5 : 2.5; g.beginPath(); g.moveTo(X(i), base); g.lineTo(X(i), mix(base, Y(v[i]), e)); g.stroke(); } g.globalAlpha = 1; }
  else { const k = p * (n - 1); g.strokeStyle = ink; g.lineWidth = 1.75; g.beginPath(); let x = 0, y = 0; for (let i = 0; i <= Math.ceil(k); i++) { const f = i > k ? k - (i - 1) : 1; x = i ? mix(X(i - 1), X(i), f) : X(0); y = i ? mix(Y(v[i - 1]), Y(v[i]), f) : Y(v[0]); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); if (sel != null) { x = X(sel); y = Y(v[sel]); g.strokeStyle = hair; g.lineWidth = 1; g.beginPath(); g.moveTo(x, top); g.lineTo(x, base); g.stroke(); } g.fillStyle = ink; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
  g.fillStyle = dim; g.font = "500 14px 'Schibsted Grotesk'"; g.textBaseline = "alphabetic"; g.textAlign = "left"; g.fillText("Day 1", 0, H - 6); g.textAlign = "right"; g.fillText("Today", W, H - 6);
}
const spark = (v) => { const lo = Math.min(...v), hi = Math.max(...v), pt = v.map((x, i) => [(i / (v.length - 1) * 70 + 1).toFixed(1), (23 - (x - lo) / (hi - lo || 1) * 20).toFixed(1)]); return '<svg viewBox="0 0 74 26"><path d="M' + pt.map((q) => q.join(" ")).join("L") + '"/><circle cx="' + pt.at(-1)[0] + '" cy="' + pt.at(-1)[1] + '" r="2.6"/></svg>'; };
const CHECK = '<svg viewBox="0 0 24 24"><path d="M4.5 12.5l5 5L19.5 7"/></svg>';
const ghost = (html, cls) => { const e = document.createElement("div"); if (cls) e.className = cls; e.innerHTML = html; $("air").append(e); return e; };
const box = (e) => { const r = e.getBoundingClientRect(), s = $("stage").getBoundingClientRect(); return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height }; };
