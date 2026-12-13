import { muster, demobilizeArmy } from "../src/forces.js";
import { createWorld } from "./helpers/legacy-world.js";
import test from "node:test";
import assert from "node:assert/strict";
import {
  settlement,
  armyAt,
  makeUnit,
  strength,
  availablePopulation,
} from "../src/world.js";
import {
  build,
  demolish,
  fortify,
  trade,
  economyTurn,
  upkeep,
  directSource,
} from "../src/economy.js";
import {
  recruit,
  recruitmentTurn,
  hireMercenary,
  replenish,
  disband,
} from "../src/recruitment.js";
import {
  commander,
  relation,
  stars,
  diplomacy,
  succession,
  random,
} from "../src/characters.js";
import { nextTurn, move, findEngagement, aiTurn } from "../src/campaign.js";
import {
  createBattle,
  stepBattle,
  finishBattle,
  applyBattle,
  MAX_BATTLE_TIME,
} from "../src/battle.js";
import { serialize, deserialize } from "../src/save.js";
const base = () => createWorld();
const turn = (w) => nextTurn(w, { ai: false });
function openSlot(w, id = "gungnae") {
  const s = settlement(w, id);
  s.slots[2] = null;
  return s;
}
function only(w, owner, id) {
  for (const s of w.settlements)
    if (s.owner === owner && s.id !== id) {
      s.owner = "v0";
      s.administrator = "v0";
    }
}
function battleFixture() {
  const w = base(),
    a = w.armies.find((a) => a.owner === "r0"),
    d = w.armies.find((a) => a.owner === "r4");
  a.previousLocation = a.location;
  a.location = d.location;
  w.pendingBattle = createBattle(w, [a], [d], d.location);
  return { w, a, d, b: w.pendingBattle };
}
test("world: six factions, 24 named nodes, symmetric graph and four slots", () => {
  const w = base();
  assert.equal(w.settlements.length, 24);
  assert.equal(new Set(w.characters.map((c) => c.faction)).size, 6);
  for (const s of w.settlements) {
    assert.equal(s.slots.length, 4);
    for (const n of s.neighbors)
      assert.ok(settlement(w, n).neighbors.includes(s.id));
  }
});
test("four ordinary slots; separate fort queue and levels", () => {
  const w = base(),
    s = openSlot(w);
  assert.equal(build(w, "r0", s.id, 4, "farm").ok, false);
  const before = s.slots.filter(Boolean).length;
  assert.equal(fortify(w, "r0", s.id).ok, true);
  assert.equal(s.slots.length, 4);
  assert.equal(s.slots.filter(Boolean).length, before);
  for (let i = 0; i < 6; i++) turn(w);
  assert.equal(s.fort.level, 4);
});
test("import-only horses do not unlock stable; direct resource does", () => {
  const w = base(),
    s = openSlot(w);
  only(w, "r0", s.id);
  s.natural = s.natural.filter((r) => r !== "horses");
  s.stock.horses = 900;
  assert.equal(build(w, "r0", s.id, 2, "stable").ok, false);
  s.natural.push("horses");
  assert.equal(build(w, "r0", s.id, 2, "stable").ok, true);
});
test("vassal horse deposit and national aggregate cannot unlock personal stable", () => {
  const w = base(),
    s = openSlot(w);
  only(w, "r0", s.id);
  assert.ok(
    w.settlements.some((s) => s.owner === "v0" && s.natural.includes("horses")),
  );
  assert.equal(build(w, "r0", s.id, 2, "stable").ok, false);
  assert.equal(directSource(w, "r0", "horses"), false);
});
test("extraction requires local deposit even if direct holding elsewhere has it", () => {
  const w = base(),
    s = openSlot(w, "pyongyang");
  s.natural = s.natural.filter((r) => r !== "iron");
  assert.equal(build(w, "r0", s.id, 2, "mine").ok, false);
  s.natural.push("iron");
  assert.ok(build(w, "r0", s.id, 2, "mine").ok);
});
test("smithy and smelter direct iron gates, coast gate, ownership gate", () => {
  const w = base(),
    s = openSlot(w);
  only(w, "r0", s.id);
  s.natural = [];
  assert.equal(build(w, "r0", s.id, 2, "smithy").ok, false);
  assert.equal(build(w, "r0", s.id, 2, "smelter").ok, false);
  assert.equal(build(w, "r0", s.id, 2, "port").ok, false);
  assert.equal(build(w, "r1", s.id, 2, "farm").ok, false);
});
test("existing stable survives source loss and recruits from actual stocked supplies", () => {
  const w = base(),
    s = settlement(w, "hwando");
  for (const h of w.settlements)
    if (h.owner === "r0") h.natural = h.natural.filter((r) => r !== "horses");
  assert.equal(recruit(w, "r0", s.id, "lightCav").ok, true);
  s.stock.horses = 0;
  assert.equal(recruit(w, "r0", s.id, "lightCav").ok, false);
});
for (const [type, months] of [
  ["light", 1],
  ["heavy", 3],
  ["gaema", 4],
])
  test(`${type} finishes after exactly ${months} turns`, () => {
    const w = base(),
      s = settlement(w, "gungnae");
    s.slots[2] = { type: "stable", level: 2 };
    s.manpower = 300;
    s.population = 7000;
    const a = armyAt(w, "r0", s.id);
    assert.ok(recruit(w, "r0", s.id, type).ok);
    for (let i = 1; i < months; i++) {
      turn(w);
      assert.equal(s.forces.reserve.filter((u) => u.type === type).length, 0);
    }
    turn(w);
    assert.ok(
      s.forces.reserve.some((u) => u.type === type && u.strength === 100),
    );
    assert.equal(s.recruitQueue.length, 0);
  });
