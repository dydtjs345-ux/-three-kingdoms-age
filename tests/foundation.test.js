import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createWorld, allUnits, availablePopulation } from "../src/world.js";
import { recruit, recruitmentTurn } from "../src/recruitment.js";
import {
  muster,
  demobilizeArmy,
  setGarrison,
  militaryUpkeep,
} from "../src/forces.js";
import {
  nextTurn,
  move,
  findEngagement,
  capture,
  aiTurn,
} from "../src/campaign.js";
import { finishBattle, applyBattle } from "../src/battle.js";
import { build, upkeep, upkeepBreakdown, economyTurn } from "../src/economy.js";
import {
  promoteSettlement,
  investSettlement,
  canManage,
  slotCapacity,
} from "../src/settlements.js";
import { serialize, deserialize, save, SAVE_KEY } from "../src/save.js";
import { MAP_W, MAP_H, project, landContains } from "../src/geography.js";
import { groundTiles, ISO } from "../src/graphics/terrain-layout.js";
import { movementProfile, roadKey } from "../src/movement.js";
const people = (w) =>
    allUnits(w).reduce((n, u) => n + u.strength + u.wounded, 0),
  ids = (w) => allUnits(w).map((u) => u.id),
  world = () => {
    const w = createWorld();
    w.settings.demography = false;
    w.characters.forEach((c) => (c.treasury = 100000));
    return w;
  },
  turn = (w) => nextTurn(w, { ai: false });
