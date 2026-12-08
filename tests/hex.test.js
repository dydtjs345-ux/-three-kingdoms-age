import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createWorld, allUnits } from "../src/world.js";
import { HEX_DIRECTIONS, hexCenter, hexAt, tile, tileAt } from "../src/hex.js";
import { MAP_W, MAP_H } from "../src/geography.js";
import { deserialize, serialize, save, SAVE_KEY } from "../src/save.js";
import { estateResources } from "../src/territory.js";
import { build, economyTurn, upkeep } from "../src/economy.js";
import { promoteSettlement } from "../src/settlements.js";
import { muster, demobilizeArmy } from "../src/forces.js";
import { move, nextTurn, capture, findEngagement } from "../src/campaign.js";
import { marchPlan, cancelMarch } from "../src/orders.js";
import {
  hexRoute,
  hexRemaining,
  armyTile,
  hexEnterCost,
} from "../src/hex-movement.js";
import { diplomacy } from "../src/characters.js";
import { finishBattle, applyBattle } from "../src/battle.js";
const mobilized = () => {
  const w = createWorld();
  w.characters.forEach((c) => (c.treasury = 1e6));
  const m = muster(w, "r0", { source: "gungnae", standing: { light: 50 } });
  assert.ok(m.ok);
  return { w, a: w.armies.find((a) => a.id === m.armyId) };
};
const farDestination = (w, a) =>
  w.tiles
    .filter((t) => t.land && (!t.nationId || t.nationId === "goguryeo"))
    .sort(
      (p, q) =>
        Math.hypot(q.x - armyTile(w, a).x, q.y - armyTile(w, a).y) -
        Math.hypot(p.x - armyTile(w, a).x, p.y - armyTile(w, a).y),
    )
    .find((t) => {
      const p = hexRoute(w, a, a.tileId, t.id);
      return p?.length >= 8;
    });
