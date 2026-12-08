import { createWorld } from "./helpers/legacy-world.js";
import test from "node:test";
import assert from "node:assert/strict";
import { settlement, strength } from "../src/world.js";
import {
  commander,
  diplomacy,
  allied,
  atWar,
  treaty,
  relation,
} from "../src/characters.js";
import {
  assignCommander,
  detach,
  mergeArmies,
  routeTo,
  cancelMarch,
} from "../src/orders.js";
import { move, nextTurn, aiTurn } from "../src/campaign.js";
import { build, demolish } from "../src/economy.js";
import { serialize, deserialize, save, SAVE_KEY } from "../src/save.js";
import { provinceCells } from "../src/strategy-map.js";
import { project, LOCATIONS } from "../src/geography.js";
const counts = (w) => ({
  population: w.settlements.map((s) => s.population),
  men: w.settlements.map((s) => s.manpower),
  units: w.armies
    .flatMap((a) => a.units)
    .map((u) => [u.id, u.strength, u.wounded, u.home, u.experience])
    .sort(),
});
test("v0.2 builds and upgrades debit real gold/materials, four slots survive demolition", () => {
  const w = createWorld(),
    s = settlement(w, "hwando"),
    c = commander(w, "r0");
  assert.equal(s.slots[2], null);
  const gold = c.treasury,
    t = s.stock.timber;
  assert.ok(build(w, "r0", s.id, 2, "farm").ok);
  assert.equal(c.treasury, gold - 160);
  assert.equal(s.stock.timber, t - 15);
  const after = serialize(w);
  assert.equal(build(w, "r0", s.id, 2, "market").ok, false);
  assert.equal(serialize(w), after);
  nextTurn(w, { ai: false });
  nextTurn(w, { ai: false });
  assert.equal(s.slots[2].level, 1);
  const g = c.treasury;
  assert.ok(build(w, "r0", s.id, 2, "farm").ok);
  assert.equal(c.treasury, g - 320);
  for (let i = 0; i < 3; i++) nextTurn(w, { ai: false });
  assert.equal(s.slots[2].level, 2);
  assert.ok(demolish(w, "r0", s.id, 2).ok);
  assert.equal(s.slots.length, 4);
  assert.equal(s.fort.level, 3);
});
test("detach and merge move exact unit objects; no soldier, wounds or manpower duplication", () => {
  const w = createWorld(),
    a = w.armies[0];
  a.units[0].wounded = 8;
  a.units[0].strength = 92;
  a.units[0].experience = 60;
  const before = counts(w),
    u = a.units[0],
    r = detach(w, "r0", a.id, [u.id]);
  assert.ok(r.ok);
  const b = w.armies.find((a) => a.id === r.armyId);
  assert.equal(b.units[0], u);
  assert.deepEqual(counts(w), before);
  assert.ok(mergeArmies(w, "r0", b.id, a.id).ok);
  assert.deepEqual(counts(w), before);
  assert.equal(a.units.length, 3);
});
test("invalid detach/merge/commander commands are atomic and cannot command another lord", () => {
  const w = createWorld(),
    a = w.armies[0],
    before = serialize(w);
  assert.equal(
    detach(
      w,
      "r0",
      a.id,
      a.units.map((u) => u.id),
    ).ok,
    false,
  );
  assert.equal(detach(w, "r1", a.id, [a.units[0].id]).ok, false);
  assert.equal(mergeArmies(w, "r0", a.id, w.armies[1].id).ok, false);
  assert.equal(assignCommander(w, "r0", a.id, "r1").ok, false);
  assert.equal(serialize(w), before);
  assert.ok(assignCommander(w, "r0", a.id, "h0").ok);
  assert.equal(a.commander, "h0");
});
test("multi-hop march crosses friendly lands and stops in an actual enemy battle", () => {
  const w = createWorld(),
    a = w.armies[0];
  assert.deepEqual(routeTo(w, "r0", a.location, "hanseong"), [
    "pyongyang",
    "hanseong",
  ]);
  assert.ok(move(w, "r0", a.id, "hanseong").ok);
  assert.equal(a.order.destination, "hanseong");
  let hops = 0;
  while (!w.pendingBattle && hops++ < 12) nextTurn(w, { ai: false });
  assert.ok(w.pendingBattle);
  assert.equal(w.pendingBattle.location, "hanseong");
  assert.equal(a.location, "hanseong");
  assert.equal(a.order, null);
  assert.ok(w.pendingBattle.sides[0].armyIds.includes(a.id));
});
test("neutral and enemy intermediate lands block a route; allied passage permits movement", () => {
  const w = createWorld(),
    a = w.armies[0];
  assert.equal(routeTo(w, "r0", a.location, "muhan"), null);
  assert.ok(diplomacy(w, "r0", "r1", "gift").ok);
  assert.ok(diplomacy(w, "r0", "r1", "alliance").ok);
  assert.ok(allied(w, "goguryeo", "baekje"));
  assert.ok(routeTo(w, "r0", a.location, "muhan").length > 1);
  assert.ok(move(w, "r0", a.id, "muhan").ok);
  assert.ok(cancelMarch(w, "r0", a.id).ok);
  assert.equal(a.order, null);
});
test("alliance needs peace/relations/money and charges atomically; truce blocks war for six turns", () => {
  const w = createWorld(),
    c = commander(w, "r0"),
    before = serialize(w);
  assert.equal(diplomacy(w, "r0", "r1", "alliance").ok, false);
  assert.equal(serialize(w), before);
  const gold = c.treasury;
  assert.ok(diplomacy(w, "r0", "r1", "gift").ok);
  assert.equal(c.treasury, gold - 200);
  assert.equal(atWar(w, "goguryeo", "baekje"), false);
  assert.equal(treaty(w, "goguryeo", "baekje").until, 6);
  const snapshot = serialize(w);
  assert.equal(diplomacy(w, "r0", "r1", "war").ok, false);
  assert.equal(serialize(w), snapshot);
  assert.ok(diplomacy(w, "r0", "r1", "alliance").ok);
  assert.equal(c.treasury, gold - 400);
  assert.ok(allied(w, "goguryeo", "baekje"));
  assert.ok(diplomacy(w, "r0", "r1", "war").ok);
  assert.equal(allied(w, "goguryeo", "baekje"), false);
});
test("explicit truce has actual expiry, cancels enemy orders and besieging", () => {
  const w = createWorld(),
    a = w.armies[0],
    s = settlement(w, "xuantu");
  assert.ok(move(w, "r0", a.id, s.id).ok);
  s.siege = { owner: "r0", progress: 1, required: 3 };
  assert.ok(diplomacy(w, "r0", "r4", "truce").ok);
  assert.equal(a.order, null);
  assert.equal(s.siege, null);
  assert.equal(diplomacy(w, "r0", "r4", "war").ok, false);
  w.turn = 6;
  assert.ok(diplomacy(w, "r0", "r4", "war").ok);
});
test("diplomacy commands remain shared while the foundation AI does not initiate complex diplomacy", () => {
  const w = createWorld();
  w.wars = {};
  assert.ok(diplomacy(w, "r1", "r0", "gift").ok);
  assert.ok(w.characters.every((c) => c.treasury >= 0));
});
test("new v2 roundtrip retains treaties and long march, and v1 loads without resetting economy", () => {
  const w = createWorld(),
    a = w.armies[0];
  move(w, "r0", a.id, "hanseong");
  diplomacy(w, "r0", "r3", "gift");
  assert.deepEqual(deserialize(serialize(w)), w);
  const legacy = JSON.parse(serialize(w));
  legacy.version = 1;
  delete legacy.treaties;
  legacy.settlements[0].x = 650;
  legacy.settlements[0].y = 230;
  const migrated = deserialize(JSON.stringify(legacy));
  assert.equal(migrated.version, 4);
  assert.equal(migrated.armies[0].id, legacy.armies[0].id);
  assert.deepEqual(migrated.armies[0].units, legacy.armies[0].units);
  assert.deepEqual(migrated.settlements[0].stock, legacy.settlements[0].stock);
  assert.equal(migrated.characters[0].treasury, legacy.characters[0].treasury);
  assert.notEqual(migrated.settlements[0].x, 650);
});
test("first v2 save preserves original v1 backup under the existing save key", () => {
  const map = new Map(),
    storage = {
      getItem: (k) => map.get(k) || null,
      setItem: (k, v) => map.set(k, v),
    },
    w = createWorld();
  const v1 = { ...w, version: 1 };
  const original = JSON.stringify(v1);
  storage.setItem(SAVE_KEY, original);
  save(w, storage);
  assert.equal(storage.getItem(`${SAVE_KEY}-backup`), original);
  save(w, storage);
  assert.equal(storage.getItem(`${SAVE_KEY}-backup`), original);
});
test("geographical ordering and real influence cells exist for every settlement", () => {
  const w = createWorld(),
    cells = provinceCells(w.settlements);
  assert.equal(cells.length, 24);
  assert.ok(cells.every((c) => c.points.length >= 3));
  assert.ok(settlement(w, "gimhae").y > settlement(w, "hanseong").y);
  assert.ok(settlement(w, "longcheng").x < settlement(w, "gungnae").x);
  assert.deepEqual(project(LOCATIONS.pyongyang), [
    settlement(w, "pyongyang").x,
    settlement(w, "pyongyang").y,
  ]);
  assert.equal(settlement(w, "hanseong").mapKind, "capital");
  assert.equal(settlement(w, "hwando").mapKind, "fort");
});

test("pending imported mercenaries do not reserve the domestic population cap", async () => {
  const { availablePopulation } = await import("../src/world.js");
  const { hireMercenary, recruit } = await import("../src/recruitment.js");
  const w = createWorld(),
    s = settlement(w, "hanseong"),
    before = availablePopulation(w, s);
  assert.ok(hireMercenary(w, "r1", s.id, "wa").ok);
  assert.equal(availablePopulation(w, s), before);
  assert.ok(recruit(w, "r1", s.id, "light").ok);
  assert.equal(availablePopulation(w, s), before - 100);
});