test("new world applies terrain, road and troop speeds through the same movement profile", () => {
  const w = world(),
    s = w.settlements[0],
    t = w.settlements[1];
  const a = { owner: w.player, units: [{ type: "light", strength: 100 }] };
  w.roads = {};
  t.terrain = "plain";
  const plain = movementProfile(w, a, s.id, t.id);
  t.terrain = "mountain";
  const mountain = movementProfile(w, a, s.id, t.id);
  assert.equal(mountain.cost, plain.cost * 1.6);
  w.roads[roadKey(s.id, t.id)] = { kind: "track", quality: 1 };
  const road = movementProfile(w, a, s.id, t.id);
  assert.equal(road.cost, mountain.cost * 0.85);
  a.units[0].type = "lightCav";
  assert.equal(movementProfile(w, a, s.id, t.id).speed, road.speed * 1.4);
});
test("expanded world has 132 playable holdings, 22 per faction, ten settlement types and 96x48 real tiles", () => {
  const w = world();
  assert.ok(MAP_W >= 1235 * 2 && MAP_H >= 1029 * 2);
  assert.deepEqual([ISO.width, ISO.height], [96, 48]);
  assert.ok(groundTiles(MAP_W, MAP_H).length > 3000);
  assert.equal(w.settlements.length, 132);
  for (const f of ["goguryeo", "baekje", "silla", "gaya", "yan", "tribes"])
    assert.equal(w.settlements.filter((s) => s.culture === f).length, 22);
  assert.equal(new Set(w.settlements.map((s) => s.settlementType)).size, 10);
  assert.ok(w.settlements.filter((s) => s.fort.level > 0).length > 20);
  assert.equal(
    w.settlements.filter((s) => s.history.kind === "fictional").length,
    72,
  );
  for (const s of w.settlements) {
    assert.ok(landContains(s.x, s.y));
    if (s.history.kind === "fictional")
      assert.ok(
        w.settlements.every(
          (t) => t === s || Math.hypot(s.x - t.x, s.y - t.y) >= 69.99,
        ),
        s.id + " must have touch space",
      );
  }
});
test("all records have separated authority, region, development, force, defense and trade data; graph is connected", () => {
  const w = world();
  for (const s of w.settlements) {
    assert.ok(
      s.owner &&
        s.administrator &&
        s.regionId &&
        s.geo &&
        s.economy &&
        s.defenses,
    );
    assert.equal(s.slots.length, slotCapacity(s));
    assert.ok(
      s.neighbors.every((n) =>
        w.settlements.find((s) => s.id === n)?.neighbors.includes(s.id),
      ),
    );
    assert.ok(s.tradeRoutes.length);
    for (const key of ["reserve", "garrison", "convalescent", "prisoners"])
      assert.ok(Array.isArray(s.forces[key]));
  }
  const seen = new Set([w.settlements[0].id]);
  let size = 0;
  while (seen.size !== size) {
    size = seen.size;
    for (const id of [...seen])
      for (const n of w.settlements.find((s) => s.id === id).neighbors)
        seen.add(n);
  }
  assert.equal(seen.size, 132);
});
test("four starting roles work, village manager controls a village without owning it", () => {
  for (const prefix of ["r", "v", "l", "m"]) {
    const w = createWorld(prefix + "0"),
      c = w.characters.find((c) => c.id === w.player),
      s = w.settlements.find((s) => canManage(w, w.player, s));
    assert.ok(c.officeId && c.dynastyId && s);
    if (prefix === "m") {
      assert.notEqual(s.owner, c.id);
      assert.equal(s.development.stage, 0);
      assert.equal(s.slots.length, 4);
    }
  }
});
test("fresh peaceful game has reserves and garrisons but zero field armies through 36 AI turns", () => {
  const w = world();
  assert.ok(people(w) > 0);
  for (let i = 0; i < 36; i++) {
    nextTurn(w);
    assert.equal(w.armies.length, 0);
  }
  assert.ok(w.characters.every((c) => c.treasury >= 0));
});
test("training 50 men debits scaled costs and manpower, finishes in reserve without a field army", () => {
  const w = world(),
    s = w.settlements[0],
    gold = w.characters[0].treasury,
    men = s.manpower,
    old = s.forces.reserve.reduce((n, u) => n + u.strength, 0);
  assert.ok(recruit(w, "r0", s.id, "light", 50).ok);
  assert.equal(gold - w.characters[0].treasury, 75);
  assert.equal(s.manpower, men - 50);
  assert.equal(s.recruitQueue[0].count, 50);
  turn(w);
  assert.equal(s.recruitQueue.length, 0);
  assert.equal(
    s.forces.reserve.reduce((n, u) => n + u.strength, 0),
    old + 50,
  );
  assert.equal(w.armies.length, 0);
});
test("large recruitment order respects squad training capacity and is atomic when rejected", () => {
  const w = world(),
    s = w.settlements[0],
    before = serialize(w);
  assert.equal(recruit(w, "r0", s.id, "light", 250).ok, false);
  assert.equal(serialize(w), before);
  assert.equal(recruit(w, "r0", s.id, "light", 17).ok, false);
});
test("partial standing muster moves only selected men, keeps experience and leaves remaining reserve", () => {
  const w = world(),
    s = w.settlements[0];
  s.forces.reserve[0].experience = 47;
  const total = people(w),
    before = s.forces.reserve
      .filter((u) => u.type === "light")
      .reduce((n, u) => n + u.strength, 0),
    r = muster(w, "r0", { source: s.id, standing: { light: 50 } });
  assert.ok(r.ok);
  assert.equal(w.armies.length, 1);
  assert.equal(w.armies[0].units[0].strength, 50);
  assert.equal(w.armies[0].units[0].experience, 47);
  assert.equal(
    s.forces.reserve
      .filter((u) => u.type === "light")
      .reduce((n, u) => n + u.strength, 0),
    before - 50,
  );
  assert.equal(people(w), total);
  assert.equal(new Set(ids(w)).size, ids(w).length);
});
test("duplicate muster of already assigned standing troops fails without mutation", () => {
  const w = world(),
    s = w.settlements[0];
  assert.ok(muster(w, "r0", { source: s.id, standing: { spear: 100 } }).ok);
  const before = serialize(w);
  assert.equal(
    muster(w, "r0", { source: s.id, standing: { spear: 1 } }).ok,
    false,
  );
  assert.equal(serialize(w), before);
});
test("levy-only and mixed mobilization share manpower cap; empty or invalid requests fail atomically", () => {
  const w = world(),
    s = w.settlements[0],
    before = s.manpower;
  assert.ok(muster(w, "r0", { source: s.id, levies: 75 }).ok);
  assert.equal(s.manpower, before - 75);
  assert.ok(w.armies[0].units.every((u) => u.type === "militia"));
  assert.ok(
    muster(w, "r0", { source: s.id, standing: { light: 25 }, levies: 25 }).ok,
  );
  const raw = serialize(w);
  for (const args of [
    { levies: -1 },
    { levies: 99999 },
    { standing: { gaema: 999 } },
    { standing: {} },
    { commander: "r1", standing: { light: 1 } },
  ])
    assert.equal(muster(w, "r0", { source: s.id, ...args }).ok, false);
  assert.equal(serialize(w), raw);
  assert.ok(s.manpower <= availablePopulation(w, s));
});
test("distant rally starts at source, waits for levies, then travels instead of teleporting", () => {
  const w = world(),
    r = muster(w, "r0", { source: "gungnae", rally: "pyongyang", levies: 25 });
  assert.ok(r.ok);
  const a = w.armies[0];
  assert.equal(a.location, "gungnae");
  assert.equal(move(w, "r0", a.id, "pyongyang").ok, false);
  for (let i = 0; i < 15 && a.rallyPoint; i++) turn(w);
  assert.equal(a.location, "pyongyang");
  assert.equal(a.rallyPoint, null);
});
test("standing upkeep is unchanged by home demobilization while field surcharge stops", () => {
  const w = world(),
    s = w.settlements[0],
    before = militaryUpkeep(w, "r0");
  muster(w, "r0", { source: s.id, standing: { light: 50 } });
  const deployed = militaryUpkeep(w, "r0");
  assert.equal(deployed.standing, before.standing);
  assert.equal(deployed.field - before.field, 5);
  const a = w.armies[0];
  assert.ok(demobilizeArmy(w, "r0", a.id).ok);
  assert.deepEqual(militaryUpkeep(w, "r0"), before);
  assert.equal(w.armies.length, 0);
});
test("garrison transfers are real stored units, preserve count and have separate pay without a map army", () => {
  const w = world(),
    s = w.settlements[0],
    total = people(w),
    pay = militaryUpkeep(w, "r0");
  assert.ok(setGarrison(w, "r0", s.id, "light", 25).ok);
  assert.equal(people(w), total);
  assert.equal(w.armies.length, 0);
  assert.ok(militaryUpkeep(w, "r0").garrison > pay.garrison);
  assert.ok(setGarrison(w, "r0", s.id, "light", 25, false).ok);
  assert.deepEqual(militaryUpkeep(w, "r0"), pay);
});
test("returning trained survivors retains type, wounds, experience and does not restore dead troops", () => {
  const w = world(),
    s = w.settlements[0];
  muster(w, "r0", { source: s.id, standing: { light: 50 } });
  const a = w.armies[0],
    u = a.units[0];
  u.strength = 32;
  u.wounded = 8;
  u.experience = 71;
  s.population -= 10;
  const total = people(w),
    population = s.population,
    id = u.id;
  assert.ok(demobilizeArmy(w, "r0", a.id).ok);
  assert.equal(people(w), total);
  assert.equal(s.population, population);
  assert.deepEqual(
    s.forces.reserve.find((u) => u.id === id),
    u,
  );
});
test("levy survivors return eligible, wounded recover at home, deaths do not return", () => {
  const w = world(),
    s = w.settlements[0],
    before = s.manpower;
  muster(w, "r0", { source: s.id, levies: 50 });
  const a = w.armies[0];
  w.turn = 2;
  const u = a.units[0];
  u.strength = 30;
  u.wounded = 10;
  s.population -= 10;
  assert.ok(demobilizeArmy(w, "r0", a.id).ok);
  assert.equal(s.manpower, before - 20);
  assert.equal(s.forces.convalescent[0].wounded, 10);
  recruitmentTurn(w);
  assert.equal(s.manpower, before - 12);
  recruitmentTurn(w);
  assert.equal(s.manpower, before - 10);
});
test("hostile, marching, gathering and battle armies cannot instantly demobilize", () => {
  const w = world();
  muster(w, "r0", { source: "gungnae", standing: { light: 50 } });
  const a = w.armies[0];
  a.location = "xuantu";
  assert.equal(demobilizeArmy(w, "r0", a.id).ok, false);
  a.location = "gungnae";
  a.order = { to: "pyongyang" };
  assert.equal(demobilizeArmy(w, "r0", a.id).ok, false);
  a.order = null;
  w.pendingBattle = { id: "locked" };
  assert.equal(demobilizeArmy(w, "r0", a.id).ok, false);
});
test("enemy field arrival fights actual internal garrison through the existing automatic battle", () => {
  const w = world(),
    s = w.settlements.find((s) => s.id === "xuantu");
  w.wars = { "goguryeo:yan": true };
  muster(w, "r0", {
    source: "gungnae",
    standing: { light: 100, spear: 100, archer: 100 },
  });
  const a = w.armies[0];
  a.location = s.id;
  a.tileId = s.centerTileId;
  a.previousLocation = "gungnae";
  findEngagement(w);
  assert.ok(w.pendingBattle);
  assert.ok(
    w.pendingBattle.sides.flatMap((s) => s.armyIds).includes("garrison:xuantu"),
  );
  const b = finishBattle(w.pendingBattle);
  assert.ok(applyBattle(w, b));
  const saved = serialize(w);
  assert.equal(applyBattle(w, b), false);
  assert.equal(serialize(w), saved);
  assert.equal(new Set(ids(w)).size, ids(w).length);
});
test("capture locks foreign stored troops as captives instead of duplicating or granting them", () => {
  const w = world(),
    s = w.settlements.find((s) => s.id === "xuantu"),
    total = people(w),
    foreign = s.forces.reserve.length + s.forces.garrison.length;
  capture(w, s, "r0");
  assert.equal(people(w), total);
  assert.equal(s.forces.prisoners.length, foreign);
  assert.equal(s.forces.reserve.length, 0);
  assert.equal(s.administrator, "r0");
  assert.equal(
    muster(w, "r0", { source: s.id, standing: { light: 100 } }).ok,
    false,
  );
});
test("same muster command and pricing work for an AI owner; peace AI never creates armies", () => {
  const w = world(),
    s = w.settlements.find((s) => s.owner === "r1");
  const before = people(w);
  assert.ok(muster(w, "r1", { source: s.id, standing: { light: 50 } }).ok);
  assert.equal(people(w), before);
  assert.equal(w.armies[0].owner, "r1");
  assert.ok(demobilizeArmy(w, "r1", w.armies[0].id).ok);
  for (let i = 0; i < 18; i++) nextTurn(w);
  assert.equal(w.armies.length, 0);
});
test("village can grow peacefully to a city with four slots at every stage and independent defenses", () => {
  const w = createWorld("m0"),
    s = w.settlements.find((s) => s.administrator === "m0"),
    c = w.characters.find((c) => c.id === "m0"),
    fort = structuredClone(s.fort);
  c.treasury = 20000;
  s.stock.grain = 5000;
  for (const [population, slots] of [
    [1200, 4],
    [3000, 4],
    [6500, 4],
  ]) {
    s.population = population;
    assert.ok(promoteSettlement(w, "m0", s.id).ok);
    assert.equal(s.slots.length, slots);
  }
  assert.deepEqual(s.fort, fort);
  assert.equal(s.settlementType, "city");
  assert.ok(c.influence >= 30);
  assert.equal(w.armies.length, 0);
});
test("civil investment costs money/food and uses finite migration pool once per month", () => {
  const w = createWorld("m0"),
    s = w.settlements.find((s) => s.administrator === "m0"),
    c = w.characters.find((c) => c.id === "m0"),
    money = c.treasury,
    pool = w.demography.migrationPool,
    pop = s.population;
  assert.ok(investSettlement(w, "m0", s.id).ok);
  assert.equal(c.treasury, money - 250);
  assert.equal(s.population, pop + 75);
  assert.equal(w.demography.migrationPool, pool - 75);
  const before = serialize(w);
  assert.equal(investSettlement(w, "m0", s.id).ok, false);
  assert.equal(serialize(w), before);
});
test("development construction gates fuel and irrigation, city growth never creates walls", () => {
  const w = world(),
    s = w.settlements.find((s) => s.id === "village_0_1");
  s.stock.charcoal = 999;
  s.natural = ["iron"];
  for (const h of w.settlements)
    if (canManage(w, "l0", h)) h.natural = ["iron"];
  for (const t of w.tiles)
    if (
      w.settlements.some(
        (h) => canManage(w, "l0", h) && h.tileIds.includes(t.id),
      )
    )
      t.natural = ["iron"];
  assert.equal(build(w, "l0", s.id, 2, "smelter").ok, false);
  w.tiles.find((t) => t.id === s.centerTileId).natural.push("timber");
  s.natural.push("timber");
  assert.ok(build(w, "l0", s.id, 2, "smelter").ok);
  s.queue = null;
  s.terrain = "mountain";
  s.coast = true;
  assert.equal(build(w, "l0", s.id, 2, "irrigation").ok, false);
  s.terrain = "plain";
  assert.ok(build(w, "l0", s.id, 2, "irrigation").ok);
});
test("v4 roundtrip preserves all troop states, office/ownership, routes, demographics and RNG", () => {
  const w = world();
  muster(w, "r0", { source: "gungnae", standing: { light: 25 }, levies: 25 });
  const raw = serialize(w);
  assert.equal(serialize(deserialize(raw)), raw);
});
test("actual v2 auto-army fixture migrates 7200 men once, retains their IDs and creates no fresh soldiers", async () => {
  const raw = await readFile("tests/fixtures/v02-auto-armies.json", "utf8"),
    old = JSON.parse(raw),
    w = deserialize(raw),
    troops = old.armies.flatMap((a) => a.units);
  assert.equal(w.version, 4);
  assert.equal(w.settlements.length, 132);
  assert.equal(w.armies.length, 0);
  assert.equal(
    people(w),
    troops.reduce((n, u) => n + u.strength + u.wounded, 0),
  );
  assert.deepEqual(new Set(ids(w)), new Set(troops.map((u) => u.id)));
  assert.equal(w.rng, old.rng);
  assert.equal(w.characters[0].treasury, old.characters[0].treasury);
  assert.equal(w.migration.returnedTroops, 7200);
  assert.equal(serialize(deserialize(serialize(w))), serialize(w));
});
test("actual v2 in-flight battle preserves participants, queues and one-time result application", async () => {
  const raw = await readFile("tests/fixtures/v02-pending-battle.json", "utf8"),
    old = JSON.parse(raw),
    w = deserialize(raw),
    participants = old.pendingBattle.sides.flatMap((s) => s.armyIds);
  const { tileId, ...battleState } = w.pendingBattle;
  assert.ok(tileId);
  assert.deepEqual(battleState, old.pendingBattle);
  assert.ok(participants.every((id) => w.armies.some((a) => a.id === id)));
  const before = people(w),
    b = finishBattle(w.pendingBattle),
    dead = b.units.reduce((n, u) => n + u.dead, 0);
  applyBattle(w, b);
  assert.equal(people(w), before - dead);
  assert.equal(applyBattle(w, b), false);
});
test("old storage is backed up before v3 overwrite and duplicate unit saves are rejected", async () => {
  const old = await readFile("tests/fixtures/v02-auto-armies.json", "utf8"),
    map = new Map([[SAVE_KEY, old]]),
    storage = {
      getItem: (k) => map.get(k) || null,
      setItem: (k, v) => map.set(k, v),
    },
    w = deserialize(old);
  save(w, storage);
  assert.equal(map.get(SAVE_KEY + "-pre-v3"), old);
  w.settlements[0].forces.reserve.push({
    ...w.settlements[0].forces.reserve[0],
  });
  assert.throws(() => deserialize(serialize(w)), /중복/);
});

