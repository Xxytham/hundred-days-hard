// [theme w h tag css] : the screens at rest, reached the quick way
import { open, done } from "./sq.mjs"; const [theme, w0, h0, t, css, calm] = process.argv.slice(2); const p = await open({ theme, w: +w0, h: +h0, css: css || "", calm: calm === "calm" });
if (css) { await p.evaluate(() => dispatchEvent(new Event("resize"))); await p.waitForTimeout(400); }
const s = (n) => p.screenshot({ path: "/tmp/claude-0/s/281947574795/scratchpad/look/" + t + "-" + n + ".png" }), w = (n) => p.waitForTimeout(n), nav = (i) => p.tap(`nav button:nth-child(${i})`);
await s("now"); await p.tap("#band"); await w(700); await s("set"); await nav(2); await w(600); await s("list"); await nav(1); await w(600); await nav(2); await w(1100); await s("days");
const c = await p.evaluate(() => cellAt(20)); await p.touchscreen.tap(c.x + 10, c.y + 10); await w(1000); await s("page"); await nav(2); await w(900); await p.evaluate(() => document.querySelector('[data-m="goals"]').click()); await w(1000); await s("goals");
await p.evaluate(() => document.querySelector('[data-m="sleep"]').click()); await w(1100); await s("sleep"); await nav(3); await w(1200); await s("duel"); console.log(t, p.errs); await done();
