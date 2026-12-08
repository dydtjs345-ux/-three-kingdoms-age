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