test("opposing armies meet on the same edge instead of passing through one another", () => {
  const w = world();
  w.wars = { "goguryeo:yan": true };
  muster(w, "r0", { source: "gungnae", standing: { light: 100 } });
  muster(w, "v4", { source: "xuantu", standing: { light: 100 } });
  const [a, b] = w.armies;
  assert.ok(move(w, "r0", a.id, "xuantu").ok);
  assert.ok(move(w, "v4", b.id, "gungnae").ok);
  for (let n = 0; n < 4 && !w.pendingBattle; n++) turn(w);
  assert.ok(w.pendingBattle);
  assert.equal(a.location, b.location);
  assert.ok(w.pendingBattle.sides.flatMap((s) => s.armyIds).includes(a.id));
  assert.ok(w.pendingBattle.sides.flatMap((s) => s.armyIds).includes(b.id));
});

test("legacy prepared militia can be explicitly mobilized without consuming manpower twice", () => {
  const w = world(),
    s = w.settlements[0];
  w.wars = { "goguryeo:yan": true };
  assert.ok(recruit(w, "r0", s.id, "militia").ok);
  recruitmentTurn(w);
  recruitmentTurn(w);
  const before = s.manpower,
    total = people(w);
  assert.ok(s.forces.reserve.some((u) => u.type === "militia"));
  assert.ok(muster(w, "r0", { source: s.id, levies: 100 }).ok);
  assert.equal(s.manpower, before);
  assert.equal(people(w), total);
  assert.equal(
    s.forces.reserve.some((u) => u.type === "militia"),
    false,
  );
});
