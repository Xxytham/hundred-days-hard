import { boot, at, fmtW, later, X, flat, seed } from "./h.mjs";
const T = "2026-12-30", log = (...a) => console.log(...a);
const { p, mk, end } = await boot();
await p.hold("#fab", 700); log("first ever hold:", flat(await p.txt("#fab-menu"))); await p.shot("t14-a"); await p.back(); await p.hold("#fab", 700); log("second:", flat(await p.txt("#fab-menu"))); await p.back();
// Ryans on Tuesday 2026-12-29 (rest)
const r = await mk({ frozen: at("2026-12-29T18:00:00") }); await seed(r, (v) => { v.settings.code = "Ryans"; });
await r.tap("#fab"); log("rest day 1st:", flat(await r.txt("#fab-menu"))); await r.shot("t14-b"); await r.back(); await r.tap("#fab"); log("rest day 2nd:", flat(await r.txt("#fab-menu"))); await r.shot("t14-c");
log(p.errors, r.errors); await end();
