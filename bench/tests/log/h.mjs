// Shared: opens the worktree's app with a workout going, and helpers to drive the log
import * as L from "../../lib.mjs"; import { OUT as DIR } from "../out.mjs"; export { L };
export const OUT = DIR + "log-";
let fails = 0, n = 0;
export const ok = (name, t, v) => { n++; if (!t) { fails++; console.log("FAIL " + name + (v !== undefined ? " -> " + JSON.stringify(v).slice(0, 400) : "")); } };
export const sum = () => console.log((n - fails) + " of " + n + " fine");
export async function setup(ref = "work") { const b = await L.chromium.launch(), c = L.checkout(ref), s = await L.serve(c.out); return { b, url: s.url, end: async () => { await b.close(); s.close(); c.drop(); } }; }
export async function app(E, opt = {}) {
  const o = await L.open(E.b, E.url, { days: opt.days || 34, theme: opt.theme || "onyx", scale: opt.scale || 2, size: opt.size, reduced: opt.reduced, web: opt.web, edit: opt.edit, duo: opt.duo, frozen: opt.frozen === undefined ? new Date(2026, 11, 28, 17, 5).getTime() : opt.frozen, runs: opt.runs !== false, more: { "hundred-days-hard.seenHistory": "1", "hundred-days-hard.seenTray": "1", ...(opt.more || {}) } });
  const p = o.page; p.setDefaultTimeout(5000);
  await o.ctx.addInitScript((init) => { window.calls = []; const B = window.AndroidBridge; if (B) ["feel", "feelStop", "liveUpdate", "liveEnd"].forEach((k) => { const f = B[k]; B[k] = (...a) => { window.calls.push([k, ...a, Math.round(performance.now())]); return f ? f(...a) : undefined; }; }); if (init) (0, eval)(init); }, opt.init || "");
  if (opt.zoom) await o.ctx.addInitScript((z) => { const f = () => { const e = document.createElement("style"); e.textContent = "html{-webkit-text-size-adjust:" + z + "%!important}"; document.documentElement.appendChild(e); }; document.documentElement ? f() : new MutationObserver((m, x) => { if (document.documentElement) { x.disconnect(); f(); } }).observe(document, { childList: true }); }, opt.zoom);
  await p.goto(E.url); await p.waitForTimeout(opt.wait || 900);
  const q = {
    o, p, errors: o.errors,
    tap: async (sel, ms = 120) => { await p.click(sel); await p.waitForTimeout(ms); },
    shot: (k, clip) => p.screenshot({ path: OUT + k + ".png", ...(clip ? { clip } : {}) }),
    start: async (type) => { await p.click('.tab[data-tab="today"]'); await p.waitForTimeout(250); await p.click('[data-action="start-workout"][data-type="' + type + '"]'); await p.waitForTimeout(200); for (let i = 0; i < 8; i++) { const st = await p.$('[data-action="plan-start"]'); if (st) { await st.click(); break; } await p.click('[data-action="plan-next"]'); await p.waitForTimeout(60); } await p.waitForTimeout(350); },
    ls: (k) => p.evaluate((k) => localStorage.getItem("hundred-days-hard." + k), k),
    today: () => p.evaluate(() => { const k = "hundred-days-hard.v1", a = JSON.parse(localStorage.getItem(k)), b = JSON.parse(localStorage.getItem(k + ".new") || "null"); const d = new Date(); const t = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); return (b && b.days && b.days[t]) || a.days[t]; }),
    calls: () => p.evaluate(() => window.calls), close: () => o.close(),
  };
  return q;
}
import fs from "node:fs";
// Films the page for ms after doing f: frames as pictures with their time, laid out as one sheet
export async function film(q, name, f, ms, { every = 70, cols = 8, crop = null, h = 640 } = {}) {
  const cdp = await q.p.context().newCDPSession(q.p), fr = []; let t0 = 0;
  cdp.on("Page.screencastFrame", (e) => { fr.push([Date.now(), e.data]); cdp.send("Page.screencastFrameAck", { sessionId: e.sessionId }).catch(() => {}); });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 85, everyNthFrame: 1 }); await q.p.waitForTimeout(150);
  t0 = Date.now(); await f(); await q.p.waitForTimeout(ms); await cdp.send("Page.stopScreencast");
  const dir = OUT + "film/"; fs.mkdirSync(dir, { recursive: true }); const list = []; let last = -1e9;
  fr.forEach(([t, d]) => { if (t < t0 - 20 || t - last < every) return; last = t; const p = dir + name + "-" + list.length + ".jpg"; fs.writeFileSync(p, Buffer.from(d, "base64")); list.push([p, t - t0]); });
  fs.writeFileSync(dir + name + ".json", JSON.stringify({ list, cols, crop, h, out: OUT + name + ".png" }));
  console.log(name, fr.length + " frames, kept " + list.length); return list.length;
}
