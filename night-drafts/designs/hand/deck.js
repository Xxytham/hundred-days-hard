/* The deck.
   Everything here draws with six flat inks on card stock, on a 2D canvas.
   One character runs through it: a pair of black legs. They carry the weight, climb the
   stairs, sleep, dive and read. Each function draws into a box W × H at the origin. */

const INK = {
  stock: '#FAF3E3', red: '#E2401B', yellow: '#FFC21F', blue: '#2B7BD6',
  pink: '#FF9FAE', green: '#14714C', navy: '#20245A', black: '#1B1613', orange: '#FF7A2B'
};
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;

/* The same ink printed thinner. Days that are only partly done use it, so the figure on them stays easy to read. */
function thin(hex, t = .5) {
  const a = parseInt(hex.slice(1), 16), b = parseInt(INK.stock.slice(1), 16);
  return 'rgb(' + [16, 8, 0].map(s => Math.round(lerp(a >> s & 255, b >> s & 255, t))).join() + ')';
}

/* ---- small drawing helpers ---- */

function poly(c, pts) {
  c.beginPath();
  pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
  c.closePath();
}
function disc(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); }
function fill(c, colour) { c.fillStyle = colour; c.fill(); }
/* An ink laid over another ink, the way a press does it. */
function overprint(c, draw) { c.save(); c.globalCompositeOperation = 'multiply'; draw(); c.restore(); }

/* A tapered strip from one point to another. */
function strip(c, x1, y1, x2, y2, a, b) {
  const q = Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2, cs = Math.cos(q), sn = Math.sin(q);
  poly(c, [[x1 + cs * a / 2, y1 + sn * a / 2], [x2 + cs * b / 2, y2 + sn * b / 2],
           [x2 - cs * b / 2, y2 - sn * b / 2], [x1 - cs * a / 2, y1 - sn * a / 2]]);
  c.fill();
}

/* ---- the legs ----
   foot: [x, y, angle] is the ankle; bend says which way the knee goes (-1 = forward, facing right).
   k: { len, w: [hip, knee, ankle], cloth, sock, shoe, line } */
function leg(c, hx, hy, foot, bend, k) {
  const [ax, ay, turn = 0, flip = false] = foot, [w1, w2, w3] = k.w;
  const dx = ax - hx, dy = ay - hy, d = Math.hypot(dx, dy) || 1;
  const half = Math.max(k.len / 2, d / 2 + .01), h = Math.sqrt(Math.max(0, half * half - d * d / 4));
  const kx = (hx + ax) / 2 - dy / d * h * bend, ky = (hy + ay) / 2 + dx / d * h * bend;
  const sx = ax - kx, sy = ay - ky, cut = 1 - w3 * .62 / Math.hypot(sx, sy);
  const cloth = k.cloth || (k.dad ? INK.navy : INK.black), shoe = k.shoe || cloth, u = w3 / 14;

  if (k.dad) {
    c.fillStyle = INK.pink; disc(c, kx, ky, w2 * .4); c.fill();
    strip(c, lerp(hx, kx, .7), lerp(hy, ky, .7), kx, ky, w2 * .84, w2 * .8);
    strip(c, kx, ky, ax, ay, w2 * .8, w3 * .8);
    c.fillStyle = INK.stock; strip(c, lerp(kx, ax, .5), lerp(ky, ay, .5), ax, ay, lerp(w2, w3, .5) * .9, w3 * .92);
    c.fillStyle = INK.red; strip(c, lerp(kx, ax, .56), lerp(ky, ay, .56), lerp(kx, ax, .66), lerp(ky, ay, .66), lerp(w2, w3, .56) * .9, lerp(w2, w3, .66) * .9);
    c.fillStyle = k.cloth || INK.navy; disc(c, hx, hy, w1 / 2); c.fill();
    strip(c, hx, hy, lerp(hx, kx, .82), lerp(hy, ky, .82), w1, w2 * 1.34);
    return shoeOn(c, ax, ay, turn, flip, w3 / 14 * 1.08, INK.stock);
  }
  c.fillStyle = k.sock || INK.stock;
  strip(c, kx + sx * (cut - .03), ky + sy * (cut - .03), ax, ay, w3 * .74, w3 * .74);
  c.fillStyle = cloth;
  disc(c, hx, hy, w1 / 2); c.fill();
  strip(c, hx, hy, kx, ky, w1, w2);
  disc(c, kx, ky, w2 / 2); c.fill();
  strip(c, kx, ky, kx + sx * cut, ky + sy * cut, w2, w3);

  shoeOn(c, ax, ay, turn, flip, u, shoe);
}
function shoeOn(c, x, y, turn, flip, u, ink) {
  c.save();
  c.translate(x, y); c.rotate(turn); c.scale(flip ? -u : u, u);
  c.fillStyle = ink;
  c.beginPath(); c.moveTo(-8, -3); c.lineTo(7, -3); c.bezierCurveTo(10, 3.4, 27, 2.4, 28.5, 12); c.lineTo(-8, 12);
  c.closePath(); c.fill();
  c.restore();
}

