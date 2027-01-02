/* book.js: the object. A block of a hundred pages, bound on the left, that bends and riffles.
   Every page in the air is a real curve: its angle at each point is where the page's root was a
   moment ago, so the free edge trails, catches up and slaps down. Drawn with WebGL, or in flat
   strips on a plain canvas when there is no WebGL. */
'use strict';

const PAGES = 100, THICK = 0.19, SHEET = THICK / PAGES, HIGH = PAGE_H / PAGE_W;   // page width = 1
const SEG = 26, ROWS = 6, TILT = 27, ROLL = -2.2, FAR = 3.5;

const ease = q => q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q);
const cosT = Math.cos(rad(TILT)), sinT = Math.sin(rad(TILT)), cosR = Math.cos(rad(ROLL)), sinR = Math.sin(rad(ROLL));

/* the shape of one page: p = how far it has turned (0..1), v = how fast (turns a second), lift = the
   thumb holding its corner up, lead = which way the bottom corner runs ahead. h(x) = what it lies on */
function bend(p, v, lift, lead, h, out, wide) {
  const w = wide || 1, ds = w / SEG, mid = 4 * p * (1 - p), slow = Math.max(0, 1 - Math.abs(v) / 4); let i = 0;
  for (let r = 0; r <= ROWS; r++) {
    const y = r / ROWS, q0 = p + (0.5 - y) * 0.11 * mid * lead; let x = 0, z = 0;
    for (let j = 0; j <= SEG; j++) {
      const s = j / SEG * w, lag = clamp(-v * 0.046, -0.42, 0.42) * s + 0.2 * mid * slow * lead * s * s;
      const a = Math.PI * ease(q0 + lag) + lift * s * s * s * (1 - y) * (1 - y);
      if (j) { x += Math.cos(a) * ds; z += Math.sin(a) * ds; }
      out[i++] = x; out[i++] = (y - 0.5) * HIGH; out[i++] = z + h(x); out[i++] = a;
    }
  }
}

// from the book's space to the eye, before the page is fitted to the screen
const eye = (x, y, z) => { const X = (x - 0.5) * cosR - y * sinR, Y = (x - 0.5) * sinR + y * cosR; return [X, Y * cosT + z * sinT, -FAR - Y * sinT + z * cosT]; };
const flat = (x, y, z) => { const e = eye(x, y, z); return [e[0] / -e[2], e[1] / -e[2]]; };

class Book {
  constructor(canvas, paint) {
    this.canvas = canvas; this.paint = paint;      // paint(ctx, n) draws page n on a clear canvas of PAGE_W × PAGE_H units
    this.jolt = 0; this.redT = 0; this.tex = new Map(); this.max = 26; this.curve = new Float32Array((ROWS + 1) * (SEG + 1) * 4);
    let gl = null; try { const o = { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' }; if (!/[?&]flat/.test(location.search)) gl = canvas.getContext('webgl2', o) || canvas.getContext('webgl', o); } catch (e) { /* no WebGL */ }
    this.gl = gl; if (gl) this.setup(); else this.ctx = canvas.getContext('2d');
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.tex.clear(); this.setup(); if (this.onback) this.onback(); });
  }

  // ---------- fitting ----------
  // left/right: where the spine and the free edge go; bottom: where the front of the book sits (CSS px)
  place(w, h, dpr, left, right, bottom) {
    this.w = w; this.h = h; this.dpr = dpr; const c = this.canvas; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    const pts = [flat(0, -HIGH / 2, 0), flat(1.015, -HIGH / 2, 0), flat(1, -HIGH / 2, THICK), flat(1, HIGH / 2, THICK), flat(0, HIGH / 2, THICK)], xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    this.k = (right - left) / (x1 - x0); this.ox = left - x0 * this.k; this.oy = bottom + y0 * this.k; this.top = this.oy - y1 * this.k;
    const px = Math.min(940, Math.round((right - left) * dpr)); if (px !== this.px) { this.px = px; this.drop(); }
    this.fit = [2 * this.k / w, 2 * this.k / h, 2 * this.ox / w - 1, 1 - 2 * this.oy / h];
  }
  static tall(width) { const a = flat(0, -HIGH / 2, 0), b = flat(1.015, -HIGH / 2, 0), t = flat(1, HIGH / 2, THICK); return width / (b[0] - a[0]) * (t[1] - Math.min(a[1], b[1])); }
  point(x, y, z) { const p = flat(x, y, z); return [this.ox + p[0] * this.k, this.oy - p[1] * this.k]; }

