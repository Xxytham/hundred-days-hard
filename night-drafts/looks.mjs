import { chromium, checkout, serve, open } from "/home/user/hundred-days-hard/.claude/worktrees/duo/bench/lib.mjs";
const S = process.argv[2], c = checkout("work"), s = await serve(c.out), b = await chromium.launch(), at = Date.parse("2026-12-30T18:00:00-05:00");
await Promise.all([["light", 412, 100], ["dark", 412, 100], ["onyx", 412, 100], ["light", 360, 140]].map(async ([theme, w, zoom]) => {
  const n = theme + "-" + w, snap = (p, x) => p.page.screenshot({ path: S + "/look/" + n + "-" + x + ".png" });
  const p = await open(b, s.url, { days: 60, frozen: at, runs: true, theme, reduced: true }); await p.page.setViewportSize({ width: w, height: w === 360 ? 740 : 915 });
  if (zoom > 100) await p.ctx.addInitScript((z) => { addEventListener("DOMContentLoaded", () => { const e = document.createElement("style"); e.textContent = "html{-webkit-text-size-adjust:" + z + "%!important;text-size-adjust:" + z + "%!important}"; document.head.appendChild(e); }); }, zoom);
  await p.page.goto(s.url, { waitUntil: "load" }); await p.page.waitForTimeout(500); await snap(p, "0today");
  const tap = async (x, ms = 250) => { await p.page.evaluate((x) => document.querySelector(x).click(), x); await p.page.waitForTimeout(ms); };
  await tap('[data-action="lb-open"]', 500); await snap(p, "1board"); await p.page.evaluate(() => { document.querySelector("#sheet").scrollTop = 700; }); await snap(p, "2board"); await tap('[data-action="lb-how"]'); await snap(p, "3points"); await p.page.evaluate(() => { window.__appBack(); window.__appBack(); localStorage.removeItem("hundred-days-hard.weekSeen"); }); await p.page.waitForTimeout(300);
  await tap('.tab[data-tab="goals"]'); await tap('[data-action="lb-week"]', 600); await snap(p, "4replay"); await tap('[data-action="lb-winner"]', 400); await snap(p, "5winner"); console.log(n, p.errors); await p.close();
}));
await b.close(); s.close(); c.drop();