/* Both legs and the waist they hang from. The waist is cut flat, like a paper shape. */
function legs(c, p, k) {
  const gap = p.gap === undefined ? k.w[0] * .28 : p.gap, lean = p.lean || 0;
  const cs = Math.cos(lean), sn = Math.sin(lean);
  leg(c, p.x - gap * cs, p.y - gap * sn, p.back, p.bendBack === undefined ? -1 : p.bendBack, k);
  leg(c, p.x + gap * cs, p.y + gap * sn, p.front, p.bendFront === undefined ? -1 : p.bendFront, k);
  if (p.waist !== 0) {
    const w = k.w[0] / 2 + gap, h = (p.waist || .5) * k.w[0];
    c.fillStyle = k.cloth || (k.dad ? INK.navy : INK.black);
    c.save(); c.translate(p.x, p.y); c.rotate(lean);
    poly(c, [[-w, 1], [-w * .97, -h], [w * .97, -h], [w, 1]]); c.fill();
    c.restore();
  }
}

/* A weight plate; `on` prints it solid, otherwise only its outline is there. */
function plate(c, x, y, r, ground, on, hub) {
  if (on) {
    disc(c, x, y, r); fill(c, INK.black);
    c.strokeStyle = ground; c.lineWidth = r * .045; disc(c, x, y, r * .72); c.stroke();
    if (hub !== false) { disc(c, x, y, r * .2); fill(c, hub || INK.yellow); }
  } else {
    c.strokeStyle = INK.black; c.lineWidth = r * .07; disc(c, x, y, r * .965); c.stroke();
    c.lineWidth = r * .05; disc(c, x, y, r * .2); c.stroke();
  }
}

function eggPath(c, a, b) {
  c.beginPath(); c.moveTo(0, -b);
  c.bezierCurveTo(a * .75, -b, a, -b * .1, a, b * .25); c.bezierCurveTo(a, b * .75, a * .5, b, 0, b);
  c.bezierCurveTo(-a * .5, b, -a, b * .75, -a, b * .25); c.bezierCurveTo(-a, -b * .1, -a * .75, -b, 0, -b);
  c.closePath();
}

/* ---- the six suits ----
   p is how far along the task is, 0 to 1; t is a free clock for a drawing that moves while it fills. */
