// Updates: beta.11 is offered v1.9 as a normal update; v1.9 finds v1.9.1, and shows nothing when it's the newest
import { OUT } from "./out.mjs"; import * as L from "../lib.mjs"; const O = OUT + "upd-";
const rel = (v, pre) => ({ tag_name: "v" + v, name: "v" + v + (v === "1.9.1" ? " · Gold: push-ups on top of the Workout menu" : v === "1.9.2" ? " · Titanium: rowing on the board" : " · Push-ups any time"), prerelease: !!pre, draft: false, assets: [{ name: "100-days-hard-v" + v + ".apk", browser_download_url: "https://github.com/x/" + v + ".apk" }] });
const b = await L.chromium.launch(), run = async (n, ref, cur, latest, list) => {
  const c = L.checkout(ref), s = await L.serve(c.out), o = await L.open(b, s.url, { days: 34, more: { "hundred-days-hard.seenHistory": "1" } }), p = o.page;
  await o.ctx.addInitScript((v) => { window.AndroidBridge.appVersion = () => v; window.AndroidBridge.updateApp = (u) => { window.__got = u; }; }, cur);
  await o.ctx.route("https://api.github.com/**", (r) => r.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" }, contentType: "application/json", body: JSON.stringify(/latest/.test(r.request().url()) ? latest : list) }));
  await p.goto(s.url); await p.waitForTimeout(1800); const t = await p.evaluate(() => (document.getElementById("update-banner") || {}).innerText || "no banner");
  let got = ""; const btn = await p.$('#update-banner [data-action="get-update"]'); if (btn) { await p.screenshot({ path: O + "u-" + n + ".png" }); await btn.click(); await p.waitForTimeout(200); got = await p.evaluate(() => window.__got); }
  console.log(n + ":", t.replace(/\n+/g, " / "), "|", got, o.errors[0] || ""); await o.close(); s.close(); c.drop();
};
await Promise.all([run("1.9 sees 1.9.1", "HEAD", "1.9", rel("1.9.1"), []), run("1.9.1 sees 1.9.2", "work", "1.9.1", rel("1.9.2"), []), run("1.9.1 is the newest", "work", "1.9.1", rel("1.9.1"), []),
  (async () => { const c = L.checkout("work"), s = await L.serve(c.out), o = await L.open(b, s.url, { days: 34, more: { "hundred-days-hard.seenHistory": "1" } }), p = o.page; let lat = rel("1.9.1");
    await o.ctx.addInitScript(() => { const B = window.AndroidBridge; B.appVersion = () => "1.9.1"; B.updateApp = (u) => { window.__got = u; }; B.updateSeen = (v) => { window.__seen = v; }; });
    await o.ctx.route("https://api.github.com/**", (r) => r.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" }, contentType: "application/json", body: JSON.stringify(lat) }));
    await p.goto(s.url); await p.waitForTimeout(1500); await p.click(".gear"); await p.waitForTimeout(400); console.log("settings home:", (await p.innerText("#main")).replace(/\n+/g, " / ")); await p.click('[data-action="set-page"][data-p="updates"]'); await p.waitForTimeout(300); console.log("settings, newest:", (await p.innerText("#st-updates")).replace(/\n+/g, " / "), "| told the phone", await p.evaluate(() => window.__seen));
    lat = rel("1.9.2"); await p.evaluate(() => window.__shortcut("update")); await p.waitForTimeout(600); console.log("tapped the notification:", (await p.innerText("#update-banner")).replace(/\n+/g, " / "), "| downloads", await p.evaluate(() => window.__got), "| told the phone", await p.evaluate(() => window.__seen)); await p.screenshot({ path: O + "u-tap.png" });
    await p.evaluate(() => window.scrollTo(0, 0)); await p.click(".gear"); await p.waitForTimeout(400); console.log("home row:", (await p.innerText("#main")).replace(/\n+/g, " / ").slice(-80)); await p.click('[data-action="set-page"][data-p="updates"]'); await p.waitForTimeout(300); console.log("settings, an update:", (await p.innerText("#st-updates")).replace(/\n+/g, " / ").slice(0, 200), o.errors[0] || ""); await o.close(); s.close(); c.drop(); })()]);
await b.close();
