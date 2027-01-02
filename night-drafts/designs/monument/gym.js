/* Where sets are logged: the weight stack behind a low wall, and the stones you press set into the front of it.
   The page is laid out by HTML first; each stone is then cut to fit the box it belongs to. */
import * as S from './stone.js';
const { THREE, block, clamp } = S; const V3 = THREE.Vector3;

export function buildGym(W, G = new THREE.Vector3(0, -200, 0)) {
  const { scene, Stones, tex, materials: M, rig } = W;
  const gym = new THREE.Group(); scene.add(gym);
  const teal = S.groundMaterial({ map: tex.stucco, light: '#3f7382', dark: '#2c5a69', scale: 0.11, bump: 0.016, axis: 'xy', amb: 0 });
  const sand = S.groundMaterial({ map: tex.stucco, light: '#ddb473', dark: '#c29757', scale: 0.12, bump: 0.02, axis: 'xy', amb: 0.25 });
  const cap = S.groundMaterial({ map: tex.stucco, light: '#ddb473', dark: '#c29757', scale: 0.12, bump: 0.02 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), teal); wall.position.set(G.x, G.y, 0); wall.receiveShadow = true; gym.add(wall);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), sand); front.receiveShadow = front.castShadow = true; gym.add(front);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(40, 1).rotateX(-Math.PI / 2), cap); top.receiveShadow = true; gym.add(top);

  /* the stack: forty plates, five pounds each, light ones on top */
  const PH = 0.3, stack = new THREE.Group(), PW = 1.62; gym.add(stack);
  const plates = new Stones(block({ w: PW, h: PH - 0.022, d: 0.8, r: 0.02, chip: 0.03, seed: 7, step: 0.2 }), M.bronze,
    Array.from({ length: 40 }, (_, i) => ({ y: -i * PH, num: i + 1, nx: -PW / 2 + 0.14, joint: 0.3, hh: PH / 2, seed: i * 0.73, tint: 0.95 + ((i * 7) % 5) * 0.03 })), stack, 4);
  const rods = new Stones(new THREE.CylinderGeometry(0.055, 0.055, 40, 16), M.brass, [{ x: -PW * 0.33, joint: 0 }, { x: PW * 0.33, joint: 0 }], stack);
  const pin = new THREE.Group(); stack.add(pin);
  new Stones(new THREE.CylinderGeometry(0.115, 0.115, 0.34, 28).rotateX(Math.PI / 2), M.brass, [{ x: PW * 0.2, z: 0.52, joint: 0 }], pin, 4.5);
  new Stones(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 16).rotateX(Math.PI / 2), M.brass, [{ x: PW * 0.2, z: 0.3, joint: 0 }], pin);
  const cable = new Stones(new THREE.CylinderGeometry(0.035, 0.035, 40, 10), M.dark, [{ y: 20, joint: 0 }], stack);

  /* the dumbbell: a disc of 2.5 lb each side for every 5 lb */
  const bell = new THREE.Group(); gym.add(bell);
  const DISC = 0.105, discs = new Stones(new THREE.CylinderGeometry(0.62, 0.62, DISC - 0.012, 56, 1).rotateZ(Math.PI / 2), M.bronze, Array.from({ length: 48 }, (_, i) => ({ joint: 0, seed: i * 0.31, tint: 0.92 + (i % 3) * 0.06 })), bell, 4);
  new Stones(new THREE.CylinderGeometry(0.085, 0.085, 3.6, 24).rotateZ(Math.PI / 2), M.brass, [{ joint: 0 }], bell, 4);
  new Stones(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 32).rotateZ(Math.PI / 2), M.brass, [{ x: -0.62, joint: 0 }, { x: 0.62, joint: 0 }], bell);
  const bellSet = (n) => discs.items.forEach((o, i) => {            // n discs a side, the newest one still sliding on
    const side = i % 2 ? 1 : -1, k = i >> 1, on = clamp(n - k); o.p.x = side * (0.7 + (k + 0.5) * DISC + (1 - on) * 1.6); o.s.setScalar(on > 0.02 ? 1 : 0.0001); discs.put(i);
  });
  bellSet(5); bell.visible = false;
  const pier = new THREE.Mesh(new THREE.BoxGeometry(1, 40, 1), teal); pier.castShadow = pier.receiveShadow = true; pier.visible = false; gym.add(pier);

  /* stones that fit a box on the page */
  let made = [];
  const cut = (geo, mat, item, layer) => { const s = new Stones(geo, mat, [item], gym, layer); made.push(s); return s; };
  function clear() { for (const s of made) { s.mesh.parent.remove(s.mesh); s.mesh.geometry.dispose(); } made = []; }

  const g = { gym, pier, stack, plates, pin, bell, bellSet, PH, rows: [], keys: {}, G };
  /* lay everything out for a page of this size. r: rectangles in screen pixels */
  g.fit = (pose, r) => {
    clear(); rig.set(pose); const D = pose.z;                       // the back wall is at z 0
    const dF = D - 1.75, dW = D - 0.16, dS = D - 0.62, dB = D - 0.98;
    const at = (x, y, d) => rig.at(x, y, d), k = (d) => d / pose.f;
    W.flatInfo.lip = r.lip; const lip = at(0, r.lip, dF); front.position.set(G.x, lip.y - 15, D - dF); top.position.set(G.x, lip.y, D - dF - 0.5);
    stack.position.set(at(r.stackX, 0, dS).x, 0, D - dS); stack.scale.setScalar(r.stackW * k(dS) / PW); g.stackAt = at(0, r.pinY, dS - 0.4).y;
    bell.position.set(at(r.bellX, 0, dB).x, at(0, r.bellY, dB).y, D - dB); bell.scale.setScalar(r.bellW * k(dB) / 3.6); bell.rotation.y = 0.42;
    { const dp = D - 0.42, a = at(-40, 0, dp).x, b = at(r.tray.x - 3, 0, dp).x; pier.scale.set(b - a, 1, 0.42); pier.position.set((a + b) / 2, G.y, 0.21); }
    /* one tray of sets */
    const t = r.tray, c = at(t.x + t.w / 2, t.y + t.h / 2, dW), u = k(dW), w = t.w * u, h = t.h * u;
    cut(block({ w: w + 0.1, h: h + 0.08, d: 0.1, r: 0.015, step: 1 }), M.dark, { x: c.x, y: c.y, z: D - dW - 0.05, joint: 0 }, 1);
    g.rows = r.rows.map((q, i) => {
      const dR = dW - 0.24, v = k(dR), p = at(q.x + q.w / 2, q.y + q.h / 2, dR), s = cut(block({ w: q.w * v, h: q.h * v - 0.03, d: 0.24, r: 0.02, chip: 0.07, seed: 30 + i, step: 0.12 }), M.honed, { x: p.x, y: p.y, z: D - dR - 0.12, joint: 0, seed: [4.8, 1.3, 9.25][i] }, 2);
      s.home = p.x; s.len = q.w * v; return s;
    });
    const dm = dW - 0.32, m = at(t.x + t.w * r.wire, t.y + t.h / 2, dm); cut(block({ w: 0.035, h: h + 0.14, d: 0.34, r: 0.008, step: 1 }), M.brass, { x: m.x, y: m.y, z: D - dm - 0.17, joint: 0 }, 3);
    /* the keys */
    g.keys = {}; for (const [n, q] of Object.entries(r.keys)) {
      const dK = dF - 0.24, p = at(q.x + q.w / 2, q.y + q.h / 2, dK), v = k(dK), s = cut(block({ w: q.w * v, h: q.h * v, d: 0.42, r: 0.03, chip: 0.09, seed: 50 + n.length * 3, step: 0.14 }), M.honed, { x: p.x, y: p.y, z: D - dK - 0.21, joint: 0, seed: { weight: 10.3, reps: 9.25, done: 8.85 }[n], tint: 1.02 }, 6);
      s.w = q.w * v; s.h = q.h * v; g.keys[n] = s;
    }
  };
  g.row = (i, v) => { const s = g.rows[i]; if (!s) return; const o = s.items[0]; o.p.x = s.home - (1 - v) * s.len; s.put(0); };
  const _q = new THREE.Quaternion(), _p = new V3(), AX = new V3(1, 0, 0);
  /* push: how far in, 0..1. tip: which end, -1 bottom .. 1 top */
  g.press = (n, push, tip = 0) => { const s = g.keys[n]; if (!s) return; const o = s.items[0]; _p.copy(o.p); _p.z -= push * 0.15; _q.setFromAxisAngle(AX, -tip * 0.16); s.put(0, _p, _q); };
  /* where the pin sits, in plates, and how far the plates above it are off the pile */
  g.load = (n, lift = 0) => {
    stack.position.y = g.stackAt + (n - 1) * PH * stack.scale.x;
    pin.position.y = -(n - 1) * PH + lift; const k = Math.round(n) - 1;
    plates.items.forEach((o, i) => { o.p.y = -i * PH + (i <= k ? lift : 0); plates.put(i); });
    if (k !== g.picked) { g.picked = k; plates.items.forEach((o, i) => plates.data.setW(i, i <= k ? o.tint * 1.12 : o.tint * 0.6)); plates.data.needsUpdate = true; }   // what the pin holds is lit, the rest stands back
    rods.mesh.visible = lift > 0.01; cable.items[0].p.y = 20 + lift; cable.put(0);
  };
  return g;
}
