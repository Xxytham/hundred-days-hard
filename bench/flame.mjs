#!/usr/bin/env node
// Flame graphs: where the time goes for each thing you do. Writes one SVG per action and prints the worst functions.
//   node bench/flame.mjs --out=<folder> [--ref=<git ref>] [--days=400] [--only=open,tabs,taps,health,workout]
import fs from "node:fs";
import path from "node:path";
import { chromium, checkout, serve, open } from "./lib.mjs";
import { load, step, click } from "./scenarios.mjs";
const arg = (k, d) => { const x = process.argv.find((a) => a.startsWith("--" + k + "=")); return x ? x.slice(k.length + 3) : d; };
const out = arg("out", "dist/flame"), days = +arg("days", "400"), only = arg("only", "open,tabs,taps,health,workout").split(",");
fs.mkdirSync(out, { recursive: true });
const c = checkout(arg("ref", "work")), s = await serve(c.out), browser = await chromium.launch();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), esc = (t) => String(t).replace(/[<>&"]/g, (x) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[x]);

function draw(name, prof) {
  const by = new Map(prof.nodes.map((n) => [n.id, n])), self = new Map(), par = new Map();
  prof.samples.forEach((id, i) => self.set(id, (self.get(id) || 0) + (prof.timeDeltas[i + 1] || 0) / 1000));
  prof.nodes.forEach((n) => (n.children || []).forEach((k) => par.set(k, n.id)));
  const label = (n) => (n.callFrame.functionName || "(anonymous)") + (n.callFrame.lineNumber > 0 ? ":" + (n.callFrame.lineNumber + 1) : ""), skip = /^\((idle|program|root)\)/;
  const root = { n: "", v: 0, k: new Map() }, selfBy = new Map(), totBy = new Map();
  for (const [id, ms] of self) {
    const st = []; for (let x = id; x != null; x = par.get(x)) st.unshift(label(by.get(x)));
    if (skip.test(st[st.length - 1])) continue;
    st.shift(); selfBy.set(st[st.length - 1], (selfBy.get(st[st.length - 1]) || 0) + ms); new Set(st).forEach((f) => totBy.set(f, (totBy.get(f) || 0) + ms));
    let t = root; t.v += ms; for (const f of st) { if (!t.k.has(f)) t.k.set(f, { n: f, v: 0, k: new Map() }); t = t.k.get(f); t.v += ms; }
  }
  const W = 1200, H = 17, rects = []; let deep = 0;
  (function go(t, x, d) { deep = Math.max(deep, d); let at = x; [...t.k.values()].sort((a, b) => b.v - a.v).forEach((k) => { const w = (k.v / root.v) * W; if (w >= 0.6) { const hue = 5 + (k.n.length * 7 + k.n.charCodeAt(0)) % 45; rects.push(`<g><title>${esc(k.n)} ${k.v.toFixed(1)} ms (${((100 * k.v) / root.v).toFixed(0)}%)</title><rect x="${at.toFixed(1)}" y="${30 + d * H}" width="${w.toFixed(1)}" height="${H - 1}" fill="hsl(${hue} 85% 62%)"/>${w > 40 ? `<text x="${(at + 3).toFixed(1)}" y="${42 + d * H}">${esc(k.n.slice(0, Math.floor(w / 6.4)))}</text>` : ""}</g>`); go(k, at, d + 1); } at += w; }); })(root, 0, 0);
  fs.writeFileSync(path.join(out, name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${40 + deep * H}" font-family="monospace" font-size="11"><rect width="100%" height="100%" fill="#fff"/><text x="4" y="18" font-size="14">${esc(name)}: ${root.v.toFixed(1)} ms of script</text>${rects.join("")}</svg>`);
  const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([f, v]) => f + " " + v.toFixed(1)).join(", ");
  console.log("\n" + name + ": " + root.v.toFixed(1) + " ms\n  itself: " + top(selfBy, 9) + "\n  with what it calls: " + top(totBy, 16));
}
const tab = (t) => (/today|history/.test(t) ? `.tab[data-tab="${t}"]` : `.hg[data-k="${t}"]`);
async function shot(p, name, f) { await p.cdp.send("Profiler.enable"); await p.cdp.send("Profiler.setSamplingInterval", { interval: 100 }); await p.cdp.send("Profiler.start"); await f(); draw(name, (await p.cdp.send("Profiler.stop")).profile); }
if (only.includes("open")) { const p = await open(browser, s.url, { days }); await shot(p, "Open the app", async () => { await load(p, s.url); await sleep(300); }); await p.close(); }
const p = await open(browser, s.url, { days }); await load(p, s.url); await sleep(1800);
const go = (sel, w) => step(p, click, sel, w);
if (only.includes("tabs")) { for (const t of ["history", "strength", "energy", "rowing"]) { await p.page.evaluate(click, tab(t === "history" ? "today" : "history")); await sleep(300); await shot(p, "Open " + t, () => go(tab(t), 200)); } await shot(p, "Open today", () => go(tab("today"), 200)); }
if (only.includes("taps")) { await p.page.evaluate(click, tab("today")); await sleep(300); await shot(p, "Tick a task", () => go('[data-action="toggle-habit"][data-id="water"]', 5000)); }
if (only.includes("health")) {
  const give = (b) => p.page.evaluate(async (b) => { window.__days = await window.__health("0000", "9999", b); }, b), sync = () => step(p, () => window.__healthResult({ ok: true, days: window.__days }), null, 2000);
  await give("all"); await shot(p, "Health sync every day new", sync); await shot(p, "Come back to the app", () => step(p, () => window.__onResume(), null, 2000));
}
if (only.includes("workout")) {
  await p.page.evaluate(click, tab("today")); await sleep(200); await p.page.evaluate(click, tab("today")); await sleep(300);
  await shot(p, "Plan a workout", () => go('[data-action="start-workout"]', 300));
  for (let i = 0; i < 9 && !(await p.page.$('[data-action="plan-start"]')); i++) await p.page.evaluate(click, '[data-action="plan-next"]');
  await shot(p, "Start the workout", () => go('[data-action="plan-start"]', 2000));
  await p.page.evaluate(click, '.wl5-row:not(.done) [data-action="wl-cell"][data-f="r"]'); await sleep(200);
  await shot(p, "Log a set", () => go('[data-action="wl-log"]', 2000));
}
if (p.errors.length) console.error(p.errors);
await browser.close(); s.close(); c.drop();