const SUIT = {
  workout: {
    value: '2', name: 'workouts', ground: INK.red,
    art(c, W, H, p) {
      c.fillStyle = INK.red; c.fillRect(0, 0, W, H);
      const cx = W / 2, R = W * .315, g = H - 21, hip = H * .685;
      const k = { len: H * .325, w: [40, 31, 19] };
      leg(c, cx - 17, hip, [cx - 49, g, 0, true], 1, k);
      leg(c, cx + 17, hip, [cx + 49, g, 0], -1, k);
      plate(c, cx, hip - R * .84, R, INK.red, true);
      plate(c, cx, hip - R * 2.84, R, INK.red, p >= 1);
    }
  },
  protein: {
    value: '180 g', name: 'protein', ground: INK.pink,
    art(c, W, H, p, t = 0) {
      c.fillStyle = INK.pink; c.fillRect(0, 0, W, H);
      const cx = W / 2, g = H - 20, s = Math.sin(t * 9), step = 30 + s * 12;
      const k = { len: H * .3, w: [31, 25, 17] };
      legs(c, { x: cx - 2, y: H * .69, back: [cx - 8 - step, g - 11 - Math.max(0, -s) * 8, .5], front: [cx + 2 + step, g - Math.max(0, s) * 10, -.14], waist: 0, gap: 11 }, k);
      c.save(); c.translate(cx, H * .405);
      const b = H * .345, a = W * .37;
      eggPath(c, a, b);
      c.save(); c.clip();
      c.fillStyle = '#F5828A'; c.fillRect(-W, -H, 2 * W, 2 * H);
      c.fillStyle = INK.stock; c.fillRect(-W, b - p * 2 * b, 2 * W, 2 * H);
      overprint(c, () => { disc(c, 0, b * .27, a * .5); fill(c, INK.yellow); });
      c.restore(); c.restore();
    }
  },
  steps: {
    value: '10,000', name: 'steps', ground: INK.yellow,
    art(c, W, H, p) {
      c.fillStyle = INK.yellow; c.fillRect(0, 0, W, H);
      const n = 10, sw = W * .082, top = i => H * .93 - (Math.min(i, n - 1) + 1) * H * .052, q = clamp(p, 0, 1) * n;
      /* Seven stairs up, one foot on the seventh. Two long steps take it to the top, and we follow. */
      const px = j => (j + .42) * sw - 4, py = j => top(j) - 14.5, ease = f => f * f * (3 - 2 * f);
      const f1 = ease(clamp((q - 7.5) / 1.2, 0, 1)), f2 = ease(clamp((q - 8.7) / 1.25, 0, 1));
      c.translate(-W * .2 * (f1 + f2) / 2, 0);
      for (let i = 0; i < n; i++) {
        c.fillStyle = q >= i + 1 - 1e-6 ? INK.red : '#F0A900';
        c.fillRect(i * sw - .4, top(i), (i === n - 1 ? W : sw) + .8, H - top(i) + 1);
      }
      const swing = (from, to, f, up) => [lerp(px(from), px(to), f), lerp(py(from), py(to), f) - Math.sin(f * Math.PI) * up, Math.sin(f * Math.PI) * .6];
      const b = swing(3.3, 8.1, f1, 44), a = swing(6, 10.4, f2, 26);
      const hx = lerp(lerp(px(5.6), px(7.2), f1), px(9.3), f2), hy = lerp(lerp(top(6), top(8), f1), top(9), f2) - lerp(H * .4, H * .42, f2);
      const k = { len: H * .435, w: [45, 33, 19] };
      legs(c, { x: hx, y: hy, back: b, front: a, lean: .12, waist: .55 }, k);
    }
  },
  sleep: {
    value: '8 h', name: 'sleep', ground: INK.navy,
    art(c, W, H, p) {
      c.fillStyle = INK.navy; c.fillRect(0, 0, W, H);
      c.save(); c.beginPath(); c.rect(0, 0, W, H);
      disc(c, W * .6, H * .285, W * .27); fill(c, INK.yellow);
      disc(c, W * .455, H * .225, W * .245); fill(c, INK.navy);
      c.restore();
      const bed = H * .9, end = W * .62, n = 8;
      c.fillStyle = INK.stock; c.fillRect(0, bed, W, H - bed);
      /* The legs lie flat and the feet stick out at the end. */
      const k = { len: 0, w: [42, 36, 25] };
      const foot = (x, y, turn, ink) => {
        c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = ink;
        c.beginPath(); c.moveTo(-15, 9); c.bezierCurveTo(-17, -6, -13, -22, -14, -44);
        c.bezierCurveTo(-14, -60, 7, -62, 8, -46); c.bezierCurveTo(9, -30, 13, -18, 13, 0); c.bezierCurveTo(13, 12, -10, 16, -15, 9);
        c.closePath(); c.fill(); c.restore();
      };
      foot(W * .83, bed - 12, -.2, '#F5828A');
      c.fillStyle = INK.black; strip(c, W * .3, bed - 22, W * .815, bed - 14, 42, 26);
      foot(W * .885, bed - 10, .1, INK.pink);
      c.save(); c.beginPath();
      c.moveTo(-2, H); c.lineTo(-2, H * .655);
      c.bezierCurveTo(W * .1, H * .56, W * .27, H * .565, W * .36, H * .665);
      c.bezierCurveTo(W * .43, H * .735, W * .53, H * .7, end, H * .755);
      c.lineTo(end + 5, bed + 9); c.lineTo(-2, bed + 9); c.closePath(); c.clip();
      const s = (end + 6) / n;
      for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? INK.stock : INK.red; c.fillRect(i * s - .3, 0, s + .6, H); }
      c.restore();
    }
  },
  water: {
    value: '3 L', name: 'water', ground: INK.pink,
    art(c, W, H, p, t = 0) {
      c.fillStyle = INK.pink; c.fillRect(0, 0, W, H);
      const k = { len: H * .56, w: [43, 32, 19] }, w = Math.sin(t * 7) * 12;
      leg(c, W * .44, H * .7, [W * .255 + w, H * .15, -2.05], -1, { ...k, len: H * .585 });
      leg(c, W * .57, H * .7, [W * .73 + w, H * .11, -.72], -1, { ...k, len: H * .625 });
      const wave = (x, y, R) => { for (let i = 0; i < 5; i++) { disc(c, x, y, R - i * R / 5.2); fill(c, i % 2 ? INK.stock : INK.blue); } };
      wave(W * .5, H * .9, W * .5); wave(0, H * .97, W * .5); wave(W, H * .97, W * .5); wave(W * .5, H * 1.13, W * .5);
    }
  },
  read: {
    value: '10', name: 'pages', ground: INK.green,
    art(c, W, H, p) {
      c.fillStyle = INK.green; c.fillRect(0, 0, W, H);
      const cx = W / 2, y0 = H * .255, L = W * .45, h = H * .33, n = 10, g = H - 21;
      const order = [...Array(n).keys()].sort((a, b) => Math.abs(b - 4.5) - Math.abs(a - 4.5));
      const k = { len: H * .43, w: [41, 31, 19] };
      leg(c, cx - 16, H * .56, [cx + 44, g - 14, .62], 1, { ...k, len: H * .42 });
      leg(c, cx + 18, H * .56, [cx - 14, g, 0], -1, { ...k, len: H * .4 });
      for (const i of order) {
        const a = (5 + i * 170 / (n - 1)) * Math.PI / 180, x = Math.cos(a) * L, r = Math.sin(a) * H * .215;
        c.fillStyle = [INK.stock, INK.yellow, INK.red, INK.yellow, INK.stock][i < 5 ? i : 9 - i];
        poly(c, [[cx, y0], [cx + x, y0 - r], [cx + x, y0 - r + h], [cx, y0 + h]]); c.fill();
      }
    }
  }
};
const ORDER = ['workout', 'protein', 'steps', 'water', 'read', 'sleep'];

