import { open, done, dir } from "./sq.mjs"; const p = await open(); const s = (n) => p.screenshot({ path: "/tmp/claude-0/s/281947574795/scratchpad/look/sq-" + n + ".png" });
await s("now"); console.log(p.errs);
await p.tap('.row:nth-child(3) .open'); await p.waitForTimeout(180); await s("open1"); await p.waitForTimeout(1500); await s("steps");
await p.tap('[data-m="weight"]'); await p.waitForTimeout(200); await s("morph"); await p.waitForTimeout(1500); await s("weight");
await p.tap('[data-m="days"]').catch(() => {}); await p.waitForTimeout(1500); await s("days");
await p.tap('nav button:nth-child(3)'); await p.waitForTimeout(1500); await s("duel"); console.log(p.errs);
await p.tap('nav button:nth-child(1)'); await p.waitForTimeout(1200); await p.tap("#band"); await p.waitForTimeout(1000); await s("set"); console.log(p.errs); await done();