  // ---------- pictures ----------
  drop(n) { if (n == null) { if (this.gl) for (const t of this.tex.values()) this.gl.deleteTexture(t.t); this.tex.clear(); } else { const t = this.tex.get(n); if (t) { if (this.gl) this.gl.deleteTexture(t.t); this.tex.delete(n); } } }
  picture(n, now) {                    // the page's drawing, made when it's first needed. `now`: don't put it off
    let t = this.tex.get(n);
    if (t) { this.tex.delete(n); this.tex.set(n, t); return t.t; }
    if (!now && this.budget <= 0) { this.wait = true; return null; }
    const t0 = performance.now(), c = this.scratch || (this.scratch = document.createElement('canvas')), w = this.px, h = Math.round(w * HIGH);
    if (this.gl) { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } } const d = this.gl ? c : Object.assign(document.createElement('canvas'), { width: w, height: h });
    const g = d.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.scale(w / PAGE_W, w / PAGE_W); this.paint(g, n);
    t = { t: this.gl ? this.upload(d) : d }; this.tex.set(n, t);
    if (this.tex.size > this.max) { const old = this.tex.keys().next().value; this.drop(old); }
    this.budget -= performance.now() - t0; return t.t;
  }
  upload(c, t) {
    const gl = this.gl; t = t || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }
  // a page being drawn: `when` is a picture whose grey says when each spot gets its ink
  setRed(when) { this.redWhen = this.gl ? this.upload(when, this.redWhen) : when; }
  setLive(n, when) { this.live = n; this.liveT = 0; if (this.gl) this.when = this.upload(when, this.when); else { this.when = when; } }

  // ---------- drawing ----------
  /* s: { pages: [{ n, p, v, lift }] in the air, front to back; right: the page lying on the right,
          left: the last one lying on the left; stubs: set of torn pages; lead; done: how many are drawn } */
  draw(s) {
    this.budget = 6; this.wait = false;
    if (this.lost) return; if (!this.gl) return this.draw2d(s);
    const gl = this.gl, P = this.prog, U = this.u; gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(P); gl.uniform4fv(U.fit, this.fit); gl.uniform3f(U.jolt, 0, this.jolt * 0.02, this.jolt * 0.05); gl.uniform1i(U.grain, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.grain); gl.activeTexture(gl.TEXTURE0);
    const zc = THICK * lerp(0.72, 0.3, s.at / PAGES), up = (x, top) => { const u = clamp(Math.abs(x) / 0.2, 0, 1); return zc + (top - zc) * ease(u); };
    const R = (PAGES + 1 - s.right) * SHEET, L = s.left * SHEET, h = n => x => x >= 0 ? up(x, (PAGES + 1 - n) * SHEET) : up(x, n * SHEET);

    gl.disable(gl.DEPTH_TEST); gl.uniform1i(U.mode, 3); this.box(-1.3, 1.3, -HIGH / 2 - 0.34, HIGH / 2 + 0.24, -0.016);
    gl.enable(gl.DEPTH_TEST); gl.uniform1i(U.mode, 2); this.cover();
    gl.uniform1i(U.mode, 1); gl.uniform1f(U.done, s.done);
    if (R > 0.0005) this.block(x => up(x, R), 1, PAGES + 1);
    if (L > 0.0005) this.block(x => up(x, L), -1, 0);
    gl.uniform1i(U.mode, 0); gl.uniform1f(U.rag, 0);
    // what lies flat, then what's in the air. Each one takes the shadow of the page above it
    const air = s.pages, first = air.filter(a => !s.stubs.has(a.n)), edge = a => this.edge(a, h(a.n), s);
    if (s.left > 0) { this.shade(air.length ? edge(air[0]) : null, -1); this.sheet(s.left, 1, 0, 0, h(s.left), s, 1); }
    const under = first.length ? first[first.length - 1] : null;
    if (s.right <= PAGES) { this.shade(under ? edge(under) : null, 1); this.sheet(s.right, 0, 0, 0, h(s.right), s, 1); }
    for (let i = air.length - 1; i >= 0; i--) { const a = air[i]; this.shade(i ? edge(air[i - 1]) : null, 1); this.sheet(a.n, a.p, a.v, a.lift || 0, h(a.n), s, 0); }
  }
  // where a page's free edge is (for the shadow it throws)
  edge(a, h, s) {
    bend(a.p, a.v, a.lift || 0, s.lead, h, this.curve, s.stubs.has(a.n) ? 0.07 : 1); const c = this.curve, o = [];
    for (const r of [0, ROWS]) { let best = -9, bz = 0; for (let j = 4; j <= SEG; j += 2) { const i = (r * (SEG + 1) + j) * 4, x = c[i] + c[i + 2] * 0.4; if (x > best) { best = x; bz = c[i + 2]; } } o.push(best - bz * 0.4, bz); }
    return o;
  }
  shade(e, side) { this.gl.uniform4fv(this.u.edge, e || [-9, 0, -9, 0]); this.gl.uniform1f(this.u.side, side); }
  sheet(n, p, v, lift, h, s, flatOne) {
    const gl = this.gl, U = this.u, stub = s.stubs.has(n), c = this.curve, V = this.verts, wide = stub ? 0.085 : 1;
    bend(p, v, lift, s.lead, h, c, wide);
    for (let k = 0, i = 0, q = 0; k < (ROWS + 1) * (SEG + 1); k++, i += 4) { V[q++] = c[i]; V[q++] = c[i + 1]; V[q++] = c[i + 2]; V[q++] = -Math.sin(c[i + 3]); V[q++] = Math.cos(c[i + 3]); V[q++] = (k % (SEG + 1)) / SEG * wide; V[q++] = Math.floor(k / (SEG + 1)) / ROWS; }
    const t = stub ? null : this.picture(n, flatOne || n === this.live); gl.uniform1f(U.has, t ? 1 : 0); gl.uniform1f(U.rag, stub ? 0.058 : 0); gl.uniform1f(U.page, n);
    const live = n === this.live && this.liveT < 1; gl.uniform1f(U.t, live ? this.liveT : 2);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, live ? this.when : this.blank); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t || this.blank);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferData(gl.ARRAY_BUFFER, V, gl.DYNAMIC_DRAW); this.attr(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib); gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
    if (n === PAGES && s.done === PAGES) this.over();
  }
  // the red stroke over page 100: the same sheet again, with only the red on it
  over() {
    const gl = this.gl, U = this.u; if (this.redT <= 0) return; gl.uniform1f(U.over, 1); gl.uniform1f(U.has, 1); gl.uniform1f(U.t, this.redT < 1 ? this.redT : 2);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.redWhen || this.blank); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.picture('red', 1)); gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0); gl.uniform1f(U.over, 0);
  }
  attr() { const gl = this.gl, A = this.a; gl.vertexAttribPointer(A.p, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(A.n, 2, gl.FLOAT, false, 28, 12); gl.vertexAttribPointer(A.t, 2, gl.FLOAT, false, 28, 20); }
  tris(v) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW); this.attr(); gl.drawArrays(gl.TRIANGLES, 0, v.length / 7); }
  quad(v, a, b, c, d, n, uv) { const p = (q, t) => v.push(q[0], q[1], q[2], n[0], n[1], t[0], t[1]); p(a, uv[0]); p(b, uv[1]); p(c, uv[2]); p(a, uv[0]); p(c, uv[2]); p(d, uv[3]); }
  box(x0, x1, y0, y1, z) { const v = []; this.quad(v, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 1], [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]); this.tris(v); }
  cover() {
    const v = [], m = 0.017, z0 = -0.016, y0 = -HIGH / 2 - m, y1 = HIGH / 2 + m, a = -1 - m, b = 1 + m;
    this.quad(v, [a, y0, 0], [b, y0, 0], [b, y1, 0], [a, y1, 0], [0, 1], [[a, 0], [b, 0], [b, 1], [a, 1]]);
    this.quad(v, [a, y0, z0], [b, y0, z0], [b, y0, 0], [a, y0, 0], [0, 0.35], [[a, 2], [b, 2], [b, 2.1], [a, 2.1]]);
    this.quad(v, [b, y0, z0], [b, y1, z0], [b, y1, 0], [b, y0, 0], [0.9, 0.3], [[0, 2], [1, 2], [1, 2.1], [0, 2.1]]);
    this.tris(v);
  }
  block(top, side, base) {             // the cut edges of the pages, along the front and the free side
    const v = [], N = 18, y = -HIGH / 2, z = x => top(x);
    for (let i = 0; i < N; i++) { const f = u => u * u, a = f(i / N) * side, b = f((i + 1) / N) * side; this.quad(v, [a, y, 0], [b, y, 0], [b, y, z(b)], [a, y, z(a)], [0, 0.5], [[a, 0], [b, 0], [b, 1], [a, 1]]); }
    this.quad(v, [side, y, 0], [side, -y, 0], [side, -y, z(side)], [side, y, z(side)], [side, 0.2], [[1.1, 0], [2, 0], [2, 1], [1.1, 1]]);
    this.gl.uniform1f(this.u.base, base); this.tris(v);
  }

  setup() {
    const gl = this.gl, sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const vs = `attribute vec3 aP; attribute vec2 aN; attribute vec2 aT; uniform vec4 fit; uniform vec3 jolt; varying vec3 vP; varying vec2 vN; varying vec2 vT;
      void main(){ vec3 q = aP + vec3(0.0, jolt.y, jolt.z); vP = aP; vN = aN; vT = aT;
        float X = (q.x - .5) * ${cosR.toFixed(6)} - q.y * ${sinR.toFixed(6)}, Y = (q.x - .5) * ${sinR.toFixed(6)} + q.y * ${cosR.toFixed(6)};
        float ey = Y * ${cosT.toFixed(6)} + q.z * ${sinT.toFixed(6)}, w = ${FAR.toFixed(3)} + Y * ${sinT.toFixed(6)} - q.z * ${cosT.toFixed(6)};
        gl_Position = vec4(X * fit.x + fit.z * w, ey * fit.y + fit.w * w, (w - 3.6) * .36 * w, w); }`;
    const fs = `precision highp float; varying vec3 vP; varying vec2 vN; varying vec2 vT;
      uniform sampler2D tex, grain, when; uniform int mode; uniform float has, rag, page, t, side, done, base, over; uniform vec4 edge;
      const vec3 PAPER = vec3(.922, .902, .847);
      float shadowAt(vec3 p){                                   // the page above, seen from a light at the upper left
        float v = clamp(p.y / ${HIGH.toFixed(4)} + .5, 0., 1.), xe = mix(edge.x, edge.z, v), ze = mix(edge.y, edge.w, v), up = max(ze - p.z, 0.);
        float x = xe + up * .4, soft = .012 + up * .34; if (xe < -8.) return 0.;
        float s = 1. - smoothstep(x - soft, x + soft * .8, p.x); return s * (.12 + .4 / (1. + up * 5.)) * mix(.2, 1., smoothstep(-.12, .1, p.x)); }
      void main(){
        if (mode == 3) {                                        // the book's shadow on the mat
          vec2 c = vP.xy - vec2(.022, -.035), d = abs(c) - vec2(1.0, ${(HIGH / 2).toFixed(4)}); float o = length(max(d, 0.)), k = 1. - smoothstep(-.02, .17, o);
          float tight = 1. - smoothstep(0., .045, length(max(d - vec2(.012, -.0), 0.)));
          float a = .34 * k * k + .26 * tight; gl_FragColor = vec4(vec3(.02, .05, .12) * a, a); return; }
        vec3 col; float g = texture2D(grain, vT * vec2(1.7, 1.6) + page * .137).r;
        if (mode == 2) {                                        // the cover: grey board
          col = vec3(.52, .455, .36) * (.86 + .24 * texture2D(grain, vT * vec2(2.3, 2.2)).r) * (vT.y > 1.5 ? .66 : 1.); if (vN.x > .5) col *= .8;
          gl_FragColor = vec4(col, 1.); return; }
        if (mode == 1) {                                        // cut edges, one line a page
          float z = vP.z / ${SHEET.toFixed(6)}, id = floor(z / 2.6), num = base > 50. ? base - z : z;
          float r = fract(sin(id * 12.99) * 437.5), q = fract(sin(floor(z / 6.3) * 7.13) * 311.7), w = texture2D(grain, vec2(vT.x * .7, z * .043)).r;
          col = PAPER * (.62 + .16 * r + .1 * q + .2 * w);
          col *= num <= done + .5 ? vec3(.93, .915, .9) : vec3(1.05, 1.05, 1.06);                 // thumbed, and still clean
          col *= .82 + .18 * smoothstep(0., .02, vP.z); if (vN.x > .5) col *= .84;
          col *= 1. - .4 * exp(-abs(vP.x) * 14.); gl_FragColor = vec4(col, 1.); return; }
        float u = vT.x; if (rag > 0.) { float y = vT.y, e = rag + .011 * sin(y * 17. + page) + .007 * sin(y * 43. + page * 2.3) + .004 * sin(y * 97. + page * 5.) + (texture2D(grain, vec2(y * .8, page * .11), 1.).r - .5) * .02; if (u > e) discard; g += smoothstep(e - .014, e - .004, u) * .8; }
        vec2 n2 = vN; if (!gl_FrontFacing) n2 = -n2; vec3 n = vec3(n2.x, 0., n2.y), l = normalize(vec3(-.36, .34, .87)); float d = dot(n, l) / .87;
        float lit = d > 0. ? mix(.6, 1., min(d, 1.12)) : .6 + .1 * -d;                              // light comes through thin paper
        lit *= 1. - shadowAt(vP); lit *= 1. - .34 * exp(-abs(vP.x) * 17.);
        vec3 paper = PAPER * (.955 + .09 * g); vec4 ink = vec4(0.);
        if (has > .5) { vec2 uv = vT; ink = texture2D(tex, uv); if (t < 1.5) { float w = texture2D(when, uv).r; ink *= smoothstep(-.004, .018, t - w); }
          if (!gl_FrontFacing) ink *= vec4(.11); else ink *= .93 + .1 * smoothstep(.3, .62, g); }
        if (over > .5) { gl_FragColor = gl_FrontFacing ? vec4(ink.rgb * lit, ink.a) : vec4(0.); return; }
        col = paper * (1. - ink.a) + ink.rgb; if (d <= 0.) col *= vec3(1.02, .99, .93);
        gl_FragColor = vec4(col * lit, 1.); }`;
    const P = this.prog = gl.createProgram();
    gl.attachShader(P, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); gl.useProgram(P);
    this.a = { p: gl.getAttribLocation(P, 'aP'), n: gl.getAttribLocation(P, 'aN'), t: gl.getAttribLocation(P, 'aT') }; this.u = {}; for (const k of ['fit', 'jolt', 'tex', 'grain', 'when', 'mode', 'has', 'rag', 'page', 't', 'side', 'done', 'base', 'edge', 'over']) this.u[k] = gl.getUniformLocation(P, k);
    for (const k in this.a) gl.enableVertexAttribArray(this.a[k]);
    gl.uniform1i(this.u.tex, 0); gl.uniform1i(this.u.when, 2); this.vb = gl.createBuffer(); this.ib = gl.createBuffer(); this.verts = new Float32Array((ROWS + 1) * (SEG + 1) * 7);
    const I = []; for (let r = 0; r < ROWS; r++) for (let j = 0; j < SEG; j++) { const a = r * (SEG + 1) + j, b = a + SEG + 1; I.push(a, a + 1, b + 1, a, b + 1, b); }
    this.count = I.length; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL);
    this.when = this.redWhen = null; const b = document.createElement('canvas'); b.width = b.height = 2; this.blank = this.upload(b);
    const gc = grainCanvas(); this.grain = this.upload(gc); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }

  // ---------- without WebGL: the same pages, in upright strips ----------
  draw2d(s) {
    const g = this.ctx, k = this.dpr; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.canvas.width, this.canvas.height); g.setTransform(k, 0, 0, k, 0, this.jolt * -8 * k);
    const O = this.point(0, -HIGH / 2, 0), E = this.point(1, -HIGH / 2, 0), T = this.point(0.5, HIGH / 2, 0), W = E[0] - O[0], H = this.point(0.5, -HIGH / 2, 0)[1] - T[1], base = this.point(0.5, -HIGH / 2, 0)[1], top = n => (PAGES + 1 - n) * SHEET;
    const X = x => O[0] + x * W, Y = z => base - z * W * 0.52;
    g.fillStyle = 'rgba(5,14,34,.35)'; g.fillRect(X(-1) , Y(THICK) - H + 12, W * 2 + 8, H + W * THICK * 0.52 + 2); g.fillStyle = '#85745c'; g.fillRect(X(-1.017), Y(0) - H - 4, W * 2.034, H + 12);
    const R = top(s.right), L = s.left * SHEET; g.fillStyle = '#c9c1ad'; g.fillRect(X(0), Y(R), W, Y(0) - Y(R)); g.fillRect(X(-1), Y(L), W, Y(0) - Y(L));
    const face = (n, p, v, h) => {
      const stub = s.stubs.has(n), w = stub ? 0.06 : 1; bend(p, v, 0, 0, h, this.curve, w); const c = this.curve, r = 3 * (SEG + 1), t = stub ? null : this.picture(n, true);
      for (let j = 0; j < SEG; j++) {
        const a = (r + j) * 4, x0 = X(c[a]), x1 = X(c[a + 4]), y = Y((c[a + 2] + c[a + 6]) / 2), up = x1 > x0, l = Math.min(x0, x1), d = Math.abs(x1 - x0) + 0.7, dark = up ? 1 - Math.abs(Math.cos(c[a + 3])) : 0.35;
        g.fillStyle = '#ebe6d8'; g.fillRect(l, y - H, d, H);
        if (t && up) { const live = n === this.live && this.liveT < 1; if (!live) g.drawImage(t, j / SEG * t.width, 0, t.width / SEG, t.height, l, y - H, d, H); }
        if (dark > 0.02) { g.fillStyle = `rgba(40,34,24,${(dark * 0.4).toFixed(3)})`; g.fillRect(l, y - H, d, H); }
      }
      if (t && n === this.live && this.liveT < 1) this.partly(g, t, X(0), Y(h(0.5)) - H, W, H, this.liveT);
      if (n === PAGES && s.done === PAGES && p === 0 && this.redT > 0) this.partly(g, this.picture('red', 1), X(0), Y(h(0.5)) - H, W, H, Math.min(1, this.redT));
    };
    const flatH = n => x => x >= 0 ? top(n) : n * SHEET;
    if (s.left > 0) face(s.left, 1, 0, flatH(s.left)); if (s.right <= PAGES) face(s.right, 0, 0, flatH(s.right));
    for (let i = s.pages.length - 1; i >= 0; i--) { const a = s.pages[i]; face(a.n, a.p, a.v, flatH(a.n)); }
  }
  partly(g, t, x, y, w, h, u) { g.save(); g.beginPath(); g.rect(x, y, w * u, h); g.clip(); g.drawImage(t, x, y, w, h); g.restore(); }
}

// cheap paper: a little cloudy, with specks and a few hairs
function grainCanvas() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rng(9), im = g.createImageData(256, 256), cell = 16, M = 16, v = []; for (let i = 0; i < M * M; i++) v.push(r());
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const a = x / cell, b = y / cell, i = Math.floor(a), j = Math.floor(b), u = ease(a - i), w = ease(b - j), q = (p, s) => v[(p % M) + (s % M) * M]; const n = lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), w), k = Math.round(255 * clamp(0.36 + 0.17 * n + 0.32 * r(), 0, 1)), o = (y * 256 + x) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = k; im.data[o + 3] = 255; }
  g.putImageData(im, 0, 0); for (let i = 0; i < 70; i++) { g.strokeStyle = r() > 0.5 ? 'rgba(40,40,40,.35)' : 'rgba(255,255,255,.4)'; g.lineWidth = 0.6 + r() * 0.5; const x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + r() * 12 - 6, y + r() * 12 - 6, x + r() * 18 - 9, y + r() * 18 - 9); g.stroke(); }
  return c;
}
