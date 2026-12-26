/* Geometry and materials: everything in the scene is cut from the same few stones. */
import * as THREE from './three.module.min.js';

/* ---------- small helpers ---------- */
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash3 = (x, y, z) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647 - 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), s = (t) => t * t * (3 - 2 * t);
  const fx = s(x - xi), fy = s(y - yi), fz = s(z - zi), h = (a, b, c) => hash3(xi + a, yi + b, zi + c);
  return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), fx), lerp(h(0, 1, 0), h(1, 1, 0), fx), fy),
    lerp(lerp(h(0, 0, 1), h(1, 0, 1), fx), lerp(h(0, 1, 1), h(1, 1, 1), fx), fy), fz);
}

/* ---------- a block of stone with worn edges ----------
   w, h, d: size. r: how worn the edge is. chip: how much is knocked off it.
   cut: 0..1 keeps that share of the width and leaves a broken face on the right. */
export function block({ w, h, d, r = 0.03, chip = 0, cut = 1, slant = 0, seed = 1, step = 0.2, bottom = true }) {
  const stops = (size, n) => {                       // grid lines: close together at the edges, even in between
    const e = size / 2, out = [-e, -e + r * 0.3, -e + r];
    for (let i = 1; i < n; i++) out.push(lerp(-e + r, e - r, i / n));
    out.push(e - r, e - r * 0.3, e); return out;
  };
  const X = stops(w, Math.max(1, Math.round(w / step))), Y = stops(h, Math.max(1, Math.round(h / step / 1.2))), Z = stops(d, Math.max(1, Math.round(d / step)));
  const pos = [], idx = [], ids = new Map();
  const hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r;
  const broken = cut < 1;
  const edge = (y, z) => {                           // where the break runs
    const base = -w / 2 + w * cut + slant * z;
    return base + (noise3(z * 1.4 + seed * 7.3, y * 2, seed) - 0.5) * 0.9 + (noise3(z * 5 + seed, y * 9, seed * 3) - 0.5) * 0.28 + (noise3(z * 13, y * 21 + seed, 5) - 0.5) * 0.09;
  };
  const add = (x, y, z, face) => {
    const cx = clamp(x, -hw, hw), cy = clamp(y, -hh, hh), cz = clamp(z, -hd, hd);
    let nx = x - cx, ny = y - cy, nz = z - cz; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const edges = (nx !== 0) + (ny !== 0) + (nz !== 0);
    let k = r;
    if (chip && edges > 1) {
      const n = noise3(x * 2.3 + seed * 11, y * 5 + seed, z * 2.3 - seed * 5), m = noise3(x * 8 + seed, y * 9, z * 8);
      k = r - chip * Math.max(0, n - 0.6) * 2.6 - chip * 0.35 * Math.max(0, m - 0.55);
    }
    let px = cx + nx * k, py = cy + ny * k, pz = cz + nz * k;
    if (broken) {
      const e = edge(face === 0 ? py : 0.6 * py, pz), t = (px + w / 2) / w;
      px = -w / 2 + t * (e + w / 2);
      if (face !== 0) px = Math.min(px, edge(py, pz));
    }
    const key = (broken && face === 0 ? 'b' : '') + [px, py, pz].map(v => Math.round(v * 4000)).join();
    if (ids.has(key)) return ids.get(key);
    const i = pos.length / 3; pos.push(px, py, pz); ids.set(key, i); return i;
  };
  const face = (A, B, put, flip, id) => {
    const g = A.map(a => B.map(b => put(a, b, id)));
    for (let i = 0; i < A.length - 1; i++) for (let j = 0; j < B.length - 1; j++) {
      const a = g[i][j], b = g[i + 1][j], c = g[i + 1][j + 1], e = g[i][j + 1];
      if (flip) idx.push(a, c, b, a, e, c); else idx.push(a, b, c, a, c, e);
    }
  };
  const Yf = broken ? stops(h, 7) : Y, Zf = broken ? stops(d, Math.round(d / 0.07)) : Z;
  face(Yf, Zf, (y, z, f) => add(w / 2, y, z, f), false, 0);
  face(Y, Z, (y, z, f) => add(-w / 2, y, z, f), true, 1);
  face(X, Z, (x, z, f) => add(x, h / 2, z, f), true, 2);
  if (bottom) face(X, Z, (x, z, f) => add(x, -h / 2, z, f), false, 3);
  face(X, Y, (x, y, f) => add(x, y, d / 2, f), false, 4);
  face(X, Y, (x, y, f) => add(x, y, -d / 2, f), true, 5);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals(); if (broken) g.userData.cut = -w / 2 + w * cut;
  return g;
}

