import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const script = path.join(path.dirname(fileURLToPath(import.meta.url)), "verify-scenario.mjs");
let failed = false;
for (const scenario of ["S-01", "S-02", "S-03"]) {
  console.log(`\n=== ${scenario} ===`);
  const result = spawnSync(process.execPath, [script, scenario], { stdio: "inherit", windowsHide: true });
  if (result.error || result.status !== 0) {
    failed = true;
    console.error(`${scenario}: failed`, result.error || `exit ${result.status}`);
  }
}
if (failed) process.exitCode = 1;
