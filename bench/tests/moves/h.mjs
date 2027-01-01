// Shared by this folder's scripts: opens the app with a pretend phone whose sensors the test drives
import * as L from "../../lib.mjs";
export { L };
import { OUT } from "../out.mjs"; export const O = OUT + "moves-";
export const at = Date.parse("2026-12-24T16:40:00-05:00");
export const low = (n) => (st) => Object.values(st.days).forEach((d) => d.workout && d.workout.exercises.forEach((e) => { if (/push-ups?$/i.test(e.name)) { e.setList.forEach((y) => (y.r = Math.min(y.r, n))); e.reps = n; } }));
const zoomed = (z) => addEventListener("DOMContentLoaded", () => { const e = document.createElement("style"); e.textContent = "html{-webkit-text-size-adjust:" + z + "%!important}"; document.head.append(e); dispatchEvent(new Event("resize")); });
const sensors = () => { const B = window.AndroidBridge; if (!B) return; window.__log = []; const say = (n) => (...a) => { window.__log.push([Math.round(performance.now()), n, ...a]); };
  B.repStart = () => { window.__log.push([Math.round(performance.now()), "repStart"]); window.__s = { near: 0, lux: 300, flat: 0, ...(window.__s0 || {}) }; clearInterval(window.__beat); window.__beat = setInterval(() => window.__rep && window.__rep(__s.near, __s.lux, __s.flat), 100); }; B.repStop = () => { window.__log.push([Math.round(performance.now()), "repStop"]); clearInterval(window.__beat); }; B.repBuzz = say("repBuzz"); B.boomPower = say("boomPower"); B.feel = say("feel"); B.feelStop = say("feelStop"); B.hdr = say("hdr"); };
