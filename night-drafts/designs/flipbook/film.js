/* film.js: the hundred frames, one page a day. No words in it, and no face. */
'use strict';

const FILM = (() => {
  const TAU = Math.PI * 2;
  const mixPose = (a, b, t) => {       // halfway between two poses
    const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const x = a[k], y = b[k];
      if (x == null || y == null) o[k] = x == null ? (t > 0.5 ? y : undefined) : (y == null && t > 0.5 ? undefined : x);
      else if (typeof x === 'number' && typeof y === 'number' && !/^[EK]/.test(k)) o[k] = lerp(x, y, t);
      else if (Array.isArray(x) && Array.isArray(y)) o[k] = mix(x, y, t);
      else o[k] = t < 0.5 ? x : y;
    } return o;
  };
  const shift = (p, dx, dy = 0) => { const o = { ...p }; for (const k in o) if (Array.isArray(o[k]) && k !== 'tuft' && k !== 'hem') o[k] = [o[k][0] + dx, o[k][1] + dy]; return o; };

  // ---------- things ----------
  const floor = (S, a = -118, b = 122, w = 2) => S.ink([[a, -1], [lerp(a, b, 0.3), 0], [lerp(a, b, 0.7), -1.2], [b, 0]], w, { a: 0.1, b: 0.2 });
  const marks = (S, x, k = 5) => { for (let i = 0; i < k; i++) { const u = ((i * 53 - x) % 240 + 240) % 240 - 118; S.ink([[u, -7 - (i % 3) * 5], [u + 9 + (i % 2) * 8, -7 - (i % 3) * 5]], 1.5, { tone: 0.55 }); } };
  const burst = (S, c, r0, r1, from, to, n, w = 2) => { for (let i = 0; i < n; i++) { const a = rad(lerp(from, to, n === 1 ? 0.5 : i / (n - 1))), k = 1 + 0.25 * Math.sin(i * 5.1); S.ink([add(c, [Math.cos(a) * r0, Math.sin(a) * r0]), add(c, [Math.cos(a) * r1 * k, Math.sin(a) * r1 * k])], w, { a: 0.1, b: 0.6 }); } };
  const puff = (S, c, r, t = 0.35) => { const o = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; o.push(add(c, [Math.cos(a) * r * (1 + 0.22 * Math.sin(i * 2.3 + S.seed)), Math.sin(a) * r * 0.75 * (1 + 0.2 * Math.cos(i * 3.1 + S.seed))])); } S.fill(o, { tone: t }); };

  function clock(S, c, tilt, ring) {
    const P = (x, y) => add(c, turn([x, y], tilt));
    S.ink([P(-5, -8), P(-8.5, -13)], 2.6); S.ink([P(5, -8), P(8.5, -13)], 2.6);
    for (const s of [-1, 1]) S.fill([P(2.5 * s, 11), P(5.5 * s, 14.4), P(10.5 * s, 11.8), P(10.6 * s, 7)], { boil: 0.3 });
    S.bare(oval(c, 10.5, 10.5)); S.ink(ringOpen(oval(c, 10, 10, 20, 10)), 3.2, { a: 0.05, b: 0.1 });
    S.ink([P(0, 0), P(0, 6.4)], 1.8, { a: 0, b: 0.2 }); S.ink([P(0, 0), P(4.4, -1.6)], 1.8, { a: 0, b: 0.2 });
    S.ink([P(ring ? -3 : 0, 12), P(ring ? -1 : 0, 17)], 2.2);
    if (ring) { burst(S, P(0, 6), 20, 28 + ring * 3, 25, 155, 6, 2.2); }
  }
  function bed(S) {                    // a mattress on the floor and a pillow
    const m = [[-92, 1], [-94, 8], [-91, 14], [-30, 15], [34, 14], [38, 8], [36, 1], [-30, 0]];
    S.hoop(m, 2.4); S.ink([[-86, 6], [-40, 5.4], [30, 6]], 1.2, { a: 0.3, b: 0.4, tone: 0.6 });
    S.hoop([[-88, 15], [-91, 22], [-84, 27], [-68, 25], [-58, 27], [-54, 20], [-58, 15], [-74, 14]], 2.2);
  }
  // the blanket: thinned ink, folds in black
  const blanket = (S, pts, folds) => { S.bare(pts, { halo: 1.2 }); S.fill(pts, { tone: 0.42, boil: 0.8 }); for (const f of folds) S.ink(f, 2.6, { a: 0.25, b: 0.6 }); };

  function door(S, x, open) {          // x = where the frame stands; open 0..1
    S.ink([[x - 34, 0], [x - 34, 128], [x + 2, 129], [x + 2, 0]], 3.4, { straight: true, a: 0.02, b: 0.02 });
    S.ink([[x + 2, 60], [x + 2, 128]], 2, { straight: true });
    if (open > 0) { const w = 34 * (1 - open) + 9; const q = [[x - 34, 1], [x - 34, 126], [x - 34 - w * 0.6, 118], [x - 34 - w * 0.6, -8]]; S.bare(q, { straight: true }); S.fill(q.concat([q[0]]), { straight: true, tone: 0.5, closed: false }); }
    else { S.fill([[x - 31, 1], [x - 31, 125], [x - 1, 126], [x - 1, 1]].concat([[x - 31, 1]]), { straight: true, closed: false, tone: 0.5 }); S.dot([x - 7, 58], 2.2); }
  }
  function rain(S, n, k = 20, slant = 26) { const r = rng(S.seed * 7 + 5); for (let i = 0; i < k; i++) { const x = r() * 290 - 125, y = r() * 230 + 4, l = 14 + r() * 22, a = rad(slant + r() * 6); S.ink([[x, y], [x - Math.cos(a) * l, y - Math.sin(a) * l]], 1.5 + r() * 0.7, { a: 0.5, b: 0.3, tone: 0.5 + r() * 0.3, boil: 0 }); } for (let i = 0; i < 5; i++) { const x = r() * 220 - 105; S.ink([[x - 3.4, 3.6], [x, 0.4], [x + 3, 4.4]], 1.4, { tone: 0.7 }); } }
  function umbrella(S, h, deg, flip) { // h = the hand, deg = lean, flip = blown inside out
    const P = (x, y) => add(h, turn([x, y], -deg)), top = 62;
    S.ink([P(0, -6), P(0, top)], 2.4, { a: 0.02, b: 0.02 }); S.ink([P(0, -6), P(2.6, -10), P(6, -7)], 2.4);
    if (!flip) { S.fill([P(0, top + 2), P(-18, top - 3), P(-33, top - 19), P(-37, top - 27), P(-24, top - 21), P(-12, top - 26), P(0, top - 21), P(12, top - 26), P(24, top - 21), P(37, top - 27), P(33, top - 19), P(18, top - 3)]); S.ink([P(0, top), P(0, top + 7)], 2.4); }
    else { S.fill([P(0, top - 22), P(-14, top - 15), P(-26, top + 2), P(-34, top + 22), P(-22, top + 10), P(-11, top + 16), P(0, top + 3), P(12, top + 17), P(20, top + 7), P(34, top + 20), P(26, top), P(13, top - 16)]); for (const x of [-34, -11, 12, 34]) S.ink([P(x, top + (Math.abs(x) > 20 ? 21 : 16)), P(x * 1.12, top + (Math.abs(x) > 20 ? 29 : 23))], 1.6); }
  }
  function wheel(S, c, r, spin = 0) {  // a plate seen face on: the bar points at us
    S.bare(oval(c, r, r, 0, 14), { halo: 1.4 }); S.fill(oval(c, r, r, spin, 14), { boil: 0.5 });
    S.ops.push({ k: 'streak', path: S.line(ringOpen(oval(c, r * 0.8, r * 0.8, spin, 14)), { boil: 0.5 }), w: 1.5 });
    for (let i = 0; i < 3; i++) { const a = spin + 90 + i * 120; S.bare(oval(add(c, turn([r * 0.55, 0], a)), r * 0.2, r * 0.115, a + 90, 8)); }
    S.bare(oval(c, r * 0.2, r * 0.2, 0, 8)); S.fill(oval(c, r * 0.12, r * 0.12, 0, 7));
  }
  /* the bar from the front. y = height in the middle, bend = how much lower the ends are, tilt in degrees,
     half = half its length, plates = [heights…] from the inside out, on both sides (or {l, r}) */
  function bar(S, o) {
    const { x = 0, y, bend = 0, tilt = 0, half = 60, w = 3.4, tone = 1 } = o, P = u => { const v = u * half, d = bend * u * u; return add([x, y], turn([v, -d], tilt)); };
    const pts = []; for (let i = -6; i <= 6; i++) pts.push(P(i / 6)); S.bare(tube(pts, () => w * 0.5).all, { halo: 1 }); S.ink(pts, w, { a: 0.01, b: 0.01, tone, boil: 0.3 });
    for (const side of [-1, 1]) {
      const list = Array.isArray(o.plates) ? o.plates : (side < 0 ? o.plates.l : o.plates.r), th = o.thick || 6; let u = o.from || 0.72;
      for (const r of list) {
        const c = P(u * side), n = unit(sub(P(u * side + 0.02), P(u * side - 0.02))), q = perp(n), t = th * 0.5, C = (a, b) => add(c, add(mul(n, a), mul(q, b)));
        const g = [C(-t, r * 0.86), C(-t * 0.5, r), C(t * 0.5, r), C(t, r * 0.86), C(t, -r * 0.86), C(t * 0.5, -r), C(-t * 0.5, -r), C(-t, -r * 0.86)];
        S.bare(g, { straight: true, halo: 1 }); S.fill(g.concat([g[0]]), { straight: true, closed: false, tone, boil: 0.35 }); u += (th + 1.4) / half;
      }
    }
  }
  function bench(S, dip = 0) {
    for (const x of [-78, 52]) { S.ink([[x, 24], [x - 1, 0]], 4, { a: 0, b: 0.05 }); S.ink([[x - 8, 0.5], [x + 7, 0.5]], 3, { a: 0.1, b: 0.1 }); }
    const y = u => 27 - dip * (1 - u * u); const pts = [-1, -0.6, -0.2, 0.2, 0.6, 1].map(u => [-13 + u * 78, y(u)]);
    S.bare(tube(pts, () => 3.4).all, { halo: 1 }); S.ink(pts, 6.4, { a: 0.01, b: 0.02 });
  }
  function rower(S, seat, hand) {
    S.ink([[-78, 9], [10, 12], [66, 15]], 3.2, { a: 0.02, b: 0.02 }); S.ink([[-72, 9], [-76, 0]], 3); S.ink([[70, 14], [78, 0]], 3);
    wheel(S, [80, 22], 17, seat * 3); S.fill([[seat - 9, 13], [seat - 9, 17.5], [seat + 9, 17.5], [seat + 9, 13]]);
    S.ink([[44, 6], [52, 27]], 4.6, { a: 0.02, b: 0.02 });
    if (hand) S.ink([hand, [72, 30]], 1.3, { a: 0.02, b: 0.02 });
  }
  function marker(S, h, deg, bare) {   // the red marker, held in the hand
    const P = (x, y) => add(h, turn([x, y], deg)); S.bare([P(-9, -2.6), P(-9, 2.6), P(9, 2.6), P(9, -2.6)], { straight: true, halo: 1 });
    S.fill([P(-9, -2.4), P(-9, 2.4), P(7.4, 2.4), P(7.4, -2.4), P(-9, -2.4)], { straight: true, closed: false, red: true, boil: 0.2 });
    if (bare) S.fill([P(7.4, -1.8), P(7.4, 1.8), P(11.4, 0.9), P(11.4, -0.9), P(7.4, -1.8)], { straight: true, closed: false, boil: 0.1 });
  }

  // ---------- poses used more than once ----------
  const stand = (x, o = {}) => ({ f: 0, hip: [x, 64], neck: [x, 100], L: [x - 17, 56], R: [x + 17, 56], FL: [x - 8, 0], FR: [x + 8, 0], KL: -1, KR: 1, ...o });
  // under the bar, from the front: h = hip height, y = the hands' height, g = half the grip
  const under = (o) => { const x = o.x || 0, h = o.h, g = o.g || 24, st = o.st || 14, lx = o.lx || 0, t = rad(o.tilt || 0), y = o.y, th = o.th || 36;
    return { f: 0, hip: [x, h], neck: [x + lx, h + th], L: [x + (o.bx || 0) - g * Math.cos(t), y - g * Math.sin(t)], R: [x + (o.bx || 0) + g * Math.cos(t), y + g * Math.sin(t)], FL: [x - st, o.fly || 0], FR: [x + st, o.fly || 0], KL: -1, KR: 1, DL: -0.7, DR: 0.7, grip: 'fist', ...o.p }; };

  // ---------- the frames ----------
  // man(pose, who) draws the figure; its hair and shirt follow with a delay
  const F = {};
  const at = (a, b, fn) => { for (let n = a; n <= b; n++) F[n] = (S, man) => fn(S, man, n, n - a); };

  // 1–10: asleep, until the alarm clock runs off with the blanket
  at(1, 10, (S, man, n) => {
    floor(S);
    const curled = { f: 1, hip: [-22, 23], neck: [-55, 25], head: -86, L: [-26, 41], R: [-20, 40], EL: -1, ER: -1, FL: [2, 16], FR: [8, 16], AL: [0, 19], AR: [7, 20], KL: 1, KR: 1, TL: 10, TR: 0, bow: -2 };
    bed(S);
    if (n <= 4) {
      const up = [0, 5, 1, -4][n - 1], hop = n === 4 ? 9 : 0;
      if (n < 4) { const h = [[-60, 31], [-70, 34 + up * 0.4], [-82, 38]]; S.ink([[-58, 24], ...h], 7, { a: 0, b: 0.8 }); S.ink([[-58, 28], [-68, 28], [-80, 27]], 6, { a: 0, b: 0.8 }); S.ink([[-58, 30], [-66, 41 + up * 0.4], [-71, 50]], 6, { a: 0, b: 0.8 }); }
      else { for (const [x, y] of [[-88, 34], [-82, 50], [-68, 60], [-54, 60]]) S.ink([[-56, 28], mix([-56, 28], [x, y], 0.5), [x, y]], 7, { a: 0, b: 0.85, flat: 1 }); }
      const y = k => 0 + k + up; blanket(S, n < 4 ? [[-62, 15], [-65, 25], [-58, y(38)], [-44, y(45)], [-30, y(40)], [-16, y(41)], [-2, y(48)], [12, y(37)], [26, y(23)], [36, 17], [44, 8], [56, 2], [74, 0], [52, -1], [30, 3], [0, 10], [-34, 9]]
        : [[-60, 15], [-62, 24], [-52, 35], [-36, 39], [-22, 36], [-8, 40], [4, 50], [16, 41], [28, 28], [46, 24], [66, 16], [78, 11], [72, 7], [46, 12], [28, 8], [0, 12], [-34, 12]],
        n < 4 ? [[[-48, y(44)], [-38, y(30)], [-40, 16]], [[-4, y(46)], [4, y(30)], [2, 14]], [[24, 22], [30, 12], [42, 5]]] : [[[-40, 36], [-24, 26], [0, 22]], [[4, 48], [24, 30], [60, 16]], [[14, 20], [34, 17], [66, 11]]]);
      clock(S, [84, 13 + hop], n === 4 ? -16 : n === 3 ? 6 : 0, n >= 3 ? n - 1 : 0);
      if (n === 4) burst(S, [84, 4], 12, 20, 200, 340, 4, 2);
    } else if (n === 5) {              // half awake, he grabs the end of it
      man({ ...curled, hip: [-24, 23], neck: [-56, 31], head: -66, L: [-22, 45], R: [-14, 44], EL: 1, ER: 1, grip: 'fist' });
      blanket(S, [[-40, 14], [-34, 30], [-20, 45], [-4, 49], [14, 45], [34, 38], [56, 33], [84, 27], [90, 20], [64, 20], [38, 14], [14, 9], [-18, 8]], [[[-26, 40], [0, 32], [50, 28], [82, 23]], [[6, 47], [26, 34], [66, 26]], [[-26, 16], [10, 16], [52, 19]]]);
      clock(S, [99, 25], -22, 3); burst(S, [92, 3], 8, 15, 150, 230, 3, 2);
    } else if (n === 6) {              // it pulls him off the pillow
      man({ f: 1, hip: [-14, 25], neck: [16, 48], bow: -4, head: 38, stretch: 1.1, L: [58, 47], R: [60, 44], EL: 1, ER: 1, grip: 'fist', AL: [-52, 34], AR: [-62, 22], FL: [-52, 30], FR: [-62, 18], TL: -70, TR: -60, KL: 1, KR: 1, tuft: [-11, 5], hem: [-5, 2] });
      blanket(S, [[56, 50], [72, 54], [90, 58], [108, 58], [124, 62], [124, 30], [106, 34], [90, 36], [72, 40], [57, 42]], [[[58, 46], [84, 50], [120, 54]], [[64, 43], [92, 42], [120, 38]]]);
      for (const y of [64, 78]) S.ink([[-34, y - 14], [-14, y - 6], [6, y]], 1.8, { a: 0.6, b: 0.2, tone: 0.7 });
    } else if (n === 7) {              // and wins
      man({ f: 1, hip: [-20, 23], neck: [-50, 29], bow: -4, head: -80, L: [-34, 66], R: [-24, 60], EL: -1, ER: -1, grip: 'palm', AL: [18, 56], AR: [28, 44], FL: [18, 52], FR: [28, 40], TL: 40, TR: 24, KL: 1, KR: 1, tuft: [-6, 6] });
      blanket(S, [[84, 40], [94, 50], [108, 52], [124, 60], [124, 42], [108, 40], [94, 34]], [[[90, 43], [106, 46], [122, 51]]]);
      for (const y of [30, 46]) S.ink([[44, y], [60, y + 4], [76, y + 9]], 1.8, { a: 0.6, b: 0.2, tone: 0.7 });
    } else if (n === 8) {
      man({ f: 1, hip: [-34, 21], neck: [-35, 60], stretch: 1.04, head: -8, L: [6, 66], R: [9, 58], EL: -1, ER: -1, grip: 'palm', AL: [24, 22], AR: [27, 20], FL: [24, 18], FR: [28, 18], TL: 62, TR: 78, KL: 1, KR: 1, tuft: [2, 13] });
      burst(S, [-36, 84], 26, 38, 40, 160, 5, 2.4);
    } else if (n === 9) {
      man({ f: 1, hip: [-34, 20], neck: [-33, 57], head: 0, L: [-2, 40], R: [4, 36], EL: -1, ER: -1, AL: [24, 21], AR: [27, 20], FL: [24, 18], FR: [28, 18], TL: 66, TR: 76, KL: 1, KR: 1 });
    } else {
      man({ f: 1, hip: [-35, 19], neck: [-17, 48], bow: 9, head: 62, L: [-4, 16], R: [4, 17], EL: -1, ER: -1, AL: [23, 20], AR: [27, 19], FL: [24, 18], FR: [28, 18], TL: 52, TR: 64, KL: 1, KR: 1, tuft: [5, -4] });
    }
  });

  // 11–22: out of the door, into it
  at(11, 22, (S, man, n) => {
    floor(S);
    const wind = [-7, -1];
    // the lean into the wind; ph = where the step is
    const trudge = (x, ph, lean = 1, o = {}) => {
      const K = [ { FL: [22, 0], FR: [-26, 5], TL: 14, TR: -38, h: 54 }, { FL: [15, 0], FR: [-18, 13], TL: 0, TR: -52, h: 51 }, { FL: [2, 0], FR: [6, 15], TL: 0, TR: -20, h: 56 }, { FL: [-12, 1], FR: [24, 7], TL: -14, TR: 16, h: 56 },
        { FL: [-26, 5], FR: [22, 0], TL: -38, TR: 14, h: 54 }, { FL: [-18, 13], FR: [15, 0], TL: -52, TR: 0, h: 51 }, { FL: [6, 15], FR: [2, 0], TL: -20, TR: 0, h: 56 }, { FL: [24, 7], FR: [-12, 1], TL: 16, TR: -14, h: 56 } ];
      const k = K[ph % 8], sw = [-1, -0.7, 0, 0.7, 1, 0.7, 0, -0.7][ph % 8];
      return { f: 1, hip: [x - 4 * lean, k.h], neck: [x + 21 * lean, k.h + 30 - 3 * (lean - 1)], bow: 5, head: 30 * lean, FL: add([x, 0], k.FL), FR: add([x, 0], k.FR), TL: k.TL, TR: k.TR, KL: 1, KR: 1, L: [x + 6 + sw * 15, 46 + Math.abs(sw) * 5], EL: -1, R: [x + 38 * lean, 92], ER: -1, GR: 'palm', wind, ...o };
    };
    if (n === 11) { door(S, -58, 1); const p = { f: 1, hip: [-60, 63], neck: [-57, 99], L: [-72, 58], EL: -1, R: [-36, 84], ER: -1, GR: 'fist', FL: [-78, 5], TL: -36, FR: [-42, 0], TR: 14, KL: 1, KR: 1 }; umbrella(S, [-34, 84], -6, 0); man(p); rain(S, n, 12); }
    if (n === 12) { door(S, -62, 0.45); const p = { f: 1, hip: [-34, 61], neck: [-36, 97], L: [-52, 62], EL: -1, R: [-8, 90], ER: -1, GR: 'fist', FL: [-22, 0], FR: [-52, 4], TR: -36, KL: 1, KR: 1, head: 8, wind: [-4, 0] }; umbrella(S, [-6, 90], -24, 0); man(p); rain(S, n, 20); }
    if (n === 13) { door(S, -70, 0); const p = { f: 1, hip: [-28, 56], neck: [-48, 88], bow: -4, head: -14, L: [-6, 92], EL: -1, R: [-10, 97], ER: -1, grip: 'fist', FL: [-2, 0], TL: 24, FR: [-12, 0], TR: 26, KL: 1, KR: 1, wind: [-9, 2] }; umbrella(S, [-8, 97], -34, 1); man(p); burst(S, [2, 2], 5, 14, 5, 60, 3); rain(S, n, 24, 20); }
    if (n === 14) { door(S, -86, 0); umbrella(S, [-66, 132], -78, 1); man({ f: 1, hf: -1, hip: [-22, 57], neck: [-36, 91], head: -16, L: [-62, 118], EL: 1, R: [-44, 124], ER: 1, grip: 'palm', FL: [-34, 0], FR: [2, 0], TR: 18, KL: 1, KR: 1, wind: [-8, 1] }); rain(S, n, 24, 18); }
    if (n === 15) { door(S, -104, 0); umbrella(S, [-104, 168], -120, 1); man({ f: 1, hf: -1, hip: [-18, 60], neck: [-22, 96], head: -6, L: [-34, 58], EL: -1, R: [2, 66], ER: -1, FL: [-26, 0], FR: [-6, 0], KL: 1, KR: 1, wind: [-7, 0] }); rain(S, n, 24, 18); }
    if (n >= 16) {
      const step = { 16: [-20, 0, 0.8], 17: [-17, 1, 1], 18: [-10, 2, 1.1], 19: [-3, 3, 1.1], 20: [-12, 4, 0.55], 21: [-6, 5, 1.05], 22: [4, 6, 1.2] }[n];
      const o = n === 20 ? { neck: [-9, 88], bow: 0, head: 6, wind: [-14, 4], hem: [-7, 5], R: [22, 106], TR: 26, FR: [12, 0], FL: [-32, 0], TL: 0 } : { hem: [-5, 1] };
      man(trudge(...step, o)); marks(S, step[0] * 3 + n * 7);
      if (n === 20) { burst(S, [18, 2], 4, 15, 5, 50, 3); for (const y of [70, 88, 108]) S.ink([[92, y], [60, y - 3], [34, y - 1]], 1.9, { a: 0.4, b: 0.5 }); }
      rain(S, n, 25, n === 20 ? 10 : 18);
    }
  });

  // 23–36: the bar
  const HUB = [-16, 26], R0 = 26, OFF = -22;
  at(23, 36, (S, man, n) => {
    floor(S);
    const W = () => wheel(S, HUB, R0);
    const hands = { L: [5, 27], R: [8, 28], EL: -1, ER: -1, grip: 'fist' };
    const P = {
      23: { f: 1, hip: [-82, 62], neck: [-78, 98], head: 4, L: [-94, 56], R: [-60, 60], EL: -1, ER: -1, FL: [-62, 0], TL: 16, FR: [-102, 5], TR: -38, KL: 1, KR: 1 },
      24: { f: 1, hip: [-40, 64], neck: [-34, 99], bow: 3, head: 34, L: [-46, 66], EL: [-62, 80], R: [-26, 64], ER: [-20, 82], GL: 'none', GR: 'none', FL: [-46, 0], FR: [-32, 0], KL: 1, KR: 1 },
      25: { f: 1, hip: [-34, 48], neck: [-8, 72], bow: 5, head: 30, FL: [-22, 0], FR: [-10, 0], KL: 1, KR: 1, ...hands },
      26: { f: 1, hip: [-38, 46], neck: [-20, 77], bow: 1, head: -6, FL: [-22, 0], FR: [-10, 0], KL: 1, KR: 1, ...hands },
      27: { f: 1, hip: [-40, 47], neck: [-22, 78], bow: 0, head: -20, FL: [-22, 0], FR: [-10, 0], KL: 1, KR: 1, ...hands, shake: 1 },
      28: { f: 1, hip: [-32, 50], neck: [-6, 75], bow: 7, head: 44, FL: [-22, 0], FR: [-10, 0], KL: 1, KR: 1, ...hands },
      29: { f: 1, hip: [-38, 63], neck: [-33, 99], bow: 1, head: 14, L: [-10, 86], R: [-8, 90], EL: -1, ER: -1, FL: [-48, 0], FR: [-24, 0], KL: 1, KR: 1 },
      30: { f: 1, hip: [-28, 32], neck: [-6, 60], bow: 5, head: 8, FL: [-14, 0], FR: [-4, 0], KL: 1, KR: 1, ...hands },
      31: { f: 1, hip: [-30, 27], neck: [-9, 55], bow: 7, head: 18, FL: [-14, 0], FR: [-4, 0], KL: 1, KR: 1, ...hands },
      32: { f: 1, hip: [-30, 62], neck: [-14, 80], stretch: 1.12, bow: -4, head: -34, FL: [-20, 3], TL: -34, FR: [-10, 3], TR: -34, KL: 1, KR: 1, ...hands, shake: 1.6 },
      33: { f: 1, hip: [-24, 88], neck: [5, 82], stretch: 1.08, bow: 6, head: 60, AL: [-74, 100], AR: [-66, 78], FL: [-74, 96], FR: [-66, 74], TL: -100, TR: -80, KL: 1, KR: 1, ...hands },
      34: { f: 1, hip: [12, 114], neck: [6, 79], stretch: 1.06, bow: 3, head: -6, AL: [-22, 158], AR: [40, 164], FL: [-22, 154], FR: [36, 160], TL: -150, TR: 160, KL: 1, KR: 1, ...hands, EL: 1, ER: 1, tuft: [0, -9] },
      35: { f: 1, hip: [70, 76], neck: [44, 55], stretch: 1.05, bow: -8, head: -26, AL: [112, 108], AR: [120, 78], FL: [112, 104], FR: [118, 72], TL: 120, TR: 100, KL: 1, KR: 1, L: [10, 32], R: [14, 34], EL: 1, ER: 1, GL: 'palm', GR: 'palm', tuft: [-4, 12] },
      36: { f: 1, hip: [68, 8], neck: [33, 9], bow: 0, head: -84, AL: [76, 68], AR: [98, 60], FL: [76, 64], FR: [98, 56], TL: 50, TR: 30, KL: 1, KR: 1, L: [36, 50], R: [58, 12], EL: 1, ER: [44, 14], GL: 'palm', GR: 'none', tuft: [-7, 9] },
    }[n];
    if (n < 36) Object.assign(P, shift(P, OFF)); // everything in this scene is placed round the hub
    if (P.shake) { const j = (n % 2 ? 1 : -1) * P.shake; P.neck = add(P.neck, [j, 0]); }
    W(); man(P);
    if (n === 27) { burst(S, [-44, 96], 20, 30, 60, 150, 4, 2); }
    if (n === 32) { burst(S, [-44, 104], 20, 34, 50, 170, 6, 2.4); }
    if (n === 29) puff(S, [-20, 92], 4, 0.3);
    if (n === 33) for (const [x, y] of [[-68, 14], [-56, 22], [-78, 26]]) S.ink([[x, y - 8], [x - 1, y + 8]], 2, { a: 0.2, b: 0.6, tone: 0.8 });
    if (n === 35) for (const [r, k] of [[70, 0], [84, 1]]) { const o = []; for (let i = 0; i < 6; i++) { const a = rad(lerp(100, 62, i / 5) - k * 6); o.push(add(HUB, [Math.cos(a) * r * 1.05, 34 + Math.sin(a) * r * 1.1])); } S.ink(o, 1.8, { a: 0.6, b: 0.3, tone: 0.7 }); }
    if (n === 36) { burst(S, [96, 2], 14, 26, 10, 38, 2, 3); puff(S, [106, 6], 7); puff(S, [94, 4], 5); puff(S, [18, 3], 4); for (const x of [40, 56, 74, 90]) S.ink([[x, -5], [x + (x - 62) * 0.3, -14]], 2.4, { a: 0, b: 0.6 }); }
  });

  // 37–50: two very small plates
  at(37, 50, (S, man, n) => {
    floor(S);
    if (n <= 38) {
      wheel(S, HUB, R0);
      // winded: a hand on the stomach. Then the head tips back, to look at the thing upside down
      const lie = { f: 1, hip: [64, 7], neck: [30, 9], head: -88, AL: [123, 7], AR: [112, 9], FL: [123, 4], FR: [112, 5], TL: 60, TR: 84, KL: 1, KR: [90, 28], L: [56, 17], EL: [42, 27], R: [50, 8], ER: [40, 8], GR: 'none', H: 1 };
      if (n === 37) man(lie); else man({ ...lie, neck: [31, 15], bow: -2, head: -120, L: [58, 18], EL: [46, 31], tuft: [-9, 3] });
      return;
    }
    const tiny = [7], half = 52, B = o => bar(S, { half, w: 3, thick: 4.4, from: 0.93, plates: tiny, ...o });
    const coin = (c, r = 7) => { S.bare(oval(c, r, r, 0, 9), { halo: 1.2 }); S.fill(oval(c, r, r, 0, 9)); S.bare(oval(c, r * 0.26, r * 0.26, 0, 7)); };
    if (n === 39 || n === 40) {
      const x = n === 39 ? -78 : -42; bar(S, { half, y: 6, w: 3, plates: [] });
      const p = { f: 1, hip: [x, 63], neck: [x + 2, 99], head: 6, L: [x - 22, 84], EL: 1, R: [x + 32, 82], ER: -1, KL: 1, KR: 1, FL: n === 39 ? [x + 20, 0] : [x - 20, 4], TL: n === 39 ? 14 : -34, FR: n === 39 ? [x - 20, 4] : [x + 20, 0], TR: n === 39 ? -34 : 14 };
      coin(add(p.R, [7, 9])); man(p); coin(add(p.L, [-6, 9]));
    }
    if (n === 41) man(under({ h: 24, y: 9, g: 48, st: 21, th: 24, p: { nod: 0.2, mid: s => B({ y: 7 }) } }));
    if (n === 42) man(under({ h: 28, y: 8, g: 17, st: 16, th: 28, p: { nod: 0.5, mid: s => B({ y: 7 }) } }));
    if (n === 43) { man(under({ h: 78, y: 170, g: 18, st: 6, th: 40, fly: 14, p: { TL: -40, TR: -40, stretch: 1.12, nod: -0.4, tuft: [0, -9], mid: s => B({ y: 170, bend: 5 }) } })); for (const x of [-9, 9]) S.ink([[x, 3], [x, 13]], 2, { tone: 0.8 }); S.ink([[-40, 120], [-40, 150]], 2, { a: 0.6, b: 0.2, tone: 0.7 }); S.ink([[40, 120], [40, 150]], 2, { a: 0.6, b: 0.2, tone: 0.7 }); }
    if (n === 44) man(under({ h: 54, y: 134, g: 18, st: 14, p: { tuft: [0, 7], mid: s => B({ y: 134, bend: -5 }) } }));
    if (n === 45) man(under({ h: 63, y: 146, g: 18, st: 10, p: { nod: -1, head: -4, mid: s => B({ y: 146 }) } }));
    if (n === 46) man(under({ h: 63, y: 146, g: 18, st: 10, p: { hf: 1, head: -26, mid: s => B({ y: 146, tilt: -3 }) } }));
    if (n === 47) man(under({ h: 63, y: 66, g: 18, st: 10, p: { nod: 0.9, L: [-18, 60], R: [18, 60], mid: s => B({ y: 60 }) } }));
    if (n === 48) { bar(S, { half, y: 7, w: 3, thick: 4.4, from: 0.93, plates: tiny }); man(stand(6, { hf: 1, head: 6, R: [36, 116], ER: -1, GR: 'open', L: [-12, 72], EL: [-24, 82], GL: 'none' })); coin([42, 128], 8); }
    if (n === 49) { man({ f: 1, hip: [6, 56], neck: [30, 78], bow: 4, head: 36, R: [54, 40], ER: -1, L: [-22, 88], EL: 1, FL: [8, 0], AR: [-44, 60], FR: [-44, 56], TR: -70, KL: 1, KR: 1 }); bar(S, { half, y: 7, w: 3, thick: 4.4, from: 0.93, plates: tiny }); coin([57, 24], 8); S.ink([[57, 36], [57, 31]], 2); }
    if (n === 50) { bar(S, { half, y: 7, w: 3, thick: 4.4, from: 0.93, plates: { l: tiny, r: [7, 8] } }); man(stand(-4, { neck: [-4, 101], head: -7, L: [-16, 68], EL: [-32, 82], R: [8, 68], ER: [24, 82], GL: 'none', GR: 'none', FL: [-17, 0], FR: [9, 0], nod: -0.5, hf: 0 })); }
  });

  // 51–64: running, rowing, and the bar again, heavier each time
  const run = (x, ph, y = 0) => {
    const K = [
      { FL: [20, 2], TL: 18, AR: [-34, 34], TR: -70, h: 60, l: [-24, 72], r: [24, 84] },         // lands
      { FL: [0, 0], TL: 0, AR: [-14, 30], TR: -40, h: 57, l: [-16, 66], r: [16, 76] },            // passes
      { FL: [-24, 6], TL: -48, AR: [26, 34], TR: 10, h: 64, l: [18, 82], r: [-18, 68] },          // drives
      { AL: [-42, 30], TL: -74, AR: [36, 24], TR: 26, h: 70, l: [28, 88], r: [-26, 74] } ];       // flies
    const k = K[ph % 4], swap = ph % 8 >= 4, m = { f: 1, hip: [x, k.h + y], neck: [x + 11, k.h + 35 + y], bow: 1, head: 6, KL: 1, KR: 1, EL: -1, ER: -1, grip: 'fist', b: 0.35 };
    const set = (a, b) => { if (k.FL) m['F' + a] = add(k.FL, [x, y]); if (k.AL) { m['A' + a] = add(k.AL, [x, y]); m['F' + a] = [x, y]; } m['T' + a] = k.TL; m['A' + b] = add(k.AR, [x, y]); m['F' + b] = [x, y]; m['T' + b] = k.TR; m[a] = add(k.l, [x, y]); m[b] = add(k.r, [x, y]); };
    swap ? set('R', 'L') : set('L', 'R'); return m;
  };
  const row = (hx, lean, hand, o = {}) => ({ f: 1, hip: [hx, 23], neck: [hx + 36 * Math.sin(rad(lean)), 23 + 36 * Math.cos(rad(lean))], head: lean * 0.4 + 6, L: hand, R: add(hand, [2, 1]), EL: -1, ER: -1, grip: 'fist', FL: [46, 10], FR: [47, 10], AL: [44, 14], AR: [45, 15], TL: 62, TR: 62, KL: 1, KR: 1, b: 0.4, ...o });
  at(51, 64, (S, man, n) => {
    if (n <= 55) {
      floor(S); marks(S, (n - 51) * 46, 6);
      const p = run([-6, -2, 0, 2, 4][n - 51], [0, 1, 3, 4, 7][n - 51]); man(p);
      for (const [x, y, l] of [[-60, 84, 26], [-68, 60, 34], [-62, 38, 22]]) S.ink([[x - l - (n % 2) * 8, y], [x, y]], 2, { a: 0.6, b: 0.2, tone: 0.65 });
    } else if (n <= 58) {
      floor(S);
      const P = { 56: row(6, 28, [58, 46]), 57: row(-13, 2, [31, 48], { bow: -2 }), 58: row(-17, -26, [-14, 47], { bow: -3, EL: [-46, 44], ER: [-40, 46], hem: [-3, 0] }) }[n];
      rower(S, P.hip[0], add(P.L, [4, 1])); man(P); S.ink([add(P.L, [3, 9]), add(P.L, [4, -7])], 3.4, { a: 0.02, b: 0.02 });
      if (n === 57) for (const y of [70, 54]) S.ink([[30, y + 10], [2, y + 12]], 2, { a: 0.5, b: 0.3, tone: 0.65 });
    } else {
      floor(S); const b = { 59: 0.45, 60: 0.45, 61: 0.6, 62: 0.6, 63: 0.7, 64: 0.7 }[n];
      const M = [10, 10], L = [15, 15, 10], X = [21, 21, 21];
      if (n === 59) man(under({ h: 58, y: 94, g: 22, p: { b, EL: [-20, 76], ER: [20, 76], mid: s => bar(S, { y: 94, half: 74, plates: M, bend: 3, from: 0.76 }) } }));
      if (n === 60) man(under({ h: 64, y: 150, g: 23, p: { b, nod: -0.4, mid: s => bar(S, { y: 150, half: 74, plates: M, bend: 3, from: 0.76 }) } }));
      if (n === 61) man(under({ h: 50, y: 82, g: 23, p: { b, EL: [-22, 66], ER: [22, 66], mid: s => bar(S, { y: 84, half: 80, plates: L, bend: 6, from: 0.72 }) } }));
      if (n === 62) man(under({ h: 64, y: 149, g: 24, p: { b, nod: -0.4, mid: s => bar(S, { y: 149, half: 80, plates: L, bend: 6, from: 0.72 }) } }));
      if (n === 63) { man(under({ h: 50, y: 106, g: 25, lx: -5, tilt: -8, st: 18, p: { b, head: -14, nod: 0.3, EL: [-34, 84], ER: [28, 74], mid: s => bar(S, { y: 106, half: 88, plates: X, bend: 9, tilt: -8, from: 0.68 }) } })); burst(S, [-5, 96], 34, 44, 50, 130, 4, 2.2); }
      if (n === 64) { man({ f: 0, b, hip: [-2, 44], neck: [-2, 70], nod: 1, head: 8, bow: 6, L: [-26, 40], EL: [-30, 60], R: [22, 40], ER: [27, 60], grip: 'open', FL: [-19, 0], FR: [15, 0], KL: -1, KR: 1, tuft: [0, -6] }); bar(S, { y: 22, half: 88, plates: X, bend: -3, tilt: 2, from: 0.68 }); puff(S, [-86, 4], 7); puff(S, [88, 4], 8); for (const x of [-96, 97]) burst(S, [x * 0.8, 2], 26, 38, x < 0 ? 150 : 10, x < 0 ? 172 : 30, 2, 2.6); }
    }
  });

  // 65–76: a bad patch, and somebody sits down
  at(65, 76, (S, man, n) => {
    floor(S);
    const b = 0.7, X = -40, Y = 24;
    const sit = (o = {}) => ({ f: 0, b, hip: [X, 33], neck: [X, 62], nod: 1, head: 4, bow: 0, KL: [X - 13, 31], KR: [X + 13, 31], FL: [X - 14, 0], FR: [X + 13, 0], L: [X - 5, 16], EL: [X - 15, 36], R: [X + 5, 15], ER: [X + 14, 36], DL: -0.4, DR: 0.4, order: ['legL', 'legR', 'torso', 'armL', 'armR', 'handL', 'handR', 'head'], ...o });
    const oldSit = (o = {}) => ({ f: 0, old: true, hip: [Y, 34], neck: [Y, 70], head: 0, KL: [Y - 13, 32], KR: [Y + 13, 32], FL: [Y - 13, 0], FR: [Y + 14, 0], L: [Y - 13, 36], EL: [Y - 22, 52], R: [Y + 13, 36], ER: [Y + 22, 52], DL: -0.4, DR: 0.4, ...o });
    const oldWalk = (x, ph) => ({ f: -1, old: true, hip: [x, 60], neck: [x - 7, 95], bow: 5, head: -10, L: [x + 12, 62], EL: -1, R: [x + 14, 60], ER: [x + 16, 78], GL: 'none', FL: [x + (ph ? -14 : 10), 0], FR: [x + (ph ? 12 : -13), 0], TL: ph ? 6 : -20, TR: ph ? -20 : 6, KL: -1, KR: -1 });
    if (n === 65) { bench(S); man({ ...stand(X, { b, nod: 1, head: 6, bow: 5, neck: [X + 2, 97], L: [X - 15, 52], R: [X + 17, 52] }) }); }
    if (n === 66) { bench(S, 7); man(sit({ hip: [X, 27], neck: [X + 1, 56], tuft: [0, 9], L: [X - 24, 30], EL: [X - 24, 44], R: [X + 24, 30], ER: [X + 25, 44], order: null })); }
    if (n === 67) { bench(S, 3); man(sit({ neck: [X, 58] })); }
    if (n === 68) { bench(S, 3); man(sit({ neck: [X, 55], head: 7, L: [X - 5, 14], R: [X + 5, 13] })); }
    if (n === 69) { bench(S, 3); man(sit({ neck: [X, 55.6], head: 8, L: [X - 5, 14], R: [X + 5, 13] })); }
    if (n === 70) { bench(S, 3); man(sit({ neck: [X, 56], head: 8 })); man(oldWalk(98, 0), 'old'); }
    if (n === 71) { bench(S, 3); man(sit({ neck: [X, 55.6], head: 8 })); man(oldWalk(66, 1), 'old'); }
    if (n === 72) { bench(S, 3); man(sit({ neck: [X, 56], head: 7 })); man({ f: -0.3, old: true, hip: [Y + 4, 46], neck: [Y - 4, 78], bow: 4, head: -6, L: [Y - 14, 36], EL: [Y - 24, 56], R: [Y + 18, 32], ER: [Y + 26, 54], KL: [Y - 13, 34], KR: [Y + 14, 34], FL: [Y - 13, 0], FR: [Y + 14, 0], DL: -0.4, DR: 0.4 }, 'old'); }
    if (n === 73) { bench(S, 8); man(sit({ hip: [X, 38], neck: [X - 2, 71], nod: 0.3, head: -8, tuft: [0, 11], L: [X - 22, 44], R: [X + 20, 44], EL: [X - 26, 58], ER: [X + 25, 58], KL: [X - 13, 33], KR: [X + 13, 33], FL: [X - 14, 3], FR: [X + 13, 3], order: null })); man(oldSit({ hip: [Y, 29], neck: [Y, 64] }), 'old'); }
    if (n === 74) { bench(S, 5); man(oldSit({ hip: [Y, 32], neck: [Y - 3, 68], hf: -1, head: -8, L: [X + 11, 60], EL: [Y - 22, 48], GL: 'open', order: ['legL', 'legR', 'torso', 'head', 'armR', 'handR'] }), 'old'); man(sit({ hip: [X, 32], neck: [X, 63], nod: 0.6, hf: 1, head: 14 })); man(oldSit({ hip: [Y, 32], neck: [Y - 3, 68], L: [X + 10, 62], EL: [Y - 25, 50], order: ['armL', 'handL'] }), 'mute'); }
    if (n === 75) { bench(S, 1); man({ f: 0.2, old: true, hip: [Y + 2, 52], neck: [Y + 4, 87], hf: -1, head: -10, L: [X + 24, 58], EL: [Y - 20, 58], R: [Y + 16, 44], ER: [Y + 24, 62], GL: 'fist', KL: -1, KR: 1, FL: [Y - 11, 0], FR: [Y + 14, 0] }, 'old'); man({ f: 0, b, hip: [X + 2, 49], neck: [X + 7, 82], hf: 1, head: -2, L: [X - 14, 40], EL: [X - 22, 58], R: [X + 24, 58], ER: [X + 26, 74], GR: 'fist', KL: -1, KR: 1, FL: [X - 12, 0], FR: [X + 12, 0] }); }
    if (n === 76) { bench(S); man(stand(Y - 8, { old: true, hf: -1, head: -8, neck: [Y - 9, 97], hip: [Y - 8, 62], L: [X + 8, 92], EL: [Y - 30, 88], GL: 'none', R: [Y + 11, 56] }), 'old'); man(stand(X + 4, { b, hf: 1, head: 0, L: [X - 14, 56], R: [X + 21, 57] })); for (const [x, y] of [[-10.6, 87.5], [-7, 85.5], [-3.6, 86.5]]) S.ink([[X + x - 0.6, 97], [X + x - 0.8, 92], [X + x, y]], 3.4, { a: 0, b: 0.2, tone: 0.62, halo: 1 }); }
  });

  // 77–95: the big one
  const BIG = [24, 24, 24, 24, 17], G = 25;
  const big = (S, o) => bar(S, { half: 104, from: 0.64, thick: 6.6, plates: BIG, w: 3.8, ...o });
  at(77, 95, (S, man, n) => {
    floor(S);
    const U = (o, B, extra) => man(under({ g: G, ...o, p: { b: 1, ...extra, mid: () => big(S, B) } }));
    if (n === 77) { man(stand(0, { b: 1, nod: 0.9, L: [-20, 57], R: [20, 57], FL: [-11, 0], FR: [11, 0] })); big(S, { y: 25 }); }
    if (n === 78) { for (const [x, y, r] of [[-22, 104, 8], [23, 107, 9], [-9, 128, 6], [12, 132, 5]]) puff(S, [x, y], r, 0.28); man(stand(0, { b: 1, L: [-2.5, 88], EL: [-23, 78], R: [2.5, 88], ER: [23, 78], grip: 'fist', FL: [-13, 0], FR: [13, 0], nod: 0.25 })); big(S, { y: 25 }); }
    if (n === 79) U({ h: 40, y: 26, st: 17, th: 30 }, { y: 25 }, { nod: 0.9 });
    if (n === 80) U({ h: 31, y: 26, st: 18, th: 32 }, { y: 25 }, { nod: -0.2 });
    if (n === 81) U({ h: 38, y: 33, st: 18, th: 32, lx: 1 }, { y: 33, bend: 10 }, { nod: 0, head: 4 });
    if (n === 82) { U({ h: 43, y: 40, st: 18, th: 33, lx: -1 }, { y: 40, bend: 12 }, { nod: -0.4, head: -4 }); }
    if (n === 83) U({ h: 53, y: 55, st: 17, th: 34 }, { y: 55, bend: 13 }, { nod: -0.4 });
    if (n === 84) U({ h: 69, y: 88, st: 15, th: 38, fly: 4 }, { y: 88, bend: 17 }, { EL: [-40, 104], ER: [40, 104], nod: -0.5, TL: -30, TR: -30, tuft: [0, -8] });
    if (n === 85) U({ h: 30, y: 63, st: 23, th: 33 }, { y: 63, bend: 20 }, { EL: [-22, 47], ER: [22, 47], tuft: [0, 10] });
    if (n === 86) { U({ h: 25, y: 56, st: 23, th: 31 }, { y: 56, bend: 14 }, { EL: [-23, 40], ER: [23, 40], nod: 0.5 }); burst(S, [0, 76], 26, 36, 45, 135, 4, 2.2); }
    if (n === 87) U({ h: 43, y: 76, st: 22, th: 33, lx: 3, tilt: 3 }, { y: 76, bend: 14, tilt: 3 }, { EL: [-22, 60], ER: [24, 60], head: 6 });
    if (n === 88) U({ h: 62, y: 97, st: 19, th: 35 }, { y: 97, bend: 12 }, { EL: [-23, 79], ER: [23, 79], nod: -0.2 });
    if (n === 89) U({ h: 53, y: 87, st: 19, th: 35 }, { y: 87, bend: 9 }, { EL: [-23, 69], ER: [23, 69], nod: 0.2 });
    if (n === 90) U({ h: 63, y: 119, st: 18, th: 36, lx: -2, tilt: 4 }, { y: 119, bend: 17, tilt: 4 }, { EL: [-36, 97], ER: [33, 101], head: -5, nod: -0.3 });
    if (n === 91) { U({ h: 57, y: 112, st: 19, th: 34, lx: 7, bx: 3, tilt: -9 }, { x: 3, y: 112, bend: 15, tilt: -9 }, { EL: [-29, 94], ER: [38, 78], head: 12, nod: 0.4 }); burst(S, [4, 104], 36, 48, 55, 125, 4, 2.2); }
    if (n === 92) { U({ h: 50, y: 103, st: 21, th: 33, lx: -9, bx: -4, tilt: 10 }, { x: -4, y: 103, bend: 15, tilt: 10 }, { EL: [-41, 70], ER: [24, 88], head: -16, nod: 0.5, FL: [-27, 0], KL: -1 }); burst(S, [-8, 92], 36, 50, 50, 130, 5, 2.4); }
    if (n === 93) U({ h: 60, y: 128, st: 20, th: 36, lx: 2, tilt: -3 }, { y: 128, bend: 18, tilt: -3 }, { EL: [-35, 106], ER: [37, 104], head: 4 });
    if (n === 94) U({ h: 65, y: 152, st: 19, th: 37, stretch: 1.03 }, { y: 152, bend: 16 }, { nod: -0.7, tuft: [0, -5] });
    if (n === 95) U({ h: 64, y: 150, st: 19, th: 37 }, { y: 150, bend: 20 }, { nod: -1 });
  });

  // 96–100: down it comes, and one last stroke. Somebody has been watching
  const cheer = (man, n) => man(stand(85, { old: true, hf: -1, head: -8, hip: [85, 62], neck: [84, 97], L: [n % 2 ? 64 : 60, n % 2 ? 141 : 134], R: [n % 2 ? 108 : 111, n % 2 ? 136 : 142], EL: [61, 112], ER: [108, 112], grip: 'palm' }), 'old');
  at(96, 100, (S, man, n) => {
    if (n === 96) {
      S.stage({ y: 17, r: -3.2, x: -3 }); S.boil = 1.1; floor(S);
      man(under({ h: 60, y: 130, g: 40, st: 19, p: { b: 1, grip: 'palm', EL: [-42, 106], ER: [42, 106], nod: 0, tuft: [0, 12] } }));
      big(S, { y: 26, bend: -9 }); for (const s of [-1, 1]) { puff(S, [94 * s, 4], 11); puff(S, [74 * s, 2], 7); puff(S, [111 * s, 12], 6, 0.25); burst(S, [88 * s, 4], 32, 48, s < 0 ? 100 : 20, s < 0 ? 160 : 80, 4, 3); }
      for (const x of [-60, -24, 10, 46]) S.ink([[x, -5], [x * 1.25, -19]], 2.6, { a: 0, b: 0.6 });
    }
    if (n === 97) { floor(S); cheer(man, n); big(S, { y: 25, tone: 0.55 }); S.stage({ s: 1.28, y: -26 }); man(stand(-4, { b: 1, hip: [-4, 62], neck: [-2, 98], L: [-27, 66], R: [22, 62], ER: [23, 80], GR: 'fist', FL: [-13, 4], FR: [7, -5], AL: [-13, 12], TL: 0, nod: 0.1, mid: () => marker(S, [24, 60], 70) })); }
    if (n === 98) { S.stage({ s: 0.94, y: 22 }); floor(S, -140, 150, 1.6); cheer(man, n); big(S, { y: 25, tone: 0.34 }); S.stage({ s: 1.9, y: -98, x: -6 }); man(stand(0, { b: 1, hip: [0, 62], neck: [-1, 98], L: [-24, 60], R: [17, 82], ER: [24, 72], GR: 'fist', FL: [-9, 0], FR: [12, 0], mid: () => marker(S, [19, 87], 64, 1) })); }
    if (n === 99) { S.stage({ s: 2.7, y: -196, x: -4 }); man({ ...stand(0, { b: 1, hip: [4, 62], neck: [0, 97], head: -10, nod: 0.35, R: [-28, 60], ER: [12, 66], GR: 'fist', L: [-24, 62], EL: [-24, 76], GL: 'none' }), order: ['legL', 'legR', 'torso', 'head', 'armL', 'armR', 'mid', 'handR'], mid: () => marker(S, [-32, 56], 205, 1) }); }
    if (n === 100) {
      S.stage({ s: 2.7, y: -196, x: -24 }); man({ ...stand(0, { b: 1, hip: [-6, 62], neck: [2, 97], head: 14, nod: -0.4, R: [51, 129], ER: [31, 112], GR: 'fist', L: [-28, 68], EL: [-24, 82], hem: [-4, 2], tuft: [-6, 0] }), order: ['legL', 'legR', 'torso', 'head', 'armL', 'handL', 'armR', 'mid', 'handR'], mid: () => marker(S, [55, 133], 48, 1) });
    }
  });

  // ---------- pencil: the day in the corner ----------
  const DIGIT = {
    0: [[[5, 14], [1, 9], [2, 2], [6, 0], [9, 5], [8, 12], [4.6, 14.2]]], 1: [[[2, 11], [5, 14], [4.4, 7], [4, 0]]],
    2: [[[1, 11], [4, 14], [8, 12], [7, 7], [1, 0.4], [5, 0.8], [9, 0]]], 3: [[[1.4, 13], [5, 14], [8, 11.4], [4, 7.6], [8, 5], [7, 1], [3, 0], [0.6, 2]]],
    4: [[[6, 14], [3, 9], [0.6, 5], [5, 4.6], [9.4, 5]], [[7, 9], [6.6, 4], [6.2, -0.6]]], 5: [[[8.4, 14], [2.6, 13.8], [2, 8], [6, 8.6], [8.4, 5], [6, 0.6], [1, 1]]],
    6: [[[7, 14], [3, 9], [1, 4], [3.6, 0], [7.6, 2], [7, 6], [2, 5.6]]], 7: [[[1, 13.6], [5, 13.4], [8.8, 14], [6, 7], [3.6, 0]]],
    8: [[[7.4, 12], [4, 14], [1.6, 11], [6, 7], [8, 3], [4.6, 0], [1.4, 3], [5, 7.4], [7.6, 11.6]]], 9: [[[8, 11], [4, 14], [1.4, 10], [4.6, 7.4], [8, 10.6], [7, 5], [5, 0]]]
  };
  const NUM = [322, 32];               // the right-hand end of the number, and its foot
  function number(S, n, jump) {
    const t = String(n), k = 1.18, w = 11.6 * k; let x = NUM[0] - t.length * w, y = NUM[1] - (jump || 0); S.stage({}); S.px = 0; S.py = 0; S.s = 1; S.r = 0;
    for (const c of t) { for (const s of DIGIT[c]) { const p = S.line(s.map(q => [x + q[0] * k + q[1] * 0.12, -(y - q[1] * k)]), { boil: 0.45 }); let L = 0; for (let i = 1; i < p.length; i++) L += len(sub(p[i], p[i - 1])); S.ops.push({ k: 'pencil', path: p, w: 1.9, len: L }); } x += w; }
    return [NUM[0] - t.length * w, y];
  }

  // hair and shirt: run the film once and let them trail behind the head
  const lag = {};
  let ready = false;
  function settle() {
    let last = {}, off = {};
    const cuts = new Set([6, 11, 23, 39, 51, 56, 59, 65, 77, 97, 98, 99, 100]);
    for (let n = 1; n <= 100; n++) {
      if (cuts.has(n)) { last = {}; off = {}; }
      const S = new Sheet(n); lag[n] = {};
      F[n](S, (p, who = 'me') => {
        const u = unit(sub(p.neck, p.hip)), h = add(add(p.neck, mul(u, 2)), turn([0, 11], -(p.head || 0))), v = last[who] ? sub(h, last[who]) : [0, 0], o = off[who] || [0, 0];
        const up = turn([0, 1], -(p.head || 0)), w = p.wind || [0, 0];
        const want = add(mul(v, -0.42), add(w, [0, -5 * (1 - up[1])])), q = add(mul(o, 0.28), mul(want, 0.8)), l = len(q); off[who] = l > 15 ? mul(q, 15 / l) : q; last[who] = h;
        lag[n][who] = off[who]; return {};
      });
    }
    ready = true;
  }

  const cache = new Map();
  function sheet(n) {                  // the strokes of one page
    if (!ready) settle();
    if (cache.has(n)) return cache.get(n);
    const S = new Sheet(n);
    S.corner = number(S, n, n === 96 ? 8 : 0); S.pencil = S.ops.length; S.stage({});
    F[n](S, (p, who = 'me') => { const o = lag[n][who] || [0, 0]; return figure(S, { ...p, tuft: p.tuft || o, hem: p.hem || mul(o, 0.4) }); });
    cache.set(n, pack(S)); return S;
  }
  // the last stroke, right across page 100. It's kept apart, so it can be drawn while you watch
  function stroke() {
    const S = new Sheet(900); S.px = 0; S.py = 0; S.s = 1;
    S.ink([[26, -306], [112, -214], [212, -112], [304, -28], [362, 20]], 40, { a: 0.03, b: 0.01, red: true, boil: 0.8, dry: 0.42 });
    const m = S.ops.length; number(S, 100); for (let i = m; i < S.ops.length; i++) S.ops[i].c = 'rgba(60,8,14,.6)'; // the pencil still shows through
    return S;
  }
  const has = n => cache.has(n);
  return { sheet, has, number, stroke, NUM };
})();