/* ---- the hundred ----
   Every day is one frame of the same pair of legs, so the hundred is a flipbook. Ten days share
   a colour and make one full stride; each ten strides wider and jumps higher than the ten before. */
const TENS = [INK.yellow, INK.pink, INK.blue, INK.red, INK.green, INK.orange, INK.navy, INK.yellow, INK.pink, INK.red];

function runPose(frame) {
  const row = clamp((frame - 1) / 99, 0, 1), a = (frame - 1) / 10 * Math.PI + .12;
  const A = 27 + 8 * row, lift = 26 + 18 * row, G = 126, X = 45;
  const apart = .5 + .5 * Math.cos(a * 2);          // feet apart: 1, passing each other: 0
  const up = (1 + 13 * row) * apart;
  const foot = q => {
    q = ((q % TAU) + TAU) % TAU;
    /* First half: on the ground, travelling back. Second half: heel up behind, then through to the front. */
    if (q < Math.PI) return [X + A * Math.cos(q), G - up, q > 2.3 ? (q - 2.3) * 1.15 : -.32 * Math.max(0, 1 - q / .6)];
    const f = (q - Math.PI) / Math.PI, s = Math.sin(Math.PI * f);
    return [X - A * Math.cos(f * Math.PI) - 9 * s * (1 - f), G - up - lift * Math.sin(Math.PI * Math.pow(f, .66)),
            f < .5 ? 1.0 + .5 * Math.sin(f * Math.PI) - f * .9 : lerp(1.05, -.3, (f - .5) * 2)];
  };
  return { x: X - 1, y: G - 88.5 - up + 3 * apart, back: foot(a + Math.PI), front: foot(a), lean: .1, waist: .74, gap: 4 };
}
const RUN_LEGS = { len: 93, w: [23, 16.5, 10.5] };

