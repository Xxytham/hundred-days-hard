/* The moment a day is finished: the slab leaves its rack, turns in the last of the sun and is set down on the tower.
   Also the smaller things that happen to stone: a flag going up, a day pulled out to be looked at. */
import { T, PLINTH, mixPose } from './world.js';

export function buildMoment(W) {
  const { THREE, scene, parts: P, rig } = W, V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4, R = P.rackAt;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const YAW = P.tower.rotation.y, SEAT = new V3(0, PLINTH + 33 * T + T / 2, P.TZ);

  /* ---------- the six stones as one slab ---------- */
  const mid = (R.rowY(0) + R.rowY(5)) / 2, local = P.bars.items.map(o => new M4().makeTranslation(0, o.y - mid, 0).scale(new V3(1, R.ROW / (R.ROW - 0.024), 1))), G = new M4(), inv = new M4(), out = new M4();
  const home = () => { P.rack.updateMatrixWorld(true); return new M4().multiplyMatrices(P.rack.matrixWorld, new M4().makeTranslation(0, mid, T / 2)); };
  function slab(p, q) { G.compose(p, q, new V3(1, 1, 1)); inv.copy(P.rack.matrixWorld).invert(); local.forEach((m, i) => P.bars.mat(i, out.multiplyMatrices(inv, new M4().multiplyMatrices(G, m)))); }
  const LIE = new Q4().setFromEuler(new THREE.Euler(0, YAW, 0)).multiply(new Q4().setFromAxisAngle(new V3(1, 0, 0), -Math.PI / 2));

  /* ---------- dust ---------- */
  const N = 340, dust = { p: [], geo: new THREE.BufferGeometry() }, pos = new Float32Array(N * 3), dat = new Float32Array(N * 2);
  dust.geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); dust.geo.setAttribute('dat', new THREE.BufferAttribute(dat, 2));
  const du = { k: { value: 600 }, col: { value: new THREE.Color('#e9bd92') } };
  dust.mesh = new THREE.Points(dust.geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: du,
    vertexShader: 'attribute vec2 dat; varying float a; uniform float k; void main() { vec4 v = modelViewMatrix * vec4( position, 1.0 ); a = dat.y; gl_PointSize = dat.x * k / - v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: 'varying float a; uniform vec3 col; void main() { vec2 q = gl_PointCoord - 0.5; float r = 1.0 - smoothstep( 0.0, 0.5, length( q ) ); gl_FragColor = vec4( col, a * r * r ); \n#include <colorspace_fragment>\n}' }));
  dust.mesh.frustumCulled = false; dust.mesh.visible = false; scene.add(dust.mesh);
  function puff() {
    const e = new THREE.Euler(0, YAW, 0); dust.p = Array.from({ length: N }, (_, i) => {
      const s = i % 4, u = Math.random() * 2 - 1, hw = R.BW / 2, hd = R.BD / 2, a = [[u * hw, hd, 0, 1], [u * hw, -hd, 0, -1], [hw, u * hd, 1, 0], [-hw, u * hd, -1, 0]][s], v = 1.2 + Math.pow(Math.random(), 1.5) * 8;
      return { p: new V3(a[0], 0, a[1]).applyEuler(e).add(SEAT).add(new V3(0, -T / 2 + 0.02, 0)), v: new V3(a[2] * v + u * 0.5, 0.1 + Math.random() * 1.1, a[3] * v + (Math.random() - 0.5) * 0.9).applyEuler(e), t: 0, life: 0.7 + Math.random() * 1.5, s: 0.3 + Math.random() * 0.8, o: 0.07 + Math.random() * 0.13 };
    }); dust.mesh.visible = true;
  }
  function blow(dt, dpr) {
    let on = false; dust.p.forEach((o, i) => { o.t += dt; const l = o.t / o.life; if (l < 1) { on = true; const k = Math.exp(-4.6 * dt); o.v.multiplyScalar(k); o.v.y -= 0.25 * dt; o.p.addScaledVector(o.v, dt); }
      pos.set([o.p.x, o.p.y, o.p.z], i * 3); dat.set([o.s * (0.5 + 1.7 * Math.sqrt(Math.min(1, l))), l < 1 ? o.o * sm(0, 0.08, l) * (1 - l) : 0], i * 2); });
    dust.geo.attributes.position.needsUpdate = dust.geo.attributes.dat.needsUpdate = true; du.k.value = (rig.pose ? rig.pose.f : 600) * W.renderer.getPixelRatio(); if (!on) dust.mesh.visible = false; return on;
  }

  /* ---------- the thud runs down the stack ---------- */
  const place = (o, dx, dy, dz) => { const s = o.stones; s.put(o.i, _v.set(o.p.x + dx, o.p.y + dy, o.p.z + dz)); }, _v = new V3();
  function shudder(t) {
    P.days.forEach((o) => { const j = 33 - o.d, q = t - j * 0.011; if (q <= 0) { place(o, 0, 0, 0); return; } const a = 0.055 * Math.exp(-j * 0.075) * Math.exp(-q * 9); place(o, a * 0.45 * Math.sin(q * 47 + o.d), -a * Math.abs(Math.sin(q * 34)), a * 0.45 * Math.cos(q * 41 + o.d * 2)); });
  }
  const m = { landed: false, shade: SEAT.y - 6.62 * T };
  const top33 = (on) => { const o = P.days[32], a = o.stones.top; a.setXY(o.i, on ? R.BW / 2 : 0, on ? R.BD / 2 : 0); a.needsUpdate = true; };

  m.cross = async ({ play, wait, buzz, ease, from, to, calm, shade, props, arrive }) => {
    const A = home(), p0 = new V3(), q0 = new Q4(), s0 = new V3(); A.decompose(p0, q0, s0);
    const land = () => { m.landed = true; slab(SEAT, LIE); top33(true); P.bars.mesh.userData.layer = 0; };
    if (calm) { land(); props(); W.rig.set(to); W.shadeAt(shade); W.dusk(m.shade); buzz(60); arrive(); return; }
    /* where the lens goes: up after the slab, in close for the landing, then back and down to the foot of the tower */
    const near = { x: 1.2, y: SEAT.y + 2.3, z: P.TZ + 9.3, yaw: 0.125, pitch: -0.12, f: from.f * 0.98, px: from.px, py: to.py * 0.93 };
    /* on the way up the slab keeps its place in the picture and the plaza falls away behind it; near the top it lets go of the lens and takes its place over the tower */
    const p3 = SEAT.clone().add(new V3(0, 1.0, 0)), s1 = rig.to(p0), d1 = from.z - p0.z, held = new V3(), p = new V3(), q = new Q4(), roll = new Q4(), Z = new V3(0, 0, 1), UPV = new V3(0, 1, 0);
    let bumped = false;
    buzz(30);
    await play(1.62, (_, r) => {
      q.copy(q0).slerp(LIE, sm(0.18, 0.86, r)); roll.setFromAxisAngle(UPV, Math.sin(Math.PI * sm(0.1, 0.95, r)) * -0.55); q.premultiply(roll);
      const c = sm(0.1, 0.86, r), pz = mixPose(from, near, c); pz.y += Math.sin(Math.PI * c) * 0.8; pz.z += Math.sin(Math.PI * c) * 2.2; rig.set(pz);
      const k = sm(0, 0.6, r); rig.at(lerp(s1.x, rig.w * 0.5, k), lerp(s1.y, rig.h * lerp(0.42, 0.27, sm(0.35, 0.7, r)), k), lerp(lerp(d1, 5.3, sm(0, 0.2, r)), 8.4, sm(0.3, 0.72, r)), held); p.lerpVectors(held, p3, sm(0.46, 0.96, r)); slab(p, q);
      if (r > 0.42 && !bumped) { bumped = true; props(); } W.shadeAt(r < 0.45 ? { x: -2, y: 5, z: 4, ext: 17 } : { x: 0, y: SEAT.y - 1, z: P.TZ + 1, ext: 9.5 });
    }, ease.lin);
    /* let go */
    await play(0.24, (_, r) => { slab(p.copy(SEAT).add(new V3(0, 1.0 * (1 - r * r), 0)), LIE); W.shadows(); }, ease.lin);
    land(); buzz([70, 40, 24]); puff();
    let t = 0, prev = 0;
    await play(0.5, (_, r) => { const dt = (r - prev) * 0.5; prev = r; t += dt; shudder(t); blow(dt); const k = Math.exp(-t * 11) * Math.sin(t * 46) * 0.1; rig.set({ ...near, y: near.y + k }); W.shadows(); }, ease.lin);
    let there = false; prev = 0; W.shadeAt(shade);
    await play(1.9, (e, r) => { const dt = (r - prev) * 1.9; prev = r; t += dt; if (t < 1.3) { shudder(t); W.shadows(); } blow(dt); const pz = mixPose(near, to, e); pz.z += Math.sin(Math.PI * e) * 1.5; rig.set(pz); W.dusk(lerp(-4, m.shade, sm(0.05, 0.95, r))); if (r > 0.7 && !there) { there = true; arrive(); } }, ease.io);
    P.days.forEach(o => place(o, 0, 0, 0)); W.shadows(); dust.mesh.visible = false; if (!there) arrive();
  };
  m.reset = () => { m.landed = false; top33(false); P.bars.mesh.userData.layer = 4; P.bars.items.forEach((o, i) => P.bars.put(i)); flagUp(0, 0); flag.visible = false; W.dusk(null); };

  /* ---------- a cheer puts your flag on his tower ---------- */
  const flag = new THREE.Group(); flag.visible = false; P.duel.add(flag); flag.position.set(P.week.gap + 0.05, P.week.dad.top, -0.3);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 1.75, 12).translate(0, 0.875, 0), new THREE.MeshStandardMaterial({ color: '#c58c2c', roughness: 0.5 })); mast.castShadow = true;
  const NX = 18, cg = new THREE.PlaneGeometry(0.92, 0.52, NX, 3).translate(0.46, 1.46, 0), cloth = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: '#f7edd8', roughness: 0.9, side: THREE.DoubleSide })), rest = cg.attributes.position.array.slice(); cloth.castShadow = true; flag.add(mast, cloth);
  function flagUp(up, t, calmness = 1) {
    flag.position.y = P.week.dad.top - 1.8 * (1 - up); const a = cg.attributes.position; for (let i = 0; i < a.count; i++) { const x = rest[i * 3], y = rest[i * 3 + 1], k = x / 0.92, amp = lerp(0.13, 0.075, calmness) * k; a.setXYZ(i, x * (1 - 0.05 * k), 1.46 + (y - 1.46) * (1 - 0.86 * k) - 0.05 * k * k + 0.02 * Math.sin(k * 5 - t * 9) * k, amp * Math.sin(k * 6.2 - t * 9 + y)); }
    a.needsUpdate = true; cg.computeVertexNormals();
  }
  m.flag = (play, draw) => { flag.visible = true; let e = 0; return play(2.6, (_, r) => { const up = 1 - Math.pow(1 - clamp(r / 0.22), 3); flagUp(up, r * 2.6, sm(0.35, 1, r)); if (!e && r > 0.22) e = 1; W.shadows(); }, (x) => x); };

  /* ---------- look at one day ---------- */
  const SLAB = { d: 34, get y() { return SEAT.y; }, w: R.BW, dd: R.BD, slab: true }, ray = new THREE.Raycaster(), box = new THREE.Box3(), im = new M4(), at = new V3();
  m.hit = (x, y) => {
    const o = rig.pose; ray.ray.origin.copy(rig.cam.position); ray.ray.direction.copy(rig.at(x, y, 1)).sub(rig.cam.position).normalize(); im.copy(P.tower.matrixWorld).invert(); ray.ray.applyMatrix4(im);
    let best = null, bd = 1e9; for (const s of m.landed ? [...P.days, SLAB] : P.days) { box.min.set(-s.w / 2 - 0.1, s.y - T / 2, -s.dd / 2 - 0.1); box.max.set(s.w / 2 + 0.1, s.y + T / 2, s.dd / 2 + 0.1); if (ray.ray.intersectBox(box, at)) { const d = at.distanceTo(ray.ray.origin); if (d < bd) { bd = d; best = s; } } } return best;
  };
  m.pull = (o, v) => { const d = new V3(rig.cam.position.x, 0, rig.cam.position.z - P.TZ).normalize(); if (o.slab) { slab(at.copy(SEAT).addScaledVector(d, v * 0.55), LIE); return; } d.applyAxisAngle(new V3(0, 1, 0), -YAW); place(o, d.x * v * 0.55, 0, d.z * v * 0.55); };
  return m;
}
