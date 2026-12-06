import { performance } from "node:perf_hooks";
import { writeFile, mkdir } from "node:fs/promises";
import { createWorld, makeUnit } from "../src/world.js";
import { createBattle, finishBattle } from "../src/battle.js";
const w = createWorld(),
  a = w.armies[0],
  d = w.armies[16];
a.units = [];
d.units = [];
const types = [
  "spear",
  "archer",
  "heavy",
  "lightCav",
  "horseArcher",
  "gaema",
  "hwarang",
  "eliteBow",
  "ironSpear",
  "xianbei",
  "forest",
];
for (let i = 0; i < 50; i++) {
  a.units.push(makeUnit(w, types[i % types.length], a.location));
  d.units.push(makeUnit(w, types[(i + 3) % types.length], d.location));
}
const times = [];
let result;
for (let i = 0; i < 5; i++) {
  const b = createBattle(w, [a], [d], d.location),
    start = performance.now();
  finishBattle(b);
  times.push(+(performance.now() - start).toFixed(2));
  result = { simulationSeconds: b.time, ticks: b.tick };
}
const report = {
  platform: process.platform,
  node: process.version,
  entities: 100,
  soldiers: 10000,
  runsMs: times,
  ...result,
  note: "Cloud Linux Node CPU simulation only. Not an iPhone, Safari, FPS or battery benchmark.",
};
await mkdir("artifacts", { recursive: true });
await writeFile("artifacts/benchmark.json", JSON.stringify(report, null, 2));
console.log(report);