/* A day's picture. ink = 1 crossed off; less = only partly printed. */
function dayArt(c, W, H, day, ink, frame) {
  const s = W / 100, h = H / s, ground = TENS[Math.floor((day - 1) / 10)], night = ground === INK.navy;
  c.save(); c.scale(s, s);
  if (ink < 1) { c.fillStyle = '#EDE2CB'; c.fillRect(0, 0, 100, h); }
  c.fillStyle = ink < 1 ? thin(ground) : ground; c.fillRect(0, h * (1 - ink), 100, h * ink + 1);
  c.translate(0, h - 139);
  if (ink >= 1) legs(c, runPose(frame || day), { ...RUN_LEGS, cloth: night ? INK.yellow : INK.black });
  c.restore();
}

/* The back: a pair of footprints, a day still to be walked. */
function backArt(c, W, H, ground, print) {
  c.fillStyle = ground; c.fillRect(0, 0, W, H);
  c.fillStyle = print;
  for (const [x, y] of [[.33, .56], [.67, .4]]) {
    c.beginPath(); c.ellipse(W * x, H * y, W * .125, H * .125, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(W * x, H * (y + .185), W * .095, H * .052, 0, 0, TAU); c.fill();
  }
}

/* ---- a set ----
   The legs carry the weight; the reps stand between their feet. The plate grows with the load, and
   last time's plate is a thin ring to beat. squat: 0 standing, 1 all the way down. */
function setArt(c, W, H, o) {
  const s = W / 336, h = H / s, g = h - 14, mid = 168, cx = mid + (o.dx || 0), squat = o.squat === undefined ? 1 : o.squat;
  const flat = o.inked === false, shade = '#C4B798';
  c.save(); c.scale(s, s);
  c.fillStyle = flat ? '#EFE5CF' : o.ground; c.fillRect(0, 0, 336, h);
  const size = w => 58 + 46 * Math.pow(clamp(w, 0, 400) / 250, .55), R = size(o.w), foot = 76;
  const hip = lerp(o.stand || h * .33, h * .565, squat);
  const k = { len: h * .5, w: [45, 33, 21], dad: o.dad };
  if (flat) { k.cloth = shade; k.sock = '#EFE5CF'; }
  leg(c, mid - 23 + (o.dx || 0) * .4, hip, [mid - foot, g - 17, 0, true], 1, k);
  leg(c, mid + 23 + (o.dx || 0) * .4, hip, [mid + foot, g - 17, 0], -1, k);
  if (o.toss > 4) { c.fillStyle = k.dad ? INK.navy : INK.black; const q = 44; poly(c, [[mid - q, hip + 6], [mid - q * .95, hip - 24], [mid + q * .95, hip - 24], [mid + q, hip + 6]]); c.fill(); }
  const y = hip - R * .74 - (o.toss || 0);
  disc(c, cx, y, R); fill(c, flat ? shade : INK.black);
  /* A ring with three gaps in it, so you can see the plate roll. */
  c.strokeStyle = flat ? '#EFE5CF' : o.ground; c.lineWidth = Math.max(2.5, R * .034); c.lineCap = 'butt';
  for (let i = 0; i < 3; i++) {
    const q = i * TAU / 3 + (o.roll || 0) - Math.PI / 2;
    c.beginPath(); c.arc(cx, y, R * .885, q + .16, q + TAU / 3 - .16); c.stroke();
  }
  if (o.text || o.plate) {
    c.fillStyle = INK.stock; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    const n = String(o.w); c.font = `900 ${n.length > 4 ? 50 : n.length > 3 ? 58 : 72}px Besley`; c.fillText(n, cx, y + (n.length > 3 ? 16 : 22));
    c.font = '800 22px Besley'; c.fillText('lb', cx, y + 50);
    c.fillStyle = o.plate ? 'transparent' : o.ground === INK.yellow || o.ground === INK.pink ? INK.red : INK.stock;
    c.font = `900 ${o.r > 9 ? 92 : 104}px Besley`; c.fillText(String(o.r), mid + (o.rx || 0), g - 6);
  }
  c.restore();
}

/* ---- a day, large ----
   The day's worth stands at the bottom like a wall, and the legs run along the top of it. */
function dayBig(c, W, H, o) {
  const s = W / 230, h = H / s, ground = o.ground || TENS[Math.floor((o.day - 1) / 10)], night = ground === INK.navy;
  const ink = o.ink === undefined ? 1 : o.ink, top = h - 136;
  c.save(); c.scale(s, s);
  c.fillStyle = '#EDE2CB'; c.fillRect(0, 0, 230, h);
  c.fillStyle = ink < 1 ? thin(ground) : ground; c.fillRect(0, h * (1 - ink), 230, h * ink + 1);
  if (o.value !== undefined && o.stamp !== 0) {
    const z = o.stamp === undefined ? 1 : o.stamp;
    c.save(); c.translate(115, top + 66); c.scale(z, z);
    c.globalAlpha = clamp(2.6 - z, 0, 1);
    c.fillStyle = ink < 1 ? INK.black : ground === INK.yellow || ground === INK.pink ? INK.red : ground === INK.orange ? INK.navy : INK.stock;
    c.font = '900 172px Besley'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillText(String(o.value), 0, 60);
    c.restore();
  }
  if (ink >= 1) {
    const u = 1.56, p = o.pose || runPose(o.frame || o.day);
    c.save(); c.translate(115 - 46 * u, top + 2 - (126 + 9) * u - (o.up || 0)); c.scale(u, u);
    legs(c, p, o.dad ? { ...RUN_LEGS, dad: true } : { ...RUN_LEGS, cloth: night ? INK.yellow : INK.black });
    c.restore();
  }
  c.restore();
}
/* Poses for the moment the day is won, in the same units as runPose. */
const LEAP  = { x: 42, y: 36, back: [-14, 74, 1.3], front: [88, 78, -.5], lean: -.06, waist: .74, gap: 5 };
const LAND  = { x: 45, y: 52, back: [22, 126, 0], front: [70, 126, 0], lean: .12, waist: .74, gap: 6, bendBack: -1, bendFront: -1 };
const STAND = { x: 46, y: 36, back: [24, 126, 0], front: [68, 126, 0], lean: 0, waist: .74, gap: 6, bendBack: -1, bendFront: -1 };
const CLICK = { x: 34, y: 20, back: [78, 88, -1.0], front: [92, 72, -1.35], lean: -.42, waist: .74, gap: 5, bendBack: 1, bendFront: -1 };
function mixPose(a, b, t) {
  const m = (p, q) => p.map((v, i) => lerp(v, q[i], t)), n = (k, d) => lerp(a[k] === undefined ? d : a[k], b[k] === undefined ? d : b[k], t);
  return { x: n('x'), y: n('y'), back: m(a.back, b.back), front: m(a.front, b.front), lean: n('lean', 0), waist: n('waist', .5), gap: n('gap', 5),
           bendBack: n('bendBack', -1), bendFront: n('bendFront', -1) };
}

/* Print texture: tiny gaps where the ink didn't take. Made once, laid over every picture. */
let grainTile = null;
function grain(c, W, H) {
  if (!grainTile) {
    grainTile = document.createElement('canvas'); grainTile.width = grainTile.height = 256;
    const g = grainTile.getContext('2d'), im = g.createImageData(256, 256);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < im.data.length; i += 4) {
      const r = rnd(), light = r > .994 ? 44 * rnd() : r > .9 ? 13 * rnd() : 0;
      im.data[i] = 250; im.data[i + 1] = 243; im.data[i + 2] = 227; im.data[i + 3] = light;
    }
    g.putImageData(im, 0, 0);
  }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = c.createPattern(grainTile, 'repeat'); c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  c.restore();
}