/* a drum: the same stone turned on a lathe, for the other tower */
export function drum({ rad, h, r = 0.03, chip = 0, seed = 1, seg = 72 }) {
  const prof = [[0, h / 2], [rad * 0.5, h / 2], [rad - r, h / 2], [rad - r * 0.3, h / 2 - r * 0.3], [rad, h / 2 - r], [rad, h / 2 - r - 0.03], [rad, -h / 2 + r + 0.03], [rad, -h / 2 + r], [rad - r * 0.3, -h / 2 + r * 0.3], [rad - r, -h / 2], [0, -h / 2]];
  const pos = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const a = (i % seg) / seg * Math.PI * 2;
    prof.forEach(([q, y], j) => {
      let k = q; if (chip && j > 2 && j < 9 && j !== 5 && j !== 6) k -= chip * Math.max(0, noise3(Math.cos(a) * 3 + seed, y * 4, Math.sin(a) * 3) - 0.6) * 2.4;
      pos.push(Math.cos(a) * k, y, Math.sin(a) * k);
    });
  }
  const n = prof.length;
  for (let i = 0; i < seg; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; idx.push(a, b, b + 1, a, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.userData.round = rad;
  const nn = g.attributes.normal;                    // close the seam
  for (let j = 0; j < n; j++) { const a = j, b = seg * n + j, v = [nn.getX(a) + nn.getX(b), nn.getY(a) + nn.getY(b), nn.getZ(a) + nn.getZ(b)], l = Math.hypot(...v) || 1; for (const q of [a, b]) nn.setXYZ(q, v[0] / l, v[1] / l, v[2] / l); }
  return g;
}

/* ---------- light: shadows that are sharp where they start and soften as they travel ---------- */
export const quality = { taps: 18, find: 10 };
export function installSoftShadows() {
  const src = THREE.ShaderChunk.shadowmap_pars_fragment;
  const at = src.indexOf('float getShadow('), end = src.indexOf('vec2 cubeToUV');
  const from = end > 0 ? end : src.length;
  const mine = `
  float mTexDepth( sampler2D m, vec2 uv ) { return unpackRGBAToDepth( texture2D( m, uv ) ); }
  float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
    vec3 sc = shadowCoord.xyz / shadowCoord.w; sc.z += shadowBias;
    if ( sc.x <= 0.0 || sc.x >= 1.0 || sc.y <= 0.0 || sc.y >= 1.0 || sc.z > 1.0 ) return 1.0;
    float a0 = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
    float px = 1.0 / shadowMapSize.x;
    float look = clamp( shadowRadius * sc.z, px * 2.0, 0.02 );
    float sum = 0.0, n = 0.0;
    for ( int i = 0; i < __FIND__; i ++ ) {
      float r = sqrt( ( float( i ) + 0.5 ) / float( __FIND__ ) ), a = a0 + float( i ) * 2.3999632;
      float d = mTexDepth( shadowMap, sc.xy + vec2( cos( a ), sin( a ) ) * r * look );
      if ( d < sc.z ) { sum += d; n += 1.0; }
    }
    if ( n < 0.5 ) return 1.0;
    if ( n > float( __FIND__ ) - 0.5 ) return 1.0 - shadowIntensity;
    float pen = clamp( shadowRadius * ( sc.z - sum / n ), px * 0.9, 0.02 );
    float lit = 0.0;
    for ( int i = 0; i < __TAPS__; i ++ ) {
      float r = sqrt( ( float( i ) + 0.5 ) / float( __TAPS__ ) ), a = a0 + float( i ) * 2.3999632;
      lit += step( sc.z, mTexDepth( shadowMap, sc.xy + vec2( cos( a ), sin( a ) ) * r * pen ) );
    }
    return mix( 1.0, lit / float( __TAPS__ ), shadowIntensity );
  }
  `;
  // keep whatever chunk of the original comes before and after the function (it ends before the point-light helpers)
  let tail = src.slice(from);
  THREE.ShaderChunk.shadowmap_pars_fragment = src.slice(0, at) + mine.replace(/__FIND__/g, quality.find).replace(/__TAPS__/g, quality.taps) + tail;
}

const loader = new THREE.TextureLoader();
export function tex(url) {
  return new Promise((ok) => loader.load(url, (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; ok(t); }, undefined, () => {
    const t = new THREE.DataTexture(new Uint8Array([140, 235, 128, 255]), 1, 1); t.needsUpdate = true; ok(t);
  }));
}

const BUMP = `
vec3 mBump( vec3 pos, vec3 n, float h, float s ) {
  vec3 sx = dFdx( pos ), sy = dFdy( pos );
  vec3 r1 = cross( sy, n ), r2 = cross( n, sx ); float det = dot( sx, r1 );
  vec3 g = sign( det ) * ( dFdx( h ) * r1 + dFdy( h ) * r2 );
  return normalize( abs( det ) * n - s * g );
}`;

/* one stone material; the colours and the finish change, the veins and pores don't */
export function stoneMaterial({ map, atlas, light, dark, pore = 0x3a2a1c, rough = 0.72, bump = 0.035, scale = 0.25, metal = 0, veins = 1, env = 0, paint = null, pits = 1 }) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: rough, metalness: metal, envMapIntensity: env });
  const u = m.userData.u = {
    mMap: { value: map }, mAtlas: { value: atlas }, mLight: { value: new THREE.Color(light) }, mDark: { value: new THREE.Color(dark) }, mPore: { value: new THREE.Color(pore) },
    mBumpS: { value: bump }, mScale: { value: scale }, mVeins: { value: veins }, mPaint: { value: new THREE.Color(paint || 0) }, mPainted: { value: paint ? 1 : 0 }, mPits: { value: pits },
  };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 iData; attribute vec4 iTop;   // seed, number, joint darkness, tint   |   the block above: half width, half depth, offset x, z
      varying vec3 vObj, vON; varying vec4 vData, vTop;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 sc = vec3( 1.0 );
      #ifdef USE_INSTANCING
        sc = vec3( length( instanceMatrix[0].xyz ), length( instanceMatrix[1].xyz ), length( instanceMatrix[2].xyz ) );
      #endif
      vObj = position * sc; vON = normal; vData = iData; vTop = iTop;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D mMap, mAtlas; uniform vec3 mLight, mDark, mPore; uniform vec3 mPaint; uniform float mBumpS, mScale, mVeins, mPainted, mPits;
      varying vec3 vObj, vON; varying vec4 vData, vTop; float mH, mAO, mPit;` + BUMP)
      .replace('#include <map_fragment>', `
      vec3 an = pow( abs( normalize( vON ) ), vec3( 6.0 ) ); an /= an.x + an.y + an.z;
      float ms = vData.y < 0.5 && vTop.w > 0.0 ? vTop.w : 1.0; vec3 tp = vObj * ms;
      vec2 off = vec2( fract( vData.x * 7.13 ), fract( vData.x * 3.71 ) );
      vec3 tx = texture2D( mMap, tp.zy * mScale + off + 0.31 ).rgb, tz = texture2D( mMap, tp.xy * mScale + off ).rgb, ty = texture2D( mMap, tp.xz * mScale * vec2( 0.8, 0.55 ) + off.yx ).rgb;
      vec3 t = tx * an.x + ty * an.y + tz * an.z;
      float vein = mix( 0.62, t.r, mVeins );
      mPit = smoothstep( 0.62, 0.2, t.g ) * mPits;
      vec3 col = mix( mDark, mLight, smoothstep( 0.12, 0.85, vein ) );
      col = mix( col, mPore, mPit * 0.8 );
      float cl = texture2D( mMap, tp.xy * 0.9 + tp.zz * 0.7 + off.yx ).b * 0.6 + texture2D( mMap, tp.yx * 2.3 + tp.zz + off ).r * 0.4;
      col *= ( 0.80 + 0.36 * cl ) * vData.w;
      mH = mix( 0.9, t.g, mPits ) / ms; mAO = 1.0;
      bool lying = vTop.z < 0.0;                                 // a stone that will be laid on its back wears its number underneath
      if ( vData.y > 0.5 && ( lying ? - vON.y : vON.z ) > 0.7 ) {  // the day's number, cut into the front edge
        vec2 q = ( vec2( vObj.x, lying ? vObj.z : vObj.y ) - vec2( vTop.w, -0.125 ) ) / vec2( 0.5, 0.25 );
        if ( q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0 ) {
          float id = floor( vData.y + 0.5 ) - 1.0; vec2 cell = vec2( mod( id, 10.0 ), 9.0 - floor( id / 10.0 ) );
          float a = texture2D( mAtlas, ( cell + q ) / 10.0 ).r, b = texture2D( mAtlas, ( cell + q + vec2( 0.018, -0.035 ) ) / 10.0 ).r;
          if ( mPainted > 0.5 ) col = mix( col, mPaint * min( 1.0, vData.w ), a * 0.95 ); else { col *= 1.0 - 0.62 * a; col += 0.16 * max( 0.0, b - a ); mH -= a * 0.5; }
        }
      }
      diffuseColor.rgb = col;`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp( roughness + 0.25 * mPit - 0.12 * ( t.r - 0.5 ), 0.05, 1.0 );`)
      .replace('#include <normal_fragment_maps>', `normal = mBump( - vViewPosition, normal, mH, mBumpS );`)
      .replace('#include <aomap_fragment>', `
        float jy = max( 0.0, 1.0 - vData.z * ( 1.0 - smoothstep( 0.0, 0.07, min( vTop.z - vObj.y, vObj.y + vTop.z ) ) ) );
        float ao = mix( 1.0, jy, 1.0 - an.y );
        if ( vTop.x > 0.0 && vON.y > 0.5 ) { vec2 g = max( abs( vObj.xz ) - vTop.xy, 0.0 ); ao *= 1.0 - 0.6 * exp( - length( g ) * 5.0 ); }
        ao *= 1.0 - 0.5 * mPit;
        reflectedLight.indirectDiffuse *= ao * ao; reflectedLight.directDiffuse *= mix( 1.0, ao, 0.65 ); reflectedLight.directSpecular *= ao; reflectedLight.indirectSpecular *= ao;`);
  };
  m.customProgramCacheKey = () => 'stone' + quality.taps;
  return m;
}

