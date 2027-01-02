/* The board.
   One full-screen pass draws every disc. A small float texture holds what each disc is doing:
   when it started to turn, how long it takes, from which angle to which, and the paint on each side.
   JavaScript only writes to that texture when a disc is told to turn, and nothing runs when nothing moves. */
(function () {
  'use strict';

  const PARK = Math.PI / 2;               // edge-on: the disc shows nothing and the bare plate is left for print
  const TW = 128;                         // state texture width
  const HIT = 0.64;                       // share of a turn after which the disc hits its stop

  const VS = `#version 300 es
  in vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }`;

  const FS = `#version 300 es
  precision highp float; precision highp sampler2D; precision highp int;
  uniform sampler2D uS;
  uniform vec2 uRes;            // canvas, device px
  uniform float uPx;            // device px per grid unit
  uniform float uT;
  uniform vec3 uPaint[3];
  uniform vec3 uPlate;
  uniform vec3 uGeo[3];         // x0, y0, pitch
  uniform ivec3 uDim[3];        // nx, ny, first cell
  uniform vec2 uSize;           // cols, rows
  uniform vec4 uTouch;          // x, y, seconds since, strength
  uniform vec4 uRing;           // a knock that travels: x, y, seconds since, strength
  uniform int uMark;            // the big disc with a ring round it, or -1
  out vec4 o;

  const vec2 P = vec2(.70710678, .70710678);   // across the pivot, pointing away from the lamp
  const vec2 A = vec2(.70710678,-.70710678);   // along the pivot
  const vec2 L = vec2(-.7690, .6393);          // the lamp, in (across the pivot, up)
  const vec2 H = vec2(-.4247, .9053);
  const float PI = 3.14159265;

  float ease(float s){
    if (s < .64) { float x = s/.64; return x*x*(1.25-.25*x); }
    float y = (s-.64)/.36; return 1. - .30*y*(1.-y)*(1.-y);
  }
  vec2 hash(ivec2 c){
    uvec2 q = uvec2(c)*uvec2(1597334673u,3812015801u);
    uint n = (q.x^q.y)*1597334673u; uint m = (n^(n>>13))*3812015801u;
    return vec2(n&65535u, m&65535u)/32767.5-1.;
  }
  float vnoise(vec2 p){
    ivec2 i = ivec2(floor(p)); vec2 f = fract(p); f = f*f*(3.-2.*f);
    float a=hash(i).x,b=hash(i+ivec2(1,0)).x,c=hash(i+ivec2(0,1)).x,d=hash(i+ivec2(1,1)).x;
    return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
  }
  // how far a disc has turned, and its two paints
  bool cell(int l, ivec2 c, out float turn, out int p0, out int p1){
    ivec3 d = uDim[l];
    if (c.x<0||c.y<0||c.x>=d.x||c.y>=d.y) return false;
    int k = d.z + c.y*d.x + c.x;
    vec4 s = texelFetch(uS, ivec2(k&127,k>>7), 0);
    int w = int(s.w+.5);
    p0 = w&7; p1 = (w>>3)&7;
    turn = s.z;
    if (s.y > 0.) turn = mix(s.z, float((w>>6)&1023)/1023.*2.*PI-.5*PI, ease(clamp((uT-s.x)/s.y,0.,1.)));
    if (w >= 65536) { turn += PI; int t = p0; p0 = p1; p1 = t; }      // it has been over an odd number of times: the notch is on the other side
    if (l==0 && uTouch.w > 0.) {
      float r = length(vec2(c)+.5-uTouch.xy), t = uTouch.z;
      float push = uTouch.w*exp(-r*r/42.)*sin(clamp(t*17.-r*.32,0.,9.42))*exp(-t*5.);
      if (abs(cos(turn)) > .05) turn += push;
    }
    if (uRing.w > 0. && abs(cos(turn)) > .05) {
      float r = length(uGeo[l].xy+(vec2(c)+.5)*uGeo[l].z-uRing.xy), t = uRing.z-r/210.;
      if (t > 0.) turn += uRing.w*sin(t*34.)*exp(-t*11.)/(1.+r*.018);
    }
    return true;
  }
  // light a disc keeps from reaching (q, z), measured from that disc's middle
  float shade(vec2 q, float z, float turn, float R, float soft){
    float C = cos(turn), S = -sin(turn);
    if (abs(C) < .02) return 0.;
    float u = dot(q,P), v = dot(q,A);
    float nl = -S*L.x + C*L.y;
    float s = -(-S*u + C*z)/nl;
    if (s <= 0.0005) return 0.;
    vec2 h = vec2(u,z) + s*L;
    float r = length(vec2(h.x*C + h.y*S, v));
    return 1.-smoothstep(R-soft, R+soft, r);
  }

  // the bare plate: cast metal, faintly brushed
  vec3 metal(vec2 g){ return uPlate*(1. + .07*vnoise(g*vec2(1.1,6.)) + .05*vnoise(g*9.)); }

  // draws one disc over col. The plate under it is only worked out where the disc leaves it bare
  void disc(inout vec3 col, vec2 g, vec2 q, int l, ivec2 c, float aa, bool big){
    float turn; int p0, p1;
    if (!cell(l, c, turn, p0, p1)) return;
    float R = big ? .43 : .462;
    float C = cos(turn), S = -sin(turn), aC = abs(C), aS = abs(S);
    float there = smoothstep(.02,.3,aC);
    if (there <= 0.) return;
    float u = dot(q,P), v = dot(q,A), T = big ? .035 : .055;
    vec2 n = vec2(-S, C)*(C >= 0. ? 1. : -1.);

    // its face
    vec2 e = vec2((u - .5*T*n.x)/C, v);
    float r = length(e);
    float gr = length(vec2(e.x/aC, e.y))/max(r,1e-4);
    float notch = (length(vec2(e.x-R*1.02, e.y))-(big?.082:.115))*mix(aC,1.,.3);
    float face = clamp(.5-(r-R)/max(gr,1.)/aa,0.,1.)*clamp(.5+notch/aa,0.,1.);

    // what it and its neighbours keep from the lamp: on its own face, and on the plate
    float zp = big ? -.075 : -.09, dark = face < 1. ? shade(q, zp, turn, R, big ? .035 : .07) : 0., sh = 0.;
    for (int i = 0; i < 3; i++) {
      ivec2 k = i==0?ivec2(-1,0):i==1?ivec2(0,-1):ivec2(-1,-1);
      float tn; int a, b;
      if (cell(l, c+k, tn, a, b) && abs(sin(tn)) > .1) {
        sh = max(sh, shade(q-vec2(k), 0., tn, R, .10));
        if (big && face < 1.) dark = max(dark, shade(q-vec2(k), zp, tn, R, .05));
      }
    }
    vec3 paint = uPaint[C >= 0. ? p0 : p1];

    if (face < 1.) {
      if (!big) col = mix(col, metal(g), there);
      // the socket: a shallow well in the plate, the two pins the disc stops against, the two it hangs on
      float rq = length(q);
      col *= mix(1., big ? .50 + .5*smoothstep(R*1.02, R*1.13, rq) : .30 + .45*smoothstep(R*.86, R*1.3, rq), there);
      float pin = length(vec2(abs(u)-R*.985, v)), hub = max(abs(u)-.05, abs(abs(v)-R)-.035);
      float steel = max(clamp(.5-(pin-(big?.042:.06))/aa,0.,1.), clamp(.5-hub/aa,0.,1.));
      col = mix(col, uPlate*3.2+.018, there*steel);
      col *= 1.-.72*there*dark;
      // the rim you see when it stands on its edge
      float w = aC*sqrt(max(R*R-v*v,0.));
      float hull = clamp(.5-(abs(u)-w-.5*T*aS)/aa,0.,1.)*clamp(.5-(abs(v)-R)/aa,0.,1.);
      col = mix(col, (paint*.45+.05)*(.35+.4*aS), hull*there);
      if (face <= 0.) return;
    }

    // stamped discs are not flat: each is dished a little, and hangs a little off true
    vec2 rnd = hash(c + l*977);
    float dish = big ? .15 : .07;
    vec3 N = normalize(vec3(n.x + rnd.x*.055 + dish*u/R, rnd.y*.05 + dish*v/R, n.y));
    float diff = max(0., N.x*L.x + N.z*L.y), hl = max(0., N.x*H.x + N.z*H.y);
    float lit = .34 + .66*diff/.6393;
    float gl = (big ? .20 : .30)*pow(hl, 44.) + .010*pow(hl, 6.);
    // bevelled rim: light on the side facing the lamp, dark on the other
    float rim = smoothstep(big ? .91 : .72, 1., r/R);
    vec2 qn = normalize(q+1e-5);
    lit *= 1. - rim*(big ? .38 : .16)*dot(qn, P);
    if (big) {
      vec2 m = e*uGeo[l].z + vec2(c)*7.3;
      lit *= 1. + .030*vnoise(m*2.1) + .018*vnoise(m*9.);
      lit *= 1. - .07*smoothstep(.035,.0,abs(r/R-.80))*dot(qn,-P);     // a pressed ring
    }
    lit *= 1.-.55*sh; gl *= 1.-sh;
    col = mix(col, paint*lit + gl*vec3(1.,.97,.92), face);
  }

  void main(){
    vec2 g = vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y)/uPx;
    // the lamp hangs off the top left corner
    float lamp = 1.10 - .26*length((g-vec2(-6.,-10.))/uSize.y);
    // under a fine disc that shows its face the plate is left out; it paints its own
    float tf; int fa, fb; bool bare = !cell(0, ivec2(g), tf, fa, fb) || abs(cos(tf)) < .3;
    vec3 col = bare ? metal(g) : uPlate;
    if (bare) for (int l = 1; l < 3; l++) {
      vec2 q = (g-uGeo[l].xy)/uGeo[l].z;
      if (q.x>0.&&q.y>0.&&q.x<float(uDim[l].x)&&q.y<float(uDim[l].y)) {
        ivec2 c = ivec2(q); vec2 f = fract(q)-.5; float aa = 1./(uPx*uGeo[l].z);
        disc(col, g, f, l, c, aa, true);
        if (c.y*uDim[l].x+c.x == uMark) {
          // it comes and goes with its disc, but stays put while the disc turns over
          float tn; int a, b, k = uDim[l].z+uMark; cell(l, c, tn, a, b);
          vec4 s = texelFetch(uS, ivec2(k&127,k>>7), 0);
          float e1 = s.y > 0. ? float((int(s.w+.5)>>6)&1023)/1023.*2.*PI-.5*PI : s.z;
          float on = min(abs(cos(s.z)), abs(cos(e1))) < .03 ? smoothstep(.02,.4,abs(cos(tn))) : 1.;
          float r = abs(length(f)-.472)-.026;
          col = mix(col, uPaint[1]*.95, on*clamp(.5-r/aa,0.,1.));
        }
      }
    }
    disc(col, g, fract(g)-.5, 0, ivec2(g), 1./uPx, false);
    o = vec4(pow(clamp(col*lamp,0.,1.), vec3(1./2.2)), 1.);
  }`;

  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const lin = h => rgb(h).map(v => Math.pow(v / 255, 2.2));

  function ease(s) {
    if (s < HIT) { const x = s / HIT; return x * x * (1.25 - .25 * x); }
    const y = (s - HIT) / (1 - HIT); return 1 - .3 * y * (1 - y) * (1 - y);
  }

  class Board {
    constructor(canvas, opt) {
      this.cv = canvas; this.cols = opt.cols; this.paints = opt.paints; this.plate = opt.plate;
      this.onturn = opt.onturn || (() => {});
      this.jobs = []; this.gen = 0; this.running = false; this.lowres = 1;
      this.touch = null; this.ring = null; this.mark = null; this.last = 0; this.after = [];
      const gl = opt.noGL ? null : canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
      if (gl) try { this.initGL(gl); } catch (e) { this.gl = null; const c = canvas.cloneNode(); canvas.replaceWith(c); this.cv = canvas = c; }
      if (!this.gl) this.pen = canvas.getContext('2d', { alpha: false });
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
      canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.initGL(gl); this.size(this.w, this.h, this.dpr, this.layers); this.redraw(); });
    }
    initGL(gl) {
      this.gl = gl;
      const sh = (t, s) => {
        const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x);
        if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(x));
        return x;
      };
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(p); gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      this.u = {};
      for (const n of ['uS', 'uRes', 'uPx', 'uT', 'uPaint', 'uPlate', 'uGeo', 'uDim', 'uSize', 'uTouch', 'uRing', 'uMark']) this.u[n] = gl.getUniformLocation(p, n);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    }
    /* layers: two sets of bigger discs, {x, y, pitch, nx, ny} in grid units */
    size(w, h, dpr, layers) {
      this.w = w; this.h = h; this.dpr = dpr; this.pitch = w / this.cols; this.rows = Math.ceil(h / this.pitch - .02);
      this.layers = layers;
      const f = { x: 0, y: 0, pitch: 1, nx: this.cols, ny: this.rows, base: 0 };
      this.nFine = f.nx * f.ny; let k = this.nFine; this.L = [f];
      for (const l of layers) { this.L.push(Object.assign({}, l, { base: k })); k += l.nx * l.ny; }
      this.n = k; this.th = Math.ceil(k / TW);
      if (this.len !== k) {
        this.len = k;
        this.s = new Float32Array(TW * this.th * 4);
        this.t0 = new Float64Array(k); this.dur = new Float32Array(k); this.phi = new Float32Array(k); this.end = new Float32Array(k);
        this.p0 = new Uint8Array(k); this.p1 = new Uint8Array(k); this.seen = new Uint32Array(k); this.side = new Uint8Array(k);
        this.cmdP = new Uint8Array(k).fill(9); this.cmdT = new Float32Array(k);
        this.P = new Uint8Array(k); this.T = new Float32Array(k);
        this.X = new Float32Array(k); this.Y = new Float32Array(k);
        this.jobs = [];
      }
      for (const l of this.L) for (let y = 0; y < l.ny; y++) for (let x = 0; x < l.nx; x++) {
        const i = l.base + y * l.nx + x; this.X[i] = l.x + (x + .5) * l.pitch; this.Y[i] = l.y + (y + .5) * l.pitch;
      }
      if (this.gl) {
        const gl = this.gl, u = this.u;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, TW, this.th, 0, gl.RGBA, gl.FLOAT, this.s);
        gl.uniform1i(u.uS, 0); gl.uniform3fv(u.uPaint, this.paints.flatMap(lin)); gl.uniform3fv(u.uPlate, lin(this.plate));
        gl.uniform3fv(u.uGeo, this.L.flatMap(l => [l.x, l.y, l.pitch])); gl.uniform3iv(u.uDim, this.L.flatMap(l => [l.nx, l.ny, l.base]));
        gl.uniform2f(u.uSize, this.cols, this.rows);
      }
      this.fit(1);
    }
    fit(k) {
      this.lowres = k;
      const W = Math.round(this.w * this.dpr * k), H = Math.round(this.h * this.dpr * k);
      if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
      if (this.gl) { this.gl.viewport(0, 0, W, H); this.gl.uniform2f(this.u.uRes, W, H); this.gl.uniform1f(this.u.uPx, this.pitch * this.dpr * k); }
      this.all = true;
    }

    /* ---- the target: what every disc should show ---- */
    clear(paint) { this.P.fill(paint, 0, this.nFine); this.T.fill(0, 0, this.nFine); this.P.fill(0, this.nFine); this.T.fill(PARK, this.nFine); }
    set(x, y, p, t) { if (x >= 0 && y >= 0 && x < this.cols && y < this.rows) { const i = y * this.cols + x; this.P[i] = p; this.T[i] = t || 0; } }
    get(x, y) { return this.P[y * this.cols + x]; }
    rect(x, y, w, h, p, t) {
      for (let j = Math.max(0, y); j < Math.min(this.rows, y + h); j++)
        for (let i = Math.max(0, x); i < Math.min(this.cols, x + w); i++) { const k = j * this.cols + i; this.P[k] = p; this.T[k] = t || 0; }
    }
    park(x, y, w, h) { this.rect(x, y, w, h, 0, PARK); }
    big(l, i, p, t) { const k = this.L[l].base + i; this.P[k] = p; this.T[k] = t || 0; }

    /* ---- sending it: every disc that has to change gets its moment ----
       x, y: where the wave starts (grid units); speed: units a second; or delay(x, y, i, big): seconds */
    commit(o) {
      const now = this.now(), g = ++this.gen, ox = o.x === undefined ? this.cols / 2 : o.x, oy = o.y === undefined ? this.rows / 2 : o.y;
      const speed = o.speed || 420, jit = o.jitter === undefined ? .03 : o.jitter, base = now + (o.after || 0);
      const key = this.key || (this.key = new Float64Array(70000)), durs = this.durs || (this.durs = new Float32Array(70000)); let last = 0, n = 0;
      for (let i = 0; i < this.n; i++) {
        const p = this.P[i], t = this.T[i];
        if (this.cmdP[i] === p && Math.abs(this.cmdT[i] - t) < .02) continue;
        const both = this.cmdT[i] === PARK && t === PARK;
        this.cmdP[i] = p; this.cmdT[i] = t;
        if (o.now) { this.p0[i] = this.p1[i] = p; this.phi[i] = this.end[i] = t; this.dur[i] = 0; this.seen[i] = g; this.store(i); continue; }
        if (both) continue;
        const big = i >= this.nFine, dx = this.X[i] - ox, dy = this.Y[i] - oy;
        const d = (o.delay ? o.delay(this.X[i], this.Y[i], i, big) : Math.sqrt(dx * dx + dy * dy) / speed) + Math.random() * jit;
        const dur = (o.dur || .23) * (o.quick ? Math.min(1, .55 + d * 1.6) : 1) * (big ? (o.bigdur || 1.5) : 1) * (.85 + Math.random() * .3);
        key[n++] = Math.round(d * 1e5) * 65536 + i; durs[i] = dur;                // sorts by time, keeps the disc
        if (d + dur > last) last = d + dur;
      }
      if (o.now) { this.dirty = true; this.all = true; this.draw(); return 0; }
      if (!n) return 0;
      const order = key.subarray(0, n).sort();
      const job = { g, k: 0, n, vol: o.vol || 1, at: new Float64Array(n), i: new Uint16Array(n), d: new Float32Array(n), p: new Uint8Array(n), t: new Float32Array(n) };
      for (let k = 0; k < n; k++) { const v = order[k], i = v % 65536; job.i[k] = i; job.at[k] = base + (v - i) / 65536e5; job.d[k] = durs[i]; job.p[k] = this.P[i]; job.t[k] = this.T[i]; }
      this.jobs.push(job);
      this.onturn(job, now, this);
      this.wake();
      return last + (o.after || 0);
    }
    angle(i, now) {
      const d = this.dur[i]; if (!d) return this.phi[i];
      const s = (now - this.t0[i]) / d; return this.phi[i] + (this.end[i] - this.phi[i]) * ease(s < 0 ? 0 : s > 1 ? 1 : s);
    }
    apply(i, p, t, now, dur) {
      const a = this.angle(i, now), front = Math.cos(a) >= 0;
      let f = front ? a : a - Math.PI, vis = front ? this.p0[i] : this.p1[i];
      if (Math.abs(f) > PARK - .03) { vis = p; f = -PARK; }            // it was edge-on: it can come up in any paint
      if (!front) this.side[i] ^= 1;
      this.phi[i] = f; this.p0[i] = vis; this.t0[i] = now;
      if (vis === p || t === PARK) { this.p1[i] = vis; this.end[i] = t; this.dur[i] = dur * .65; }
      else { this.p1[i] = p; this.end[i] = Math.PI + t; this.dur[i] = dur; }
      if (this.end[i] === this.phi[i]) this.dur[i] = 0;
      this.store(i);
      if (now + this.dur[i] > this.until) this.until = now + this.dur[i];
    }
    store(i) {
      const k = i * 4, s = this.s;
      s[k] = this.t0[i]; s[k + 1] = this.dur[i]; s[k + 2] = this.phi[i];
      s[k + 3] = this.p0[i] + 8 * this.p1[i] + 64 * Math.round((this.end[i] + Math.PI / 2) / (2 * Math.PI) * 1023) + 65536 * this.side[i];
      this.dirty = true;
    }

    /* a fingertip brushing over the discs */
    press(x, y, k) {
      this.wake();
      if (this.touch) this.also = [this.touch.x, this.touch.y];
      this.touch = { x, y, t: this.now(), k: k || .8 }; this.until = Math.max(this.until, this.now() + .6);
    }
    /* something heavy landed: the whole board shivers, outward from there */
    knock(x, y, k, after) { this.wake(); const t = this.now() + (after || 0); this.ring = { x, y, t, k }; this.until = Math.max(this.until, t + 1.1); }
    setMark(m) { this.mark = m; this.all = true; }

    /* ---- the loop: runs only while a disc is moving ---- */
    now() { return this.running ? (performance.now() - this.t00) / 1000 : 0; }
    wake() {
      if (this.running) return;
      this.running = true; this.t00 = performance.now(); this.until = 0; this.last = 0; this.prev = 0; this.frames = 0; this.late = 0;
      requestAnimationFrame(() => this.tick());
    }
    tick() {
      if (!this.running) return;
      const now = this.now();
      for (const j of this.jobs) {
        while (j.k < j.n && j.at[j.k] <= now) {
          const i = j.i[j.k];
          if (this.seen[i] <= j.g) { this.seen[i] = j.g; this.apply(i, j.p[j.k], j.t[j.k], Math.max(j.at[j.k], now - .05), j.d[j.k]); }
          j.k++;
        }
      }
      this.jobs = this.jobs.filter(j => j.k < j.n);
      // if the phone can't keep up, move at a lower resolution and finish at the full one
      if (this.prev && now - this.prev < .5) {
        if (this.area > 2500) { this.frames++; this.late += now - this.prev; }
        if (this.frames >= 4) { const avg = this.late / this.frames; this.frames = this.late = 0; if (avg > .027 && this.pitch * this.dpr * this.lowres * .7 > 7) this.fit(this.lowres * .7); }
      }
      this.prev = now;
      if (this.touch && now - this.touch.t > .6) { this.also = [this.touch.x, this.touch.y]; this.touch = null; }
      if (this.ring && now - this.ring.t > 1.1) { this.ring = null; this.all = true; }
      if (this.jobs.length || now < this.until + .02 || this.touch) { this.draw(now); requestAnimationFrame(() => this.tick()); return; }
      this.draw(now); this.settle();
    }
    settle() {
      this.running = false; this.touch = this.ring = null;
      for (let i = 0; i < this.n; i++) if (this.dur[i]) {
        if (Math.cos(this.end[i]) < -.001) { this.side[i] ^= 1; this.p0[i] = this.p1[i]; this.phi[i] = this.end[i] - Math.PI; } else this.phi[i] = this.end[i];
        this.end[i] = this.phi[i]; this.p1[i] = this.p0[i]; this.dur[i] = 0; this.t0[i] = 0; this.store(i);
      }
      if (this.lowres < 1) this.fit(1);
      if (!this.gl) this.all = true;
      if (this.all || this.also) this.draw(0);
      const f = this.after; this.after = []; f.forEach(x => x());
    }
    redraw() { this.all = true; this.dirty = true; if (!this.running) this.draw(0); }
    draw(now) {
      if (this.lost) return;
      now = now === undefined ? this.now() : now;
      if (!this.gl) return this.draw2d(now);
      const gl = this.gl, u = this.u;
      if (this.dirty) { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, TW, this.th, gl.RGBA, gl.FLOAT, this.s); this.dirty = false; }
      gl.uniform1f(u.uT, now);
      const t = this.touch; gl.uniform4f(u.uTouch, t ? t.x : 0, t ? t.y : 0, t ? now - t.t : 0, t ? t.k : 0);
      const r = this.ring && now >= this.ring.t ? this.ring : null; gl.uniform4f(u.uRing, r ? r.x : 0, r ? r.y : 0, r ? now - r.t : 0, r ? r.k : 0);
      gl.uniform1i(u.uMark, this.mark === null ? -1 : this.mark);
      const px = this.pitch * this.dpr * this.lowres, W = this.cv.width, H = this.cv.height;
      if (this.all || r) { gl.disable(gl.SCISSOR_TEST); gl.drawArrays(gl.TRIANGLES, 0, 3); this.area = this.cols * this.rows; }
      else {
        // only where something moves: the board in strips of eight rows, each as wide as it has to be
        const Z = 8, nz = Math.ceil(this.rows / Z), lo = this.lo || (this.lo = new Float32Array(64)), hi = this.hi || (this.hi = new Float32Array(64)); lo.fill(1e9); hi.fill(-1);
        const need = (x, y, r) => { for (let z = Math.max(0, (y - r) / Z | 0), e = Math.min(nz - 1, (y + r) / Z | 0); z <= e; z++) { if (x - r < lo[z]) lo[z] = x - r; if (x + r > hi[z]) hi[z] = x + r; } };
        for (let i = 0; i < this.n; i++) if (this.dur[i] && this.t0[i] + this.dur[i] >= this.last) need(this.X[i], this.Y[i], i < this.nFine ? 1.7 : i < this.L[2].base ? this.L[1].pitch * 1.2 : this.L[2].pitch * 1.2);
        if (t) need(t.x, t.y, 17); if (this.also) need(this.also[0], this.also[1], 17);
        gl.enable(gl.SCISSOR_TEST); this.area = 0;
        for (let z = 0; z < nz; z++) if (hi[z] > lo[z]) {
          const x = Math.max(0, Math.floor(lo[z] * px)), X = Math.min(W, Math.ceil(hi[z] * px)), y = Math.floor(z * Z * px), Y = Math.min(H, Math.floor((z + 1) * Z * px));
          gl.scissor(x, H - Y, X - x, Y - y); gl.drawArrays(gl.TRIANGLES, 0, 3); this.area += (hi[z] - lo[z]) * Z;
        }
      }
      this.all = false; this.also = null; this.last = now;
    }

    /* ---- no WebGL: the same discs from a sheet of small pictures ---- */
    draw2d(now) {
      const c = this.pen, px = this.pitch * this.dpr * this.lowres, all = this.all, N = 24;
      if (!this.sheet || this.sheet.px !== px) {
        const s = Math.ceil(px), cv = document.createElement('canvas'); cv.width = s * N; cv.height = s * this.paints.length; const k = cv.getContext('2d');
        this.paints.forEach((p, r) => { for (let a = 0; a < N; a++) this.oval(k, (a + .5) * s, (r + .5) * s, px * .46, a / N * Math.PI, p); });
        this.sheet = { px, s, cv };
      }
      const sh = this.sheet; c.fillStyle = this.plate;
      if (all) c.fillRect(0, 0, this.cv.width, this.cv.height);
      for (let l = 2; l >= 0; l--) {
        const Lr = this.L[l], end = Lr.base + Lr.nx * Lr.ny, P = Lr.pitch * px;
        for (let i = Lr.base; i < end; i++) {
          if (!all && !this.dur[i]) continue;
          const a = this.angle(i, now), x = this.X[i] * px, y = this.Y[i] * px, front = Math.cos(a) >= 0, f = front ? a : a - Math.PI, p = front ? this.p0[i] : this.p1[i];
          const gone = Math.abs(f) > PARK - .03;
          if (!all) { c.fillStyle = this.plate; c.fillRect(x - P / 2, y - P / 2, P + .5, P + .5); }
          if (gone) continue;
          if (l === 0) c.drawImage(sh.cv, Math.floor(((f + Math.PI) % Math.PI) / Math.PI * N) % N * sh.s, p * sh.s, sh.s, sh.s, x - sh.s / 2, y - sh.s / 2, sh.s, sh.s);
          else {
            this.oval(c, x, y, P * .43, f, this.paints[p]);
            if (this.mark === i - Lr.base) { c.strokeStyle = this.paints[1]; c.lineWidth = P * .05; c.beginPath(); c.arc(x, y, P * .472, 0, 7); c.stroke(); }
          }
        }
      }
      this.all = false;
    }
    oval(c, x, y, r, f, paint) {
      const [R, G, B] = rgb(paint), k = Math.max(.45, Math.min(1.15, (Math.abs(Math.cos(f)) * .64 - Math.sin(f) * .77) / .64 * .6 + .4));
      c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.scale(Math.max(.03, Math.abs(Math.cos(f))), 1);
      c.fillStyle = `rgb(${R * k | 0},${G * k | 0},${B * k | 0})`; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.restore();
    }
  }
  window.Board = Board; window.PARK = PARK;
})();