export async function env() { const c = L.checkout(process.env.REF || "work"), s = await L.serve(c.out), b = await L.chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }); return { c, s, b, end: async () => { await b.close(); s.close(); c.drop(); } }; }
export async function app(e, x = {}) {
  const more = { "hundred-days-hard.seenHistory": "1", "hundred-days-hard.repHow": "1", "hundred-days-hard.seenTray": "1", ...(x.ls || {}) };
  const o = await L.open(e.b, e.s.url, { days: 34, frozen: at, runs: true, scale: 1, theme: "onyx", edit: low(x.low || 8), ...x, more }), p = o.page; p.setDefaultTimeout(4000);
  if (x.zoom) await o.ctx.addInitScript(zoomed, x.zoom);
  if (!x.web) await o.ctx.addInitScript(sensors);
  if (x.init) await o.ctx.addInitScript(x.init, x.arg);
  await p.goto(e.s.url); await p.waitForTimeout(x.wait || 1800);
  const near = async (gap = 390, down = 120) => { await p.evaluate(() => { __s.near = 1; __rep(1, 40, 1); }); await p.waitForTimeout(down); await p.evaluate(() => { __s.near = 0; __rep(0, 300, 1); }); await p.waitForTimeout(gap); };
  const flat = (v) => p.evaluate((v) => { __s.flat = v; }, v);
  const wide = () => p.evaluate(() => [...document.querySelectorAll("#tray *, #rep *, #main *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1) && !e.closest("svg, .eg, .xglass, .gstrip, .rep-old, .rep-st, [data-off]") && !e.matches(".rep-glint"); }).map((e) => e.className || e.tagName).slice(0, 6));
  const txt = (s = "#rep") => p.evaluate((s) => (document.querySelector(s) || {}).innerText || "", s);
  const day = (d = "2026-12-24") => p.evaluate((d) => { const a = JSON.parse(localStorage["hundred-days-hard.v1"]), w = JSON.parse(localStorage["hundred-days-hard.v1.new"] || "{}"); return (w.days && w.days[d]) || a.days[d] || {}; }, d);
  return { ...o, p, near, flat, wide, txt, day, shot: (n) => p.screenshot({ path: O + n + ".png" }) };
}
// A picture of several pictures side by side
export async function sheet(e, files, out, w = 300) {
  const ctx = await e.b.newContext({ viewport: { width: files.length * (w + 10) + 10, height: 400 } }), p = await ctx.newPage(), fs = await import("node:fs");
  await p.setContent('<body style="margin:0;background:#777;display:flex;gap:10px;padding:10px;align-items:flex-start;width:max-content">' + files.map((f) => '<figure style="margin:0;font:12px sans-serif"><img style="width:' + w + 'px;display:block" src="data:image/png;base64,' + fs.readFileSync(O + f + ".png").toString("base64") + '">' + f + "</figure>").join("") + "</body>");
  await p.waitForTimeout(100); await p.screenshot({ path: O + out + ".png", fullPage: true }); await ctx.close();
}
// A stand-in for FX until the real one is in: draws the number on a canvas and says what was asked of it
export const fakeFX = () => { window.__fx = []; let c = null, raf = 0; const F = { ok: true, warm(h) { if (!c) { c = document.createElement("canvas"); } if (c.parentNode !== h) h.appendChild(c); window.__fx.push(["warm"]); },
  play(o) { F.warm(document.querySelector(".rep-fx")); window.__fx.push(["play", o]); return F.run(o, 1000); }, finale(o) { F.warm(document.querySelector(".rep-fx")); window.__fx.push(["finale", o]); return F.run(o, 2000); },
  run(o, ms) { const h = c.parentNode, g = c.getContext("2d"); c.width = h.offsetWidth; c.height = h.offsetHeight; const col = "rgb(" + (o.color || [1, 0.8, 0]).map((v) => Math.round(v * 255)).join() + ")", t0 = performance.now(); cancelAnimationFrame(raf); const f = (t) => { const p = Math.min(1, (t - t0) / ms); g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = col; g.globalAlpha = 0.5; for (let i = 0; i < 9; i++) g.fillRect(c.width * (((i * 37) % 100) / 100), c.height * (0.2 + 0.8 * ((p * 2 + i * 0.13) % 1)), 40, 40); g.globalAlpha = 1; g.textAlign = "center"; g.textBaseline = "middle"; const l = String(o.text).split("\n"); l.forEach((s, i) => { g.font = "900 " + Math.min(300, 620 / s.length) + "px 'Schibsted Grotesk'"; g.fillText(s, c.width / 2, c.height * (0.46 + (i - (l.length - 1) / 2) * 0.2)); }); if (p < 1) raf = requestAnimationFrame(f); }; f(t0); return { ms, hits: [[80, 0.8], [400, 0.4]] }; },
  stop() { cancelAnimationFrame(raf); window.__fx.push(["stop"]); }, off() { cancelAnimationFrame(raf); if (c) c.remove(); c = null; window.__fx.push(["off"]); }, scenes: [] }; Object.defineProperty(window, "FX", { get: () => F, set() {} }); };
// A stand-in for MOVE: the test says when a rep happens
export const fakeMOVE = () => { let cb = null, S = null, tm = 0; window.__mv = { g: [0, 9.8, 0.5], on: 0, ask: 0, ok: true }; const M = { can: true, ask() { __mv.ask++; return Promise.resolve(__mv.ok); }, listen(f) { cb = f; __mv.on++; clearInterval(tm); tm = setInterval(() => cb && cb(Date.now(), ...__mv.g, 0, 0, 0), 60); }, stop() { cb = null; clearInterval(tm); __mv.off = 1; }, sense(k, o) { let rest = false, one = null; S = { ...o, rep(t, i) { if (!rest) return o.rep(t, i); if (one && t - one[0] < 8000) { const q = one; one = null; rest = false; o.rep(...q); o.rep(t, i); } else one = [t, i]; } }; __mv.kind = k; return Object.assign(() => {}, { rest(x) { rest = x; one = null; } }); }, jump(o) { window.__jp = (cm) => o.jump(cm, Date.now()); return () => {}; }, plank(o) { window.__pk = o; return () => {}; }, canSay: true, say(t) { if (t) (window.__said = window.__said || []).push(t); }, quiet() {} }; Object.defineProperty(window, "MOVE", { get: () => M, set() {} });
  window.__rp = async (n, ms = 500, x = {}) => { for (let i = 0; i < n; i++) { for (let p = 0; p <= 1; p += 0.25) { S.depth(p); await new Promise((r) => setTimeout(r, ms / 9)); } for (let p = 0.75; p >= 0; p -= 0.25) { S.depth(p); await new Promise((r) => setTimeout(r, ms / 9)); } S.rep(Date.now(), { ms, deep: 1, ...x }); } }; window.__nt = (w) => S.note(w); window.__dp = (p) => S.depth(p); };
