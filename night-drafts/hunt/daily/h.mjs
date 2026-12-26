import { chromium, checkout, serve, open as open0 } from "/home/user/hundred-days-hard/.claude/worktrees/duo/bench/lib.mjs";
import fs from "node:fs";
const D = "/tmp/claude-0/s/281947574795/scratchpad/hunt/daily";
export const at = (s) => Date.parse(s + "-05:00");
export async function boot(opt = {}, tweak) {
  const c = checkout("work"), s = await serve(c.out), browser = await chromium.launch();
  const mk = async (o, tw) => { const p = await open0(browser, s.url, { days: 60, frozen: at("2026-12-30T18:00:00"), runs: true, ...o }); 
    if (tw) await p.ctx.addInitScript(tw);
    if (o && o.vp) await p.page.setViewportSize(o.vp);
    await p.page.goto(s.url, { waitUntil: "load" }); await p.page.waitForTimeout(900); H(p, s.url); if (o && o.text) await p.page.addStyleTag({ content: `html{-webkit-text-size-adjust:${o.text}%!important;text-size-adjust:${o.text}%!important}` }); return p; };
  const p = await mk(opt, tweak);
  return { p, mk, url: s.url, browser, end: async () => { await browser.close(); s.close(); c.drop(); } };
}
export function H(p, url) {
  const g = p.page;
  p.w = (ms) => g.waitForTimeout(ms);
  p.tap = async (sel, ms = 250, i = 0) => { const l = g.locator(sel).nth(i); await l.scrollIntoViewIfNeeded({ timeout: 2500 }).catch(() => {}); await l.tap({ timeout: 2500 }); await p.w(ms); };
  p.try = async (sel, ms, i) => { try { await p.tap(sel, ms, i); return true; } catch (e) { return false; } };
  p.txt = (sel = "#sheet") => g.evaluate((s) => (document.querySelector(s) || {}).innerText || "", sel);
  p.shot = (n) => g.screenshot({ path: `${D}/shots/${n}.png` });
  p.st = () => g.evaluate(() => { const v = JSON.parse(localStorage.getItem("hundred-days-hard.v1")), j = JSON.parse(localStorage.getItem("hundred-days-hard.v1.new") || "null"); if (j) { if (j.settings) v.settings = j.settings; if (j.goals) v.goals = j.goals; Object.assign(v.days, j.days || {}); } return v; });
  p.day = async (d) => (await p.st()).days[d];
  p.kill = async () => { await g.evaluate(() => { Storage.prototype.setItem = () => {}; Storage.prototype.removeItem = () => {}; }); await g.goto("about:blank"); await g.goto(url, { waitUntil: "load" }); await p.w(900); };
  p.leave = () => g.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); document.dispatchEvent(new Event("visibilitychange")); });
  p.come = () => g.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => false }); document.dispatchEvent(new Event("visibilitychange")); window.__onResume(); });
  p.toast = () => g.evaluate(() => { const t = document.getElementById("toast"); return t.hidden ? "" : t.innerText; });
  p.back = async (ms = 300) => { const r = await g.evaluate(() => window.__appBack()); await p.w(ms); return r; };
  p.hold = async (sel, ms = 700, i = 0) => { const b = await g.locator(sel).nth(i).boundingBox(); const x = b.x + b.width / 2, y = b.y + b.height / 2; await p.cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await p.w(ms); await p.cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await p.w(350); };
  p.start = async (type) => { await p.tap("#fab"); await p.tap(`#fab-menu [data-type="${type}"]`, 400); for (let i = 0; i < 8 && !(await g.$('[data-action="plan-start"]')); i++) await p.tap('[data-action="plan-next"]', 120); await p.tap('[data-action="plan-start"]', 500); };
  p.keys = async (s) => { for (const k of String(s)) await p.tap(`.wl5-pad [data-action="np-key"][data-k="${k}"]`, 40); };
  p.wide = () => g.evaluate(() => [document.scrollingElement.scrollWidth, innerWidth, document.querySelector("#sheet").scrollWidth, document.querySelector("#sheet").clientWidth]);
}
export const fmtW = (w) => w && w.type + (w.saved ? " saved" : " draft") + (w.startedAt ? " " + Math.round(((w.savedAt || 0) - w.startedAt) / 60000) + "min" : "") + "\n" + w.exercises.map((e) => "  " + e.name + (e.unit !== "lb" ? " " + e.unit : "") + " [" + e.weight + "x" + e.reps + " n" + e.sets + "]: " + e.setList.map((x) => (x.done === false ? "(" : "") + x.w + "x" + x.r + (x.kind ? x.kind[0] : "") + (x.rir != null ? "/" + x.rir : "") + (x.done === false ? ")" : "")).join(" ") + (e.last ? "   last " + e.last.map((x) => x.w + "x" + x.r).join(",") : "")).join("\n");
export async function later(p, mk, when, opt = {}) { const store = await p.page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
  const q = await mk({ frozen: at(when), ...opt }); await q.page.evaluate((o) => { localStorage.clear(); Object.entries(o).forEach(([k, v]) => localStorage.setItem(k, v)); }, store); await q.page.reload(); await q.w(900); return q; }
export const X = '#sheet [data-action="close-sheet"]';
export const flat = (s) => s.replace(/\n+/g, " | ");
process.on("uncaughtException", (e) => { console.log("STOPPED: " + String(e.message).split("\n").slice(0, 3).join(" ") + "\n" + String(e.stack).split("\n").filter((x) => /t\d+\w*\.mjs/.test(x)).join("\n")); process.exit(1); });
process.on("unhandledRejection", (e) => { throw e; });
export async function seed(q, f, arg) { await q.page.evaluate(() => { for (const t of ["pagehide", "visibilitychange"]) window.addEventListener(t, (e) => e.stopImmediatePropagation(), true); }); await q.page.evaluate(([src, arg]) => { const v = JSON.parse(localStorage.getItem("hundred-days-hard.v1")); const j = JSON.parse(localStorage.getItem("hundred-days-hard.v1.new") || "null"); if (j) { if (j.settings) v.settings = j.settings; if (j.goals) v.goals = j.goals; Object.assign(v.days, j.days || {}); } (0, eval)("(" + src + ")")(v, arg); localStorage.removeItem("hundred-days-hard.v1.new"); localStorage.setItem("hundred-days-hard.v1", JSON.stringify(v)); Storage.prototype.setItem = () => {}; Storage.prototype.removeItem = () => {}; }, [String(f), arg]); await q.page.reload(); await q.w(900); }
export async function finishAll(p) { for (let i = 0; i < 60; i++) { if (await p.page.$('.wl5-tick:not(.on)')) { await p.tap('.wl5-tick:not(.on)', 50); continue; } const f = await p.page.$('.wl-foot button'); if (!f) break; const a = await f.getAttribute("data-action"); if (a === "wl-finish") { await p.tap(".wl-foot button", 700); return true; } await p.tap(".wl-foot button", 420); } return false; }
export const skip = (q, min) => q.page.evaluate((m) => { window.__skip = (window.__skip || 0) + m * 60000; }, min);
