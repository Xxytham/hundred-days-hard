// Shared by bench.mjs and same.mjs: serves a copy of the app, fills it with made-up data, and stands in for the phone.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { seed, healthDays, duo as other, iso } from "./seed.mjs";
process.env.TZ = "America/New_York"; // the same clock as the page
export const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export const { chromium } = createRequire(import.meta.url)("playwright");
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".woff2": "font/woff2" };

// "work" = the files as they are now; anything else is a git ref. Built with that version's own build script.
export function checkout(ref) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hdh-bench-")), src = path.join(dir, "src"), out = path.join(dir, "out");
  fs.mkdirSync(src); fs.mkdirSync(out);
  if (ref === "work") for (const f of ["app.html", "tools", "CHANGELOG.md", "android/assets", "android/VERSION"]) fs.cpSync(path.join(ROOT, f), path.join(src, f), { recursive: true });
  else { const tar = path.join(dir, "a.tar"); execFileSync("git", ["-C", ROOT, "archive", "-o", tar, ref, "app.html", "tools", "CHANGELOG.md", "android/assets", "android/VERSION"]); execFileSync("tar", ["-xf", tar, "-C", src]); }
  execFileSync("python3", [path.join(src, "tools/wrap_page.py"), path.join(out, "index.html")]);
  fs.copyFileSync(path.join(src, "android/assets/fonts.css"), path.join(out, "fonts.css"));
  fs.cpSync(path.join(src, "android/assets/fonts"), path.join(out, "fonts"), { recursive: true });
  return { ref, dir, out, drop: () => fs.rmSync(dir, { recursive: true, force: true }) };
}
export function serve(dir) {
  return new Promise((ok) => {
    const s = http.createServer((q, r) => {
      const f = path.join(dir, q.url.split("?")[0] === "/" ? "index.html" : q.url.split("?")[0]);
      if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); r.end(fs.readFileSync(f));
    }).listen(0, "127.0.0.1", () => ok({ url: "http://127.0.0.1:" + s.address().port + "/", close: () => s.close() }));
  });
}

// Runs in the page before the app: the phone's side of AndroidBridge, and counters for what gets written.
function phone({ local, frozen, ai, runs }) {
  const B = (window.__b = { writes: 0, bytes: 0, bridge: 0, calls: [], bump: 0, health: "ok", log: false });
  if (frozen) {
    const D = Date, t0 = performance.now(), now = () => frozen + (runs ? Math.floor(performance.now() - t0) + (window.__skip || 0) : 0); // stopped, or running on from there
    window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(now()); } static now() { return now(); } };
    let a = 12345; Math.random = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; };
  }
  if (!localStorage.getItem("__seeded")) { Object.entries(local).forEach(([k, v]) => localStorage.setItem(k, v)); localStorage.setItem("__seeded", "1"); }
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) { B.writes++; B.bytes += String(v).length; return set.call(this, k, v); };
  const say = (name, ret) => (...a) => { const s = a.map(String).join("|"); B.bridge += s.length; if (B.log) B.calls.push(name + " " + s); return typeof ret === "function" ? ret(...a) : ret; };
  const later = (f) => setTimeout(f, 5);
  window.AndroidBridge = {
    widgetUpdate: say("widgetUpdate"), duo: say("duo"), boardFacts: say("boardFacts"), goalsSent: say("goalsSent", ""), notifyStatus: say("notifyStatus", "granted"), notifyPermission: say("notifyPermission"),
    alerts: say("alerts", '{"ok":true,"off":[],"held":false,"bg":true,"last":0,"n":0}'), alertsFix: say("alertsFix"), alertsShow: say("alertsShow"),
    updateApp: say("updateApp"), canInstallUpdates: say("canInstallUpdates", true), aiStatus: say("aiStatus", () => later(() => window.__aiStatus(ai ? "available" : "unavailable"))), aiDownload: say("aiDownload"),
    aiGenerate: say("aiGenerate", () => later(() => window.__aiResult({ ok: true, text: "A steady day so far. Keep the pace easy this evening and get to bed on time." }))),
    setShortcuts: say("setShortcuts"), takeShortcut: say("takeShortcut", ""), feel: say("feel"), feelStop: say("feelStop"), feelAbout: say("feelAbout", "test"), repStart: say("repStart"), repStop: say("repStop"), setTheme: say("setTheme"), keepAwake: say("keepAwake"), repBuzz: say("repBuzz"), hdr: say("hdr"),
    saveBackup: say("saveBackup"), shareBackup: say("shareBackup"), backupInfo: say("backupInfo", "{}"), restoreBackup: say("restoreBackup"), pickText: say("pickText"), appVersion: say("appVersion", "9.9"), openUrl: say("openUrl"), shareText: say("shareText"),
    healthMissing: say("healthMissing", "[]"), healthStatus: say("healthStatus", "granted"), healthConnect: say("healthConnect"), healthSettings: say("healthSettings"), healthRoutes: say("healthRoutes"), setHealthSource: say("setHealthSource"),
    healthSync: say("healthSync", (from, to, scope) => { B.last = { from, to, scope }; if (B.health === "ok") window.__health(from, to, B.bump).then((days) => window.__healthResult({ ok: true, days })); }),
  };
}

