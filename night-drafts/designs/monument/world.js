/* The place: a plaza in low sun. Your tower, the two week towers, today's slab on its rack, and the pulley behind its wall.
   Nothing here knows about taps; app.js moves things and asks for a frame. */
import * as S from './stone.js';
import { flatRenderer } from './flat.js';
const { THREE, block, drum, rng, lerp, clamp } = S;
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4;
const UP = new V3(0, 1, 0), X = new V3(1, 0, 0), ONE = new V3(1, 1, 1);

/* ---------- sizes ---------- */
export const T = 0.36, W0 = 3.0, D0 = 2.32;            // a day's slab: thickness, and its size on the first day of a run
export const PLINTH = 0.3, TZ = -3.2;                 // the tower stands a little back from the edge
const BIG = 1.4;                                      // seven or more in a row
const flare = (run) => 1 + (BIG - 1) * Math.pow(Math.min(run - 1, 6) / 6, 1.15);
export const PARTLY = { 5: 4, 6: 3, 13: 5, 14: 4, 20: 5, 27: 4 };   // tasks done of six on the days that weren't crossed off

/* ---------- a set of stones drawn together ---------- */
const _m = new M4(), _p = new V3(), _q = new Q4(), _s = new V3();
class Stones {
  constructor(geo, mat, items, parent, layer = 0) {
    this.items = items; const n = items.length;
    this.mesh = new THREE.InstancedMesh(geo, mat, n);
    const a = new Float32Array(n * 4), b = new Float32Array(n * 4);
    items.forEach((o, i) => {
      o.p = o.p || new V3(o.x || 0, o.y || 0, o.z || 0); o.q = o.q || new Q4().setFromAxisAngle(UP, o.rot || 0); o.s = o.s || new V3(o.sx || 1, o.sy || 1, o.sz || 1);
      a.set([o.seed ?? i * 0.377 + 0.1, o.num || 0, o.joint ?? 0.45, o.tint ?? 1], i * 4);
      b.set([o.uw || 0, o.ud || 0, o.hh ?? 99, o.nx || 0], i * 4);
      o.stones = this; o.i = i; this.put(i);
    });
    geo.setAttribute('iData', this.data = new THREE.InstancedBufferAttribute(a, 4));
    geo.setAttribute('iTop', this.top = new THREE.InstancedBufferAttribute(b, 4));
    Object.assign(this.mesh, { castShadow: true, receiveShadow: true, frustumCulled: false });
    this.mesh.userData.layer = layer; parent.add(this.mesh);
  }
  put(i, p, q, s) {
    const o = this.items[i];
    this.mesh.setMatrixAt(i, _m.compose(p || o.p, q || o.q, s || o.s)); this.mesh.instanceMatrix.needsUpdate = true;
  }
  mat(i, m) { this.mesh.setMatrixAt(i, m); this.mesh.instanceMatrix.needsUpdate = true; }
}

/* ---------- where the camera can stand ----------
   Focal length and the vanishing point are in screen pixels, so a view is composed the way a drawing is:
   the uprights stay upright and the subject is slid to where it belongs on the sheet. */
export class Rig {
  constructor() { this.cam = new THREE.PerspectiveCamera(); this.cam.near = 0.4; this.cam.far = 900; this.w = 412; this.h = 915; this.vp = new M4(); this.pose = null; }
  set(o) {
    this.pose = o; const c = this.cam;
    c.position.set(o.x, o.y, o.z); c.rotation.set(o.pitch || 0, o.yaw || 0, o.roll || 0, 'YXZ'); c.updateMatrixWorld();
    c.updateProjectionMatrix(); const e = c.projectionMatrix.elements;
    e[0] = 2 * o.f / this.w; e[5] = 2 * o.f / this.h; e[8] = 1 - 2 * o.px / this.w; e[9] = 2 * o.py / this.h - 1;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    this.vp.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
  }
  to(v) { const p = _p.copy(v).applyMatrix4(this.vp); return { x: (p.x + 1) / 2 * this.w, y: (1 - p.y) / 2 * this.h }; }
  /* a point on the screen, `d` in front of the lens */
  at(sx, sy, d, out = new V3()) { const o = this.pose; return out.set((sx - o.px) * d / o.f, -(sy - o.py) * d / o.f, -d).applyMatrix4(this.cam.matrixWorld); }
  /* the CSS matrix that lays a w × h px page onto a plane in the scene */
  css(world, ppu, w, h, z) {
    const a = _m.copy(this.vp).multiply(world).multiply(new M4().set(1 / ppu, 0, 0, -w / ppu / 2, 0, -1 / ppu, 0, h / ppu / 2, 0, 0, 1, z, 0, 0, 0, 1)), e = a.elements, W = this.w / 2, H = this.h / 2, out = [];
    for (let c = 0; c < 4; c++) { const x = e[c * 4], y = e[c * 4 + 1], k = e[c * 4 + 3]; out.push(W * x + W * k, -H * y + H * k, 0, k); }
    const n = out[15]; out[10] = n; out[2] = out[6] = out[14] = 0;
    return 'matrix3d(' + out.map(v => +(v / n).toFixed(7)).join() + ')';
  }
}
export const mixPose = (a, b, t) => { const o = {}; for (const k of ['x', 'y', 'z', 'pitch', 'yaw', 'roll', 'f', 'px', 'py']) o[k] = lerp(a[k] || 0, b[k] || 0, t); return o; };

