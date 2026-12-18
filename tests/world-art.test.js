import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createWorld } from "../src/world.js";
import { mapView } from "../src/presentation.js";
import {
  artHash,
  buildLandscape,
  landscapeCache,
  visualSignature,
  riverContour,
} from "../src/graphics/world-art.js";
import { settlementPlan } from "../src/graphics/settlement-art.js";
import { AssetManager } from "../src/graphics/asset-manager.js";
import { validateManifest } from "../src/graphics/asset-schema.js";
test("world art is deterministic, varied and leaves campaign/save/RNG unchanged", () => {
  const w = createWorld(),
    before = JSON.stringify(w),
    v = mapView(w),
    a = buildLandscape(v);
  assert.equal(
    JSON.stringify(buildLandscape(mapView(w)).objects),
    JSON.stringify(a.objects),
  );
  assert.equal(JSON.stringify(w), before);
  assert.ok(a.objects.length > 2000);
  assert.equal(
    new Set(a.objects.filter((o) => o.kind === "tree").map((o) => o.sprite))
      .size,
    6,
  );
  const groups = new Map();
  for (const o of a.objects.filter((o) => o.kind === "tree")) {
    const key = o.id.slice(0, o.id.lastIndexOf(":"));
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(o.x);
  }
  const xs = [...groups.values()].find((xs) => xs.length >= 3);
  assert.ok(
    Math.max(...xs) - Math.min(...xs) > 10,
    "trees collapsed into identical positions",
  );
  assert.equal(
    new Set(Array.from({ length: 100 }, (_, i) => artHash("site:" + i))).size,
    100,
  );
});
test("connected ridges/groves and rutted tracks follow actual adjacent terrain/road cells", () => {
  const v = mapView(createWorld()),
    a = buildLandscape(v);
  assert.ok(a.connections.some((e) => e.kind === "mountain"));
  assert.ok(a.connections.some((e) => e.kind === "forest"));
  for (const { from, to } of a.connections)
    assert.ok(from.neighbors.includes(to.id) && from.terrain === to.terrain);
  for (const { from, to } of a.tracks)
    assert.ok(from.road && to.road && from.neighbors.includes(to.id));
  assert.ok(
    a.tracks.length > 100 &&
      a.tracks.length < v.tiles.filter((t) => t.road).length,
  );
});
test("visual cache survives date/population/army changes and refreshes on real facility or development changes", () => {
  const w = createWorld(),
    v = mapView(w),
    cache = landscapeCache(),
    first = cache.get(v);
  w.turn++;
  w.settlements[0].population += 100;
  assert.equal(cache.get(mapView(w)), first);
  assert.equal(cache.stats().builds, 1);
  const next = structuredClone(v);
  next.settlements[0].facilities.push({
    type: "mine",
    level: 1,
    tileId: next.tiles.find(
      (t) => t.land && t.id !== next.settlements[0].centerTileId,
    ).id,
  });
  assert.notEqual(visualSignature(next), visualSignature(v));
  assert.ok(
    cache
      .get(next)
      .objects.some(
        (o) => o.id.startsWith("facility:") && o.sprite === "world.mine",
      ),
  );
  next.settlements[0].stage++;
  assert.notEqual(visualSignature(next), visualSignature(v));
});
test("inhabited settlement silhouettes develop separately from actual defenses and copy facilities read-only", () => {
  const w = createWorld(),
    s = mapView(w).settlements[0],
    small = settlementPlan({ ...s, stage: 0, fortLevel: 0 }),
    city = settlementPlan({ ...s, stage: 4, fortLevel: 0 });
  assert.ok(city.count > small.count * 3);
  assert.equal(city.fortified, false);
  assert.equal(settlementPlan({ ...s, fortLevel: 1 }).fortified, true);
  const v = mapView(w),
    before = JSON.stringify(w);
  v.settlements[0].facilities[0].type = "fake";
  assert.equal(JSON.stringify(w), before);
});
test("cross-category atlas shares exactly one decoded source and rejects unsafe physical groups", async () => {
  let loads = 0;
  const manager = new AssetManager({
      loader: async () => {
        loads++;
        return { width: 1536, height: 1024 };
      },
    }),
    m = {
      schemaVersion: 1,
      revision: "shared",
      assets: {
        "terrain.tree.0": {
          src: "terrain/world.png",
          frame: { width: 256, height: 256 },
          columns: 6,
          rows: 4,
        },
        "world.house": {
          src: "terrain/world.png",
          sourceGroup: "terrain",
          frame: { width: 256, height: 256 },
          columns: 6,
          rows: 4,
        },
      },
    };
  manager.configure(m);
  await manager.preload(Object.keys(m.assets));
  assert.equal(loads, 1);
  assert.equal(manager.stats().decodedBytes, 1536 * 1024 * 4);
  assert.equal(manager.resolve("world.house").group, "buildings");
  for (const sourceGroup of ["../terrain", "https:", "nope"]) {
    const bad = structuredClone(m);
    bad.assets["world.house"].sourceGroup = sourceGroup;
    assert.throws(() => validateManifest(bad));
  }
  const bad = structuredClone(m);
  bad.assets["world.house"].src = "terrain/../secret.png";
  assert.throws(() => validateManifest(bad));
  manager.dispose();
});
test("world atlas and all campaign sprites retain mobile source dimensions and original terrain pack", async () => {
  const m = validateManifest(
    JSON.parse(await readFile("assets/manifest.json", "utf8")),
  );
  const atlas = await readFile("assets/terrain/world-atlas-v05.png");
  assert.equal(atlas.readUInt32BE(16), 1536);
  assert.equal(atlas.readUInt32BE(20), 1024);
  assert.equal(
    new Set(
      Object.values(m.assets)
        .filter((e) => e.src.includes("world-atlas"))
        .map((e) => e.src),
    ).size,
    1,
  );
  for (const f of ["goguryeo", "baekje", "silla", "gaya", "yan", "tribes"]) {
    const png = await readFile("assets/" + m.assets["army." + f].src);
    const entry = m.assets["army." + f];
    assert.equal(entry.frame.width, 96);
    assert.equal(entry.frame.height, 96);
    assert.equal(png.readUInt32BE(16), entry.width);
    assert.equal(png.readUInt32BE(20), entry.height);
    if (["goguryeo", "baekje", "silla", "gaya"].includes(f)) {
      assert.equal(entry.animations.advance.frames.length, 8);
      assert.equal(entry.animations.siege.frames.length, 8);
    }
    assert.ok(await readFile(`assets/units/strategy/${f}.png`));
  }
});
test("bank meanders retain endpoints and remain within the logical river corridor", () => {
  const points = [
      [0, 0],
      [600, 0],
    ],
    curve = riverContour(points, 3);
  assert.deepEqual(curve[0], points[0]);
  assert.deepEqual(curve.at(-1), points[1]);
  assert.ok(curve.length > 10 && curve.some((p) => Math.abs(p[1]) > 1));
  assert.ok(curve.every((p) => Math.abs(p[1]) < 8.01));
});
