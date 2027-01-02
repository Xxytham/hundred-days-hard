/* The type. Figures and words made for discs, only ever large: small print is real type on the bare plate.
   Each is built from bowls, stems and diagonals to any size and snapped to the grid: heavier upright than across,
   the 8 narrower on top, the 1 and 4 cut to sit even beside the round ones, the small 4 open so it can't fill in. */
(function () {
  'use strict';

  const K = 8;                                   // finer than a disc by this much while drawing
  const cache = {}; let cv, c;
  function rr(x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2)); const k = r * .40;     // rounder than a circle, squarer than a box
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.bezierCurveTo(x + w - k, y, x + w, y + k, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.bezierCurveTo(x + w, y + h - k, x + w - k, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h); c.bezierCurveTo(x + k, y + h, x, y + h - k, x, y + h - r);
    c.lineTo(x, y + r); c.bezierCurveTo(x, y + k, x + k, y, x + r, y); c.closePath();
  }
  function ring(x, y, w, h, r, sv, sh) { c.beginPath(); rr(x, y, w, h, r); rr(x + sv, y + sh, w - 2 * sv, h - 2 * sh, Math.max(r - (sv + sh) / 2 * .85, (w - 2 * sv) * .3)); c.fill('evenodd'); }
  function bar(x, y, w, h) { c.fillRect(x, y, w, h); }
  function poly(...p) { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fill(); }
  function wipe(x, y, w, h) { c.clearRect(x, y, w, h); }
  function within(x, y, w, h, f) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); f(); c.restore(); }
  const R = Math.round;

  // w, h: the figure's box; v: thickness of uprights; t: thickness of level strokes; r: corner
  const FIG = {
    0(w, h, v, t, r) { ring(0, 0, w, h, r, v, t); },
    1(w, h, v, t, r, W) { const x = W - v, f = R(h * .19); bar(x, 0, v, h); poly([x + 1, 0], [x + 1, f], [0, f + R(t * .55)], [0, f - R(t * .45)]); },
    2(w, h, v, t, r) {
      const y = R(h * .36);
      within(0, 0, w, y, () => ring(0, 0, w, h, r, v, t)); wipe(0, R(h * .29), v + 1, h);
      poly([w - v, y], [w, y], [w, y + h * .05], [w - .2, y + h * .10], [v * 1.02, h - t], [v * 1.02, h], [0, h], [0, h - t - h * .05]);
      bar(0, h - t, w, t);
    },
    3(w, h, v, t, r) {
      const m = R(h * .47), u = R(t * .5);
      ring(0, 0, w, m + u, r, v, t); ring(0, m + u - t, w, h - m - u + t, r, v, t);
      { const a = m + u - t, x = w * .5 + 1; wipe(-1, R(h * .28), x, a - R(h * .28)); wipe(-1, m + u, x, R(h * .72) - m - u); wipe(-1, a - .5, R(w * .36) + 1, t + 1); }
      bar(R(w * .36), m + u - t, w * .3, t);
    },
    4(w, h, v, t) {
      if (w < 10) { const y = R(h * .58); bar(0, 0, v, y + t); bar(0, y, w, t); bar(w - v, 0, v, h); return; }      // small: open at the top, so it can't fill in
      const x = w - v - Math.max(1, R(w * .10)), y = R(h * .64), k = v * .98;
      bar(x, 0, v, h); bar(0, y, w, t);
      poly([x + 1, 0], [x - v * .28, 0], [0, y - h * .045], [0, y + 1], [k, y + 1], [k, y - h * .012], [x + 1, h * .20]);
    },
    5(w, h, v, t, r) {
      const y = R(h * .37);
      ring(0, y, w, h - y, r, v, t); wipe(-1, y - 1, w / 2 + 1, R(h * .71) - y + 1);
      bar(0, 0, w - Math.max(1, R(w * .04)), t); bar(0, 0, v, y + t); bar(v - .5, y, w / 2, t);
    },
    6(w, h, v, t, r) {
      const y = R(h * .37);
      within(0, 0, w, h * .75, () => ring(0, 0, w, h, r, v, t)); wipe(v + .01, R(h * .28), w, h * .5);
      ring(0, y, w, h - y, r, v, t); bar(0, y, v, R(h * .3));
    },
    7(w, h, v, t) {
      const x = R(w * .20), k = v * 1.04;
      bar(0, 0, w, t); poly([w - k, t * .5], [w, t * .5], [w, t + h * .05], [x + k, h], [x, h], [w - k, t + h * .07]);
    },
    8(w, h, v, t, r) {
      const m = R(h * .47), u = R(t * .5), i = w > 13 ? 1 : 0;
      ring(i, 0, w - 2 * i, m + u, r, v, t); ring(0, m + u - t, w, h - m - u + t, r, v, t);
    },
    9(w, h, v, t, r) { c.translate(w, h); c.scale(-1, -1); FIG[6](w, h, v, t, r); },
    ':'(w, h, v, t, r, W) { bar(0, R(h * .25), W, W); bar(0, R(h * .66), W, W); },
    '.'(w, h, v, t, r, W) { bar(0, h - W, W, W); },
    '+'(w, h, v, t, r, W) { const y = R(h * .5); bar(0, y - R(t / 2), W, t); bar(R(W / 2 - t / 2), y - R(t / 2) - R((W - t) / 2), t, W); },
    '-'(w, h, v, t, r, W) { bar(0, R(h * .5) - R(t / 2), W, t); },
    '%'(w, h, v, t, r, W) {
      const a = R(W * .46), b = R(h * .43), k = v * .72, j = t * .72;
      ring(0, 0, a, b, r * .8, k, j); ring(W - a, h - b, a, b, r * .8, k, j); poly([W * .72, 0], [W * .92, 0], [W * .28, h], [W * .08, h]);
    }
  };
  // letters: h is the height of a capital, X the height of a small letter
  const LET = {
    D(w, h, X, v, t, r) { ring(-v, 0, w + v, h, r * 1.15, v, t); wipe(-v, 0, v, h); bar(0, 0, v, h); bar(0, 0, w * .5, t); bar(0, h - t, w * .5, t); },
    N(w, h, X, v) { bar(0, 0, v, h); bar(w - v, 0, v, h); poly([0, 0], [v * .95, 0], [w, h], [w - v * .95, h]); },
    F(w, h, X, v, t) { bar(0, 0, v, h); bar(0, 0, w, t); bar(0, R(h * .43), w * .88, t); },
    P(w, h, X, v, t, r) { const m = R(h * .58); ring(-v, 0, w + v, m, r, v, t); wipe(-v, 0, v, h); bar(0, 0, v, h); bar(0, 0, w * .5, t); bar(0, m - t, w * .5, t); },
    Y(w, h, X, v) { const m = (w - v) / 2; poly([0, 0], [v, 0], [w / 2, h * .42], [w - v, 0], [w, 0], [m + v, h * .60], [m + v, h], [m, h], [m, h * .60]); },
    C(w, h, X, v, t, r) { ring(0, 0, w, h, r, v, t); wipe(w - v - .01, R(h * .32), v + 1, R(h * .68) - R(h * .32)); },
    o(w, h, X, v, t, r) { ring(0, h - X, w, X, r, v, t); },
    n(w, h, X, v, t, r) { within(0, h - X, w, X, () => ring(0, h - X, w, X * 2, r, v, t)); bar(0, h - X, v, X); },
    h(w, h, X, v, t, r) { LET.n(w, h, X, v, t, r); bar(0, 0, v, h); },
    u(w, h, X, v, t, r) { within(0, h - X, w, X, () => ring(0, h - 2 * X, w, X * 2, r, v, t)); bar(w - v, h - X, v, X); },
    r(w, h, X, v, t, r) { within(0, h - X, w, X, () => ring(0, h - X, w * 1.5, X * 2, r, v, t)); bar(0, h - X, v, X); },
    e(w, h, X, v, t, r) { const y = h - X, m = y + R(X * .5 - t * .42); ring(0, y, w, X, r, v, t); wipe(w - v - .01, m, v + 1, R(X * .24) + t * .8); bar(v - .5, m, w - v + .5, t * .82); },
    d(w, h, X, v, t, r) { ring(0, h - X, w, X, r, v, t); bar(w - v, 0, v, h); },
    a(w, h, X, v, t, r) {                         // two storeys, so it can't be read as an o
      const q = X < 8 ? 1 : t, y = h - X, m = y + q + Math.max(1, R((X - 3 * q) * .35));
      within(0, y, w, q, () => ring(0, y, w, X, r, v, q)); bar(w - v, y + Math.min(q, 1), v, X - Math.min(q, 1)); ring(0, m, w, h - m, r * .6, v, q);
    },
    i(w, h, X, v, t) { bar(0, h - X, v, X); bar(0, h - X - t - Math.max(1, R(t * .6)), v, t); },
    l(w, h, X, v) { bar(0, 0, v, h); },
    t(w, h, X, v, t, r) { const x = R(w * .2); within(x, 0, w, h, () => ring(x, -h, w * 1.6, 2 * h, r, v, t)); bar(x, R(h * .12), v, h * .4); bar(0, h - X, w, t); wipe(w, 0, w, h); },
    x(w, h, X, v) { const y = h - X, k = v * 1.18; poly([0, y], [k, y], [w, h], [w - k, h]); poly([w - k, y], [w, y], [k, h], [0, h]); },
    s(w, h, X, v, t, r) {
      const y = h - X, m = y + R((X - t) / 2), k = (X - 3 * t) / 2 >= 3 ? 1 : 0, q = r * .8;
      ring(0, y, w, m + t - y, q, v, t); wipe(w - v - .01, y + t + k, v + 1, h);
      const lo = () => ring(0, m, w, h - m, q, v, t);
      within(w - v - .01, m, v + 1, h, lo); within(v, m, w - 2 * v, h, lo); within(0, h - t - k, v + .01, t + k, lo); wipe(-1, m + t, v + 1, h - m - 2 * t - k);
    },
    S(w, h, X, v, t, r) { LET.s(w, h, h, v, t, r); },
    m(w, h, X, v, t, r) { const a = (w + v) / 2; within(0, h - X, a, X, () => ring(0, h - X, a, X * 2, r * .7, v, t)); within(a - v, h - X, a, X, () => ring(a - v, h - X, a, X * 2, r * .7, v, t)); bar(0, h - X, v, X); },
    w(w, h, X, v, t, r) { const a = (w + v) / 2; for (const x of [0, a - v]) within(x, h - X, a, X, () => ring(x, h - 2 * X, a, X * 2, r * .7, v, t)); bar(w - v, h - X, v, X); },
    y(w, h, X, v, t, r) {
      LET.u(w, h, X, v, t, r); const d = t + 2;
      within(0, h + 2, w, t, () => ring(0, h - X, w, X + d, r, v, t)); bar(w - v, h - X, v, X + 3);
    }
  };
  const LW = { D: 1, N: 1.06, F: .84, P: .96, C: .98, o: .92, n: .90, h: .90, u: .90, r: .62, e: .90, d: .92, a: .92, i: 0, l: 0, t: .66, x: .94, s: .88, y: .90, S: .98, m: 1.42, w: 1.42, Y: 1.12 };

  function sample(key, w, h, draw) {
    if (cache[key]) return cache[key];
    if (!cv) { cv = document.createElement('canvas'); c = cv.getContext('2d', { willReadFrequently: true }); }
    cv.width = (w + 2) * K; cv.height = (h + 2) * K; c.setTransform(K, 0, 0, K, K, K); c.fillStyle = '#000'; c.save(); draw(); c.restore();
    const d = c.getImageData(0, 0, cv.width, cv.height).data, on = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0;
      for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) s += d[(((y + 1) * K + j) * cv.width + (x + 1) * K + i) * 4 + 3];
      if (s > 255 * K * K * .5) on.push(x, y);
    }
    return cache[key] = { w, h, on };
  }
  /* a figure, w wide and h tall */
  function figure(ch, w, h, o) {
    o = o || {};
    const v = o.v || Math.max(2, R(w * .315)), t = o.t || Math.max(2, Math.min(v, R(h * .135))), r = o.r || w * .42;
    const W = ch === '1' ? R(v * 1.95) : ch === ':' || ch === '.' ? (w < 10 ? 2 : Math.max(2, R(v * .85))) : ch === '+' || ch === '-' ? R(w * .8) : ch === '%' ? R(w * 1.45) : w;
    return sample([ch, w, h, v, t].join(), W, h, () => FIG[ch](w, h, v, t, r, W));
  }
  function figures(str, w, h, o) {
    const gap = (o && o.gap) || Math.max(1, R(w * .13)); let x = 0; const out = [];
    for (const ch of str) { const g = figure(ch, w, h, o); out.push([x, g]); x += g.w + gap; }
    return { w: x - gap, h, parts: out };
  }
  /* a word, with capitals h tall */
  function word(str, h, o) {
    const X = R(h * .74), v = (o && o.v) || Math.max(2, R(h * .235)), t = Math.max(2, R(h * .175)), base = h * .72, d = t + 2;
    let x = 0; const out = [], gap = Math.max(1, R(h * .12));
    for (const ch of str) {
      if (ch === ' ') { x += R(h * .32); continue; }
      const w = LW[ch] ? R(base * LW[ch]) : v, r = w * .44;
      out.push([x, sample('w' + [ch, h, v].join(), w, h + d, () => LET[ch](w, h, X, v, t, r))]); x += w + gap;
    }
    return { w: x - gap, h, parts: out };
  }
  // calls dot(x, y) for every disc of a set piece
  function lay(piece, x, y, dot) { for (const [dx, g] of piece.parts) for (let i = 0; i < g.on.length; i += 2) dot(x + dx + g.on[i], y + g.on[i + 1]); }

  window.Type = { figures, word, lay };
})();
