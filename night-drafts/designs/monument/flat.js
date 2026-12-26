/* For a browser without WebGL: the same scene drawn as flat faces on a 2D canvas. No texture and no soft light, but every
   stone is where it should be and everything still moves. */
import { THREE } from './stone.js';
const V3 = THREE.Vector3, M4 = THREE.Matrix4;

export function flatRenderer(canvas, W) {
  const g = canvas.getContext('2d'); let dpr = 1, w = 412, h = 915;
  const hull = (geo) => {                                             // a box, or a drum with sixteen sides
    if (geo.userData.hull) return geo.userData.hull; geo.computeBoundingBox(); const b = geo.boundingBox, a = b.min, c = b.max, F = [];
    if (geo.userData.round) { const n = 16, r = geo.userData.round, p = (i, y) => new V3(Math.cos(i / n * 6.2832) * r, y, Math.sin(i / n * 6.2832) * r); for (let i = 0; i < n; i++) F.push([p(i, a.y), p(i, c.y), p(i + 1, c.y), p(i + 1, a.y)]); F.push(Array.from({ length: n }, (_, i) => p(-i, c.y))); }
    else { const v = (x, y, z) => new V3(x ? c.x : a.x, y ? c.y : a.y, z ? c.z : a.z); F.push([v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1)], [v(1, 0, 0), v(0, 0, 0), v(0, 1, 0), v(1, 1, 0)], [v(1, 0, 1), v(1, 0, 0), v(1, 1, 0), v(1, 1, 1)], [v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0)], [v(0, 1, 1), v(1, 1, 1), v(1, 1, 0), v(0, 1, 0)], [v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1)]); }
    return geo.userData.hull = F;
  };
  const css = (c, k = 1) => { const q = [c.r, c.g, c.b].map(v => Math.round(255 * Math.min(1, Math.pow(Math.max(0, v * k), 1 / 2.2)))); return `rgb(${q})`; };
  const m = new M4(), n = new V3(), e1 = new V3(), e2 = new V3(), to = new V3(), base = new THREE.Color(), lit = new THREE.Color();
  const seen = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  function render(scene, cam) {
    const { rig, sun, hemi, sky, sunDir } = W; g.setTransform(dpr, 0, 0, dpr, 0, 0); scene.updateMatrixWorld();
    const gym = cam.position.y < -100, py = rig.pose.py - Math.tan(rig.pose.pitch || 0) * rig.pose.f * -1, hor = Math.max(-50, Math.min(h + 50, py));
    if (gym) { g.fillStyle = '#2c6069'; g.fillRect(0, 0, w, h); }
    else {
      const k = g.createLinearGradient(0, 0, 0, Math.max(1, hor)); k.addColorStop(0, css(sky.a)); k.addColorStop(0.55, css(sky.b)); k.addColorStop(1, css(sky.c)); g.fillStyle = k; g.fillRect(0, 0, w, Math.max(0, hor));
      const q = g.createLinearGradient(0, hor, 0, h); q.addColorStop(0, css(sky.c, 0.8)); q.addColorStop(0.12, sun.intensity > 4 ? '#a8763f' : '#c89a4a'); q.addColorStop(1, sun.intensity > 4 ? '#8d5f33' : '#b5873c'); g.fillStyle = q; g.fillRect(0, hor, w, h);
    }
    const list = [];
    scene.traverse((o) => {
      if (!o.isInstancedMesh || !seen(o)) return; const u = o.material.userData.u, F = hull(o.geometry), layer = o.userData.layer || 0; base.copy(u.mLight.value).lerp(u.mDark.value, 0.35);
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m); m.premultiply(o.matrixWorld); const tint = o.geometry.attributes.iData.getW(i);
        F.forEach((f, fi) => {
          if (o.geometry.userData.cut && fi < 2) f = f.map(v => v.x > 0 ? v.clone().setX(o.geometry.userData.cut) : v);
          const P = f.map(v => v.clone().applyMatrix4(m)); n.crossVectors(e1.subVectors(P[1], P[0]), e2.subVectors(P[2], P[1])).normalize(); if (!n.lengthSq()) return;
          const mid = P[0].clone().add(P[2]).multiplyScalar(0.5); to.subVectors(cam.position, mid); if (n.dot(to) <= 0) return;
          const a = to.applyMatrix3(new THREE.Matrix3().setFromMatrix4(cam.matrixWorldInverse)); if (-a.z > -0.3 && a.z < 0.3) return;
          const d = Math.max(0, n.dot(sunDir)) * sun.intensity * 0.3, up = n.y * 0.5 + 0.5; lit.copy(hemi.groundColor).lerp(hemi.color, up).multiplyScalar(0.42).add(sun.color.clone().multiplyScalar(d)); lit.multiply(base).multiplyScalar(tint);
          const no = fi === 0 && u.mPainted.value ? o.geometry.attributes.iData.getY(i) * 5 : 0; list.push({ z: a.length(), layer, c: css(lit), p: P.map(v => rig.to(v)), no });
        });
      }
    });
    list.sort((a, b) => a.layer - b.layer || b.z - a.z); const lip = W.lip;
    let walled = !gym; g.lineJoin = 'round';
    for (const f of list) {
      if (!walled && f.layer >= 5) { walled = true; g.fillStyle = '#d0a057'; g.fillRect(0, lip - 26, w, h); g.fillStyle = '#c4934a'; g.fillRect(0, lip, w, h); }
      g.beginPath(); f.p.forEach((q, i) => i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)); g.closePath(); g.fillStyle = f.c; g.fill(); g.strokeStyle = 'rgba(40,26,16,.28)'; g.lineWidth = 0.7; g.stroke();
      if (f.no) { const k = f.p[0].y - f.p[3].y; g.fillStyle = '#e9dcc0'; g.font = `700 ${k * 0.68}px "Afacad Flux", sans-serif`; g.textBaseline = 'middle'; g.fillText(f.no, f.p[0].x + k * 0.45, f.p[0].y - k * 0.48); }
    }
  }
  return { flat: true, shadowMap: {}, info: { render: {} }, setPixelRatio(d) { dpr = d; }, getPixelRatio: () => dpr, setSize(a, b) { w = a; h = b; canvas.width = Math.round(a * dpr); canvas.height = Math.round(b * dpr); }, render, compile() {} };
}
