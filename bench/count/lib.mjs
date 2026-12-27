// Loads MOVE out of app.html (or from MOVE=file, while its numbers are being tried)
import fs from "node:fs"; import vm from "node:vm";
import os from "node:os"; import { fileURLToPath } from "node:url";
export const DIR = os.tmpdir() + "/hdh-count/"; fs.mkdirSync(DIR, { recursive: true }); // the sessions it makes
export function load(file) {
  file = file || process.env.MOVE || fileURLToPath(new URL("../../app.html", import.meta.url));
  let src = fs.readFileSync(file, "utf8");
  if (file.endsWith(".html")) src = src.match(/<script>(\/\* MOVE[\s\S]*?)<\/script>/)[1];
  const w = {}; vm.runInNewContext(src, { window: w, navigator: {}, performance, Math, Date, isFinite, Promise, setTimeout, clearTimeout, console }); return w.MOVE;
}