// The leaderboard as it's shown: { You: 72, Dad: 74 }, what its kinds of points add up to for each, and who's first
export const scores = (page, root = "#main") => page.evaluate((r) => { const e = document.querySelector(r), l = [...e.querySelectorAll(".bo-sc > *")].sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left).map((x) => [x.querySelector("b").innerText, +x.querySelector("em").innerText]), k = [...e.querySelectorAll(".bo-r[data-k]")].map((x) => [...x.querySelectorAll("em")].map((y) => +y.innerText)); return { v: Object.fromEntries(l), sums: Object.fromEntries(l.map((x, i) => [x[0], k.reduce((a, y) => a + y[i], 0)])), first: (l[0] || [])[0] }; }, root);
// Once everything that's new has been told
export const told = (page) => page.waitForFunction(() => { const e = document.querySelector("#main .bo"); return e && !e.dataset.tell; }, null, { timeout: 25000 }).then(() => page.waitForTimeout(150)).then(() => true, () => false);
export const addsUp = (b) => Object.keys(b.v).length > 1 && Object.keys(b.v).every((k) => b.v[k] === b.sums[k]);

export async function open(browser, url, { days = 100, frozen = 0, ai = false, theme, throttle = 1, health = 0, reduced = false, duo = true, runs = false, fresh = false, edit = null, size = null, web = false, more = null, scale = 1, test = false, end = false, tz = "America/New_York" } = {}) {
  const today = iso(frozen ? new Date(frozen) : new Date()), data = seed({ today, days }), D = other(today);
  if (edit) edit(data, today); // change the made-up data before the app sees it
  const local = { "hundred-days-hard.v1": JSON.stringify(data), "hundred-days-hard.coachIntro": JSON.stringify({ started: true }), "hundred-days-hard.lastOpen": String((frozen || Date.now()) - 1000), "hundred-days-hard.rowHr": "1", ...(duo ? { "hundred-days-hard.duo": JSON.stringify(D.mine), "hundred-days-hard.weekSeen": D.last } : {}), ...(theme ? { "hundred-days-hard.theme": theme } : {}) };
  if (!test) local["hundred-days-hard.testNo"] = data.settings.startDate + ":" + [1, 25, 50, 75, 100].filter((x) => x <= days).pop(); // the test's card on Now is put away, unless it's asked for
  if (!end) local["hundred-days-hard.endSeen"] = data.settings.startDate + "|" + (data.settings.totalDays || 100); // and the end of a round has been seen (tests/end.mjs is about that)
  local["hundred-days-hard.newYear"] = "9999"; // Happy New Year has been seen: most checks run on whatever day it is (tests/year.mjs is about it)
  if (fresh) Object.keys(local).forEach((k) => delete local[k]); // just installed
  if (theme) { data.settings.theme = theme; local["hundred-days-hard.v1"] = JSON.stringify(data); }
  const ctx = await browser.newContext({ viewport: size || { width: 412, height: 915 }, deviceScaleFactor: scale, hasTouch: true, isMobile: true, locale: "en-US", timezoneId: tz, reducedMotion: reduced ? "reduce" : "no-preference" });
  const page = await ctx.newPage(), errors = [];
  page.on("pageerror", (e) => errors.push(String(e.stack || e)));
  // Nothing leaves this machine: the leaderboard, GitHub and fonts are answered here
  await ctx.route((u) => !u.href.startsWith(url), (r) => {
    const u = r.request().url(), head = { "access-control-allow-origin": "*" };
    if (u.includes("/two")) return r.fulfill({ json: { ok: true, now: frozen || Date.now(), box: null }, headers: head }); // the other phone's box is already in, from last time
    if (u.includes("api.github.com")) return r.fulfill({ json: [], headers: head });
    if (r.request().resourceType() === "script") return r.fulfill({ status: 200, contentType: "text/javascript", body: "" });
    return r.fulfill({ status: 200, json: { ok: true, rows: [] }, headers: head });
  });
  await ctx.exposeFunction("__health", (from, to, bump) => healthDays(data, from, to, bump));
  if (more) Object.assign(local, more);
  await ctx.addInitScript(phone, { local, frozen, ai, runs });
  if (web) await ctx.addInitScript(() => { delete window.AndroidBridge; }); // a browser: no Android
  if (health) await ctx.addInitScript((b) => { window.__b.bump = b; }, health);
  const cdp = await ctx.newCDPSession(page);
  if (throttle > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
  return { ctx, page, cdp, errors, data, today, close: () => ctx.close() };
}