/* ---------- the light through the day: 0 late afternoon, 1 the last of the sun ---------- */
const C = (h) => new THREE.Color(h), LIGHT = {
  skyTop: [C('#0e4248'), C('#103546')], skyMid: [C('#2c726c'), C('#3b6a74')], skyLow: [C('#f2d68c'), C('#ffb45c')], fog: [C('#ecca80'), C('#e09a5a')],
  sun: [C('#ffe8c6'), C('#ffc98e')], hs: [C('#8ec6c0'), C('#7fb0c8')], hg: [C('#d09a50'), C('#b07a52')],
};

/* the ground and the clay deepen with the evening, so pale words on them stay readable */
const GROUND = [[C('#ecc587'), C('#d3a663')], [C('#d2a25f'), C('#b48445')]], CLAY = [C('#a94a29'), C('#933c1d')];

export async function createWorld(canvas) {
  S.installSoftShadows();
  const flat = {}; let R = null;
  if (!/[?&]flat/.test(location.search)) try { R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { R = null; }
  R = R || flatRenderer(canvas, flat);
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1;
  const [stone, stucco, sawn] = await Promise.all([S.tex('stone.jpg'), S.tex('stucco.jpg'), S.tex('lime.jpg'), document.fonts.load('700 40px "Afacad Flux"').catch(() => 0)]);

  /* numbers to cut or paint into stone: 100 cells, ten across */
  const atlas = (label, size) => {
    const c = document.createElement('canvas'); c.width = 1280; c.height = 640; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 1280, 640); g.fillStyle = '#fff'; g.font = `700 ${size}px "Afacad Flux", sans-serif`; g.textBaseline = 'middle';
    for (let i = 0; i < 100; i++) g.fillText(label(i), (i % 10) * 128 + 6, Math.floor(i / 10) * 64 + 35);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  };
  const dayNos = atlas(i => i + 1, 60), lbNos = atlas(i => (i + 1) * 5, 58);

  const scene = new THREE.Scene(), rig = new Rig();
  const lime = S.stoneMaterial({ map: stone, atlas: dayNos, light: '#f4eee2', dark: '#cbb99e' });
  const honed = S.stoneMaterial({ map: sawn, atlas: dayNos, light: '#f5f0e6', dark: '#d3c6b2', pore: 0xa39178, bump: 0.024, veins: 0.95, pits: 0.72 });
  const clay = S.stoneMaterial({ map: stone, atlas: dayNos, light: '#a94a29', dark: '#7c2d1a', pore: 0x2c0f08, veins: 0.75 });
  const bronze = S.stoneMaterial({ map: stone, atlas: lbNos, light: '#4c6d7a', dark: '#33505e', pore: 0x131a18, rough: 0.58, bump: 0.012, veins: 0.8, paint: '#e9dcc0' });
  const dark = S.stoneMaterial({ map: stone, atlas: dayNos, light: '#3b5c6c', dark: '#294656', pore: 0x131a18, rough: 0.8, bump: 0.012, veins: 0.6 });
  const brass = S.stoneMaterial({ map: stone, atlas: dayNos, light: '#e3ad45', dark: '#c58c2c', pore: 0x5c3a10, rough: 0.42, bump: 0.004, veins: 0.4, pits: 0.1 });

  /* ---------- sky, sun, ground ---------- */
  const skyU = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() }, s: { value: new V3() } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: skyU,
    vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `varying vec3 d; uniform vec3 a, b, c, s;
      void main() {
        vec3 n = normalize( d ); float y = max( n.y, 0.0 ), az = 0.5 + 0.5 * dot( normalize( n.xz ), normalize( s.xz ) );
        vec3 col = mix( b, a, smoothstep( 0.05, 0.5, y ) );
        col = mix( col, c, exp( - y * mix( 17.0, 9.0, az ) ) * mix( 0.8, 1.0, az ) );
        float r = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
        gl_FragColor = vec4( col + ( r - 0.5 ) / 220.0, 1.0 );
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -1; scene.add(sky);
  scene.fog = new THREE.Fog(0xffffff, 50, 230);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1), sun = new THREE.DirectionalLight(0xffffff, 4);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.03; sun.shadow.bias = -0.0004;
  scene.add(hemi, sun, sun.target);
  const FAR = 170; sun.shadow.camera.near = 1; sun.shadow.camera.far = FAR;
  const sunDir = new V3(); let hour = 0; const shade = { x: 0, y: 4, z: 0, ext: 18 };
  function light(t, room = false) {                     // room: the pulley room has its own window, high and to the front
    hour = t; const c = (k, o) => o.copy(LIGHT[k][0]).lerp(LIGHT[k][1], t);
    c('skyTop', skyU.a.value); c('skyMid', skyU.b.value); c('skyLow', skyU.c.value); c('fog', scene.fog.color); c('sun', sun.color); c('hs', hemi.color); c('hg', hemi.groundColor);
    const az = (room ? 31 : lerp(56, 70, t)) * Math.PI / 180, el = (room ? 37 : lerp(27, 10, t)) * Math.PI / 180;
    sunDir.set(-Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); skyU.s.value.copy(sunDir);
    sun.intensity = lerp(3.7, 4.7, t); hemi.intensity = lerp(1.45, 1.65, t); if (room) { sun.intensity = 3.1; hemi.intensity = 1.3; }
    earth.userData.u.mLight.value.copy(GROUND[0][0]).lerp(GROUND[1][0], t); earth.userData.u.mDark.value.copy(GROUND[0][1]).lerp(GROUND[1][1], t);
    clay.userData.u.mLight.value.copy(CLAY[0]).lerp(CLAY[1], t);
    for (const g of [earth, wallMat]) g.userData.u.mAmb.value.set(1.2, lerp(0.9, 0.86, t), lerp(0.84, 0.98, t), lerp(0.55, 0.9, t));
    shadeAt(shade);
  }
  /* something beyond the edge of the plaza takes the sun from the ground up; `y` is how high the shade has climbed at the tower */
  const hill = new THREE.Mesh(new THREE.BoxGeometry(90, 60, 1), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); hill.castShadow = true; hill.visible = false; hill.frustumCulled = false; scene.add(hill);
  function dusk(y) {
    hill.visible = y !== null; if (y === null) { R.shadowMap.needsUpdate = true; return; }
    const D = 34, hx = sunDir.x, hz = sunDir.z, l = Math.hypot(hx, hz); hill.position.set(hx / l * D, y + D * sunDir.y / l - 30, TZ + hz / l * D); hill.rotation.y = Math.atan2(hx, hz); hill.updateMatrixWorld(); R.shadowMap.needsUpdate = true;
  }
  function shadeAt(o) {                                // aim the shadow at the part of the plaza on screen
    Object.assign(shade, o); const e = shade.ext, k = sun.shadow.camera;
    sun.target.position.set(shade.x, shade.y, shade.z); sun.position.copy(sunDir).multiplyScalar(80).add(sun.target.position);
    sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
    if (k.right !== e) { k.left = k.bottom = -e; k.right = k.top = e; k.updateProjectionMatrix(); }
    sun.shadow.radius = Math.tan(1.5 * Math.PI / 180) * FAR / (2 * e); R.shadowMap.needsUpdate = true;
  }
  const earth = S.groundMaterial({ map: stucco, light: '#ecc587', dark: '#d3a663', joints: 5.2, scale: 0.05, bump: 0.012 });
  const plane = (w, d, x, y, z, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), mat); m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m; };

  const EDGE = 13.2, YARD = -2.24;                      // the plaza ends in a low terrace; you stand in the yard below it
  plane(700, 350 + EDGE, 0, 0, EDGE - (350 + EDGE) / 2, earth);
  const yard = plane(80, 30, 0, YARD, EDGE + 15, earth);
  const wallMat = S.groundMaterial({ map: stucco, light: '#d8a860', dark: '#b98a4a', scale: 0.12, bump: 0.02, axis: 'xy' });
  const riser = new THREE.Mesh(new THREE.PlaneGeometry(80, -YARD), wallMat); riser.position.set(0, YARD / 2, EDGE); riser.receiveShadow = true; scene.add(riser);
  const ao = (i, x, z, hw, hd, soft = 0.6) => { earth.userData.u.mRect.value[i].set(x, z, hw, hd); earth.userData.u.mSoft.value[i] = soft; };

  /* ---------- the tower ---------- */
  const tower = new THREE.Group(); tower.rotation.y = -0.42; tower.position.z = TZ; scene.add(tower);
  const rr = rng(5), days = []; let run = 0;
  for (let d = 1; d <= 33; d++) {
    const o = { d, y: PLINTH + (d - 0.5) * T, hh: T / 2, seed: rr() * 10, num: d, tint: 0.94 + rr() * 0.09, off: 0 };
    if (PARTLY[d]) { run = 0; Object.assign(o, { w: W0 * 1.03, dd: D0 * 1.03, cut: PARTLY[d] / 6, rot: (rr() - 0.5) * 0.32, x: (rr() - 0.5) * 0.24, z: (rr() - 0.5) * 0.2 }); }
    else { run++; const m = flare(run); Object.assign(o, { run, w: W0 * m, dd: D0 * m, cut: 1, rot: (rr() - 0.5) * 0.012, x: (rr() - 0.5) * 0.02, z: (rr() - 0.5) * 0.02 }); }
    o.nx = -o.w / 2 + 0.15; days.push(o);
  }
  days.forEach((o, i) => { const u = days[i + 1]; o.uw = u ? u.w / 2 : 0; o.ud = u ? u.dd / 2 : 0; });
  for (let v = 0; v < 3; v++) {
    const L = days.filter(o => o.cut === 1 && o.d % 3 === v); L.forEach(o => { o.sx = o.w / W0; o.sz = o.dd / D0; });
    new Stones(block({ w: W0, h: T, d: D0, r: 0.026, chip: 0.15, seed: v + 1, step: 0.16 }), lime, L, tower);
  }
  days.filter(o => o.cut < 1).forEach((o, i) => new Stones(block({ w: o.w, h: T, d: o.dd, r: 0.026, chip: 0.2, seed: o.d, cut: o.cut, slant: i % 2 ? -0.35 : -0.6, step: 0.12 }), lime, [o], tower));
  new Stones(block({ w: 4.5, h: PLINTH, d: 4.2, r: 0.02, chip: 0.06, seed: 9, step: 0.3 }), lime, [{ y: PLINTH / 2, hh: PLINTH / 2, uw: W0 / 2, ud: D0 / 2, tint: 0.86 }], tower);
  ao(0, 0, TZ, 2.3, 2.3, 0.8);
  /* what fell off the broken days still lies at the foot */
  for (let v = 0; v < 3; v++) {
    const L = []; for (let i = 0; i < 4; i++) { const a = -0.5 + rr() * 2.3, r = 2.9 + rr() * 1.3, s = 0.45 + rr() * 0.9; L.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.15 * s, rot: rr() * 6, sx: s, sy: s * 0.9, sz: s, joint: 0, seed: rr() * 9 }); }
    new Stones(block({ w: 0.7, h: 0.4, d: 0.55, r: 0.1, chip: 0.5, seed: 20 + v, step: 0.09, cut: 0.8, slant: 0.4 }), lime, L, tower);
  }
  /* the builder's pole: 100 days tall, a mark every ten */
  const pole = { x: 2.62, z: -1.4 };
  new Stones(block({ w: 0.12, h: 100 * T, d: 0.12, r: 0.01, step: 40 }), bronze, [{ ...pole, y: PLINTH + 50 * T, joint: 0 }], tower);
  new Stones(block({ w: 0.46, h: 0.075, d: 0.2, r: 0.01, step: 1 }), brass, Array.from({ length: 10 }, (_, i) => ({ ...pole, y: PLINTH + (i + 1) * 10 * T, joint: 0, sx: i % 5 === 4 ? 1.9 : 1 })), tower);

  /* ---------- today's slab on its rack ----------
     A stone's `seed` says where in the quarry it was cut. The ones with words on them come from the quiet parts. */
  const BW = W0 * BIG, BD = D0 * BIG, ROW = BD / 6, FOOD = 0.47, RIM = 0.085;
  const rack = new THREE.Group(); scene.add(rack);
  const RW = BW + 0.16, RH = BD + FOOD + RIM * 3;
  const rackAt = { w: RW, h: RH, rowY: (i) => RH / 2 - RIM * 2 - FOOD - (i + 0.5) * ROW, foodY: RH / 2 - RIM - FOOD / 2 };
  new Stones(block({ w: RW, h: RH, d: 0.12, r: 0.02, step: 0.6 }), dark, [{ z: -0.06, joint: 0 }], rack, 2);
  const strip = (w, h, x, y, z = 0.09) => ({ x, y, z, sx: w, sy: h, joint: 0 });
  new Stones(block({ w: 1, h: 1, d: 0.18, r: 0.012, step: 1 }), bronze, [
    strip(RW + 0.1, RIM, 0, RH / 2 - RIM / 2), strip(RW + 0.1, RIM, 0, RH / 2 - RIM * 1.5 - FOOD), strip(RW + 0.1, RIM, 0, -RH / 2 + RIM / 2)], rack, 3);
  const bars = new Stones(block({ w: BW, h: ROW - 0.024, d: T, r: 0.024, chip: 0.1, seed: 41, step: 0.14 }), honed,
    Array.from({ length: 6 }, (_, i) => ({ num: i === 5 ? 34 : 0, nx: i === 5 ? -BW / 2 + 0.15 : 0, hh: i === 5 ? -1 : 99, y: rackAt.rowY(i), z: T / 2, joint: 0, seed: [4.65, 8.15, 0.6, 1.7, 11.65, 5.2][i], tint: 0.97 + (i % 3) * 0.02 })), rack, 4);
  const foodBar = new Stones(block({ w: BW, h: FOOD - 0.05, d: 0.2, r: 0.02, chip: 0.05, seed: 47, step: 0.3 }), honed, [{ y: rackAt.foodY, z: 0.1, joint: 0, seed: 10.3, tint: 0.9 }], rack, 4);
  const AIM = 0.37;                                    // the calorie range is a brass plate at the end of the row: get the stone onto it
  new Stones(block({ w: BW * AIM, h: FOOD - 0.04, d: 0.1, r: 0.012, step: 1 }), brass, [{ x: BW * (1 - AIM) / 2, y: rackAt.foodY, z: 0.03, joint: 0 }], rack, 3);
  const slide = (stones, i, v) => { const o = stones.items[i]; o.p.x = -(1 - v) * (BW + 0.03); stones.put(i); };

  /* a stone you push in yourself waits at the right, standing proud of its empty slot, and drops flush as it goes home */
  const REST = 0.665, wait = (i, v) => {
    const o = bars.items[i], u = 1 - v, up = Math.min(1, u * 5); o.p.set(REST * BW * u, rackAt.rowY(i), T / 2 + 0.3 * up); o.s.set(1, 1 - 0.1 * up, 1); bars.put(i);
  };
  Object.assign(rackAt, { BW, BD, ROW, FOOD, RW, RH, AIM, REST, wait, slide: (i, v) => slide(bars, i, v), food: (v) => slide(foodBar, 0, v) });

  /* ---------- the week, you and Dad ---------- */
  const PT = 0.068, duel = new THREE.Group(); duel.position.set(-10.2, 0, -8.5); duel.rotation.y = -0.34; scene.add(duel);
  const week = { you: [], dad: [], gap: 1.42 };
  const stackUp = (list, side, make) => {
    let y = 0.16; list.forEach((o, i) => { const h = o.pts * PT; o.h = h; o.y0 = y; make(o, i, h, y + h / 2); y += h; week[side].push(o); });
    week[side].top = y;
  };
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const you = [10, 10, 8, 10, 3].map((p, i) => ({ name: DAYS[i], pts: p })).concat([{ name: 'Workout', pts: 5, extra: 1 }, { name: 'Workout', pts: 5, extra: 1 }, { name: 'New best', pts: 5, best: 1 }]);
  const dad = [10, 8, 10, 10, 5].map((p, i) => ({ name: DAYS[i], pts: p })).concat([{ name: 'Workout', pts: 5, extra: 1 }]);
  const WW = 1.72;
  stackUp(you, 'you', (o, i, h, y) => { o.st = new Stones(block({ w: WW, h, d: WW * 0.92, r: 0.022, chip: 0.1, seed: 60 + i, step: 0.14 }), o.best ? brass : honed, [{ x: -week.gap, y, joint: 0.15, hh: h / 2, seed: [8.85, 2.5, 9.5, 6, 7.75, 10, 0.3, 3][i], tint: o.extra ? 0.86 : 1, rot: (rr() - 0.5) * 0.02 }], duel).items[0]; });
  stackUp(dad, 'dad', (o, i, h, y) => { o.st = new Stones(drum({ rad: WW * 0.53, h, r: 0.022, chip: 0.1, seed: 80 + i }), clay, [{ x: week.gap, y, hh: h / 2, seed: i * 1.3 + 0.7, tint: o.extra ? 0.82 : 1 }], duel).items[0]; });
  new Stones(block({ w: 5.6, h: 0.16, d: 2.6, r: 0.016, chip: 0.05, seed: 91, step: 0.3 }), lime, [{ y: 0.08, hh: 0.08, tint: 0.84 }], duel);
  duel.updateMatrixWorld(true);
  ao(1, duel.position.x, duel.position.z, 2.9, 1.6, 0.5);

  /* a stone cut to fit a box on the page, standing `d` in front of the lens */
  const fitted = {};
  function fit(name, pose, r, d, { mat = honed, deep = 0.3, chip = 0.07, seed = 3, grain = seed, rad = 0.02 } = {}) {
    const old = fitted[name]; if (old) { old.mesh.parent.remove(old.mesh); old.mesh.geometry.dispose(); }
    const keep = rig.pose; rig.set(pose); const c = rig.at(r.x + r.w / 2, r.y + r.h / 2, d), u = d / pose.f;
    const q = new Q4().setFromEuler(new THREE.Euler(0, pose.yaw || 0, 0, 'YXZ')), back = new V3(0, 0, -deep / 2).applyQuaternion(q);
    const st = new Stones(block({ w: r.w * u, h: r.h * u, d: deep, r: rad * d / 6, chip: chip * d / 6, seed, step: 0.16 * d / 6 }), mat, [{ p: c.add(back), q, joint: 0, seed: grain, nx: 5.5 / d }], scene, 6);
    st.u = u; st.back = new V3(0, 0, -1).applyQuaternion(q); fitted[name] = st; if (keep) rig.set(keep); return st;
  }
  const _f = new V3();
  const press = (name, k) => { const st = fitted[name]; if (st) st.put(0, _f.copy(st.items[0].p).addScaledVector(st.back, k * 9 * st.u)); };

  Object.assign(flat, { rig, sun, hemi, sunDir, sky: { a: skyU.a.value, b: skyU.b.value, c: skyU.c.value } });
  scene.updateMatrixWorld(true); light(0);
  const parts = { TZ, tower, days, rack, rackAt, bars, foodBar, duel, week, WW, PT, pole };
  return {
    flat: !!R.flat, flatInfo: flat, rig, parts, dusk, fitted, fit, press, THREE, scene, sun, light, shadeAt, shade, get hour() { return hour; }, renderer: R, materials: { lime, honed, clay, bronze, dark, brass, earth, wallMat }, tex: { stone, stucco, dayNos, lbNos }, Stones, EDGE, YARD, stoneMaterial: S.stoneMaterial, groundMaterial: S.groundMaterial,
    shadows() { R.shadowMap.needsUpdate = true; },
    size(w, h, dpr) { rig.w = w; rig.h = h; R.setPixelRatio(dpr); R.setSize(w, h, false); },
    render() { sky.position.copy(rig.cam.position); R.render(scene, rig.cam); },
  };
}
