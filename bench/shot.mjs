#!/usr/bin/env node
// The picture of the app on the download page (web/get/app.webp): Now, in Onyx, with made-up numbers. Run it again when Now
// changes:   node bench/shot.mjs
import fs from "node:fs";
import path from "node:path";
import { checkout, serve, open, chromium, ROOT } from "./lib.mjs";
import { duo } from "./seed.mjs";
const c = checkout("work"), s = await serve(c.out), b = await chromium.launch(), at = Date.parse("2026-12-24T16:40:00-05:00"), D = duo("2026-12-24");
D.name = D.mine.name = D.them.name = D.mine.them.name = "Alex"; D.them.days[3] = [4, 6, 1, 0];
const edit = (st) => { const d = st.days["2026-12-24"]; d.kcal = 1840; d.protein = 128; d.habits = { ...d.habits, water: true, read: true }; };
const o = await open(b, s.url, { days: 34, frozen: at, runs: true, ai: false, theme: "onyx", scale: 2, edit, more: { "hundred-days-hard.seenHistory": "1", "hundred-days-hard.seenTray": "1", "hundred-days-hard.duo": JSON.stringify(D.mine) } }), p = o.page;
await p.goto(s.url); await p.waitForTimeout(4500);
const png = await p.screenshot({ clip: { x: 0, y: 0, width: 412, height: 915 } });
const q = await b.newPage(), webp = await q.evaluate(async (d) => { const i = new Image(); i.src = "data:image/png;base64," + d; await i.decode(); const k = document.createElement("canvas"); k.width = i.width; k.height = i.height; k.getContext("2d").drawImage(i, 0, 0); return k.toDataURL("image/webp", 0.86).split(",")[1]; }, png.toString("base64"));
fs.writeFileSync(path.join(ROOT, "web/get/app.webp"), Buffer.from(webp, "base64"));
console.log("web/get/app.webp", Math.round((webp.length * 0.75) / 1024) + " KB", o.errors[0] || ""); await b.close(); s.close(); c.drop(); process.exit(0);