test("upkeep includes training from order onward; barracks limits concurrent units", () => {
  const w = base(),
    s = settlement(w, "gungnae");
  s.manpower = 300;
  s.population = 7000;
  const before = upkeep(w, "r0");
  assert.ok(recruit(w, "r0", s.id, "heavy").ok);
  assert.equal(upkeep(w, "r0") - before, 75);
  assert.ok(recruit(w, "r0", s.id, "spear").ok);
  assert.equal(recruit(w, "r0", s.id, "light").ok, false);
});
for (const resource of ["treasury", "grain", "iron", "manpower"])
  test(`insufficient ${resource} rejects recruitment atomically`, () => {
    const w = base(),
      s = settlement(w, "gungnae");
    if (resource === "treasury") commander(w, "r0").treasury = 0;
    else if (resource === "manpower") s.manpower = 0;
    else s.stock[resource] = 0;
    const before = serialize(w);
    assert.equal(recruit(w, "r0", s.id, "heavy").ok, false);
    assert.equal(serialize(w), before);
  });
test("unique units use retained personal tradition, not flag or occupied settlement culture", () => {
  const w = base(),
    s = settlement(w, "gungnae");
  s.slots[2] = { type: "stable", level: 2 };
  s.population = 7000;
  s.manpower = 300;
  assert.equal(recruit(w, "r0", s.id, "hwarang").ok, false);
  commander(w, "r0").traditions.push("silla");
  assert.ok(recruit(w, "r0", s.id, "hwarang").ok);
});
test("mercenary pool shared, finite; Baekje discount; expiry returns survivors only", () => {
  const w = base();
  w.mercPools.wa = 100;
  const b = commander(w, "r1"),
    g = commander(w, "r3"),
    before = b.treasury;
  assert.ok(hireMercenary(w, "r1", "hanseong", "wa").ok);
  assert.equal(before - b.treasury, 450);
  const snapshot = serialize(w);
  assert.equal(hireMercenary(w, "r3", "gimhae", "wa").ok, false);
  assert.equal(serialize(w), snapshot);
  recruitmentTurn(w);
  recruitmentTurn(w);
  const a = { units: settlement(w, "hanseong").forces.reserve },
    u = a.units.find((u) => u.merc);
  assert.equal(u.merc.months, 8);
  u.strength = 72;
  for (let i = 0; i < 8; i++) recruitmentTurn(w);
  assert.equal(
    a.units.some((u) => u.merc),
    false,
  );
  assert.equal(w.mercPools.wa, 72);
});
test("mercenaries use no domestic manpower and cancel after two pay arrears", () => {
  const w = base(),
    s = settlement(w, "hanseong"),
    before = s.manpower;
  assert.ok(hireMercenary(w, "r1", s.id, "regional").ok);
  recruitmentTurn(w);
  recruitmentTurn(w);
  assert.equal(s.manpower, before);
  commander(w, "r1").arrears = 2;
  recruitmentTurn(w);
  assert.equal(armyAt(w, "r1", s.id).units.filter((u) => u.merc).length, 0);
});
test("replacement and disband conserve population; experience diluted", () => {
  const w = base(),
    s = settlement(w, "gungnae"),
    a = armyAt(w, "r0", s.id),
    u = a.units[0];
  u.strength = 70;
  u.wounded = 10;
  u.experience = 100;
  s.manpower += 20;
  const pop = s.population,
    men = s.manpower;
  assert.ok(replenish(w, "r0", a.id, u.id).ok);
  assert.equal(u.strength, 90);
  assert.equal(s.manpower, men - 20);
  assert.equal(s.population, pop);
  assert.ok(u.experience < 100);
  assert.ok(disband(w, "r0", a.id, u.id).ok);
  assert.equal(s.population, pop);
  assert.equal(s.manpower, men + 80);
});
test("deterministic seasonal economy and no negative failed trade stock", () => {
  const a = base(),
    b = base();
  for (let i = 0; i < 20; i++) {
    turn(a);
    turn(b);
  }
  assert.equal(serialize(a), serialize(b));
  const before = serialize(a);
  assert.equal(trade(a, "r0", "gungnae", "horses", -99999).ok, false);
  assert.equal(serialize(a), before);
  for (const s of a.settlements)
    for (const v of Object.values(s.stock)) assert.ok(v >= 0);
});
test("movement only adjacent and same owner; actual army collision starts battle", () => {
  const w = base(),
    a = w.armies.find((a) => a.location === "gungnae");
  assert.equal(move(w, "r1", a.id, "pyongyang").ok, false);
  assert.equal(move(w, "r0", a.id, "gimhae").ok, false);
  assert.ok(move(w, "r0", a.id, "xuantu").ok);
  for (let i = 0; i < 2 && !w.pendingBattle; i++) turn(w);
  assert.ok(w.pendingBattle);
  assert.deepEqual(w.pendingBattle.sides[0].armyIds, [a.id]);
  assert.equal(
    w.pendingBattle.units
      .filter((u) => u.side === 0)
      .reduce((n, u) => n + u.strength, 0),
    strength(a),
  );
});
test("bounded deterministic auto battle and routed units survive; no duplicate apply on reload", () => {
  const { w, b, a } = battleFixture(),
    clone = structuredClone(b);
  finishBattle(b);
  finishBattle(clone);
  assert.deepEqual(b, clone);
  assert.ok(b.time <= MAX_BATTLE_TIME + 0.1);
  assert.ok(
    b.units.every((u) => u.start === u.strength + u.dead + u.battleWounded),
  );
  const pop = w.settlements.reduce((n, s) => n + s.population, 0);
  assert.ok(applyBattle(w, b));
  assert.equal(
    w.settlements.reduce((n, s) => n + s.population, 0),
    pop - b.units.filter((u) => !u.merc).reduce((n, u) => n + u.dead, 0),
  );
  const loaded = deserialize(serialize(w)),
    before = serialize(loaded);
  assert.equal(applyBattle(loaded, b), false);
  assert.equal(serialize(loaded), before);
});
test("a routed full-strength unit is not counted as dead", () => {
  const { w, b } = battleFixture();
  const u = b.units[0];
  u.morale = 0;
  stepBattle(b);
  assert.equal(u.state, "rout");
  finishBattle(b);
  assert.ok(u.strength > 0);
  assert.equal(u.start, u.strength + u.dead + u.battleWounded);
});
test("commander skill changes decision timing and targeting under identical seed", () => {
  const { b } = battleFixture(),
    weak = structuredClone(b),
    expert = structuredClone(b);
  Object.assign(weak.sides[0].commander, { command: 10, tactics: 10 });
  Object.assign(expert.sides[0].commander, { command: 99, tactics: 99 });
  for (let i = 0; i < 300; i++) {
    stepBattle(weak);
    stepBattle(expert);
  }
  assert.notDeepEqual(weak.decisions, expert.decisions);
  assert.ok(
    expert.units
      .filter((u) => u.side === 0)
      .reduce((n, u) => n + u.decisionCount, 0) >
      weak.units
        .filter((u) => u.side === 0)
        .reduce((n, u) => n + u.decisionCount, 0),
  );
});
test("unmanned fort still requires a supplied siege, no instant capture", () => {
  const w = base(),
    s = settlement(w, "xuantu"),
    a = w.armies.find((a) => a.owner === "r0");
  w.armies = w.armies.filter((x) => x.location !== s.id);
  a.location = s.id;
  findEngagement(w);
  assert.notEqual(s.owner, "r0");
  assert.ok(s.siege);
  for (let i = 0; i < 3; i++) turn(w);
  assert.equal(s.owner, "r0");
});
test("AI shares ownership/resource/capacity validators and cannot produce negative stores", () => {
  const w = base("r1");
  for (const s of w.settlements) {
    s.natural = [];
    s.stock.horses = 0;
    s.stock.iron = 0;
    s.slots = [{ type: "barracks", level: 1 }, null, null, null];
  }
  for (let i = 0; i < 8; i++) aiTurn(w);
  for (const s of w.settlements) {
    assert.equal(s.slots.length, 4);
    assert.ok(s.recruitQueue.length <= 1);
    assert.ok(
      !s.queue ||
        !["mine", "stable", "smithy", "smelter", "pasture"].includes(
          s.queue.type,
        ),
    );
    for (const v of Object.values(s.stock)) assert.ok(v >= 0);
  }
});
test("roundtrip preserves ownership, queues, armies, characters, relations, date and RNG, pending battle", () => {
  const { w, b } = battleFixture();
  stepBattle(b);
  relation(w, "r0", "r1", -12);
  const loaded = deserialize(serialize(w));
  assert.deepEqual(loaded, w);
  assert.equal(serialize(loaded), serialize(w));
  assert.throws(() => deserialize('{"version":99}'));
});
test("diplomacy changes peace and prevents movement until war", () => {
  const w = base();
  diplomacy(w, "r0", "r4", "gift");
  diplomacy(w, "r0", "r4", "gift");
  const a = w.armies.find((a) => a.location === "gungnae");
  assert.equal(move(w, "r0", a.id, "xuantu").ok, false);
  assert.equal(diplomacy(w, "r0", "r4", "war").ok, false);
  w.turn += 6; // v0.2: an actual six-month ceasefire must expire first.
  assert.ok(diplomacy(w, "r0", "r4", "war").ok);
  assert.ok(move(w, "r0", a.id, "xuantu").ok);
});
test("36-month civilian AI stress maintains finite populations and troops without initiating battles", () => {
  const w = base();
  let battles = 0;
  for (let i = 0; i < 36; i++) {
    nextTurn(w);
    let guard = 0;
    while (w.pendingBattle) {
      assert.ok(++guard < 60);
      finishBattle(w.pendingBattle);
      applyBattle(w, w.pendingBattle);
      findEngagement(w);
      battles++;
    }
    for (const s of w.settlements) {
      assert.ok(s.population >= 0);
      assert.ok(s.manpower >= 0);
      assert.ok(s.manpower <= Math.floor(s.population * 0.1));
      assert.ok(s.stock.grain >= 0);
    }
    for (const a of w.armies)
      for (const u of a.units)
        assert.ok(u.strength >= 0 && u.strength + u.wounded <= 100);
  }
  // Military autonomy is intentionally suspended; explicit player-commanded
  // battles and casualty application remain covered by the combat scenarios.
  assert.equal(battles, 0);
});
test("copper/gold mining requires local ore; timber charcoal and local textile production", () => {
  for (const r of ["copper", "gold"]) {
    const w = base(),
      s = openSlot(w);
    s.natural = [r];
    assert.ok(build(w, "r0", s.id, 2, "mine").ok);
    economyTurn(w);
    economyTurn(w);
    const before = s.stock[r];
    economyTurn(w);
    assert.ok(s.stock[r] > before);
    assert.equal(s.slots[2].resource, r);
  }
  const w = base(),
    s = openSlot(w);
  s.natural = ["timber", "textile"];
  s.slots[2] = { type: "lumber", level: 1 };
  const before = s.stock.charcoal;
  economyTurn(w);
  assert.ok(s.stock.charcoal > before);
  assert.equal(s.production.textile, 5);
});
test("militia has no reserve upkeep and explicit field demobilization restores eligible population", () => {
  const w = base(),
    s = settlement(w, "gungnae");
  s.population = 7000;
  s.manpower = 300;
  const before = s.manpower;
  const result = muster(w, "r0", { source: s.id, levies: 100 });
  assert.ok(result.ok);
  w.turn += 2;
  const wartime = upkeep(w, "r0");
  assert.ok(wartime > 0);
  assert.ok(demobilizeArmy(w, "r0", result.armyId).ok);
  assert.equal(s.manpower, before);
  w.wars = {};
  assert.equal(recruit(w, "r0", s.id, "militia").ok, false);
});
test("Wa archers share the same finite overseas pool", () => {
  const w = base();
  const n = settlement(w, "hanseong").manpower;
  assert.ok(hireMercenary(w, "r1", "hanseong", "wa", "archer").ok);
  assert.equal(w.mercPools.wa, 500);
  recruitmentTurn(w);
  recruitmentTurn(w);
  assert.ok(
    settlement(w, "hanseong").forces.reserve.some(
      (u) => u.type === "archer" && u.merc,
    ),
  );
  assert.equal(settlement(w, "hanseong").manpower, n);
});
test("faction militia mobilization is faster for tribes and slower for Gaya", () => {
  for (const [owner, id, expected] of [
    ["r0", "gungnae", 2],
    ["r3", "gimhae", 3],
    ["r5", "buyeo", 1],
  ]) {
    const w = base();
    assert.ok(recruit(w, owner, id, "militia").ok);
    assert.equal(settlement(w, id).recruitQueue[0].remaining, expected);
  }
});
test("basic succession transfers holdings, treasury, armies and pending recruits exactly once", () => {
  const w = base(),
    c = commander(w, "r0");
  assert.ok(recruit(w, "r0", "gungnae", "light").ok);
  c.age = 81;
  let seed = 0;
  while (true) {
    const probe = { rng: seed };
    if (random(probe) < 0.04) break;
    seed++;
  }
  w.rng = seed;
  const treasury = c.treasury;
  succession(w);
  assert.equal(c.alive, false);
  assert.equal(w.player, "h0");
  assert.equal(settlement(w, "gungnae").owner, "h0");
  assert.equal(settlement(w, "gungnae").recruitQueue[0].owner, "h0");
  assert.equal(commander(w, "h0").treasury, treasury);
  assert.equal(
    w.armies.some((a) => a.owner === "r0"),
    false,
  );
  assert.equal(commander(w, "v0").liege, "h0");
  const gold = commander(w, "h0").treasury;
  succession(w);
  assert.equal(commander(w, "h0").treasury, gold);
});