/* You and Dad, a lane each, in the colours you have at the table. gap: how far you're in front, in points. */
function raceArt(c, W, H, gap) {
  const h = H / 2, s = h / 134, d = clamp(gap * 2.3, -50, 50);
  const lane = (y, ground, x, frame, k) => {
    c.save(); c.beginPath(); c.rect(0, y, W, h); c.clip(); c.fillStyle = ground; c.fillRect(0, y, W, h);
    c.translate(W / 2 + x - 45 * s, y + h - 139 * s); c.scale(s, s); legs(c, runPose(frame), k); c.restore();
  };
  lane(0, INK.blue, -d, 63, { ...RUN_LEGS, dad: true });
  lane(h, INK.red, d, 31, RUN_LEGS);
}

/* ---- a task of your own ----
   Anything can be written on it, so the legs simply meet a thing: they balance on it, sit on it,
   jump it, walk past it on a rope, keep it in the air, or hold it up lying down. The name picks the
   pose and the two inks, and two tasks on the same day never get the same. */
const OWN_INKS = [[INK.orange, INK.navy], [INK.blue, INK.yellow], [INK.yellow, INK.blue], [INK.green, INK.pink], [INK.pink, INK.red], [INK.red, INK.stock]];
const OWN_POSES = [
  function ball(c, W, H, thing, k, t) {
    const r = W * .31, cx = W / 2 + Math.sin(t * TAU) * 12, cy = H - r + 18, hip = H * .2, a = Math.sin(t * TAU * 2) * .1, turn = t * TAU;
    disc(c, cx, cy, r); fill(c, thing);
    c.strokeStyle = 'rgba(27,22,19,.9)'; c.lineWidth = 5; c.beginPath(); c.arc(cx, cy, r * .74, turn - .5, turn + .9); c.stroke();
    const on = q => [cx + Math.sin(q) * r, cy - Math.cos(q) * r - 13, q * .8];
    legs(c, { x: W / 2 + 2, y: hip, back: on(-.3 + a), front: on(.4 + a), lean: .04, waist: .5 }, { ...k, len: cy - r - hip + 4 });
  },
  function box(c, W, H, thing, k, t) {
    const top = H * .5, w = W * .5, s = Math.sin(t * TAU * 2) * 20;
    c.fillStyle = thing; c.fillRect(0, top, w, H - top);
    const hx = w - 34, hy = top - 21;
    leg(c, hx - 4, hy, [w + 40 - s, top + H * .3 - Math.abs(s) * .3, -s * .012], -1, { ...k, len: H * .53 });
    leg(c, hx + 6, hy + 1, [w + 64 + s, top + H * .26 - Math.abs(s) * .3, .18 + s * .012], -1, { ...k, len: H * .53 });
    c.fillStyle = INK.black; poly(c, [[hx - 27, hy + 20], [hx - 25, hy - 34], [hx + 21, hy - 38], [hx + 27, hy + 6]]); c.fill();
  },
  function leap(c, W, H, thing, k, t) {
    c.fillStyle = thing; poly(c, [[W * .12, H], [W * .53, H * .52], [W * .94, H]]); c.fill();
    const u = W / 230 * 1.62, up = Math.sin(t * Math.PI) * 26;
    c.save(); c.translate(W / 2 - 40 * u, H * .02 - up); c.scale(u, u); legs(c, LEAP, RUN_LEGS); c.restore();
  },
  function rope(c, W, H, thing, k, t) {
    const y = x => H * .8 + 12 * (1 - Math.pow((x - W / 2) / (W / 2), 2));
    disc(c, W * .64, H * .42, W * .3); fill(c, thing);
    c.strokeStyle = INK.black; c.lineWidth = 5; c.beginPath(); c.moveTo(-4, H * .8); c.quadraticCurveTo(W / 2, H * .8 + 24, W + 4, H * .8); c.stroke();
    const s = Math.sin(t * TAU), a = W * .3, b = W * .56;
    legs(c, { x: W * .45 + s * 5, y: H * .27, back: [a, y(a) - 15, 0], front: [b, y(b) - 15 - Math.max(0, s) * 26, -s * .3], lean: s * .07, waist: .55 }, { ...k, len: H * .545 });
  },
  function keepUp(c, W, H, thing, k, t) {
    const up = Math.abs(Math.sin(t * Math.PI * 2)) * 80, kick = t > 0 && up < 24 ? 9 : 0, r = W * .14, hx = W * .33, hy = H * .27, fx = W * .76, fy = H * .56 - kick;
    leg(c, hx - 12, hy, [W * .31, H - 20, 0], -1, { ...k, len: H * .665 });
    leg(c, hx + 12, hy, [fx, fy, -.2], -1, { ...k, len: Math.hypot(fx - hx - 12, fy - hy) + 9 });
    c.fillStyle = INK.black; poly(c, [[hx - 33, hy + 4], [hx - 34, hy - 25], [hx + 28, hy - 29], [hx + 33, hy + 2]]); c.fill();
    disc(c, W * .8, fy - r - 6 - up, r); fill(c, thing);
  },
  function lying(c, W, H, thing, k, t) {
    const s = Math.sin(t * TAU * 2), y = H * .44, hip = H - 30;
    c.save(); c.translate(W / 2 + s * 6, y - 14); c.rotate(s * .08 + .04); c.fillStyle = thing; c.fillRect(-W * .36, -W * .42, W * .72, W * .42); c.restore();
    leg(c, W * .4, hip, [W * .33 + s * 6, y, Math.PI + .04], -1, { ...k, len: H * .53 });
    leg(c, W * .6, hip, [W * .67 + s * 6, y + 4, Math.PI + .04, true], 1, { ...k, len: H * .53 });
    c.fillStyle = INK.black; c.fillRect(W * .4 - 21, hip - 4, W * .2 + 42, 40);
  }
];
function ownArt(c, W, H, look, t = 0) {
  c.fillStyle = OWN_INKS[look.ink][0]; c.fillRect(0, 0, W, H);
  OWN_POSES[look.pose](c, W, H, OWN_INKS[look.ink][1], { w: [42, 31, 19] }, t);
}
/* Name in, look out. taken: the looks already on the table. */
function ownLook(name, taken = []) {
  let h = 2166136261; for (const ch of name.trim().toLowerCase()) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  let pose = h % 6, ink = Math.floor(h / 7) % 6;
  for (let i = 0; i < 6 && taken.some(l => l.pose === pose); i++) pose = (pose + 1) % 6;
  for (let i = 0; i < 6 && taken.some(l => l.ink === ink); i++) ink = (ink + 1) % 6;
  return { pose, ink };
}
/* What stands in the corner: the amount over the thing when there's a number, else the first word over the rest. */
function ownCorner(name) {
  const short = { minute: 'min', minutes: 'min', min: 'min', mins: 'min', hour: 'h', hours: 'h', page: 'pages', pages: 'pages', km: 'km', mile: 'mi', miles: 'mi' };
  const n = name.trim().replace(/\s+/g, ' '), m = n.match(/(\d[\d.,:]*)\s*([a-z]+)?/i);
  if (m) {
    const unit = m[2] && short[m[2].toLowerCase()], rest = n.replace(unit ? m[0] : m[1], '').replace(/\s+/g, ' ').trim().toLowerCase().replace(/ (for|a|the)$/, '');
    return [m[1] + (unit ? ' ' + unit : ''), rest];
  }
  const w = n.split(' '), k = w[0].length < 3 && w.length > 2 ? 2 : 1;
  return [w.slice(0, k).join(' ').replace(/^./, q => q.toUpperCase()), w.slice(k).join(' ')];
}

