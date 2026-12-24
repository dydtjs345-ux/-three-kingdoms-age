import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
const engine = process.env.BROWSER || "chromium";
const suites = [
  "modules",
  "governance",
  "v08",
  "v07",
  "expansion",
  "peaceful-start",
  "browser",
  "v02",
  "assets",
  "terrain",
  "foundation",
  "hex",
  "art",
];
const results = [];
await mkdir("artifacts", { recursive: true });
for (const name of suites) {
  const file =
    name === "browser" ? "tests/browser.mjs" : `tests/${name}-browser.mjs`;
  const result = await new Promise((resolve) => {
    let output = "";
    const p = spawn(process.execPath, [file], { env: process.env });
    p.stdout.on("data", (d) => (output += d));
    p.stderr.on("data", (d) => (output += d));
    p.on("close", (code) => resolve({ suite: name, code, output }));
  });
  await writeFile(`artifacts/${engine}-${name}-log.txt`, result.output);
  results.push({ suite: name, code: result.code });
  console.log(engine, name, result.code === 0 ? "PASS" : "FAIL");
}
await writeFile(
  `artifacts/${engine}-all-suites.json`,
  JSON.stringify(results, null, 2),
);
if (results.some((r) => r.code !== 0)) process.exitCode = 1;
