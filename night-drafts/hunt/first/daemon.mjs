import http from "node:http"; import fs from "node:fs";
import { chromium, checkout, serve, open } from "/home/user/hundred-days-hard/.claude/worktrees/duo/bench/lib.mjs";
const DIR = "/tmp/claude-0/s/281947574795/scratchpad/hunt/first/";
const c = checkout("ecb7244"), s = await serve(c.out); let browser = await chromium.launch();
const G = { P: {}, s, c, fs, DIR };
// fresh phone. opts: bridge(bool), w,h, scheme, big, frozen, health: fn(from,to), local, ai
G.fresh = async (name, o = {}) => {
  if (G.P[name]) await G.P[name].ctx.close();
  const { bridge = true, w = 412, h = 915, scheme = "light", big = 0, frozen = Date.parse("2026-12-30T09:00:00-05:00"), ai = false, local = {}, health = "granted", reduced = false, dpr = 1.5, days = null, missing="[]" } = o;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: true, isMobile: true, locale: "en-US", timezoneId: "America/New_York", colorScheme: scheme, reducedMotion: reduced ? "reduce" : "no-preference" });
  const page = await ctx.newPage(), errors = [];
  page.on("pageerror", (e) => errors.push(String(e.stack || e))); page.on("console", (m) => m.type() === "error" && !/Failed to load/.test(m.text()) && errors.push("console " + m.text()));
  page.on("dialog", (d) => { errors.push("dialog " + d.message()); d.dismiss(); });
  await ctx.route((u) => !u.href.startsWith(s.url) && !u.href.startsWith("blob:") && !u.href.startsWith("data:"), (r) => {
    const u = r.request().url(), head = { "access-control-allow-origin": "*" };
    if (G.P[name] && G.P[name].offline) return r.abort();
    if (u.includes("/two") || u.includes("/pair")) return r.fulfill({ json: { ok: true, now: Date.now(), box: null }, headers: head });
    if (u.includes("api.github.com")) return r.fulfill({ json: [], headers: head });
    if (r.request().resourceType() === "script") return r.fulfill({ status: 200, contentType: "text/javascript", body: "" });
    return r.fulfill({ status: 200, json: { ok: true, rows: [] }, headers: head });
  });
  await ctx.addInitScript(({ frozen, bridge, ai, local, health, days, missing }) => {
    if (frozen) { const D = Date, t0 = performance.now(), now = () => frozen + Number(localStorage.getItem("__skip") || 0) + Math.floor(performance.now() - t0);
      window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(now()); } static now() { return now(); } }; }
    if (!localStorage.getItem("__seeded")) { Object.entries(local).forEach(([k, v]) => localStorage.setItem(k, v)); localStorage.setItem("__seeded", "1"); }
    const B = window.__b = { calls: [], health, days, missing, info: "{}" };
    if (!bridge) return;
    const say = (name, ret) => (...a) => { B.calls.push(name + " " + a.map(String).join("|").slice(0, 300)); return typeof ret === "function" ? ret(...a) : ret; };
    const later = (f) => setTimeout(f, 30);
    window.AndroidBridge = {
      widgetUpdate: say("widgetUpdate"), boardFacts: say("boardFacts"), goalsSent: say("goalsSent", ""), notifyStatus: say("notifyStatus", "granted"), notifyPermission: say("notifyPermission"),
      updateApp: say("updateApp"), canInstallUpdates: say("canInstallUpdates", true), aiStatus: say("aiStatus", () => later(() => window.__aiStatus(ai ? "available" : "unavailable"))), aiDownload: say("aiDownload"),
      aiGenerate: say("aiGenerate", () => later(() => window.__aiResult({ ok: true, text: "A steady day so far. Keep the pace easy this evening and get to bed on time." }))),
      setShortcuts: say("setShortcuts"), takeShortcut: say("takeShortcut", ""), haptic: say("haptic"), boom: say("boom"), boomPower: say("boomPower"), repStart: say("repStart"), repStop: say("repStop"), setTheme: say("setTheme"), keepAwake: say("keepAwake"), repBuzz: say("repBuzz"), hdr: say("hdr"),
      saveBackup: say("saveBackup"), shareBackup: say("shareBackup"), backupInfo: say("backupInfo", () => B.info), restoreBackup: say("restoreBackup"), pickText: say("pickText"), appVersion: say("appVersion", "9.9"), openUrl: say("openUrl"), shareText: say("shareText"),
      healthMissing: say("healthMissing", () => B.missing), healthStatus: say("healthStatus", () => B.health), healthConnect: say("healthConnect"), healthSettings: say("healthSettings"), setHealthSource: say("setHealthSource"),
      healthSync: say("healthSync", () => { if (B.health === "granted") later(() => window.__healthResult({ ok: true, days: B.days || {} })); else later(() => window.__healthResult({ ok: false, error: "no" })); }),
    };
  }, { frozen, bridge, ai, local, health, days, missing });
  if (big) await page.addInitScript((b) => { document.addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.textContent = `html{-webkit-text-size-adjust:${b}%!important;text-size-adjust:${b}%!important}`; document.head.appendChild(s); }); }, big);
  const p = { ctx, page, errors, name };
  p.go = async () => { await page.goto(s.url, { waitUntil: "load" }); await page.waitForTimeout(500); };
  p.shot = async (n, full) => { await page.screenshot({ path: DIR + n + ".png", fullPage: !!full }); };
  p.t = async (sel, ms = 250) => { // real touch at the centre; reports what is actually there
    const el = typeof sel === "string" ? page.locator(sel).first() : sel; await el.scrollIntoViewIfNeeded({ timeout: 2500 }); const b = await el.boundingBox(); if (!b) throw new Error("no box " + sel);
    const x = b.x + b.width / 2, y = b.y + b.height / 2;
    const hit = await el.evaluate((e, [x, y]) => { const h = document.elementFromPoint(x, y); return h && (e.contains(h) || h.contains(e)) ? "" : "COVERED by " + (h ? h.outerHTML.slice(0, 120) : "nothing"); }, [x, y]);
    await page.touchscreen.tap(x, y); await page.waitForTimeout(ms); return hit; };
  p.a = (a, extra = "", ms) => p.t(`[data-action="${a}"]${extra}:visible`, ms);
  p.txt = (sel = "body") => page.evaluate((s) => { const e = document.querySelector(s); return e ? e.innerText : "(none " + s + ")"; }, sel);
  p.acts = (sel = "body") => page.evaluate((s) => [...document.querySelectorAll(s + " [data-action]," + s + " input," + s + " button")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && getComputedStyle(e).visibility !== "hidden"; }).map((e) => { const r = e.getBoundingClientRect(); return `${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""} ${e.dataset.action || ""}${Object.entries(e.dataset).filter(([k]) => k !== "action").map(([k, v]) => ` ${k}=${v}`).join("")} [${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}] ${(e.innerText || e.value || e.getAttribute("aria-label") || "").replace(/\s+/g, " ").slice(0, 50)}`; }).join("\n"), sel);
  p.data = () => page.evaluate(() => JSON.parse(localStorage.getItem("hundred-days-hard.v1") || "null"));
  p.ov = () => page.evaluate(() => ({ sw: document.scrollingElement.scrollWidth, iw: innerWidth, sh: document.scrollingElement.scrollHeight, wide: [...document.querySelectorAll("body *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && r.height; }).slice(0, 6).map((e) => e.tagName + "." + e.className + " " + Math.round(e.getBoundingClientRect().right)) }));
  p.back = async () => { const r = await page.evaluate(() => window.__appBack && window.__appBack()); await page.waitForTimeout(300); return r; };
  G.P[name] = p; return p;
};
const AF = Object.getPrototypeOf(async function () {}).constructor;
http.createServer((q, r) => { let b = ""; q.on("data", (d) => (b += d)); q.on("end", async () => { const out = []; const log = (...a) => out.push(a.map((x) => typeof x === "string" ? x : JSON.stringify(x, null, 1)).join(" "));
  try { const v = await Promise.race([new AF("G", "P", "log", "fresh", b)(G, G.P, log, G.fresh), new Promise((_, no) => setTimeout(() => no(new Error("50 s timeout")), 50000))]); if (v !== undefined) log(v); } catch (e) { log("ERR " + (e.stack || e).slice(0, 900)); }
  r.end(out.join("\n") + "\n"); }); }).listen(8917, "127.0.0.1", () => console.log("up " + s.url));
process.on("SIGTERM", async () => { await browser.close(); s.close(); c.drop(); process.exit(0); });
