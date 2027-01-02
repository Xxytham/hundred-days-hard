/* What the board shows, and what a touch does to it. Sample data, nothing is saved. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const q = new URLSearchParams(location.search);
  // three paints, and each means one thing: oxblood is not there yet, marigold is done or ahead, bone is words and what you press
  const COLS = 72, DARK = 0, BONE = 1, GOLD = 2;
  const PAINTS = ['#6e1231', '#f5e7d2', '#f5b01a'], PLATE = '#20121a';
  const ON = { [DARK]: BONE, [BONE]: DARK, [GOLD]: DARK };                // the paint for figures on each ground
  const HALF = -1.0;                                                     // half-turned: under way, not there yet
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { figures, word, lay } = Type;

  /* ---- the sample day ---- */
  const PARTLY = { 5: 4, 6: 3, 13: 5, 14: 2, 20: 4, 27: 3 };
  const fresh = () => ({
    screen: 'today', done: false, evening: false, logged: 0,
    work: 1, protein: 118, steps: 7412, water: 0, read: 0, kcal: 1480,
    ex: 0, k: 1, sum: false,
    list: [
      { name: 'Lat pulldown', last: [[120, 10], [120, 9], [120, 8]], plan: [[125, 10], [125, 9], [125, 8]], did: [[125, 10]] },
      { name: 'Seated cable row', last: [[110, 10], [110, 10], [110, 10]], plan: [[110, 10], [110, 10], [110, 10]], did: [] },
      { name: 'Dumbbell curl', last: [[25, 10], [25, 10], [25, 10]], plan: [[25, 10], [25, 10], [25, 10]], did: [] }
    ],
    w: 125, r: 9, rest: 72, cheered: false, day: 0
  });
  let S = fresh(), busy = false, F = {}, U = 1, rows = 0, LH = 22, B;

  const num = n => n.toLocaleString('en-US');
  const tasks = () => [
    { id: 'sleep', val: '8 h 12 m', p: 1, say: '8 hours of sleep, 8 h 12 m, done' },
    { id: 'work', val: S.work + ' of 2', p: S.work / 2, say: `2 workouts, ${S.work} of 2` },
    { id: 'steps', val: num(S.steps), p: S.steps / 10000, say: `10,000 steps, ${num(S.steps)} so far` },
    { id: 'protein', val: S.protein + ' g', p: S.protein / 180, say: `180 g of protein, ${S.protein} so far. Food ${num(S.kcal)}, aim 2,300 to 2,500` },
    { id: 'water', p: S.water, hand: true, say: '3 L of water' },
    { id: 'read', p: S.read, hand: true, say: 'Read 10 pages' }
  ];
  const nDone = () => tasks().filter(t => t.p >= 1).length;
  const you = () => ({ days: [10, 10, 8, 10, S.done ? 10 : 3, 0, 0], gym: S.done ? 3 : 2, best: 1 });
  const dad = () => ({ days: [10, 8, 10, 10, 5, 0, 0], gym: 1, best: 0 });
  const total = s => s.days.reduce((a, b) => a + b, 0) + s.gym * 5 + s.best * 5;

  /* ---- layout: everything sits on whole rows of discs ---- */
  const app = $('#app');
  const need = px => Math.ceil(px / U);
  function put(sec, r, y, h) { const e = $(`#${sec} [data-r="${r}"]`); if (e) { e.style.top = y * U + 'px'; e.style.height = h * U + 'px'; } F[sec][r] = { y, h }; }
  // how big a piece of print comes out, before the board makes room for it
  function print(html, css, w) {
    const e = document.createElement('div'); e.innerHTML = html; e.className = css; e.style.cssText = `position:absolute;visibility:hidden;white-space:${w ? 'normal' : 'nowrap'};${w ? `width:${w}px` : ''}`;
    app.appendChild(e); const r = { w: e.offsetWidth, h: e.offsetHeight }; e.remove(); return r;
  }
  function layout() {
    const w = app.clientWidth, h = app.clientHeight; U = w / COLS; rows = Math.ceil(h / U - .02);
    const cs = getComputedStyle($('#probe')), st = need(parseFloat(cs.paddingTop) || 0), sb = need(parseFloat(cs.paddingBottom) || 0); LH = $('#probe').offsetHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const rail = need(LH + 16), thin = need(LH + 8), end = rows - sb;
    F = { today: {}, set: {}, duel: {}, hundred: {} };

    // Today. The day and its hundred lead; then print, four painted levels, two big keys, the way in, the score
    const COACH = $('#coach').textContent, note = need(print($('#note').textContent, 'say', w * .916).h + 14);
    let head = 38, gap = 2, coach = need(print(COACH, 'say', w * .916).h + 14), hf = 24, work = 20, duel = 16, y = st;
    const label = need(LH * 1.15 + 3), big = need(print('8 h', 'nb').h + print('Sleep', 'nm').h), one = Math.max(6, need(print('Sleep', 'nm').h + 3));
    let tight = false;
    const pic = () => tight ? 5 * one + 4 : 4 * big + 3 * gap;
    const sum = () => st + rail + head + coach + pic() + 2 + label + hf + work + thin + duel + sb, over = () => sum() > rows;
    const steps = [() => work > 18 && work--, () => duel > 14 && duel--, () => gap > 1 && gap--, () => head > 34 && head--, () => hf > 22 && hf--, () => head > 30 && head--, () => work > 16 && work--, () => hf > 20 && hf--,
      () => !tight && (tight = true), () => head > 28 && head--, () => hf > 17 && hf--, () => head > 24 && head--, () => duel > 13 && duel--, () => work > 15 && work--, () => coach && !(coach = 0), () => head > 18 && head--];
    for (const f of steps) while (over() && f());
    const more = [() => head < 38 && head++, () => hf < 26 && hf++, () => work < 22 && work++, () => duel < 18 && duel++];
    for (let k = 0, idle = 0; !over() && sum() < rows && idle < 4; k++) more[k % 4]() ? idle = 0 : idle++;
    $('#today').classList.toggle('tight', tight); $('#coach').hidden = !coach;
    put('today', 'top', y, rail); y += rail;
    put('today', 'head', y, head); y += head;
    put('today', 'coach', y, coach); y += coach;
    const T = F.today; T.x = need(w * .042 + Math.max(print('<b>Protein</b> 118 g', 'nm').w, tight ? print('Workouts 1 of 2', 'nm').w + LH * .25 : 0) + 15); T.lanes = {};
    const lane = (id, h, at) => { T.lanes[id] = { y: at, h }; };
    ['sleep', 'work', 'steps', 'protein'].forEach((id, i) => {
      const h = tight ? (id === 'protein' ? 2 * one + 1 : one) : big, up = Math.floor((h - 1) / 2);
      put('today', id, y, h); id === 'protein' ? (lane('protein', up, y), lane('food', h - up - 1, y + up + 1)) : lane(id, h, y); y += h + (tight ? 1 : gap);
    });
    y += 2 - (tight ? 1 : gap);
    T.keys = { y: y + label, h: hf }; for (const id of ['water', 'read']) put('today', id, y, label + hf); app.style.setProperty('--label', label * U + 'px'); y += label + hf;
    put('today', 'pull', y, work); y += work;
    put('today', 'who', y, thin); y += thin;
    put('today', 'duel', y, rows - y);
    T.fig = head - 2;

    // the hundred
    y = st; put('hundred', 'top', y, rail); y += rail;
    const wy = F.today.pull.y, bp = Math.min(7.2, Math.floor((wy - y - note - 11) / 10 * 5) / 5), bh = Math.ceil(bp * 10); F.hundred.pitch = bp; F.hundred.x = (COLS - bp * 10) / 2;
    put('hundred', 'days', y, bh); y += bh;
    F.hundred.words = { y, h: wy - y - note };
    put('hundred', 'note', wy - note, note); put('hundred', 'pull', wy, work); put('hundred', 'who', wy + work, thin); put('hundred', 'duel', wy + work + thin, rows - wy - work - thin);

    // a set
    y = st; put('set', 'top', y, rail); y += rail;
    const nm = need(LH * 1.55 + 4); put('set', 'name', y, nm); y += nm;
    put('set', 'segs', y, thin); F.set.pips = { y: y + thin, h: 3 }; y += thin + 4;
    const key = Math.max(Math.round(end * .30), need(120)), room = end - y - 2 * thin - key, a = Math.floor(room / 2);
    put('set', 'wrail', y, thin); y += thin; put('set', 'weight', y, a); y += a;
    put('set', 'rrail', y, thin); y += thin; put('set', 'reps', y, room - a); y += room - a;
    put('set', 'key', y, rows - y); F.set.fig = Math.min(a - 4, 44);

    // you and dad
    y = st; put('duel', 'top', y, rail); y += rail;
    const cheer = Math.max(16, Math.round(end * .13)), rest = end - y - thin * 3 - 22 - cheer, d = Math.floor(rest / 2);
    put('duel', 'dad', y, d); y += d; put('duel', 'axis', y, thin); y += thin; put('duel', 'you', y, rest - d); y += rest - d;
    put('duel', 'plank', y, thin); y += thin; F.duel.bars = { y, h: 22 }; y += 22;
    put('duel', 'win', y, thin); y += thin; put('duel', 'cheer', y, rows - y); F.duel.end = end;

    const m = F.today.fig / 10;
    return [{ x: 69 - F.today.fig, y: F.today.head.y + 1 + Math.floor((F.today.head.h - 2 - F.today.fig) / 2), pitch: m, nx: 10, ny: 10 }, { x: F.hundred.x, y: F.hundred.days.y, pitch: F.hundred.pitch, nx: 10, ny: 10 }];
  }

  /* ---- paint ---- */
  const dot = p => (x, y) => B.set(x, y, p);
  const over = () => (x, y) => { if (x >= 0 && x < COLS && y >= 0 && y < rows) B.set(x, y, ON[B.get(x, y)]); };   // changes paint where the ground does
  function hundred(l) {
    const n = nDone();
    for (let d = 1; d <= 100; d++) {
      if (d < 34) B.big(l, d - 1, GOLD, PARTLY[d] ? -(.62 + (6 - PARTLY[d]) * .17) : 0);
      else if (d === 34) S.done ? B.big(l, 33, GOLD, 0) : today(l, n);
      else B.big(l, d - 1, DARK, 0);
    }
  }
  const today = (l, n) => { const a = Math.min(5.6, n) * Math.PI / 6; n < 3 ? B.big(l, 33, DARK, a) : B.big(l, 33, GOLD, (n === 3 ? 1.68 : a) - Math.PI); };
  function keyAndDuel(sec) {
    const f = F[sec], k = f.pull;
    B.rect(0, k.y, COLS, k.h, BONE);
    const wd = word('Pull day', k.h > 15 ? 12 : 11), y = k.y + Math.max(1, Math.floor((k.h - wd.h - 3) / 2));
    lay(wd, 4, y, dot(DARK));
    const ay = y + wd.h - 5; for (let i = 0; i < 5; i++) for (let j = -i; j <= i; j++) B.set(67 - i, ay + j, DARK);        // and where it leads
    B.park(0, f.who.y, COLS, f.who.h);
    // the week as one band: your paint pushes his along
    const e = f.duel, a = total(you()), b = total(dad()), cut = Math.round(COLS * a / (a + b));
    B.rect(0, e.y, cut, e.h, GOLD); B.rect(cut, e.y, COLS - cut, e.h, BONE);
    const A = figures(String(a), 8, 11, { v: 3, t: 2, gap: 2 }), D = figures(String(b), 8, 11, { v: 3, t: 2, gap: 2 }), ty = e.y + Math.max(1, Math.floor((Math.min(e.h, 15) - 11) / 2));
    lay(A, 4, ty, dot(DARK)); lay(D, 68 - D.w, ty, dot(DARK));
  }
  const paint = {
    today() {
      const f = F.today, G = S.done ? GOLD : DARK; B.clear(G);
      B.park(0, 0, COLS, f.head.y);
      const L = B.L[1]; B.park(L.x, L.y, f.fig, f.fig); hundred(1);
      lay(figures('34', Math.floor((L.x - 9) / 2), f.fig), 4, L.y, over());
      B.park(0, f.coach.y, COLS, f.coach.h);
      // what the watch counts: bare plate for the print, and a level of paint beside each
      B.park(0, f.sleep.y, COLS, f.keys.y - f.sleep.y);
      const full = COLS - f.x, level = (id, p) => { const l = f.lanes[id], n = Math.min(full, Math.round(p * full)); B.rect(f.x, l.y, full, l.h, DARK); B.rect(f.x, l.y, n, l.h, GOLD); return l; };
      for (const t of tasks()) if (!t.hand) level(t.id, t.p);
      // food has a gap to land in. In it, the lane closes up and is full
      const inIt = S.kcal >= 2300 && S.kcal <= 2500, l = level('food', inIt ? 1 : S.kcal / FOOD);
      if (S.kcal < 2300) { const a = Math.round(2300 / FOOD * full), b = Math.round(2500 / FOOD * full); B.park(f.x + a, l.y, b - a, l.h); B.rect(f.x + a - 1, l.y, 1, l.h, BONE); B.rect(f.x + b, l.y, 1, l.h, BONE); }
      key2(0, 'water', S.water); key2(37, 'read', S.read); B.park(35, f.keys.y, 2, f.keys.h);
      keyAndDuel('today');
    },
    hundred() {
      const f = F.hundred, G = S.done ? GOLD : DARK; B.clear(G);
      B.park(0, 0, COLS, f.days.y + f.days.h); hundred(2);
      const W = f.words, H = Math.min(28, Math.max(9, W.h - 5)), n = figures(S.done ? '7' : '6', Math.min(14, Math.round(H * .52)), H), y = W.y + Math.floor((W.h - H) / 2);
      lay(n, 4, y, over()); lay(word('in a row', 9), 4 + n.w + 4, y + H - 9, over());
      B.park(0, f.note.y, COLS, f.note.h);
      keyAndDuel('hundred');
    },
    set() {
      const f = F.set, e = S.list[S.ex]; B.clear(DARK);
      B.park(0, 0, COLS, f.pips.y); B.park(0, f.pips.y + 3, COLS, f.weight.y - f.pips.y - 3); B.park(0, f.rrail.y, COLS, f.rrail.h);
      const n = e.last.length, w = Math.floor((COLS - n + 1) / n);
      for (let i = 0; i < n; i++) B.rect(i * (w + 1), f.pips.y, i === n - 1 ? COLS - i * (w + 1) : w, 3, e.did[i] ? GOLD : DARK, 0), i < n - 1 && B.park(i * (w + 1) + w, f.pips.y, 1, 3);
      if (!S.sum) B.rect(S.k * (w + 1), f.pips.y, S.k === n - 1 ? COLS - S.k * (w + 1) : w, 3, BONE);
      if (S.sum) sumUp(calm || S.loaded === S.ex ? 0 : 99); else { numeral('w'); numeral('r'); }
      key();
    },
    duel() {
      const f = F.duel; B.clear(DARK);
      B.park(0, 0, COLS, f.dad.y); B.park(0, f.axis.y, COLS, f.axis.h); B.park(0, f.plank.y, COLS, f.plank.h); B.park(0, f.win.y, COLS, f.win.h);
      const D = dad(), Y = you(), H = Math.min(34, f.dad.h - 17), W = Math.round(H * .56);
      B.rect(0, f.dad.y, COLS, f.dad.h, BONE); B.rect(0, f.you.y, COLS, f.you.h, GOLD);
      const cols = s => [...s.days, s.gym * 5, s.best * 5];
      cols(D).forEach((p, i) => B.rect(1 + i * 8, f.axis.y - p, 6, p, DARK));
      cols(Y).forEach((p, i) => B.rect(1 + i * 8, f.axis.y + f.axis.h, 6, p, DARK));
      lay(figures(String(total(D)), W, H), 4, f.dad.y + 3, dot(DARK)); const n1 = word('Dad', 11), n2 = word('You', 11); lay(n1, 68 - n1.w, f.dad.y + 3, dot(DARK));
      lay(figures(String(total(Y)), W, H), 4, f.you.y + f.you.h - 3 - H, dot(DARK)); lay(n2, 68 - n2.w, f.you.y + f.you.h - 14, dot(DARK));
      [[81, '1:21', BONE], [64, '1:04', GOLD]].forEach(([s, t, p], i) => {
        const y = f.bars.y + i * 11; B.rect(0, y, COLS, 11, DARK); B.rect(0, y, Math.round(s / 90 * COLS), 11, p); lay(figures(t, 7, 9, { v: 3, t: 2, gap: 2 }), 4, y + 1, over());
      });
      const c = f.cheer; B.rect(0, c.y, COLS, c.h, S.cheered ? GOLD : BONE);
      const h = S.cheered ? 11 : 14; lay(word(S.cheered ? 'Cheered' : 'Cheer', h), 4, c.y + Math.floor((F.duel.end - c.y - h) / 2), over());
    }
  };
  const FOOD = 2620;                                                       // where the food lane ends, a little past the range
  // what you tick: a picture you can put a thumb on
  function key2(x, id, on) {
    const { y, h } = F.today.keys, H = Math.min(h - 4, 21), Y = y + Math.floor((h - H) / 2);
    B.rect(x, y, 35, h, on ? GOLD : DARK); const ink = on ? DARK : BONE;
    if (id === 'water') {
      // a glass: empty, with the line it is filled to; then full
      const w = Math.round(H * .84), X = x + Math.round((35 - w) / 2), line = Math.round(H * .26);
      for (let j = 0; j < H; j++) {
        const s = Math.round(j / (H - 1) * w * .17), a = X + s, b = X + w - 1 - s;
        for (let i = a; i <= b; i++) {
          const wall = i < a + 2 || i > b - 2 || j >= H - 2, inside = i > a + 2 && i < b - 2;
          if (wall || (inside && (on ? j >= line && j < H - 3 : j === line))) B.set(i, Y + j, ink);
        }
      }
    } else {
      // an open book, its pages lined; then read
      const half = Math.min(14, Math.round(H * .78)), c = x + 17, T = Math.round(H * .84), y0 = Y + Math.floor((H - T) / 2);
      const top = i => i < 2 ? 2 : i < 4 ? 1 : i > half - 2 ? 1 : 0;
      for (const s of [-1, 1]) for (let i = 0; i <= half; i++) {
        const low = T - 3 + (i < 2 ? 2 : i < 4 ? 1 : 0);
        const gap = T > 13 ? 3 : 2;
        for (let j = top(i); j <= low; j++) {
          const edge = j < top(i) + 2 || j > low - 2 || i > half - 2 || i === 0, line = i > 3 && i < half - 3 && j > 3 && j < low - 2 && (j - 4) % gap === (gap === 3 ? 1 : 0);
          if (on ? !line && i > 0 : edge || line) B.set(c + s * i, y0 + j, ink);
        }
      }
    }
  }
  const lastOf = () => S.list[S.ex].last[S.k];
  const est = (w, r) => w * (1 + r / 30);
  const lead = () => { const l = lastOf(); return est(S.w, S.r) / est(l[0], l[1]) - 1; };
  function numeral(which) {
    const f = F.set, z = which === 'w' ? f.weight : f.reps, H = f.fig, W = Math.min(18, Math.round(H * .48)), y = z.y + Math.floor((z.h - H) / 2);
    B.rect(0, z.y, COLS, z.h, DARK);
    const now = String(which === 'w' ? S.w : S.r);
    // gold climbs in the figures as the set comes up to last time, and fills them once it's ahead
    const top = y + Math.round(H * (1 - Math.max(0, Math.min(1, .8 + (lead() > .004 ? .2 : lead() * 5)))));
    lay(figures(now, W, H), 4, y, (a, b) => B.set(a, b, b >= top ? GOLD : BONE));
    const p = figures('+', 9, 9, { t: 3 }), m = figures('-', 9, 9, { t: 3 });
    lay(p, 61, y - 1, dot(BONE)); lay(m, 61, y + H - 8, dot(BONE));
  }
  // the exercise is done: how it went against last time, and the bar with a plate on it for each one finished
  const change = () => { const e = S.list[S.ex], v = a => a.reduce((s, x) => s + x[0] * x[1], 0); return Math.round((v(e.did) / v(e.last) - 1) * 100); };
  function sumUp(slide) {
    const f = F.set, up = change(), H = f.fig, y = f.weight.y + Math.floor((f.weight.h - H) / 2);
    B.rect(0, f.weight.y, COLS, f.weight.h, DARK);
    if (up) lay(figures((up > 0 ? '+' : '-') + Math.abs(up) + '%', 18, H), 4, y, dot(up > 0 ? GOLD : BONE));
    else lay(word('Same', 18), 4, y + H - 18, dot(BONE));
    const z = f.reps, m = z.y + Math.floor(z.h / 2), big = Math.min(z.h - 6, 40);
    B.rect(0, z.y, COLS, z.h, DARK); B.rect(0, m - 1, COLS, 3, BONE); B.rect(0, m - 4, 6, 9, BONE);
    const on = 4 + S.ex;                                                       // three were done before this one
    for (let i = 0; i < on; i++) {
      const h = Math.round(big * [1, 1, .86, .72, .58, .46, .36][i] / 2) * 2 - 1, x = 8 + i * 9 + (i === on - 1 ? slide || 0 : 0);
      B.rect(x, m - (h >> 1), 8, h, GOLD);
    }
  }
  // the new plate comes in from the end of the bar
  function load() {
    S.loaded = S.ex;
    const from = COLS - 8 - (3 + S.ex) * 9, n = Math.max(1, Math.ceil(from / 6)); let k = 0;
    (function step() {
      if (!S.sum || S.screen !== 'set') return;
      const last = k++ >= n; sumUp(last ? 0 : from - (k - 1) * 6); send({ delay: () => 0, dur: .15, jitter: .02 }); buzz(last ? 22 : 4);
      if (last) B.knock(40, F.set.reps.y + 20, .3); else setTimeout(step, 75);
    })();
  }
  const clock = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  function key() {
    const k = F.set.key, ready = Math.min(COLS, Math.round(S.rest / 120 * COLS));
    B.rect(0, k.y, COLS, k.h, GOLD); B.rect(0, k.y, ready, k.h, BONE);
    const label = S.sum ? (S.ex === S.list.length - 1 ? 'Finish' : 'Next') : 'Done', wd = word(label, 18);
    const kh = Math.min(k.h, F.duel.end - k.y), y = k.y + Math.floor((kh - 18 - 11 - 5) / 2);
    lay(figures(clock(S.rest), 8, 11, { v: 3, t: 2, gap: 2 }), 4, y, over());
    lay(wd, 4, y + 16, over());
  }

  /* ---- words on the plate ---- */
  function labels() {
    const n = S.list[S.ex], l = lastOf() || n.last[n.last.length - 1];
    $('#coach').textContent = S.done ? 'All six, and Friday is off the board. Bed by eleven keeps tomorrow easy.' : 'Your best sleep this week, and it shows. Chicken and rice tonight covers the protein.';
    $('#note').textContent = S.done ? $('#coach').textContent : 'Your best sleep this week, and it shows: you’re ahead on every pull so far. Chicken and rice tonight covers the protein.'; $('#today h1').textContent = `Friday, ${S.done ? 7 : 6} in a row`;
    $('#exname').textContent = n.name;
    $('#togo').textContent = S.ex < 2 ? 'Next: ' + S.list[S.ex + 1].name.toLowerCase() : '';
    $('#wlast').textContent = S.sum ? '' : 'last time ' + l[0]; $('#rlast').textContent = S.sum ? '' : 'last time ' + l[1];
    $('#wunit').textContent = S.sum ? 'against last time' : 'lb';
    $('#runit').textContent = S.sum ? 3 - S.ex + ' to go' : 'reps';
    $$('#segs button').forEach((b, i) => { b.textContent = n.did[i] ? n.did[i].join('×') : 'Set ' + (i + 1); });
    $('#logtap').setAttribute('aria-label', S.sum ? 'Next exercise' : `Set ${S.k + 1} done, ${S.w} lb for ${S.r}`);
    $('#dueltap').setAttribute('aria-label', `You ${total(you())}, Dad ${total(dad())}. This week`);
    $('#dadsr').textContent = `Dad ${total(dad())} points`; $('#yousr').textContent = `You ${total(you())} points`;
    $('#dayinfo').textContent = S.day ? dayText(S.day) : ''; $('#reset').hidden = !S.done;
    for (const t of tasks()) { const b = $(`#today [data-id="${t.id}"]`); b.setAttribute('aria-pressed', t.p >= 1); b.setAttribute('aria-label', t.say); if (!t.hand) b.querySelector('.v').textContent = t.val; }
    $('#kcal').textContent = num(S.kcal);
  }
  const dayText = d => d > 34 ? 'Day ' + d : `Day ${d}, ${d === 34 ? nDone() : PARTLY[d] || 6} of 6`;

  /* ---- sending waves ---- */
  let at = { x: 36, y: 80 };
  function send(o) { return B.commit(calm ? { now: true } : Object.assign({ x: at.x, y: at.y }, o)); }
  function show(name, o) {
    const old = $(`#${S.screen}`), neu = $(`#${name}`), speed = (o && o.speed) || 420, pre = (o && o.after) || 0;
    S.screen = name; labels(); neu.hidden = false;
    const box = app.getBoundingClientRect(), fade = (sec, from, to, add) => sec.querySelectorAll('.t').forEach(e => {
      const r = e.getBoundingClientRect(), d = calm ? 0 : Math.hypot((r.left + r.width / 2 - box.left) / U - at.x, (r.top + r.height / 2 - box.top) / U - at.y) / speed + pre + add;
      e.getAnimations().forEach(a => a.cancel()); e.animate([{ opacity: from }, { opacity: to }], { duration: calm ? 1 : 90, delay: d * 1000, fill: 'both' });
    });
    if (old !== neu) { fade(old, 1, 0, 0); old.inert = true; neu.inert = false; const t = old; setTimeout(() => { if (S.screen !== t.id) t.hidden = true; }, (pre + .55) * 1000); }
    fade(neu, 0, 1, .14);
    paint[name](); const t = send(Object.assign({ speed }, o)); ticking(); return t;
  }
  function again(o) { labels(); paint[S.screen](); return send(o || {}); }

  /* ---- touch ---- */
  const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } };
  const beats = (...parts) => { const out = []; let t = 0; for (const [at, d] of parts.flat()) { if (out.length) out.push(Math.max(1, at - t)); out.push(d); t = at + d; } return out; };   // moments and lengths, as the phone wants them
  function where(e) { const r = app.getBoundingClientRect(); at = { x: (e.clientX - r.left) / U, y: (e.clientY - r.top) / U }; }
  let spin = null, from = null, swiped = -999;
  app.addEventListener('pointerdown', e => {
    if (busy) return;
    const s = e.target.closest('.spin');
    where(e); from = { x: e.clientX, y: e.clientY }; if (!calm) B.press(at.x, at.y, .7);
    if (s && !S.sum) { spin = { s, y: e.clientY, n: 0, id: e.pointerId, which: s.dataset.spin, step: +(e.target.dataset.step || 1), moved: false }; try { s.setPointerCapture(e.pointerId); } catch (x) { } spin.hold = setTimeout(function again() { if (!spin) return; spin.moved = true; bump(spin.which, spin.step); spin.hold = setTimeout(again, 110); }, 420); }
  });
  app.addEventListener('pointermove', e => {
    if (!spin || e.pointerId !== spin.id) return;
    const d = spin.y - e.clientY; if (Math.abs(d) > 9) { clearTimeout(spin.hold); spin.moved = true; }
    const n = Math.trunc(d / 24); if (n !== spin.n) { where(e); bump(spin.which, n - spin.n); spin.n = n; }
  });
  // a swipe to the right, anywhere, goes back to Today: no reaching for the top corner
  app.addEventListener('pointerup', e => {
    if (!from || busy) return; const dx = e.clientX - from.x, dy = Math.abs(e.clientY - from.y); from = null;
    if (dx > 70 && dy < 45 && S.screen !== 'today') { if (spin) { clearTimeout(spin.hold); spin = null; } swiped = performance.now(); where(e); act.today(); }
  });
  const drop = e => { if (!spin || e.pointerId !== spin.id) return; clearTimeout(spin.hold); if (!spin.moved && e.type === 'pointerup') { where(e); bump(spin.which, spin.step); } spin = null; };
  app.addEventListener('pointerup', drop); app.addEventListener('pointercancel', drop);
  app.addEventListener('click', e => {
    const b = e.target.closest('button'); if (busy || performance.now() - swiped < 350) return;
    if (b && b.dataset.step && e.detail === 0) return bump(b.parentElement.dataset.spin, +b.dataset.step);   // from a keyboard
    if (e.target.closest('#days')) { where(e); const f = F.hundred, col = Math.floor((at.x - f.x) / f.pitch), d = Math.floor((at.y - f.days.y) / f.pitch) * 10 + col + 1; if (col < 0 || col > 9) return; if (d >= 1 && d <= 100) { S.day = d; labels(); buzz(8); } return; }
    if (!b || !b.dataset.do) return;
    if (e.detail) where(e); else { const r = b.getBoundingClientRect(), a = app.getBoundingClientRect(); at = { x: (r.left + r.width / 2 - a.left) / U, y: (r.top + r.height / 2 - a.top) / U }; }
    act[b.dataset.do](b);
  });
  function bump(which, n) {
    if (S.sum) return;
    if (which === 'w') S.w = Math.max(0, Math.min(995, S.w + n * 5)); else S.r = Math.max(0, Math.min(99, S.r + n));
    buzz(6); numeral('w'); numeral('r'); send({ speed: 260, dur: .17, jitter: .05 }); say(which === 'w' ? S.w + ' lb' : S.r + ' reps');
    $('#logtap').setAttribute('aria-label', `Set ${S.k + 1} done, ${S.w} lb for ${S.r}`);
  }
  const say = t => { $('#live').textContent = t; };

  const act = {
    today() { buzz(8); show('today'); if (S.logged && !S.evening) later(900, evening); else if (!S.done && nDone() === 6) later(700, () => S.screen === 'today' && cross()); },
    hundred() { buzz(8); S.day = 0; show('hundred'); },
    workout() { buzz(8); show('set'); },
    duel() { buzz(8); show('duel'); },
    reset() { const from = S.screen; S = fresh(); S.screen = from; buzz(8); show('today'); },
    sound(b) { Clatter.toggle(); b.setAttribute('aria-pressed', Clatter.on); b.textContent = Clatter.on ? 'Sound on' : 'Sound off'; if (Clatter.on) { B.press(at.x, at.y, 1.2); } },
    task(b) {
      const id = b.dataset.id, t = tasks().find(x => x.id === id);
      if (!t.hand) { if (t.p < 1) evening(); return; }
      if (S.done) return;
      S[id] = S[id] ? 0 : 1; buzz(12);
      const { y, h } = F.today.keys, x0 = at.x;
      if (S[id] && nDone() === 6) return cross();
      const fill = (x, r) => (y + h - r) / h * .26 + Math.sin(x / 5 + x0) * .035 + Math.abs(x - x0) / COLS * .3;             // water wells up from the thumb
      const pages = (x, r) => { const p = (x - 36) / 3.6; return Math.floor(p) * .045 + p % 1 * .03 + (r - y) / h * .02; };       // and the book goes over in ten pages
      again({ dur: .24, delay: (x, r) => r < y ? .35 : !S[id] ? Math.abs(x - x0) / 200 : Math.max(0, (id === 'water' ? fill : pages)(x, r)) });
    },
    seg(b) { const e = S.list[S.ex], i = +b.dataset.i; if (i > e.did.length) return; S.sum = false; S.k = i; [S.w, S.r] = e.did[i] || e.plan[i]; buzz(8); again({ dur: .2 }); },
    log() {
      if (performance.now() - (S.hit || -999) < 400) return; S.hit = performance.now();          // one thumb, one set
      const e = S.list[S.ex];
      if (S.sum) { buzz(12); if (S.ex === S.list.length - 1) return act.today(); S.ex++; S.k = 0; S.sum = false;[S.w, S.r] = S.list[S.ex].plan[0]; labels(); fadeIn('#set'); return again({}); }
      const first = !e.did[S.k]; e.did[S.k] = [S.w, S.r]; S.logged++; buzz([18, 30, 10]); say('Set ' + (S.k + 1) + ' done');
      if (first) S.rest = 0;
      if (e.did.length >= e.last.length) { S.sum = true; if (!calm) setTimeout(load, 420); } else { S.k = e.did.length;[S.w, S.r] = e.plan[S.k]; }
      again({ speed: 330 }); if (!calm) B.knock(at.x, at.y, .35); ticking(true);
    },
    cheer() { if (S.cheered) return; S.cheered = true; cheer(); }
  };
  const fadeIn = s => $$(s + ' .t').forEach(e => e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay: 160, fill: 'both' }));
  const later = (ms, f) => setTimeout(f, calm ? 0 : ms);

  /* ---- the rest clock: the red runs out of the key, two minutes across ---- */
  let tick = 0;
  function ticking(restart) {
    if (restart) { clearInterval(tick); tick = 0; }
    if (S.screen !== 'set') { clearInterval(tick); tick = 0; return; }
    if (!tick) tick = setInterval(() => { if (document.hidden || S.screen !== 'set' || busy) return; S.rest = Math.min(599, S.rest + 1); key(); send({ x: 0, y: F.set.key.y, delay: () => 0, dur: .2, vol: .35 }); }, 1000);
  }

  /* ---- the evening goes by: what the watch counts runs up on its own ---- */
  function evening() {
    if (S.evening || S.done) return; S.evening = true;
    const from = { steps: S.steps, protein: S.protein, kcal: S.kcal }, t0 = performance.now(), T = calm ? 1 : 1900;
    const e = x => { x = Math.max(0, Math.min(1, x)); return 1 - (1 - x) * (1 - x); };
    (function step() {
      const t = (performance.now() - t0) / T;
      S.steps = Math.round(from.steps + (10214 - from.steps) * e(t / .55)); S.protein = Math.round(from.protein + (184 - from.protein) * e((t - .2) / .6)); S.kcal = Math.round(from.kcal + (2390 - from.kcal) * e((t - .2) / .6));
      if (t > .97) S.work = 2;
      if (S.screen !== 'today' && t < 1) return setTimeout(step, 100);
      at = { x: 50, y: F.today.steps.y + 5 };
      if (S.screen === 'today') { if (t >= 1 && nDone() === 6) return cross(); labels(); paint.today(); send({ dur: .15, jitter: .02, delay: x => x / COLS * .05 }); buzz(5); }
      if (t < 1) setTimeout(step, 95);
    })();
  }

  /* ---- cheering: a front goes from your thumb, through your own side, to his. Then his side claps ---- */
  function cheer() {
    buzz([12, 60, 8, 60, 8, 60, 8, 60, 8, 60, 8, 260, 26, 330, 26]);
    labels(); paint.duel(); send({ speed: 260 }); say('Cheered');
    if (calm) return;
    const x = at.x, y = at.y, P = B.P.slice(), T = B.T.slice(), D = F.duel.dad;
    const swap = where => { for (let i = 0; i < B.nFine; i++) if (T[i] !== PARK && where(i)) B.P[i] = P[i] === GOLD ? BONE : P[i] === BONE ? GOLD : P[i]; };
    const back = () => B.P.set(P), his = i => B.Y[i] < D.y + D.h, mid = { x: 22, y: D.y + D.h / 2 };
    swap(() => true); B.commit({ x, y, speed: 220, after: .16, dur: .17 });
    back(); B.commit({ x, y, speed: 220, after: .32, dur: .17 });
    for (const t of [.98, 1.32]) { swap(his); B.commit(Object.assign({ speed: 420, after: t, dur: .16 }, mid)); back(); B.commit(Object.assign({ speed: 420, after: t + .15, dur: .16 }, mid)); }
  }

  /* ---- crossing off the day ---- */
  function cross() {
    if (S.done) return; S.done = true; S.day = 0; busy = true;
    const tx = at.x, ty = at.y;
    if (calm) { busy = false; show('hundred'); return; }
    const far = Math.max(Math.hypot(tx, ty), Math.hypot(COLS - tx, ty), Math.hypot(tx, rows - ty), Math.hypot(COLS - tx, rows - ty));
    const old = $('#' + S.screen); $$('#' + S.screen + ' .t').forEach(e => { e.getAnimations().forEach(a => a.cancel()); e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'both' }); });
    // 1. from your thumb the whole board becomes one number
    const H = Math.min(rows - 24, 112), y = Math.floor((rows - H) / 2);
    B.clear(DARK); lay(figures('34', 31, H, { gap: 4 }), 3, y, dot(BONE));
    const t0 = performance.now(), then = (ms, at, o, f) => setTimeout(() => { f(); B.commit(Object.assign({ after: at - (performance.now() - t0) / 1000 }, o)); }, ms);   // the later acts are worked out while the first one runs
    B.commit({ dur: .26, bigdur: 1, quick: true, delay: (a, b) => Math.pow(Math.hypot(a - tx, b - ty) / far, .8) * .40 });
    // 2. one stroke through it, corner to corner
    const x0 = -4, y0 = rows * .5 + 46, x1 = 76, y1 = rows * .5 - 46, len = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / len, uy = (y1 - y0) / len;
    const along = (a, b) => ((a - x0) * ux + (b - y0) * uy) / len, off = (a, b) => Math.abs((a - x0) * uy - (b - y0) * ux);
    then(120, .74, { dur: .2, jitter: .02, delay: (a, b) => Math.pow(Math.max(0, along(a, b)), 1.25) * .3 + off(a, b) * .002 },
      () => { for (let i = 0; i < B.nFine; i++) if (off(B.X[i], B.Y[i]) < 7.5) { B.P[i] = GOLD; B.T[i] = 0; } });
    // 3. it spills to both sides until every disc is gold
    then(260, 1.06, { dur: .24, delay: (a, b) => Math.max(0, along(a, b)) * .10 + Math.pow(Math.max(0, off(a, b) - 7) / 80, .85) * .36 }, () => B.P.fill(GOLD, 0, B.nFine));
    // 4. a beat. Then the hundred comes back, day by day, all but today
    const f = F.hundred, order = (a, b) => { const c = Math.min(9, Math.max(0, Math.floor((a - f.x) / f.pitch))), r = Math.floor((b - f.days.y) / f.pitch); return r < 0 ? 0 : r > 9 ? .52 + (b - f.days.y - f.days.h) / 90 * .16 : (r * 10 + c) / 100 * .52; };
    S.screen = 'hundred';
    then(520, 1.82, { dur: .2, bigdur: 1.65, jitter: .02, delay: (a, b, i, big) => order(a, b) + (big ? .13 : 0) }, () => { paint.hundred(); B.big(2, 33, DARK, 0); });
    // 5. and then only one
    then(640, 2.72, { dur: .42, bigdur: 1.3, jitter: 0 }, () => { B.big(2, 33, GOLD, 0); B.knock(f.x + 3.5 * f.pitch, f.days.y + 3.5 * f.pitch, .5, 2.43); });
    // the same in the hand: gathering, the stroke, the spill dying away, nothing, a roll of days, and one knock
    buzz(beats([0, 60, 115, 165, 210, 250, 290, 330, 370].map((t, i) => [t, 6 + i]), [[760, 120]], [1090, 1150, 1215, 1290, 1375].map((t, i) => [t, 18 - i * 3]), Array.from({ length: 11 }, (x, i) => [1900 + i * 52, 5]), [[3070, 60]]));
    setTimeout(() => {
      old.hidden = true; old.inert = true; const h = $('#hundred'); h.hidden = false; h.inert = false; labels(); say('Day 34 crossed off. 7 in a row.');
      h.querySelectorAll('.t').forEach(e => { e.getAnimations().forEach(a => a.cancel()); e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: e.closest('.say') ? 300 : 0, fill: 'both' }); });
    }, 2400);
    setTimeout(() => { busy = false; }, 3150);
  }

  /* ---- the sound of it, made from the discs' own times. Off until asked for ---- */
  const Clatter = {
    on: false, ac: null,
    toggle() {
      this.on = !this.on;
      if (this.on && !this.ac) {
        try {
          const A = window.AudioContext || window.webkitAudioContext; this.ac = new A();
          this.out = this.ac.createGain(); this.out.gain.value = .34; const c = this.ac.createDynamicsCompressor(); this.out.connect(c); c.connect(this.ac.destination); this.make();
        } catch (e) { this.on = false; }
      }
      if (this.ac) this.on ? this.ac.resume() : this.ac.suspend();
    },
    make() {
      const sr = this.ac.sampleRate, k = (len, parts, noise) => { const a = new Float32Array(len); for (let i = 0; i < len; i++) { let v = 0; for (const [f, d, g] of parts) v += Math.sin(6.283 * f * i / sr) * Math.exp(-i / sr / d) * g; a[i] = v + (Math.random() * 2 - 1) * noise * Math.exp(-i / sr / .0009); } return a; };
      const r = (a, b) => a + Math.random() * (b - a);
      this.ticks = Array.from({ length: 14 }, () => k(sr * .012 | 0, [[r(2600, 5200), .0013, .5], [r(1300, 2400), .0024, .5], [r(500, 900), .003, .25]], .7));
      this.clacks = Array.from({ length: 4 }, () => k(sr * .07 | 0, [[r(900, 1300), .006, .5], [r(320, 420), .014, .6], [r(110, 140), .022, .7]], .9));
    },
    play(job, now, B) {
      if (!this.on || !this.ac) return;
      const sr = this.ac.sampleRate, t0 = job.at[0], len = (job.at[job.n - 1] - t0 + .9) * sr | 0, b = this.ac.createBuffer(2, len, sr), l = b.getChannelData(0), r = b.getChannelData(1);
      const skip = Math.ceil(job.n / 5000), g = .5 / Math.sqrt(1 + job.n / 160);
      for (let i = 0; i < job.n; i += skip) {
        const c = job.i[i], big = c >= B.nFine, a = big ? this.clacks[c & 3] : this.ticks[(c * 7 + i) % 14], o = (job.at[i] - t0 + job.d[i] * .64) * sr | 0, x = B.X[c] / COLS, v = (big ? (job.n < 4 ? .9 : .16) : g) * (.5 + Math.random() * .7) * job.vol, L = v * (1 - x * .7), R = v * (.3 + x * .7);
        for (let k = 0; k < a.length && o + k < len; k++) { l[o + k] += a[k] * L; r[o + k] += a[k] * R; }
      }
      const s = this.ac.createBufferSource(); s.buffer = b; s.connect(this.out); s.start(this.ac.currentTime + Math.max(0, t0 - now));
    }
  };

  /* ---- start ---- */
  let was = '';
  function fit() {
    was = [app.clientWidth, app.clientHeight, $('#probe').offsetHeight].join();
    labels(); const l = layout(), dpr = Math.min(q.get('dpr') || devicePixelRatio || 1, 3);
    B.size(app.clientWidth, app.clientHeight, dpr, l); labels(); paint[S.screen](); B.commit({ now: true });
  }
  B = new Board($('#board'), { cols: COLS, paints: PAINTS, plate: PLATE, noGL: q.has('nogl'), onturn: (j, n, b) => j.at[0] - n > .3 ? setTimeout(() => Clatter.play(j, b.now(), b), 60 + j.at[0] * 60) : Clatter.play(j, n, b) });
  $$('section').forEach(s => { s.inert = s.id !== 'today'; });
  B.setMark(33);
  function open() {
    fit(); if (calm) return;
    // it opens as a blank board and turns itself to today, from the bottom up
    B.clear(DARK); B.commit({ now: true }); at = { x: 36, y: rows + 8 }; paint.today(); send({ speed: 300, after: .12 });
    $$('#today .t').forEach(e => { const r = e.getBoundingClientRect(), o = app.getBoundingClientRect(); e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, delay: 260 + (rows - (r.top - o.top) / U) / 300 * 1000, fill: 'both' }); });
  }
  const fonts = document.fonts ? Promise.all([document.fonts.load('500 17px Barlow'), document.fonts.load('600 17px Barlow')]).catch(() => 0) : Promise.resolve();
  Promise.race([fonts, new Promise(r => setTimeout(r, 700))]).then(() => { open(); ro.observe(app); ro.observe($('#probe')); });
  let rs = 0; const ro = new ResizeObserver(() => { cancelAnimationFrame(rs); rs = requestAnimationFrame(() => { const k = [app.clientWidth, app.clientHeight, $('#probe').offsetHeight].join(); if (k !== was && !busy) fit(); }); });
  window.Flip = { Clatter, get S() { return S; }, B, act, set at(v) { at = v; }, fit };
})();
