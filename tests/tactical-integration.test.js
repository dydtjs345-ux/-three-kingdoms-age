import test from "node:test";
import assert from "node:assert/strict";
import { createCampaign } from "../src/campaign-factory.js";
import {
  createBattle,
  stepBattle,
  finishBattle,
  applyBattle,
} from "../src/battle.js";
import {
  tacticalSimulation,
  tacticalWaiting,
  continueTacticalBattle,
} from "../src/tactical-engine.js";
import { nextTurn } from "../src/campaign.js";
import { serialize, deserializeCampaign } from "../src/save.js";
function fixture({
  left = 73,
  right = 116,
  leftType = "sword",
  rightType = "spear",
  traits = null,
} = {}) {
  const w = createCampaign("r0", 400, {
      population: 3000,
      governance: true,
      tactical: true,
    }),
    home = w.settlements.find((s) => s.id === "gungnae"),
    enemyHome = w.settlements.find((s) => s.id === "hanseong");
  if (traits) w.characters.find((p) => p.id === "r0").traits = traits;
  const armies = [
    {
      id: "actual:a",
      owner: "r0",
      commander: "r0",
      location: home.id,
      tileId: home.centerTileId,
      units: [
        {
          id: "actual:u0",
          owner: "r0",
          type: leftType,
          strength: left,
          wounded: 0,
          experience: 0,
          home: home.id,
        },
      ],
    },
    {
      id: "actual:b",
      owner: "r1",
      commander: "r1",
      location: home.id,
      tileId: home.centerTileId,
      units: [
        {
          id: "actual:u1",
          owner: "r1",
          type: rightType,
          strength: right,
          wounded: 0,
          experience: 0,
          home: enemyHome.id,
        },
      ],
    },
  ];
  w.armies = armies;
  w.pendingBattle = createBattle(w, [armies[0]], [armies[1]], home.id);
  return w;
}
test("V20 receives unequal actual roster/IDs and full commander profiles, no demo soldiers", () => {
  const w = fixture(),
    b = w.pendingBattle,
    sim = tacticalSimulation(b);
  assert.equal(sim.actors.length, 189);
  assert.deepEqual(sim.sideCounts, [73, 116]);
  assert.deepEqual(
    sim.formations.map((f) => f.campaignUnitId),
    ["actual:u0", "actual:u1"],
  );
  assert.equal(
    b.units.reduce((n, u) => n + u.strength, 0),
    189,
  );
  assert.equal(sim.commanders[0].profile.schema, "aod.commander.v1");
  const before = JSON.stringify({
    people: w.characters,
    estates: w.settlements,
  });
  for (let i = 0; i < 60; i++) stepBattle(b);
  assert.equal(
    JSON.stringify({ people: w.characters, estates: w.settlements }),
    before,
  );
});
test("pending real battle checkpoint restores queued impacts, RNG, actors and deterministic continuation", () => {
  const w = fixture();
  for (let i = 0; i < 270; i++) stepBattle(w.pendingBattle);
  const restored = deserializeCampaign(serialize(w));
  assert.deepEqual(
    restored.pendingBattle.tactical.checkpoint,
    w.pendingBattle.tactical.checkpoint,
  );
  for (let i = 0; i < 50; i++) {
    stepBattle(w.pendingBattle);
    stepBattle(restored.pendingBattle);
  }
  assert.deepEqual(
    restored.pendingBattle.tactical.checkpoint,
    w.pendingBattle.tactical.checkpoint,
  );
  assert.deepEqual(restored.pendingBattle.units, w.pendingBattle.units);
  const clone = structuredClone(w.pendingBattle);
  assert.deepEqual(
    clone.tactical.checkpoint,
    w.pendingBattle.tactical.checkpoint,
  );
});
test("turn boundary does not invent a winner; actual campaign month supplies continuation and losses only once", () => {
  const w = fixture({ left: 110, right: 125 }),
    b = w.pendingBattle,
    sim = tacticalSimulation(b);
  sim.turns.seconds = 5;
  finishBattle(b);
  assert(tacticalWaiting(b));
  assert.equal(b.finished, false);
  assert.equal(b.winner, null);
  assert.equal(applyBattle(w, b), false);
  assert.equal(continueTacticalBattle(b, w.turn), false);
  const turn = w.turn;
  assert(nextTurn(w, { ai: false, autoPlayer: true }).ok);
  assert.equal(w.turn, turn + 1);
  assert(!tacticalWaiting(b));
  assert.equal(sim.turnStatus().index, 2);
  assert.equal(w.pendingBattle, b);
  // Let the actual combat rules finish over as many strategic months as necessary.
  let rounds = 0;
  while (!b.finished && rounds++ < 80) {
    finishBattle(b);
    if (tacticalWaiting(b))
      assert(nextTurn(w, { ai: false, autoPlayer: true }).ok);
  }
  assert(b.finished);
  const home = w.settlements.find((s) => s.id === "gungnae"),
    population = home.population,
    delta =
      b.units.find((u) => u.side === 0).dead -
      (b.units.find((u) => u.side === 0).appliedDead || 0);
  assert(applyBattle(w, b));
  assert.equal(home.population, population - delta);
  const raw = serialize(w);
  assert(!applyBattle(w, b));
  assert.equal(serialize(w), raw);
  assert.equal(w.pendingBattle, null);
  for (const u of b.units)
    assert.equal(u.start, u.strength + u.dead + u.battleWounded);
});
test("large battles retain every actual soldier through the existing engine fallback", () => {
  const w = fixture({ left: 1200, right: 1300 });
  assert(!w.pendingBattle.tactical);
  assert(w.pendingBattle.tacticalFallback);
  assert.equal(
    w.pendingBattle.units.reduce((n, u) => n + u.strength, 0),
    2500,
  );
  const old = createCampaign("r0", 400, { population: 300 });
  assert(!old.tacticalEngine);
});
test("same real soldiers and seed use different actual commander temperament and cadence", () => {
  const a = fixture({
      left: 140,
      right: 100,
      traits: ["ambitious", "wrathful", "brave"],
    }),
    b = fixture({
      left: 140,
      right: 100,
      traits: ["calm", "cautious", "craven"],
    });
  const first = tacticalSimulation(a.pendingBattle),
    second = tacticalSimulation(b.pendingBattle);
  assert.equal(first.seed, second.seed);
  assert.deepEqual(first.sideCounts, second.sideCounts);
  assert.notEqual(
    first.commanders[0].preferences.aggression,
    second.commanders[0].preferences.aggression,
  );
  assert.notEqual(
    first.formations[0].tempo.period,
    second.formations[0].tempo.period,
  );
  for (let i = 0; i < 350; i++) {
    stepBattle(a.pendingBattle);
    stepBattle(b.pendingBattle);
  }
  assert.notDeepEqual(
    first.duelLog,
    second.duelLog,
    "traits change actual attack timing even when both generals select a suitable shield wall",
  );
});
test("actual archer ammunition is finite, preserved by checkpoints, and exhaustion changes fighting mode", () => {
  const w = fixture({
      left: 20,
      right: 20,
      leftType: "archer",
      rightType: "archer",
    }),
    b = w.pendingBattle,
    sim = tacticalSimulation(b);
  for (const a of sim.actors) a.nativeAmmo = 1;
  for (let i = 0; i < 650 && !b.finished; i++) stepBattle(b);
  assert(sim.duelStats.arrows <= 40);
  assert(sim.actors.every((a) => a.nativeAmmo >= 0));
  assert(sim.formations.some((f) => f.nativeAmmoEmpty));
  assert(b.units.every((u) => u.ammo <= 1));
  const restored = deserializeCampaign(serialize(w));
  assert.deepEqual(
    restored.pendingBattle.tactical.checkpoint,
    b.tactical.checkpoint,
  );
});