test("real army route follows adjacent land hexes and displayed ETA equals completed turns", () => {
  const { w, a } = mobilized(),
    dest = farDestination(w, a),
    p = marchPlan(w, "r0", a.id, dest.id);
  assert.ok(p.ok);
  let from = a.tileId;
  for (const id of p.path) {
    assert.ok(tile(w, from).neighbors.includes(id));
    assert.ok(tile(w, id).land);
    from = id;
  }
  assert.ok(move(w, "r0", a.id, dest.id).ok);
  let turns = 0;
  while (a.order && turns < 100) {
    assert.ok(nextTurn(w, { ai: false }).ok);
    turns++;
  }
  assert.equal(a.tileId, dest.id);
  assert.equal(turns, p.totalTurns);
  assert.equal(w.pendingBattle, null);
});
test("tile terrain and road costs change real hex movement, not only graphics", () => {
  const { w, a } = mobilized(),
    t = tile(w, a.tileId);
  t.moveCost = 1;
  t.road = false;
  assert.equal(hexEnterCost(w, t), 1);
  t.moveCost = 2.4;
  assert.equal(hexEnterCost(w, t), 2.4);
  t.road = true;
  assert.equal(hexEnterCost(w, t), 1.92);
});
test("partial hex edge retargeting retains progress; cancellation finishes only that edge", () => {
  const { w, a } = mobilized(),
    dest = farDestination(w, a);
  assert.ok(move(w, "r0", a.id, dest.id).ok);
  nextTurn(w, { ai: false });
  assert.ok(a.order);
  const o = structuredClone(a.order),
    home = w.settlements[0].centerTileId;
  assert.ok(move(w, "r0", a.id, home).ok);
  if (o.remainingCost < o.segmentCost) {
    assert.equal(a.order.to, o.to);
    assert.equal(a.order.remainingCost, o.remainingCost);
    assert.ok(cancelMarch(w, "r0", a.id).finishingLeg);
    nextTurn(w, { ai: false });
    assert.equal(a.tileId, o.to);
    assert.equal(a.order, null);
  } else {
    assert.ok(cancelMarch(w, "r0", a.id).ok);
    assert.equal(a.order, null);
  }
});
test("neutral countries and water reject a hex order atomically", () => {
  const { w, a } = mobilized(),
    neutral = w.tiles.find((t) => t.nationId === "baekje"),
    water = w.tiles.find((t) => !t.land),
    before = serialize(a);
  assert.equal(move(w, "r0", a.id, neutral.id).ok, false);
  assert.equal(move(w, "r0", a.id, water.id).ok, false);
  assert.equal(serialize(a), before);
});
test("same-estate countryside is not a safe teleporting demobilization point", () => {
  const { w, a } = mobilized(),
    home = w.settlements[0],
    t = home.tileIds.find((id) => id !== home.centerTileId);
  assert.ok(t);
  a.tileId = t;
  a.location = home.id;
  assert.equal(demobilizeArmy(w, "r0", a.id).ok, false);
  a.tileId = home.centerTileId;
  assert.ok(demobilizeArmy(w, "r0", a.id).ok);
  assert.equal(w.armies.length, 0);
});
test("enemy meeting on a hex connects to existing battle and applies losses once", () => {
  const { w, a } = mobilized();
  assert.ok(diplomacy(w, "r0", "r4", "war").ok);
  const bId = muster(w, "r4", {
      source: "longcheng",
      standing: { light: 50 },
    }).armyId,
    b = w.armies.find((a) => a.id === bId);
  assert.ok(b);
  const id = tile(w, a.tileId).neighbors.find((id) => tile(w, id).land);
  b.tileId = id;
  b.location = tile(w, id).estateId || a.location;
  assert.ok(move(w, "r0", a.id, id).ok);
  nextTurn(w, { ai: false });
  assert.ok(w.pendingBattle);
  assert.equal(w.pendingBattle.tileId, id);
  const battle = w.pendingBattle;
  finishBattle(battle);
  assert.ok(applyBattle(w, battle));
  assert.equal(applyBattle(w, battle), false);
  const ids = allUnits(w).map((u) => u.id);
  assert.equal(new Set(ids).size, ids.length);
});
test("estate capture updates the actual hex country and province hierarchy", () => {
  const { w } = mobilized(),
    s = w.settlements.find((s) => s.id === "xuantu");
  capture(w, s, "r0");
  assert.ok(s.regionId.startsWith("region:goguryeo:"));
  for (const id of s.tileIds) {
    assert.equal(tile(w, id).nationId, "goguryeo");
    assert.equal(tile(w, id).provinceId, s.regionId);
  }
});
test("hex paths, remaining cost and tile occupancy survive save/load exactly", () => {
  const { w, a } = mobilized(),
    dest = farDestination(w, a);
  move(w, "r0", a.id, dest.id);
  nextTurn(w, { ai: false });
  const loaded = deserialize(serialize(w)),
    b = loaded.armies.find((b) => b.id === a.id);
  assert.deepEqual(b.order, a.order);
  assert.equal(b.tileId, a.tileId);
  assert.equal(hexRemaining(loaded, b), hexRemaining(w, a));
  assert.equal(serialize(loaded), serialize(w));
});
test("unclaimed tile occupancy clears after the real army leaves it", () => {
  const w = createWorld("r4");
  w.characters.forEach((c) => (c.treasury = 1e6));
  const id = muster(w, "r4", {
    source: "longcheng",
    standing: { light: 50 },
  }).armyId;
  const a = w.armies.find((a) => a.id === id),
    origin = armyTile(w, a),
    dest = w.tiles
      .filter((t) => t.land && !t.estateId)
      .sort(
        (p, q) =>
          Math.hypot(p.x - origin.x, p.y - origin.y) -
          Math.hypot(q.x - origin.x, q.y - origin.y),
      )
      .find((t) => hexRoute(w, a, a.tileId, t.id));
  assert.ok(move(w, "r4", a.id, dest.id).ok);
  for (let n = 0; n < 40 && a.order; n++) nextTurn(w, { ai: false });
  assert.equal(a.tileId, dest.id);
  assert.equal(dest.occupation.state, "occupied");
  assert.ok(move(w, "r4", a.id, "longcheng").ok);
  for (let n = 0; n < 5 && a.tileId === dest.id; n++)
    nextTurn(w, { ai: false });
  assert.notEqual(a.tileId, dest.id);
  assert.equal(dest.occupation.state, "unclaimed");
  assert.equal(dest.occupation.by, null);
});
test("tile resources and terrain enforce actual construction placement atomically", () => {
  const w = createWorld(),
    s = w.settlements[0];
  s.slots[2] = null;
  for (const id of s.tileIds) tile(w, id).natural = [];
  const money = w.characters[0].treasury,
    raw = serialize(w);
  assert.equal(build(w, "r0", s.id, 2, "mine").ok, false);
  assert.equal(serialize(w), raw);
  const t = tile(w, s.centerTileId);
  t.natural = ["iron"];
  t.terrain = "mountain";
  t.buildable = false;
  assert.equal(build(w, "r0", s.id, 2, "farm", t.id).ok, false);
  assert.equal(w.characters[0].treasury, money);
  assert.ok(build(w, "r0", s.id, 2, "mine", t.id).ok);
  assert.equal(s.queue.tileId, t.id);
  assert.ok(w.characters[0].treasury < money);
});
test("corrupt duplicated hex IDs and broken neighbor links are rejected on load", () => {
  const w = createWorld(),
    a = JSON.parse(serialize(w));
  a.tiles[1].id = a.tiles[0].id;
  assert.throws(() => deserialize(JSON.stringify(a)), /타일 ID 중복/);
  const b = JSON.parse(serialize(w));
  b.tiles[0].neighbors = ["hex:999:999"];
  assert.throws(() => deserialize(JSON.stringify(b)), /인접/);
});
test("real hex grid covers every world point without holes and shares reciprocal neighbors", () => {
  const w = createWorld();
  assert.ok(w.tiles.length > 3000);
  assert.equal(new Set(w.tiles.map((t) => t.id)).size, w.tiles.length);
  for (let x = 0; x < MAP_W; x += 31)
    for (let y = 0; y < MAP_H; y += 37) assert.ok(tileAt(w, x, y), `${x},${y}`);
  for (const t of w.tiles) {
    assert.equal(hexAt(t.x, t.y), t.id);
    assert.deepEqual(hexCenter(t.q, t.r), { x: t.x, y: t.y });
    for (const id of t.neighbors)
      assert.ok(tile(w, id).neighbors.includes(t.id));
  }
});
test("every estate is a connected group containing a distinct central town", () => {
  const w = createWorld();
  for (const s of w.settlements) {
    assert.ok(s.tileIds.length);
    const seen = new Set([s.centerTileId]),
      q = [s.centerTileId];
    for (let i = 0; i < q.length; i++)
      for (const id of tile(w, q[i]).neighbors)
        if (tile(w, id).estateId === s.id && !seen.has(id)) {
          seen.add(id);
          q.push(id);
        }
    assert.equal(seen.size, s.tileIds.length, s.id);
  }
  assert.equal(new Set(w.settlements.map((s) => s.centerTileId)).size, 132);
});
test("country province estate tile hierarchy and independent fields are complete", () => {
  const w = createWorld();
  assert.equal(w.countries.length, 6);
  for (const t of w.tiles) {
    for (const k of [
      "id",
      "q",
      "r",
      "neighbors",
      "nationId",
      "estateId",
      "terrain",
      "natural",
      "population",
      "development",
      "foodProduction",
      "moveCost",
      "buildable",
      "occupation",
    ])
      assert.ok(k in t, k);
    if (t.land) assert.ok(t.estateId || t.occupation.state === "unclaimed");
    if (t.estateId) {
      const s = w.settlements.find((s) => s.id === t.estateId);
      assert.equal(t.provinceId, s.regionId);
      assert.equal(
        t.nationId,
        w.characters.find((c) => c.id === s.owner).faction,
      );
      assert.ok(
        w.regions.find((p) => p.id === t.provinceId).estateIds.includes(s.id),
      );
    }
  }
  assert.ok(new Set(w.tiles.map((t) => t.terrain)).size >= 7);
});
test("tile population and food are distributions of estate totals rather than duplicated populations", () => {
  const w = createWorld();
  for (const s of w.settlements) {
    assert.equal(
      s.tileIds.reduce((n, id) => n + tile(w, id).population, 0),
      s.population,
    );
    assert.deepEqual(new Set(estateResources(w, s)), new Set(s.natural));
  }
  assert.equal(w.armies.length, 0);
});
test("four ordinary slots stay four through peaceful village development; fort stays independent", () => {
  const w = createWorld("m0"),
    s = w.settlements.find((s) => s.administrator === "m0");
  w.characters.find((c) => c.id === "m0").treasury = 1e6;
  s.population = 20000;
  s.stock.grain = 1e6;
  const fort = structuredClone(s.fort);
  for (let i = 1; i <= 4; i++) {
    assert.ok(promoteSettlement(w, "m0", s.id).ok);
    assert.equal(s.slots.length, 4);
  }
  assert.equal(s.development.stage, 4);
  assert.deepEqual(s.fort, fort);
  assert.equal(build(w, "m0", s.id, 4, "farm").ok, false);
});
test("actual v3 save keeps extra built facilities, queued work, money and troop IDs", async () => {
  const raw = await readFile(
      "tests/fixtures/v03-extra-facilities.json",
      "utf8",
    ),
    old = JSON.parse(raw),
    w = deserialize(raw),
    s = w.settlements[0];
  assert.equal(w.version, 4);
  assert.equal(s.slots.length, 4);
  assert.equal(s.legacyBuildings[1].type, "market");
  assert.equal(s.legacyBuildings[1].level, 2);
  assert.equal(s.queue.slot, 6);
  assert.equal(w.characters[0].treasury, old.characters[0].treasury);
  assert.deepEqual(
    allUnits(w).map((u) => u.id),
    allUnits(old).map((u) => u.id),
  );
  const before = upkeep(w, "r0");
  assert.ok(before > 0);
  economyTurn(w);
  assert.equal(s.legacyBuildings[2].type, "farm");
  assert.equal(s.slots.length, 4);
  assert.deepEqual(deserialize(serialize(w)), w);
  const data = new Map([[SAVE_KEY, raw]]);
  save(w, {
    getItem: (k) => data.get(k) || null,
    setItem: (k, v) => data.set(k, v),
  });
  assert.equal(data.get(`${SAVE_KEY}-pre-v4`), raw);
});
