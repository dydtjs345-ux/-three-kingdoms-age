import { createCampaign } from "../src/campaign-factory.js";
import { nextTurn } from "../src/campaign.js";
import { validatePeople } from "../src/people-state.js";
import { validateHierarchy } from "../src/hierarchy.js";
import { serialize, deserializeCampaign } from "../src/save.js";
import { allUnits } from "../src/world.js";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { MANUSCRIPTS } from "../src/manuscripts.js";
await mkdir("artifacts", { recursive: true });
const seed = Number(process.env.SEED || 400),
  w = createCampaign("r0", seed, { population: 3000 }),
  years = [],
  start = performance.now();
const initialUnitIds = allUnits(w).map((u) => u.id),
  content = JSON.stringify(MANUSCRIPTS);
for (let i = 0; i < 1200; i++) {
  const t = performance.now(),
    result = nextTurn(w, { autoPlayer: true });
  assert.ok(result.ok, result.error);
  assert.equal(w.armies.length, 0);
  if (w.turn % 12 === 0) {
    validatePeople(w);
    validateHierarchy(w);
    const row = {
      year: w.year,
      turn: w.turn,
      living: w.characters.filter((c) => c.alive).length,
      total: w.characters.length,
      ...w.people.stats,
      ms: Math.round(performance.now() - start),
    };
    years.push(row);
    console.log(JSON.stringify(row));
  }
  if (w.turn % 120 === 0) {
    const r = deserializeCampaign(serialize(w));
    assert.deepEqual(r, w);
  }
}
assert.equal(w.turn, 1200);
assert.equal(w.year, 500);
assert.ok(
  w.people.stats.births > 0 &&
    w.people.stats.deaths > 0 &&
    w.people.stats.educated > 0 &&
    w.people.stats.npcEvents > 0,
);
assert.equal(content, JSON.stringify(MANUSCRIPTS));
const result = {
  seed,
  initial: 3000,
  years: 100,
  turns: 1200,
  elapsedMs: performance.now() - start,
  saveBytes: serialize(w).length * 2,
  stats: w.people.stats,
  annual: years,
  armies: w.armies.length,
  sourceManuscriptsUnchanged: true,
};
await writeFile(
  `artifacts/v07-century-${seed}.json`,
  JSON.stringify(result, null, 2),
);
await writeFile(`artifacts/v07-century-${seed}-save.json`, serialize(w));
console.log("CENTURY PASS", JSON.stringify(result.stats));
