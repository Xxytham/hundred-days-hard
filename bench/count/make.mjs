// Makes the sessions once, so tuning doesn't wait for them: node make.mjs kind from count
import fs from "node:fs"; import { DIR } from "./lib.mjs"; import { squats } from "./squats.mjs"; import { situps, nosit } from "./situps.mjs"; import * as N from "./nothing.mjs";
const [, , kind, from, count] = process.argv, f = kind === "dad" ? (k) => squats(k, { dad: true }) : kind === "squat" ? squats : kind === "situp" ? situps : kind === "nosit" ? nosit : N.nothing; fs.mkdirSync(DIR + "cache", { recursive: true });
const idx = [], bufs = []; let at = 0;
for (let k = +from; k < +from + +count; k++) { const s = f(k), a = new Float64Array(s.s.length * 8); s.s.forEach((q, i) => { a.set(q, i * 8); const j = Math.min(s.z.length - 1, Math.max(0, Math.round((q[0] - 1000) / 5))); a[i * 8 + 7] = s.true ? s.true[j] : s.z[j]; }); bufs.push(Buffer.from(a.buffer)); idx.push({ seed: k, at, len: s.s.length, n: s.n, ends: s.ends, who: s.who, fuse: s.ph.fuse, D: s.D, info: s.info, go: s.go }); at += s.s.length; }
fs.writeFileSync(DIR + "cache/" + kind + "-" + from + ".bin", Buffer.concat(bufs)); fs.writeFileSync(DIR + "cache/" + kind + "-" + from + ".json", JSON.stringify(idx));
