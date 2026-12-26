#!/usr/bin/env node
// How fast is the app? Drives it like a person would, on made-up data, with the processor slowed down 4 times so the
// numbers are closer to an ordinary phone. They compare versions with each other; they are not a real phone's numbers.
//
//   node bench/bench.mjs                          the files as they are now
//   node bench/bench.mjs --base=v2-start          and an older version (any git ref), taking turns, side by side
//   --only=open,tabs,taps,health,workout,scroll   some groups      --days=100,400   how much history
//   --save=bench/results/name.json                keep the numbers
import fs from "node:fs";
import { chromium, checkout, serve, open } from "./lib.mjs";
import { GROUPS, load, run } from "./scenarios.mjs";
const arg = (k, d) => { const x = process.argv.find((a) => a.startsWith("--" + k + "=")); return x ? x.slice(k.length + 3) : d; };
const refs = [arg("base"), "work"].filter(Boolean), sizes = arg("days", "100,400").split(",").map(Number), only = arg("only", "open," + Object.keys(GROUPS)).split(",");
const med = (l) => l.slice().sort((a, b) => a - b)[l.length >> 1];
const apps = await Promise.all(refs.map(async (r) => { const c = checkout(r); return { ...c, ...(await serve(c.out)) }; }));
const browser = await chromium.launch(), out = {};
const put = (size, name, ref, v) => (((out[size] = out[size] || {})[name] = out[size][name] || {})[ref] = v);
for (const days of sizes) for (const g of only) {
  if (g === "open") {
    const l = Object.fromEntries(refs.map((r) => [r, []]));
    for (let i = 0; i < 5; i++) for (const a of apps) { const p = await open(browser, a.url, { days, throttle: 4 }); l[a.ref].push(await load(p, a.url)); await p.close(); }
    for (const r of refs) put(days, "Open the app", r, Object.fromEntries(Object.keys(l[r][0]).map((k) => [k, med(l[r].map((x) => x[k]))])));
  } else for (const a of apps) {
    const p = await open(browser, a.url, { days, throttle: 4 }); await load(p, a.url);
    for (const [n, v] of Object.entries(await run(p, g))) put(days, n, a.ref, v);
    if (p.errors.length) { console.error(a.ref, g, p.errors); process.exitCode = 1; }
    await p.close();
  }
}
await browser.close(); apps.forEach((a) => { a.close(); a.drop(); });
const f = (v) => (v == null ? "-" : v >= 100 ? v.toFixed(0) : v.toFixed(1)), cols = ["tap", "cpu", "kb", "script", "layout", "mb"];
for (const days of sizes) {
  console.log("\n" + days + " days of history   (tap = ms until the screen is ready, cpu = ms of work in all, kb = written)");
  for (const [n, by] of Object.entries(out[days])) console.log(n.padEnd(28) + cols.filter((c) => refs.some((r) => by[r] && by[r][c] != null)).map((c) => { const v = refs.map((r) => (by[r] || {})[c]); return (c + " " + v.map(f).join(" → ") + (v.length > 1 && v[1] > 0 && v[0] > 0 ? " (" + (v[0] / v[1]).toFixed(1) + "x)" : "")).padEnd(34); }).join(""));
}
if (arg("save")) { fs.mkdirSync(arg("save").replace(/\/[^/]*$/, ""), { recursive: true }); fs.writeFileSync(arg("save"), JSON.stringify(out, (k, v) => (typeof v === "number" ? Math.round(v * 10) / 10 : v), 1) + "\n"); }