/* The longest plank: one straight leg each, as long as they held it. */
function plankArt(c, W, H, mine, his) {
  c.fillStyle = INK.yellow; c.fillRect(0, 0, W, H);
  const s = W / 180, max = Math.max(mine, his), full = 142;
  c.save(); c.scale(s, s);
  const row = (y, sec, dad) => {
    const L = full * sec / max, x0 = 14, w = 26;
    if (dad) {
      c.fillStyle = INK.pink; strip(c, x0, y, x0 + L, y + 6, w * .8, w * .56);
      c.fillStyle = INK.stock; strip(c, x0 + L * .7, y + 4, x0 + L, y + 6, w * .66, w * .6);
      c.fillStyle = INK.red; strip(c, x0 + L * .74, y + 4.4, x0 + L * .79, y + 4.8, w * .68, w * .66);
      c.fillStyle = INK.navy; strip(c, x0 - 14, y, x0 + L * .42, y + 2, w * 1.05, w * 1.08);
    } else {
      c.fillStyle = INK.stock; strip(c, x0 + L * .9, y + 5, x0 + L, y + 6, w * .5, w * .5);
      c.fillStyle = INK.black; strip(c, x0 - 14, y, x0 + L * .93, y + 5.6, w * 1.05, w * .62);
    }
    shoeOn(c, x0 + L, y + 5, -Math.PI / 2, true, w * .62 / 14, dad ? INK.stock : INK.black);
    c.fillStyle = INK.red; c.fillRect(0, y + 37, 180, 4);
  };
  row(H / s * .27, his, true); row(H / s * .77, mine, false);
  c.restore();
}
