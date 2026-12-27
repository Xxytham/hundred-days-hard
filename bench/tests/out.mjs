// Where the pictures go (OUT=folder to choose it)
import fs from "node:fs"; import os from "node:os";
export const OUT = (process.env.OUT || os.tmpdir() + "/hdh-tests") + "/"; fs.mkdirSync(OUT, { recursive: true });
