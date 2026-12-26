import { start, stop, open, audit, show } from "./my.mjs";
await start();
const z = +(process.argv[2] || 150), w = +(process.argv[3] || 360), h = w === 360 ? 740 : 915, tag = `su-${w}-${z}`;
const p = await open({ w, h, zoom: z, bridge: process.argv[4] !== "web" });
const step = async (n) => { await p.page.waitForTimeout(150); const H = await p.page.evaluate(() => document.documentElement.scrollHeight); await p.snap(`${tag}-${n}`, true); show(n + " h=" + H, await audit(p, { targets: z === 100, contrast: z === 100 })); };
await step("0welcome");
await p.tap('[data-action="setup-next"]'); await step("1name"); await p.page.fill("#su-code", "Bob");
await p.tap('[data-action="setup-next"]'); await step("2day");
await p.tap('[data-action="setup-next"]'); await step("3goals");
await p.tap('[data-action="su-aim"][data-v="lose"]'); await p.tap('[data-action="su-sex"][data-v="m"]');
for (let i = 0; i < 40; i++) await p.page.evaluate(() => document.querySelector('[data-action="su-step"][data-k="age"][data-d="1"]').click());
await p.page.fill("#su-weight", "205"); await p.page.evaluate(() => { const b = document.querySelectorAll('[data-action="su-activity"]'); if (b[1]) b[1].click(); }); await step("4goals-filled");
await p.tap('[data-action="setup-next"]'); await step("5tasks");
await p.tap('[data-action="setup-next"]'); await step("6");
if (await p.page.$('[data-action="health-connect"]')) { await p.tap('[data-action="setup-next"]'); await step("7done"); }
await p.tap('[data-action="setup-next"]', 700); await step("8today"); console.log(p.errors);
await stop();
