import { start, stop, open, audit, show } from "./my.mjs";
await start();
for (const [w, h] of [[360, 740]]) for (const z of [100, 130, 150, 200]) { const p = await open({ w, h, zoom: z, days: 60, duo: true }); await p.snap(`today-${w}-${z}`); show(`today ${w} ${z}`, await audit(p)); if (z === 150) console.log(await p.page.evaluate(() => { const d = document.createElement("div"); d.style.cssText = "width:10em;font-size:20px;line-height:30px"; d.textContent = "x"; document.body.append(d); const r = d.getBoundingClientRect(), s = getComputedStyle(d); return [r.width, r.height, s.fontSize, s.lineHeight]; }), p.errors); await p.close(); }
await stop();
