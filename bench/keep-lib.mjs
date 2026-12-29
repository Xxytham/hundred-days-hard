// A phone whose storage lives on, whichever version of the app is opened on it, with a clock that can be moved, and the real server on
// this computer. Used by keep.mjs
import { chromium, checkout, serve, scores, told } from "./lib.mjs"; import { seed, healthDays, duo as other, add as addDay, iso } from "./seed.mjs"; import { serve as cloud, db } from "../server/local.mjs";
export { chromium, serve, scores, told, seed, healthDays, other, addDay, iso, cloud, db };
export const REAL = Date.now, K = "hundred-days-hard.", V1 = K + "v1", NEW = V1 + ".new";
export const at = (s) => Date.parse(s + "-05:00"); // New York, winter
const srv = {}; export const site = async (v) => { if (!srv[v]) { const c = checkout(v); srv[v] = Object.assign(await serve(c.out), { drop: c.drop }); } return srv[v]; }; export const shutAll = () => Object.values(srv).forEach((s) => { s.close(); s.drop(); }); // v: "work", or any version by its commit
let bad = 0; export const count = () => bad;
export const ok = (n, yes, more) => { if (!yes) bad++; console.log((yes ? "ok   " : "BAD  ") + n + (yes || more == null ? "" : ": " + (typeof more === "string" ? more : JSON.stringify(more)).slice(0, 1500))); return yes; };
function bridgeIn({ web, local }) {
  const D = Date, off = () => window.__off || 0; window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off()); } static now() { return D.now() + off(); } };
  if (location.protocol === "about:") return;
  try { if (!localStorage.getItem("__seeded")) { Object.entries(local).forEach(([k, v]) => localStorage.setItem(k, v)); localStorage.setItem("__seeded", "1"); } } catch (e) { return; }
  for (const t of ["pagehide", "visibilitychange"]) window.addEventListener(t, (e) => { if (window.__dead) e.stopImmediatePropagation(); }, true);
  const B = (window.__b = { calls: [], bk: null, n: 0 });
  if (web) return;
  const say = (name, ret) => (...a) => { if (name === "widgetUpdate" || name === "duo" || name === "live") B[name] = a[0]; if (name === "saveBackup") { B.bk = a[0]; B.n++; } return typeof ret === "function" ? ret(...a) : ret; };
  const later = (f) => setTimeout(f, 5);
  window.AndroidBridge = {
    widgetUpdate: say("widgetUpdate"), duo: say("duo"), goalsSent: say("goalsSent", ""), notifyStatus: say("notifyStatus", "granted"), notifyPermission: say("notifyPermission"),
    alerts: say("alerts", '{"ok":true,"off":[],"held":false,"bg":true,"last":0,"n":0}'), alertsFix: say("alertsFix"), alertsShow: say("alertsShow"),
    updateApp: say("updateApp"), canInstallUpdates: say("canInstallUpdates", true), aiStatus: say("aiStatus", () => later(() => window.__aiStatus("unavailable"))), aiDownload: say("aiDownload"), aiGenerate: say("aiGenerate"),
    setShortcuts: say("setShortcuts"), takeShortcut: say("takeShortcut", ""), feel: say("feel"), feelStop: say("feelStop"), feelAbout: say("feelAbout", "test"), repStart: say("repStart", () => { window.__s = { near: 0, lux: 300, flat: 0 }; clearInterval(window.__beat); window.__beat = setInterval(() => window.__rep && window.__rep(window.__s.near, window.__s.lux, window.__s.flat), 100); }), repStop: say("repStop", () => clearInterval(window.__beat)), setTheme: say("setTheme"), keepAwake: say("keepAwake"), repBuzz: say("repBuzz"), hdr: say("hdr"),
    saveBackup: say("saveBackup"), shareBackup: say("shareBackup"), backupInfo: say("backupInfo", "{}"), restoreBackup: say("restoreBackup"), pickText: say("pickText"), appVersion: say("appVersion", "9.9"), openUrl: say("openUrl"), shareText: say("shareText"), liveShow: say("liveShow"), live: say("live"), liveEnd: say("liveEnd"), liveLog: say("liveLog", () => window.__liveLog || "[]"), liveTaken: say("liveTaken", () => { window.__liveLog = "[]"; }),
    healthMissing: say("healthMissing", "[]"), healthStatus: say("healthStatus", "granted"), healthConnect: say("healthConnect"), healthSettings: say("healthSettings"), healthRoutes: say("healthRoutes"), setHealthSource: say("setHealthSource"),
    healthSync: say("healthSync", (from, to) => { const D = JSON.parse(localStorage.getItem("__health") || "null"); setTimeout(() => window.__healthResult(D ? { ok: true, days: D.days } : { ok: false, error: "none" }), D ? D.ms : 5); }),
  };
}
// room: phones on one network with one clock. off = how far ahead of the real clock it is
export const room = (ip, now) => ({ ip, off: now - REAL() });
export async function phone(browser, R, name, { v = "work", days = 40, edit, web = false, data, size, more = {}, theme = "onyx", big = 1.3 } = {}) {
  const s = await site(v), first = s.url, now = REAL() + R.off, today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(now);
  data = data || seed({ today, days }); if (edit) edit(data, today); if (theme) data.settings.theme = theme;
  const local = data === "none" ? {} : { [V1]: JSON.stringify(data), [K + "lastOpen"]: today, [K + "rowHr"]: "1", [K + "testNo"]: data.settings.startDate + ":" + [1, 25, 50, 75, 100].filter((x) => x <= days).pop(), ...(theme ? { [K + "theme"]: theme } : {}), [K + "coachIntro"]: JSON.stringify({ started: true }), ...more };
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: size || { width: 412, height: 915 }, hasTouch: true, isMobile: true, locale: "en-US", timezoneId: "America/New_York" });
  const p = { ctx, name, R, v, errors: [], sent: [], data, today, url: first, web, skew: 0 };
  await ctx.route((u) => !u.href.startsWith(first), (r) => { const u = r.request().url(), head = { "access-control-allow-origin": "*" }; if (u.includes("api.github.com")) return r.fulfill({ json: [], headers: head }); if (r.request().resourceType() === "script") return r.fulfill({ status: 200, contentType: "text/javascript", body: "" }); return r.fulfill({ status: 200, json: { ok: true, rows: [] }, headers: head }); });
  await ctx.route(first + "**", async (r) => { const u = r.request().url().replace(first, (await site(p.v)).url), x = await fetch(u); return r.fulfill({ status: x.status, contentType: x.headers.get("content-type") || undefined, body: Buffer.from(await x.arrayBuffer()) }).catch(() => {}); });
  await ctx.route("https://board.hundred-days-hard.workers.dev/**", async (r) => {
    const q = r.request(), pa = new URL(q.url()).pathname, text = q.postData() || ""; if (p.offline) return r.abort(); p.sent.push(pa + " " + text);
    Date.now = () => REAL() + R.off; const a = cloud(q.method(), pa, text, R.ip); Date.now = REAL; const x = await a, body = await x.text(); if (p.lag) await new Promise((f) => setTimeout(f, p.lag));
    return r.fulfill({ status: x.status, body, headers: { "access-control-allow-origin": "*", "content-type": "application/json" } }).catch(() => {});
  });
  await ctx.addInitScript(bridgeIn, { web, local }); await ctx.addInitScript((o) => { window.__off = o; }, R.off);
  if (big > 1) await ctx.addInitScript((k) => { const go = () => { const e = document.createElement("style"); e.textContent = "html{-webkit-text-size-adjust:" + k * 100 + "%!important}"; document.head.appendChild(e); }; if (document.head) go(); else addEventListener("DOMContentLoaded", go); }, big);
  p.page = await ctx.newPage(); p.page.on("pageerror", (e) => { const m = String(e.stack || e); if (!/SecurityError/.test(m)) p.errors.push(p.v + ": " + m); });
  await p.page.goto(first, { waitUntil: "load" }); await p.page.waitForTimeout(500);
  p.close = () => ctx.close(); return p;
}
export const nap = (p, ms) => p.page.waitForTimeout(ms);
// The clock of the whole room, moved on (while the app is open, too)
export const later = async (R, ms, ...l) => { R.off += ms; await Promise.all(l.map(async (p) => { await p.ctx.addInitScript((o) => { window.__off = o; }, R.off + p.skew); await p.page.evaluate((o) => { window.__off = o; }, R.off + p.skew); })); };
export const to = (R, now, ...l) => later(R, now - (REAL() + R.off), ...l);
// Closed (nicely, or killed) and opened again, by this or another version
export const again = async (p, v, { kill = false, wait = 600 } = {}) => { if (kill) await p.page.evaluate(() => { window.__dead = true; }); await p.page.goto("about:blank").catch(() => {}); if (v) p.v = v; await p.page.goto(p.url, { waitUntil: "load" }); await nap(p, wait); };
export const act = (p, sel) => p.page.evaluate((q) => { const e = [...document.querySelectorAll(q)].find((x) => x.getClientRects().length); if (e) e.click(); return !!e; }, sel);
export const press = async (p, a, ms = 200, d = {}) => { await p.page.evaluate(([x, d]) => { const b = document.createElement("button"); b.dataset.action = x; Object.assign(b.dataset, d); document.body.appendChild(b); b.click(); b.remove(); }, [a, d]); await nap(p, ms); };
export const text = (p, sel = "#sheet") => p.page.evaluate((q) => { const e = document.querySelector(q); return e && !e.hidden ? e.innerText.replace(/\s+/g, " ").trim() : ""; }, sel);
export const wait = (p, f, arg, ms = 9000) => p.page.waitForFunction(f, arg, { timeout: ms }).then(() => true, () => false);
export const get = (p, k) => p.page.evaluate((k) => localStorage.getItem(k), K + k);
export const store = (p) => p.page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) o[localStorage.key(i)] = localStorage.getItem(localStorage.key(i)); return o; });
// What an open would find: the whole copy with the newer pieces on it
export const kept = async (p) => { const o = await store(p), a = JSON.parse(o[V1] || "null") || { days: {} }, n = JSON.parse(o[NEW] || "null"); if (n) { const nw = (x, y) => x && (n.rev === a.rev || !y || (x.updatedAt || 0) > (y.updatedAt || 0)); if (nw(n.settings, a.settings)) a.settings = n.settings; if (nw(n.goals, a.goals)) a.goals = n.goals; Object.keys(n.days || {}).forEach((k) => { if (nw(n.days[k], a.days[k])) a.days[k] = n.days[k]; }); } return a; };
// Two things that should be the same: where they aren't
export function diff(a, b, at = "", out = []) { if (out.length > 30) return out; if (a === b) return out; if (a && b && typeof a === "object" && typeof b === "object") { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], at + "." + k, out); return out; } out.push(at + ": " + JSON.stringify(a) + " -> " + JSON.stringify(b)); return out; }
export const links = async (p) => { const o = await store(p); return ["duo", "duo2"].map((k) => JSON.parse(o[K + k] || "null")); };
export const news = async (R, ...l) => { for (let i = 0; i < 3; i++) for (const p of l) { await later(R, 3000, ...l); await p.page.evaluate(() => window.__onResume && window.__onResume()); await nap(p, 700); } };
export const race = (p) => p.page.evaluate(() => { try { return JSON.parse(window.__b.widgetUpdate).race; } catch (e) { return null; } });
export const form = async (p) => { await press(p, "lb-pair", 300); if (await p.page.$("#pr-name")) { await p.page.fill("#pr-name", p.name); await p.page.click('#sheet [type="submit"]'); await nap(p, 300); } };
export const pair = async (a, b) => { await form(a); await form(b); for (const p of [a, b]) if (!(await wait(p, () => document.querySelector('#sheet [data-action="pr-yes"]'), null, 15000))) { console.log("no number on " + p.name + ": " + (await text(p))); return false; } await a.page.click('[data-action="pr-yes"]'); await b.page.click('[data-action="pr-yes"]'); await wait(a, () => document.querySelector("#sheet").hidden); await wait(b, () => document.querySelector("#sheet").hidden); await nap(a, 500); await news(a.R, a, b); return true; };
export const add3 = async (a, b, c) => { await press(a, "lb-add"); await press(b, "lb-add"); await form(c); for (const p of [a, b, c]) if (!(await wait(p, () => document.querySelector('#sheet [data-action="tr-yes"]'), null, 15000))) { console.log("no number on " + p.name + ": " + (await text(p))); return false; } await nap(a, 900); for (const p of [a, b, c]) await p.page.click('[data-action="tr-yes"]'); for (const p of [a, b, c]) await wait(p, () => localStorage.getItem("hundred-days-hard.duo2") && document.querySelector("#sheet").hidden, null, 12000); await nap(a, 400); await news(a.R, a, b, c); return true; };
export const startLift = async (p, type) => { await act(p, '.tab[data-tab="today"]'); await nap(p, 200); if (!(await p.page.evaluate(() => (document.querySelector("#tray-wrap") || { classList: { contains() {} } }).classList.contains("open")))) await act(p, '.tab[data-tab="today"]'); await nap(p, 350); const did = await act(p, '#tray [data-type="' + type + '"], [data-action="open-type"][data-type="' + type + '"]'); await nap(p, 300); for (let i = 0; i < 8 && !(await act(p, '[data-action="plan-start"]')); i++) { await act(p, '[data-action="plan-next"]'); await nap(p, 120); } await nap(p, 450); return did; };
export const tick = async (p, k = 1) => { for (let i = 0; i < k; i++) { await p.page.evaluate(() => { const t = [...document.querySelectorAll('#sheet [data-action="set-tick"]')].find((e) => e.getAttribute("aria-pressed") !== "true" && !e.classList.contains("on")); if (t) t.click(); else { const o = document.querySelector('#sheet .wl5-more [data-action="focus-ex"], #sheet [data-action="focus-ex"]'); if (o) o.click(); } }); await nap(p, 200); } };

