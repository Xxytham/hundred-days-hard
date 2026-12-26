import { chromium, checkout, serve, ROOT } from "./repo/bench/lib.mjs";
import { seed, healthDays, duo as other, iso } from "./repo/bench/seed.mjs";
import { serve as cloud, db } from "./repo/server/local.mjs";
import fs from "node:fs"; import path from "node:path";
export { chromium, seed, db, iso, other };
export const DIR = path.dirname(new URL(import.meta.url).pathname), SH = DIR + "/shots/";
let site, br;
export async function start() { if (!fs.existsSync(DIR + "/out/index.html")) { const c = checkout("work"); fs.cpSync(c.out, DIR + "/out", { recursive: true }); c.drop(); } site = await serve(DIR + (process.env.OUT || "/out")); br = await chromium.launch(); return { site, br }; }
export async function stop() { await br.close(); site.close(); }
const REAL = Date.now; export const WED = Date.parse("2026-12-30T18:00:00-05:00");
function phoneSide({ local, frozen, ai, bridge, skip, missing }) {
  const B = (window.__b = { calls: [], bump: 0, health: "ok", log: true });
  if (frozen) { const D = Date, t0 = performance.now(), now = () => frozen + Math.floor(performance.now() - t0) + (window.__skip || 0); window.__skip = skip || 0; window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(now()); } static now() { return now(); } }; }
  if (local && !localStorage.getItem("__seeded")) { Object.entries(local).forEach(([k, v]) => localStorage.setItem(k, v)); localStorage.setItem("__seeded", "1"); }
  if (!bridge) return;
  const say = (name, ret) => (...a) => { const s = a.map(String).join("|"); if (B.calls.length < 400) B.calls.push(name + " " + s.slice(0, 200)); return typeof ret === "function" ? ret(...a) : ret; }, later = (f) => setTimeout(f, 5);
  window.AndroidBridge = {
    widgetUpdate: say("widgetUpdate"), boardFacts: say("boardFacts"), goalsSent: say("goalsSent", ""), notifyStatus: say("notifyStatus", "granted"), notifyPermission: say("notifyPermission"),
    updateApp: say("updateApp"), canInstallUpdates: say("canInstallUpdates", true), aiStatus: say("aiStatus", () => later(() => window.__aiStatus(ai ? "available" : "unavailable"))), aiDownload: say("aiDownload"),
    aiGenerate: say("aiGenerate", () => later(() => window.__aiResult({ ok: true, text: "A steady day so far. Keep the pace easy this evening and get to bed on time." }))),
    setShortcuts: say("setShortcuts"), takeShortcut: say("takeShortcut", ""), haptic: say("haptic"), boom: say("boom"), boomPower: say("boomPower"), repStart: say("repStart"), repStop: say("repStop"), setTheme: say("setTheme"), keepAwake: say("keepAwake"), repBuzz: say("repBuzz"), hdr: say("hdr"),
    saveBackup: say("saveBackup"), shareBackup: say("shareBackup"), backupInfo: say("backupInfo", "{}"), restoreBackup: say("restoreBackup"), pickText: say("pickText"), appVersion: say("appVersion", "9.9"), openUrl: say("openUrl"), shareText: say("shareText"),
    healthMissing: say("healthMissing", missing || "[]"), healthStatus: say("healthStatus", missing === "none" ? "unavailable" : "granted"), healthConnect: say("healthConnect"), healthSettings: say("healthSettings"), setHealthSource: say("setHealthSource"),
    healthSync: say("healthSync", (from, to, scope) => { if (window.__health) window.__health(from, to, B.bump).then((days) => window.__healthResult({ ok: true, days })); }),
  };
}
// opts: w,h,zoom(%),theme,frozen,bridge,days(0=fresh),tweak(data),duo,reduced,ip,ai
export async function open(o = {}) {
  o = { w: 360, h: 740, zoom: 150, frozen: WED, bridge: true, days: 0, duo: false, reduced: false, ip: "9.9.9.9", ai: false, dsf: 1, ...o };
  let local = o.local || null, data = null; const today = iso(new Date(o.frozen));
  if (o.days) { data = seed({ today, days: o.days }); if (o.theme) data.settings.theme = o.theme; if (o.tweak) o.tweak(data); const D = other(today);
    local = { "hundred-days-hard.v1": JSON.stringify(data), "hundred-days-hard.coachIntro": JSON.stringify({ started: true }), "hundred-days-hard.lastOpen": String(o.frozen - 1000), "hundred-days-hard.rowHr": "1", ...(o.duo ? { "hundred-days-hard.duo": JSON.stringify(D.mine), "hundred-days-hard.weekSeen": D.last } : {}), ...(o.theme ? { "hundred-days-hard.theme": o.theme } : {}), ...(o.more || {}) }; }
  const ctx = await br.newContext({ viewport: { width: o.w, height: o.h }, deviceScaleFactor: o.dsf, hasTouch: true, isMobile: true, locale: "en-US", timezoneId: "America/New_York", reducedMotion: o.reduced ? "reduce" : "no-preference", colorScheme: o.scheme || "light" });
  const page = await ctx.newPage(), errors = [], sent = []; page.setDefaultTimeout(6000); page.on("pageerror", (e) => errors.push(String(e.stack || e).slice(0, 600)));
  const p = { ctx, page, errors, sent, data, today, o, skipped: 0 }, t0 = REAL(); p.now = () => o.frozen + (REAL() - t0) + p.skipped;
  await ctx.route((u) => !u.href.startsWith(site.url), async (r) => {
    const q = r.request(), u = q.url(), head = { "access-control-allow-origin": "*" };
    if (u.includes("hundred-days-hard.workers.dev")) { if (p.offline) return r.abort(); const pt = new URL(u).pathname, text = q.postData() || ""; sent.push(pt + " " + text.slice(0, 100)); if (o.duo) return r.fulfill({ json: { ok: true, now: p.now(), box: null }, headers: head }); Date.now = () => p.now(); let x; try { x = cloud(q.method(), pt, text, o.ip); } finally { Date.now = REAL; } x = await x; return r.fulfill({ status: x.status, body: await x.text(), headers: { ...head, "content-type": "application/json" } }).catch(() => {}); }
    if (u.includes("api.github.com")) return r.fulfill({ json: o.releases || [], headers: head });
    if (q.resourceType() === "script") return r.fulfill({ status: 200, contentType: "text/javascript", body: "" });
    return r.fulfill({ status: 200, json: { ok: true, rows: [] }, headers: head });
  });
  if (data) await ctx.exposeFunction("__health", (f, t, b) => healthDays(data, f, t, b));
  await ctx.addInitScript(phoneSide, { local, frozen: o.frozen, ai: o.ai, bridge: o.bridge, missing: o.missing });
  await ctx.addInitScript((z) => { const add = () => { const s = document.createElement("style"); s.id = "__zoom"; s.textContent = "html{-webkit-text-size-adjust:" + z + "%!important}"; (document.head || document.documentElement).appendChild(s); }; if (document.head) add(); else new MutationObserver((m, ob) => { if (document.head) { ob.disconnect(); add(); } }).observe(document, { childList: true, subtree: true }); }, o.zoom);
  await page.goto(site.url, { waitUntil: "load" }); await page.waitForTimeout(400);
  p.zoom = (z) => page.evaluate((z) => { document.getElementById("__zoom").textContent = "html{-webkit-text-size-adjust:" + z + "%!important}"; window.dispatchEvent(new Event("resize")); }, z);
  p.tap = async (sel, ms = 250) => { await page.tap(sel); await page.waitForTimeout(ms); };
  p.snap = (n, full) => page.screenshot({ path: SH + n + ".png", fullPage: !!full });
  p.text = (s = "body") => page.evaluate((s) => (document.querySelector(s) || {}).innerText || "", s);
  p.close = () => ctx.close();
  return p;
}
export const audit = (p, o = {}) => p.page.evaluate(auditIn, o);
function auditIn(o) {
  const vw = innerWidth, out = { over: 0, sheetOver: 0, wide: [], clip: [], lap: [], small: [], low: [] };
  const vis = (e) => { const s = getComputedStyle(e); if (s.visibility === "hidden" || s.display === "none" || +s.opacity === 0) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const name = (e) => { let n = e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (typeof e.className === "string" && e.className ? "." + e.className.trim().split(/\s+/).join(".") : ""); const a = e.closest("[data-action]"); return n + (a ? "[" + a.dataset.action + "]" : ""); };
  const sheet = document.querySelector("#sheet"), root = sheet && !sheet.hidden ? sheet : document.body;
  out.over = document.scrollingElement.scrollWidth - vw; if (sheet && !sheet.hidden) out.sheetOver = sheet.scrollWidth - sheet.clientWidth;
  const inScroll = (e) => { for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (/(auto|scroll)/.test(s.overflowX) && x.scrollWidth > x.clientWidth + 1 && x.id !== "sheet") return true; } return false; };
  const all = [...root.querySelectorAll("*")].filter((e) => !e.closest("svg") && !(root === document.body && e.closest("#sheet"))).filter(vis);
  for (const e of all) { const r = e.getBoundingClientRect(); if ((r.right > vw + 1.5 || r.left < -1.5) && !inScroll(e)) { const t = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || /BUTTON|INPUT/.test(e.tagName); if (t) out.wide.push(name(e) + " " + Math.round(r.left) + ".." + Math.round(r.right) + " «" + (e.innerText || e.value || "").slice(0, 30).replace(/\n/g, " ") + "»"); }
    const s = getComputedStyle(e); if (!e.classList.contains('dsheet') && /hidden|clip/.test(s.overflowX + s.overflowY) && e.innerText && e.innerText.trim() && (e.scrollWidth > e.clientWidth + 2 && /hidden|clip/.test(s.overflowX) || e.scrollHeight > e.clientHeight + 4 && /hidden|clip/.test(s.overflowY))) out.clip.push(name(e) + " " + e.scrollWidth + "x" + e.scrollHeight + " in " + e.clientWidth + "x" + e.clientHeight + " «" + e.innerText.slice(0, 40).replace(/\n/g, " ") + "»"); }
  // text on text
  const T = []; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const e = n.parentElement; if (!e || !n.textContent.trim() || e.closest("svg,script,style,[aria-hidden=true]") || !vis(e) || (root === document.body && e.closest("#sheet"))) continue; let hid = false; for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (+s.opacity < 0.05 || s.visibility === "hidden") hid = true; } if (hid) continue; const R = document.createRange(); R.selectNodeContents(n); for (const r of R.getClientRects()) { const f = parseFloat(getComputedStyle(e).fontSize), sh = Math.max(0, (r.height - f) / 2); let L = r.left, Q = r.right; for (let x = e; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (c.overflowX !== "visible") { const y = x.getBoundingClientRect(); L = Math.max(L, y.left); Q = Math.min(Q, y.right); } } T.push({ e, l: L, r: Q, t: r.top + sh, b: r.bottom - sh, s: n.textContent.trim().slice(0, 24), fix: !!e.closest(".nav,.fab-wrap,.toast,.numpad,.wl5-foot,.ws-foot,.dock,.sheet-foot") }); } }
  if (T.length < 1500) for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const a = T[i], b = T[j]; if (a.e === b.e || a.fix !== b.fix) continue; const x = Math.min(a.r, b.r) - Math.max(a.l, b.l), y = Math.min(a.b, b.b) - Math.max(a.t, b.t); if (x > 2 && y > 3) out.lap.push("«" + a.s + "» (" + name(a.e) + ") × «" + b.s + "» (" + name(b.e) + ") " + Math.round(x) + "x" + Math.round(y)); }
  // targets
  if (o.targets) for (const e of all) if (/^(BUTTON|A|INPUT|SELECT)$/.test(e.tagName) && !e.disabled) { const r = e.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || r.width < 1) continue; const cx = r.left + r.width / 2, cy = r.top + r.height / 2; let ww = r.width, hh = r.height; const hit = (x, y) => { const q = document.elementFromPoint(x, y); return q && (q === e || e.contains(q)); }; if (hit(cx, cy)) { let u = 0, d = 0, l = 0, q = 0; while (u < 40 && hit(cx, cy - u - 1)) u++; while (d < 40 && hit(cx, cy + d + 1)) d++; while (l < 40 && hit(cx - l - 1, cy)) l++; while (q < 40 && hit(cx + q + 1, cy)) q++; hh = u + d; ww = l + q; } if (Math.min(hh, 43.5) < 43.4 || Math.min(ww, 43.5) < 43.4) out.small.push(name(e) + " " + Math.round(r.width) + "x" + Math.round(r.height) + " hit " + Math.round(ww) + "x" + Math.round(hh) + " «" + (e.innerText || e.getAttribute("aria-label") || e.value || "").slice(0, 24).replace(/\n/g, " ") + "»"); }
  // contrast
  if (o.contrast) { const cv = document.createElement("canvas").getContext("2d", { willReadFrequently: true }), rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = "#000"; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; }, mix = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1), lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
    const seen = new Set(); for (const t of T) { const chain = []; for (let x = t.e; x; x = x.parentElement) chain.push(x); let bg = rgba(getComputedStyle(document.documentElement).backgroundColor); if (!bg[3]) bg = [255, 255, 255, 1]; let op = 1; for (const x of chain.reverse()) { const s = getComputedStyle(x), c = rgba(s.backgroundColor); if (c[3] > 0) bg = mix(c, bg); op *= +s.opacity; } const st = getComputedStyle(t.e), fg = rgba(st.color); fg[3] *= op; const f = mix(fg, bg), L1 = lum(f), L2 = lum(bg), cr = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05), size = parseFloat(st.fontSize) / (o.zoom || 1), big = size >= 24 || (size >= 18.6 && +st.fontWeight >= 700); if (cr < (big ? 3 : 4.5)) { const k = name(t.e) + cr.toFixed(1); if (!seen.has(k)) { seen.add(k); out.low.push(cr.toFixed(2) + " " + Math.round(size) + "px " + name(t.e) + " «" + t.s + "» fg " + f.slice(0, 3).map(Math.round) + " bg " + bg.slice(0, 3).map(Math.round)); } } } }
  for (const k of ["wide", "clip", "lap", "small", "low"]) out[k] = [...new Set(out[k])].slice(0, o.max || 25);
  return out;
}
export const show = (n, a) => { const parts = []; if (a.over > 0) parts.push("PAGE +" + a.over); if (a.sheetOver > 0) parts.push("SHEET +" + a.sheetOver); for (const k of ["wide", "clip", "lap", "small", "low"]) if (a[k].length) parts.push(k + ":\n    " + a[k].join("\n    ")); console.log("== " + n + (parts.length ? "\n  " + parts.join("\n  ") : " clean")); };
