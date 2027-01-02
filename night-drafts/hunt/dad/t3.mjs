import { start, stop, open, audit, show, WED } from "./my.mjs";
import fs from "node:fs";
await start(); const z = +(process.argv[2] || 150), w = +(process.argv[3] || 360), h = w === 360 ? 740 : 915, web = process.argv[4] === "web", th = process.argv[5] || "light";
const T = `duo-${w}-${z}${web ? "-web" : ""}${th === "light" ? "" : "-" + th}`;
const dad = await open({ w, h, zoom: z, bridge: !web, missing: web ? undefined : "[]", scheme: th === "light" ? "light" : "dark" }), kid = await open({ w: 412, h: 915, zoom: 130, days: 40, runs: true });
let i = 0; const step = async (p, n, full) => { await p.snap(`${T}-${String(i).padStart(2, "0")}-${n}`, full); show(n + " h=" + (await p.page.evaluate(() => { const s = document.querySelector("#sheet"); return s.hidden ? document.documentElement.scrollHeight : s.scrollHeight; })), await audit(p, { targets: z === 100, contrast: z === 100 })); i++; };
// Dad's setup, defaults only
for (let k = 0; k < 9 && !(await dad.page.evaluate(() => !document.body.classList.contains("setup"))); k++) { if (k === 3) { await dad.tap('[data-action="su-mode"][data-v="manual"]'); await dad.tap('[data-action="su-aim"][data-v="lose"]'); } await dad.tap('[data-action="setup-next"]', 300); }
await dad.page.waitForTimeout(600); await step(dad, "today");
await dad.tap('#score [data-action="lb-open"]', 700); await step(dad, "what");
await dad.tap('[data-action="lb-pair"]', 500); await step(dad, "pair");
await dad.page.evaluate(() => { const s = document.querySelector("#sheet"); s.scrollTop = 9999; }); await dad.page.waitForTimeout(100); await dad.snap(`${T}-02b-pairbottom`);
await dad.tap('#sheet [type="submit"]', 400); await step(dad, "noname"); console.log("focus:", await dad.page.evaluate(() => document.activeElement.id + " " + document.querySelector("#sheet").scrollTop));
await dad.page.fill("#pr-name", "Dad"); await dad.tap('#sheet [type="submit"]', 500); await step(dad, "looking");
await dad.page.waitForTimeout(12500); await step(dad, "looking-long");
await kid.tap('#score [data-action="lb-open"]', 500); await kid.tap('[data-action="lb-pair"]', 400); await kid.page.fill("#pr-name", "Alex"); await kid.tap('#sheet [type="submit"]', 400);
await dad.page.waitForSelector('[data-action="pr-yes"]', { timeout: 9000 }); await dad.page.waitForTimeout(200); await step(dad, "number"); await kid.page.waitForSelector('[data-action="pr-yes"]');
await dad.tap('[data-action="pr-yes"]', 500); await step(dad, "wait"); await kid.tap('[data-action="pr-yes"]', 300);
await dad.page.waitForFunction(() => /You and/.test(document.querySelector("#sheet").innerText), null, { timeout: 9000 }); await dad.page.waitForTimeout(3000); await step(dad, "board0");
await dad.page.evaluate(() => { document.querySelector("#sheet").scrollTop = 9999; }); await dad.page.waitForTimeout(100); await dad.snap(`${T}-boardbottom`);
await dad.tap('[data-action="lb-back"]', 400); await step(dad, "todayAfter");
console.log("scroll after", await dad.page.evaluate(() => scrollY)); 
const keep = (p) => p.page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) o[localStorage.key(i)] = localStorage.getItem(localStorage.key(i)); return o; });
fs.writeFileSync(DIRS(T, "dad"), JSON.stringify(await keep(dad))); fs.writeFileSync(DIRS(T, "kid"), JSON.stringify(await keep(kid)));
function DIRS(t, n) { return new URL("./" + t + "-" + n + ".json", import.meta.url).pathname; }
console.log(dad.errors, kid.errors); await stop();
