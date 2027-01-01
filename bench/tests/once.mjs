#!/usr/bin/env node
// What was measured during a workout counts once (Once.java): a watch, the phone and another app over the same walk. Wants a JDK, like passed.mjs.
import { execFileSync } from "node:child_process"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { ROOT } from "../lib.mjs";
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hdh-once-")), { JAVA_TOOL_OPTIONS, _JAVA_OPTIONS, ...env } = process.env; let bad = 0, n = 0;
fs.copyFileSync(ROOT + "/android/src/app/hundreddayshard/Once.java", dir + "/Once.java"); fs.writeFileSync(dir + "/Run.java", `package app.hundreddayshard; import java.util.*;
public class Run { public static void main(String[] a) { Scanner s = new Scanner(System.in); s.useLocale(Locale.US); int k = s.nextInt(); while (k-- > 0) { long f = s.nextLong(), t = s.nextLong(); String app = s.next(); int m = s.nextInt(); List<Once.Rec> l = new ArrayList<>(); while (m-- > 0) l.add(new Once.Rec(s.nextLong(), s.nextLong(), s.nextDouble(), s.next(), s.next())); System.out.println(Math.round(Once.of(l, f, t, app) * 1000) / 1000.0); } } }`);
execFileSync("javac", ["-encoding", "UTF-8", "-d", dir, dir + "/Once.java", dir + "/Run.java"], { stdio: ["ignore", "ignore", "inherit"], env });
const M = 60000, T0 = 1767290000000, W = [T0, T0 + 35 * M], own = "samsung", rec = (a, b, v, app = own, dev = "watch") => [T0 + Math.round(a * M), T0 + Math.round(b * M), v, app, dev], mins = (sum, app, dev, o = 0, len = 1, from = 0, to = 35) => { const l = []; for (let i = from; i + len <= to + 1e-9; i += len) l.push(rec(i + o, i + o + len, (sum * len) / (to - from), app, dev)); return l; };
const shuffle = (l) => l.map((x, i) => [(i * 7919) % 101, x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), C = [
  ["the whole walk by the watch, its minutes by the phone, same app (1.5, not 2.9)", [rec(0, 35, 1.5), ...mins(1.4, own, "phone")], 1.5],
  ["the same with the phone's the longer one: still what the app shows", [rec(0, 35, 1.5), ...mins(1.6, own, "phone")], 1.5],
  ["another app's minutes beside it", [rec(0, 35, 1.5), ...mins(1.4, "steps.app", "phone")], 1.5],
  ["the whole walk and its minutes, same app, same device", [rec(0, 35, 1.5), ...mins(1.3)], 1.5],
  ["only minutes, by the watch: all of them", mins(1.5), 1.5],
  ["minutes by the watch and by the phone, same app: one of them", [...mins(1.5), ...mins(1.4, own, "phone", 0.4)], 1.5],
  ["two rows of pieces that don't line up, same device", [...mins(1.5), ...mins(1.4, own, "watch", 0.25, 0.5, 0, 34)], 1.5],
  ["the app itself says nothing: another one does", mins(1.4, "steps.app", "phone"), 1.4],
  ["two other apps: the fuller one", [...mins(1.4, "steps.app", "phone"), ...mins(1.1, "maps.app", "phone")], 1.4],
  ["half of it in one piece, the rest in minutes", [rec(0, 17, 0.7), ...mins(0.8, own, "watch", 0, 1, 17, 35)], 1.5],
  ["a pause: two pieces", [rec(0, 15, 0.6), rec(20, 35, 0.9)], 1.5],
  ["pieces that overlap by half a second", [rec(0, 10.008, 0.4), rec(10, 20.008, 0.5), rec(20, 35, 0.6)], 1.5],
  ["nothing", [], 0], ["zeros and nonsense", [rec(0, 35, 0), rec(5, 6, -3)], 0],
  ["a day of both, in any order", shuffle([...mins(1.4, own, "phone"), rec(0, 35, 1.5), ...mins(1.2, "steps.app", "phone")]), 1.5]];
const out = execFileSync("java", ["-cp", dir, "app.hundreddayshard.Run"], { input: C.length + "\n" + C.map(([, l]) => [...W, own, l.length, ...l.flat()].join(" ")).join("\n"), env, encoding: "utf8" }).trim().split("\n").map(Number);
C.forEach(([t, , want], i) => { n++; if (Math.abs(out[i] - want) > 0.02) { bad++; console.log("BAD  " + t + ": " + out[i] + ", not " + want); } });
fs.rmSync(dir, { recursive: true }); console.log(n - bad + " of " + n + " fine"); process.exit(bad ? 1 : 0);
