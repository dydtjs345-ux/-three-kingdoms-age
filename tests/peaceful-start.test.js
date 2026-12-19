import test from "node:test";
import assert from "node:assert/strict";
import { createWorld, allUnits, armyAt, ownerFaction } from "../src/world.js";
import { nextTurn, aiTurn, move, findEngagement } from "../src/campaign.js";
import { FACTIONS } from "../src/data.js";
import { recruit } from "../src/recruitment.js";
import { muster, demobilizeArmy } from "../src/forces.js";
import { mapView } from "../src/presentation.js";
import {
  save,
  load,
  serialize,
  deserialize,
  SAVE_KEY,
  backupBeforeNewCampaign,
} from "../src/save.js";
import { stopAIMilitaryOrders } from "../src/military-policy.js";
const men = (w) => allUnits(w).reduce((n, u) => n + u.strength + u.wounded, 0);
const memory = () => {
  const data = new Map();
  return {
    data,
    getItem: (k) => data.get(k) || null,
    setItem: (k, v) => data.set(k, v),
  };
};
function zero(w) {
  for (const f of FACTIONS) {
    const armies = w.armies.filter((a) => ownerFaction(w, a.owner) === f.id);
    assert.equal(armies.length, 0, f.id + " active");
    assert.equal(
      armies.filter((a) => a.order || a.rallyPoint || a.continueRoute).length,
      0,
      f.id + " orders",
    );
  }
  assert.equal(mapView(w).armies.length, 0);
  assert.equal(w.pendingBattle, null);
  assert.ok(w.settlements.every((s) => !s.siege));
}
function wars(w) {
  for (let i = 0; i < 6; i++)
    for (let j = i + 1; j < 6; j++)
      w.wars[[FACTIONS[i].id, FACTIONS[j].id].sort().join(":")] = true;
}
test("all 28 faction/role new starts contain real internal troops but no corps, wars or movement orders", () => {
  for (const role of ["r", "v", "l", "m"])
    for (let f = 0; f < 7; f++) {
      const w = createWorld(role + f);
      zero(w);
      assert.equal(Object.values(w.wars).filter(Boolean).length, 0);
      assert.ok(
        w.settlements.reduce((n, s) => n + s.forces.reserve.length, 0) > 0,
      );
      assert.ok(
        w.settlements.reduce((n, s) => n + s.forces.garrison.length, 0) > 0,
      );
      assert.ok(w.settlements.reduce((n, s) => n + s.manpower, 0) > 0);
    }
});
test("12 real default months preserve peace and never auto-mobilize any country", () => {
  const w = createWorld(),
    initialPopulation = w.settlements[0].population;
  for (let n = 0; n < 12; n++) {
    assert.ok(nextTurn(w).ok);
    zero(w);
    assert.equal(Object.values(w.wars).filter(Boolean).length, 0);
  }
  assert.equal(w.turn, 12);
  assert.ok(w.settlements[0].population >= initialPopulation);
  assert.ok(
    w.settlements.some(
      (s) => s.queue || s.slots.some((b) => b?.type === "market"),
    ),
  );
});
test("old wartime condition that produced 11 AI corps now produces zero through 12 months, regardless of saved flags", () => {
  const w = createWorld();
  wars(w);
  w.settings.aiMilitary = true;
  w.settings.autoWar = true;
  for (let n = 0; n < 12; n++) {
    assert.ok(nextTurn(w).ok);
    zero(w);
  }
  assert.equal(
    Object.values(w.wars).filter(Boolean).length,
    15,
    "manual/history war records preserved",
  );
});
test("recruitment, garrison transfer and army lookup cannot implicitly create a field army", () => {
  const w = createWorld(),
    s = w.settlements[0],
    before = men(w),
    nextId = w.nextId;
  assert.equal(armyAt(w, w.player, s.id), undefined);
  assert.equal(w.nextId, nextId);
  zero(w);
  assert.ok(recruit(w, w.player, s.id, "light", 50).ok);
  assert.ok(nextTurn(w).ok);
  assert.equal(men(w), before + 50);
  zero(w);
});
test("only a direct partial muster creates a real map army; gathering and demobilization return surviving troops once", () => {
  const w = createWorld(),
    s = w.settlements[0],
    trained = men(w),
    reserve = s.forces.reserve.reduce((n, u) => n + u.strength, 0),
    eligible = s.manpower;
  const r = muster(w, w.player, {
    source: s.id,
    standing: { light: 50 },
    levies: 25,
  });
  assert.ok(r.ok);
  const a = w.armies[0];
  assert.equal(w.armies.length, 1);
  assert.equal(mapView(w).armies.length, 1);
  assert.equal(a.mobilization.issuedBy, w.player);
  assert.equal(
    a.units.reduce((n, u) => n + u.strength, 0),
    75,
  );
  assert.equal(s.manpower, eligible - 25);
  assert.equal(
    s.forces.reserve.reduce((n, u) => n + u.strength, 0),
    reserve - 50,
  );
  assert.equal(men(w), trained + 25);
  assert.equal(demobilizeArmy(w, w.player, a.id).ok, false);
  for (let i = 0; i < 2; i++) assert.ok(nextTurn(w).ok);
  const pop = s.population,
    oldEligible = s.manpower;
  assert.ok(demobilizeArmy(w, w.player, a.id).ok);
  zero(w);
  assert.equal(s.population, pop);
  assert.equal(s.manpower, oldEligible + 25);
  assert.equal(
    s.forces.reserve.reduce((n, u) => n + u.strength, 0),
    reserve,
  );
  assert.equal(men(w), trained);
  assert.equal(demobilizeArmy(w, w.player, a.id).ok, false);
  assert.equal(men(w), trained);
});
test("old AI march/rally/siege orders are canceled on activation without erasing any corps or troop record; player orders persist", () => {
  const w = createWorld();
  const s = w.settlements[0],
    other = w.settlements.find((s) => s.owner === "r1");
  const own = muster(w, w.player, { source: s.id, standing: { light: 25 } }),
    enemy = muster(w, "r1", { source: other.id, standing: { light: 25 } });
  assert.ok(own.ok && enemy.ok);
  assert.ok(move(w, w.player, own.armyId, "pyongyang").ok);
  const a = w.armies.find((a) => a.id === enemy.armyId);
  a.order = { to: s.id, route: [s.id], remaining: 1 };
  a.rallyPoint = s.id;
  a.continueRoute = { route: [s.id] };
  s.siege = { owner: "r1", progress: 1, required: 2 };
  const before = men(w),
    playerOrder = structuredClone(w.armies[0].order),
    storage = memory();
  save(w, storage);
  const raw = storage.getItem(SAVE_KEY),
    restored = load(storage);
  assert.equal(restored.armies.length, 2);
  assert.equal(men(restored), before);
  assert.deepEqual(restored.armies[0].order, playerOrder);
  assert.equal(restored.armies[1].order, null);
  assert.equal(restored.armies[1].rallyPoint, null);
  assert.equal(restored.armies[1].continueRoute, undefined);
  assert.equal(restored.settlements[0].siege, null);
  assert.equal(
    storage.getItem(SAVE_KEY),
    raw,
    "inspecting a save does not rewrite it",
  );
  assert.equal(stopAIMilitaryOrders(restored), 0, "activation is idempotent");
});
test("inactive AI troops cannot capture a town or initiate a garrison assault", () => {
  const w = createWorld();
  wars(w);
  const s = w.settlements[0],
    enemy = w.settlements.find((s) => s.owner === "r1");
  const r = muster(w, "r1", { source: enemy.id, standing: { light: 100 } });
  assert.ok(r.ok);
  const a = w.armies[0];
  a.location = s.id;
  a.tileId = s.centerTileId;
  const owner = s.owner;
  assert.equal(findEngagement(w), null);
  assert.equal(s.owner, owner);
  assert.equal(s.siege, null);
  assert.ok(nextTurn(w).ok);
  assert.equal(s.owner, owner);
  assert.equal(w.pendingBattle, null);
});
test("new and explicitly mobilized saves roundtrip without duplicate units; starting over backs up the old save", () => {
  const storage = memory(),
    w = createWorld();
  save(w, storage);
  const raw = storage.getItem(SAVE_KEY);
  backupBeforeNewCampaign(storage);
  assert.equal(storage.getItem(SAVE_KEY + "-before-new-campaign"), raw);
  const fresh = createWorld("m2");
  save(fresh, storage);
  const same = load(storage);
  zero(same);
  assert.equal(same.player, "m2");
  const home = same.settlements.find((s) => s.administrator === same.player);
  const r = muster(same, same.player, { source: home.id, levies: 25 });
  assert.ok(r.ok);
  save(same, storage);
  const restored = load(storage);
  assert.deepEqual(restored, same);
  assert.equal(restored.armies.length, 1);
  assert.equal(
    new Set(allUnits(restored).map((u) => u.id)).size,
    allUnits(restored).length,
  );
  assert.equal(deserialize(serialize(restored)).version, 5);
});