export const near = async (p, m = 1, gap = 560, down = 110) => { for (let i = 0; i < m; i++) { await p.page.evaluate(() => { window.__s.near = 1; window.__rep(1, 40, 1); }); await nap(p, down); await p.page.evaluate(() => { window.__s.near = 0; window.__rep(0, 300, 1); }); await nap(p, gap); } };
// Push-ups on the floor, up to the first one that counts
export const floor = async (p, R, ...l) => { const id = await p.page.evaluate(() => { const v = localStorage.getItem("hundred-days-hard.v1.new"), a = JSON.parse(localStorage.getItem("hundred-days-hard.v1")), d = Object.assign({}, a.days, v ? JSON.parse(v).days : {}), k = Object.keys(d).filter((x) => d[x].workout && !d[x].workout.saved).sort().pop(); return k ? (d[k].workout.exercises.find((e) => /push-?ups/i.test(e.name)) || {}).id : null; }); if (!id) return "no push-ups"; await press(p, "focus-ex", 300, { id }); await press(p, "rep-open", 500, { id }); if (!(await p.page.$("#rep"))) return "no counter"; await p.page.evaluate(() => { window.__s.flat = 1; }); await wait(p, () => document.querySelector("#rep .rep-st.wait"), null, 5000); await later(R, 5200, ...l); await wait(p, () => document.querySelector("#rep.ph-count"), null, 6000); await nap(p, 200); return (await p.page.$("#rep.ph-count")) ? "counting" : "not counting"; };
export const board = async (p) => { await p.page.evaluate(() => { const b = document.querySelector('.tab[data-tab="race"]'); b.click(); }); await told(p.page); return JSON.stringify(await scores(p.page)); };
