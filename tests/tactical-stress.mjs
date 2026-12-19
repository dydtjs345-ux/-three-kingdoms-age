import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { initialBattle } from "./helpers/tactical-world.js";
import { makeUnit } from "../src/world.js";
import { createBattle, stepBattle, MAX_BATTLE_TIME } from "../src/battle.js";
import { TacticalEngine } from "../src/tactical/runtime.js";
const cases = process.env.TACTICAL_SOAK_ONLY
  ? JSON.parse(
      await readFile("artifacts/tactical-stress.json", "utf8"),
    ).cases.filter((c) => c.case !== "continuous-engine-soak")
  : [];
await mkdir("artifacts", { recursive: true });
const persist = () =>
  writeFile(
    "artifacts/tactical-stress.json",
    JSON.stringify(
      {
        platform: process.platform,
        node: process.version,
        note: "Cloud CPU simulation only; not mobile hardware performance",
        cases,
      },
      null,
      2,
    ),
  );
for (const size of process.env.TACTICAL_SOAK_ONLY ? [] : [200, 500, 1000])
  for (const seed of [123, 8817]) {
    const w = initialBattle();
    w.pendingBattle = null;
    w.rng = seed;
    const types = [
      "spear",
      "archer",
      "lightCav",
      "heavy",
      "sword",
      "horseArcher",
      "ironSpear",
      "eliteBow",
      "gaema",
      "hwarang",
    ];
    for (const [side, a] of w.armies.entries()) {
      a.units = [];
      for (let i = 0; i < size / 100; i++)
        a.units.push(makeUnit(w, types[(i + side) % types.length], a.location));
    }
    const terrain = seed === 123 ? "forest" : "mountain";
    w.settlements.find((s) => s.id === "hanseong").terrain = terrain;
    const b = createBattle(w, [w.armies[0]], [w.armies[1]], "hanseong"),
      started = performance.now();
    let samples = 0,
      overlaps = 0;
    while (!b.finished) {
      stepBattle(b);
      if (b.tick % 100 === 0) {
        const e = TacticalEngine.restore(b.tactical);
        const Grid = e.actor.Grid,
          grid = new Grid(e.width, e.height, e.actors.length);
        for (const u of e.actors) if (!u.dead && !u.dying) grid.add(u);
        for (const u of e.actors)
          if (!u.dead && !u.dying && grid.occupied(u.x, u.y, u)) overlaps++;
        samples++;
      }
      assert(b.time <= MAX_BATTLE_TIME + 0.1);
    }
    assert(
      b.units.every((u) => u.start === u.strength + u.dead + u.battleWounded),
    );
    assert(
      TacticalEngine.restore(b.tactical).actors.every(
        (u) => Number.isFinite(u.x) && Number.isFinite(u.y),
      ),
    );
    assert.equal(overlaps, 0);
    cases.push({
      sizePerSide: size,
      seed,
      terrain,
      simulationSeconds: b.time,
      ticks: b.tick,
      winner: b.winner,
      reason: b.tactical.fields.endReason || "rout",
      loss: b.units.reduce(
        (a, u) => ((a[u.side] += u.dead + u.battleWounded), a),
        [0, 0],
      ),
      samples,
      overlaps,
      wallMs: Math.round(performance.now() - started),
    });
    await persist();
    console.log(cases.at(-1));
  }
// Continuous engine soak beyond the former 300-second review horizon.
const e = new TacticalEngine({
  count: 1000,
  seed: 8817,
  left: "silla",
  right: "baekje",
  auto: true,
  maxTime: 600,
});
let samples = 0;
while (!e.ended) {
  e.step(1 / 30);
  if (e.tick % 900 === 0) {
    samples++;
    assert(e.actors.every((u) => Number.isFinite(u.x) && Number.isFinite(u.y)));
  }
  assert(e.time <= 600.01);
}
assert.equal(
  e.summary().loss.reduce((a, b) => a + b),
  e.total.casualties,
);
cases.push({
  case: "continuous-engine-soak",
  sizePerSide: 1000,
  simulationSeconds: e.time,
  ticks: e.tick,
  winner: e.winner,
  reason: e.endReason || "rout",
  samples,
  loss: e.summary().loss,
});
await persist();
console.log(cases.at(-1));