/* the plaza and the wall: packed earth and trowelled plaster, mapped in world space */
export function groundMaterial({ map, light, dark, scale = 0.06, bump = 0.05, joints = 0, axis = 'xz', rects = 6, amb = 0.55 }) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 });
  const u = m.userData.u = {
    mMap: { value: map }, mLight: { value: new THREE.Color(light) }, mDark: { value: new THREE.Color(dark) }, mScale: { value: scale }, mBumpS: { value: bump }, mJoint: { value: joints }, mAmb: { value: new THREE.Vector4(1.2, 0.9, 0.84, amb) },
    mRect: { value: Array.from({ length: rects }, () => new THREE.Vector4(0, 0, 0, 0)) }, mSoft: { value: Array.from({ length: rects }, () => 1) },
  };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvW = ( modelMatrix * vec4( position, 1.0 ) ).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D mMap; uniform vec3 mLight, mDark; uniform vec4 mAmb; uniform float mScale, mBumpS, mJoint; uniform vec4 mRect[ ${rects} ]; uniform float mSoft[ ${rects} ];
      varying vec3 vW; float mH;` + BUMP)
      .replace('#include <map_fragment>', `
      vec2 q = vW.${axis};
      vec3 t = texture2D( mMap, q * mScale ).rgb, t2 = texture2D( mMap, q.yx * mScale * 0.17 + 0.37 ).rgb;
      vec3 col = mix( mDark, mLight, clamp( 0.65 * t.r + 0.55 * t2.r - 0.1, 0.0, 1.0 ) );
      mH = t.g;
      if ( mJoint > 0.0 ) {
        vec2 j = abs( fract( q / mJoint + 0.5 ) - 0.5 ) * mJoint, w = fwidth( q ) * 0.75 + 0.012;
        float l = max( 1.0 - smoothstep( w.x * 0.4, w.x * 1.4, j.x ), 1.0 - smoothstep( w.y * 0.4, w.y * 1.4, j.y ) );
        col *= 1.0 - 0.3 * l * clamp( 0.05 / max( w.x, w.y ), 0.0, 1.0 );
      }
      diffuseColor.rgb = col;`)
      .replace('#include <normal_fragment_maps>', `normal = mBump( - vViewPosition, normal, mH, mBumpS );`)
      .replace('#include <aomap_fragment>', `
      float ao = 1.0;
      for ( int i = 0; i < ${rects}; i ++ ) { if ( mRect[ i ].z > 0.0 ) { vec2 g = max( abs( q - mRect[ i ].xy ) - mRect[ i ].zw, 0.0 ); ao *= 1.0 - 0.72 * exp( - length( g ) / mSoft[ i ] ); } }
      reflectedLight.indirectDiffuse = mix( reflectedLight.indirectDiffuse, dot( reflectedLight.indirectDiffuse, vec3( 0.35, 0.5, 0.15 ) ) * mAmb.rgb, mAmb.a ) * ao; reflectedLight.directDiffuse *= mix( 1.0, ao, 0.35 );`);
  };
  m.customProgramCacheKey = () => 'ground' + axis + rects + quality.taps;
  return m;
}
export { THREE };
