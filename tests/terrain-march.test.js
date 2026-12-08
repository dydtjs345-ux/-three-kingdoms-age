import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createWorld } from "./helpers/legacy-world.js";
import { move, nextTurn } from "../src/campaign.js";
import { marchPlan, cancelMarch, routeTo } from "../src/orders.js";
import {
  movementProfile,
  roadKey,
  marchPosition,
  remainingTurns,
} from "../src/movement.js";
import { serialize, deserialize } from "../src/save.js";
import {
  groundTiles,
  cellAt,
  cellCenter,
  riverTiles,
  DIRECTIONS,
  depthSort,
  terrainObjects,
} from "../src/graphics/terrain-layout.js";
import { RIVERS, project, MAP_W, MAP_H } from "../src/geography.js";
import { COAST } from "../src/map-data.js";
import { mapView } from "../src/presentation.js";
const turn = (w) => nextTurn(w, { ai: false });
function peaceful() {
  const w = createWorld();
  w.wars = {};
  w.characters.forEach((c) => (c.treasury = 1e6));
  return w;
}
test("isometric ground grid roundtrips and each diamond shares opposite edges", () => {
  for (const t of groundTiles(300, 200)) {
    assert.deepEqual(cellAt(t.x, t.y), { i: t.i, j: t.j });
    for (const d of DIRECTIONS) {
      const n = cellCenter(t.i + d.di, t.j + d.dj);
      assert.equal(Math.abs(n.x - t.x), 48);
      assert.equal(Math.abs(n.y - t.y), 24);
    }
  }
});
test("all six geographic rivers have reciprocal masks, endpoints and no dangling internal edges", () => {
  const tiles = riverTiles(RIVERS.map((r) => r.points.map(project))),
    map = new Map(tiles.map((t) => [`${t.i},${t.j}`, t]));
  assert.ok(tiles.length >= 40);
  for (const t of tiles) {
    assert.ok(t.mask > 0 && t.mask <= 15);
    for (const d of DIRECTIONS)
      if (t.mask & d.bit) {
        const n = map.get(`${t.i + d.di},${t.j + d.dj}`);
        assert.ok(
          n && n.mask & d.opposite,
          `missing reciprocal ${t.i},${t.j}/${d.bit}`,
        );
      }
  }
});
test("terrain pack ground/river PNGs preserve the 64x32 frame specification", async () => {
  // Exact source bytes and dimensions; browser test verifies raster alpha.
  for (const name of [
    "grass_tile",
    ...Array.from(
      { length: 15 },
      (_, i) => "river_" + (i + 1).toString(16).padStart(2, "0"),
    ),
  ]) {
    const png = await readFile(`assets/terrain/${name}.png`);
    assert.equal(png.readUInt32BE(16), 64);
    assert.equal(png.readUInt32BE(20), 32);
  }
});
test("objects use deterministic foot-depth ordering, independent of input order", () => {
  const decor = terrainObjects(groundTiles(MAP_W, MAP_H), COAST.map(project)),
    sorted = depthSort([
      ...decor,
      { id: "town", x: 10, y: 100 },
      { id: "army", x: 20, y: 90 },
    ]);
  assert.ok(decor.length > 50);
  for (let i = 1; i < sorted.length; i++)
    assert.ok(sorted[i - 1].y <= sorted[i].y);
  assert.deepEqual(depthSort([...sorted].reverse()), sorted);
});
test("default campaign speed and faction bonus preserve original leg duration", () => {
  const w = createWorld(),
    a = w.armies[0],
    s = w.settlements[0],
    t = w.settlements.find((s) => s.id === "pyongyang");
  const p = movementProfile(w, a, s.id, t.id);
  assert.equal(p.speed, 450 * 1.1);
  assert.equal(
    p.turns,
    Math.max(1, Math.ceil(Math.hypot(s.x - t.x, s.y - t.y) / (450 * 1.1))),
  );
});
test("terrain, roads and weighted troop composition change a shared profile only when configured", () => {
  const w = peaceful(),
    a = w.armies[0];
  w.movementRules = {
    baseSpeed: 50,
    terrainCost: { plain: 3, forest: 3, mountain: 3 },
    roadCost: 0.5,
    unitSpeed: { foot: 1, mounted: 2 },
  };
  const from = a.location,
    to = "pyongyang",
    foot = movementProfile(w, a, from, to);
  w.roads = { [roadKey(from, to)]: true };
  const road = movementProfile(w, a, from, to);
  assert.equal(road.cost, foot.cost * 0.5);
  a.units.forEach((u) => (u.type = "lightCav"));
  const cavalry = movementProfile(w, a, from, to);
  assert.equal(cavalry.speed, road.speed * 2);
  assert.ok(cavalry.turns <= road.turns);
});
test("preview is read-only and total ETA equals actual completed turns on the same route", () => {
  const w = peaceful(),
    a = w.armies[0];
  w.movementRules = { baseSpeed: 65 };
  const before = serialize(w),
    p = marchPlan(w, a.owner, a.id, "pyongyang");
  assert.ok(p.ok);
  assert.equal(serialize(w), before);
  assert.ok(move(w, a.owner, a.id, "pyongyang").ok);
  let turns = 0;
  while (a.order && turns < 20) {
    turn(w);
    turns++;
  }
  assert.equal(turns, p.totalTurns);
  assert.equal(a.location, "pyongyang");
});
test("one turn advances saved progress and map position without prematurely arriving", () => {
  const w = peaceful(),
    a = w.armies[0];
  w.movementRules = { baseSpeed: 40 };
  move(w, a.owner, a.id, "pyongyang");
  const total = a.order.total,
    start = marchPosition(w, a);
  turn(w);
  assert.equal(a.location, "gungnae");
  assert.equal(a.order.remaining, total - 1);
  assert.equal(a.order.elapsed, 1);
  assert.equal(
    a.order.distanceRemaining,
    (a.order.distance * (total - 1)) / total,
  );
  assert.notDeepEqual(marchPosition(w, a), start);
});
test("retargeting mid-leg retains spent movement and changes the route after the current node", () => {
  const w = peaceful(),
    a = w.armies[0];
  w.movementRules = { baseSpeed: 40 };
  move(w, a.owner, a.id, "pyongyang");
  turn(w);
  const { remaining, total, elapsed } = a.order,
    position = marchPosition(w, a);
  assert.ok(move(w, a.owner, a.id, "hwando").ok);
  assert.equal(a.order.to, "pyongyang");
  assert.equal(a.order.destination, "hwando");
  assert.equal(a.order.remaining, remaining);
  assert.equal(a.order.total, total);
  assert.equal(a.order.elapsed, elapsed);
  assert.deepEqual(marchPosition(w, a), position);
  assert.ok(a.order.route.includes("hwando"));
});
test("cancel before departure clears order; cancel after departure completes only current leg", () => {
  const w = peaceful(),
    a = w.armies[0];
  w.movementRules = { baseSpeed: 40 };
  move(w, a.owner, a.id, "hwando");
  assert.ok(cancelMarch(w, a.owner, a.id).ok);
  assert.equal(a.order, null);
  move(w, a.owner, a.id, "pyongyang");
  turn(w);
  move(w, a.owner, a.id, "hwando");
  const remaining = a.order.remaining;
  assert.equal(cancelMarch(w, a.owner, a.id).finishingLeg, true);
  assert.equal(a.order.route.length, 0);
  for (let i = 0; i < remaining; i++) turn(w);
  assert.equal(a.order, null);
  assert.equal(a.location, "pyongyang");
});
test("failed retargeting is atomic and hostile/neutral intermediate provinces remain blocked", () => {
  const w = peaceful(),
    a = w.armies[0];
  w.movementRules = { baseSpeed: 40 };
  move(w, a.owner, a.id, "pyongyang");
  turn(w);
  const before = serialize(w);
  assert.equal(move(w, a.owner, a.id, "hanseong").ok, false);
  assert.equal(move(w, "r1", a.id, "hwando").ok, false);
  assert.equal(serialize(w), before);
  assert.equal(routeTo(w, a.owner, a.location, "muhan", a), null);
});
test("player and AI owners use exactly the same profile, plan and turn progress", () => {
  const w = peaceful(),
    a = w.armies[0];
  w.movementRules = { baseSpeed: 40, terrainCost: { plain: 1.5 } };
  w.player = "r1";
  const ai = marchPlan(w, "r0", a.id, "pyongyang");
  w.player = "r0";
  const player = marchPlan(w, "r0", a.id, "pyongyang");
  assert.deepEqual(ai, player);
  move(w, "r0", a.id, "pyongyang");
  w.player = "r1";
  turn(w);
  assert.equal(a.order.remaining, ai.order.remaining - 1);
});
test("movement order, route, budget, fractional position and future ETA survive save/load", () => {
  const w = peaceful(),
    a = w.armies[0];
  w.movementRules = { baseSpeed: 40 };
  move(w, a.owner, a.id, "pyongyang");
  turn(w);
  move(w, a.owner, a.id, "hwando");
  const raw = serialize(w),
    loaded = deserialize(raw),
    other = loaded.armies[0];
  assert.equal(serialize(loaded), raw);
  assert.deepEqual(other.order, a.order);
  assert.deepEqual(marchPosition(loaded, other), marchPosition(w, a));
  assert.equal(remainingTurns(loaded, other), remainingTurns(w, a));
  turn(w);
  turn(loaded);
  assert.equal(serialize(w), serialize(loaded));
});
test("old v2 orders preserve economy and original command while converting to hex movement", () => {
  const w = peaceful(),
    a = w.armies[0];
  a.order = {
    to: "pyongyang",
    destination: "pyongyang",
    route: [],
    remaining: 2,
  };
  w.version = 2;
  const money = w.characters[0].treasury,
    copy = deserialize(serialize(w));
  assert.equal(copy.version, 4);
  assert.equal(copy.characters[0].treasury, money);
  assert.equal(copy.armies[0].migratedOrder.remaining, 2);
  assert.equal(copy.armies[0].order.kind, "hex");
  assert.ok(copy.armies[0].order.remainingCost > 0);
});
test("enemy arrival triggers original battle and renderer view cannot change army strength or RNG", () => {
  const w = createWorld(),
    a = w.armies[0];
  const p = marchPlan(w, a.owner, a.id, "xuantu");
  assert.ok(move(w, a.owner, a.id, "xuantu").ok);
  for (let i = 0; i < p.totalTurns; i++) turn(w);
  assert.ok(w.pendingBattle);
  assert.equal(w.pendingBattle.location, "xuantu");
  const before = serialize(w),
    view = mapView(w, a.id);
  view.armies[0].position.x = 0;
  assert.equal(serialize(w), before);
});
