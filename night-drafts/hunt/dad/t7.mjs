import { start, stop, open, audit, show } from "./my.mjs";
await start(); const p = await open({ w: 360, h: 740, zoom: 100, days: 60, duo: true });
await p.tap("#fab", 400); await p.tap('#fab-menu [data-type="push"]', 400); for (let i = 0; i < 6 && !(await p.page.$('[data-action="plan-start"]')); i++) await p.tap('[data-action="plan-next"]'); await p.tap('[data-action="plan-start"]', 500); await p.tap('.wl5-row [data-action="wl-cell"][data-f="r"]', 400);
for (const w of [360, 375, 384, 393]) { await p.page.setViewportSize({ width: w, height: 740 }); await p.page.waitForTimeout(150); const a = await audit(p, { max: 3 }); console.log(w, "pad width over by", a.sheetOver, a.wide); await p.snap("pad-" + w); }
console.log(await p.page.evaluate(() => { document.querySelector("#sheet").style; const o = []; document.querySelectorAll(".wl5-pad *").forEach((e) => { const r = e.getBoundingClientRect(); if (r.right > 300) o.push(e.className + " " + Math.round(r.left) + ".." + Math.round(r.right)); }); return o.slice(0, 20); }));
await stop();
