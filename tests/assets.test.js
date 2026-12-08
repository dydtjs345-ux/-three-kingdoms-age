import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import {
  validateManifest,
  animationFrame,
  LIMITS,
} from "../src/graphics/asset-schema.js";
import { AssetManager } from "../src/graphics/asset-manager.js";
import { mapView, battleView } from "../src/presentation.js";
import { createWorld } from "./helpers/legacy-world.js";
import { createBattle, stepBattle } from "../src/battle.js";
const entry = (src = "units/demo.png") => ({
  src,
  frame: { width: 40, height: 40 },
  columns: 2,
  rows: 2,
  animations: {
    idle: { frames: [0], fps: 1 },
    advance: { frames: [0, 1, 3], fps: 8 },
    rout: { frames: [3, 2], fps: 4, loop: false },
  },
});
const manifest = (
  assets = { "unit.shared.light": entry() },
  revision = "test-1",
) => ({ schemaVersion: 1, revision, assets });
const manager = (options = {}) =>
  new AssetManager({
    baseURL: "https://test.local/repository/assets/",
    loader: async () => ({ width: 80, height: 80 }),
    ...options,
  });
test("manifest accepts PNG sheets and catalog defaults without mutating input", () => {
  const m = manifest(),
    original = structuredClone(m),
    v = validateManifest(m);
  assert.deepEqual(m, original);
  assert.deepEqual(v.assets["unit.shared.light"].anchor, [0.5, 0.9]);
  assert.equal(v.assets["unit.shared.light"].width, 80);
});
test("manifest rejects unknown IDs, traversal, remote URLs, unsafe sheet/frame/fps/anchors", () => {
  for (const change of [
    (e) => (e.src = "../demo.png"),
    (e) => (e.src = "units/../demo.png"),
    (e) => (e.src = "https://test.local/a.png"),
    (e) => (e.src = "units/demo.svg"),
    (e) => (e.columns = 100),
    (e) => (e.frame.width = 4096),
    (e) => (e.rows = 257),
    (e) => (e.animations.advance.fps = 60),
    (e) => (e.anchor = [2, 1]),
    (e) => (e.animations.advance.frames = [4]),
  ]) {
    const m = manifest();
    change(m.assets["unit.shared.light"]);
    assert.throws(() => validateManifest(m));
  }
  assert.throws(() => validateManifest(manifest({ unknown: entry() })));
  assert.throws(() => validateManifest({ ...manifest(), schemaVersion: 2 }));
});
test("animation uses fixed time, row-major frame selection, loop and non-loop end", () => {
  const e = validateManifest(manifest()).assets["unit.shared.light"];
  assert.deepEqual(animationFrame(e, "advance", 0.25), {
    x: 40,
    y: 40,
    width: 40,
    height: 40,
    index: 3,
  });
  assert.equal(animationFrame(e, "advance", 0.375).index, 0);
  assert.equal(animationFrame(e, "rout", 99).index, 2);
  assert.equal(animationFrame(e, "unknown", 10).index, 0);
});
test("shared aliases and atlas URLs decode only once under the GitHub project subpath", async () => {
  let calls = 0,
    url;
  const a = manager({
    loader: async (u) => {
      calls++;
      url = u;
      return { width: 80, height: 80 };
    },
  });
  a.configure(
    manifest({ "unit.shared.light": entry(), "unit.goguryeo.spear": entry() }),
  );
  assert.deepEqual(
    await a.preload([
      "unit.goguryeo.light",
      "unit.baekje.light",
      "unit.goguryeo.spear",
    ]),
    [true, true, true],
  );
  assert.equal(calls, 1);
  assert.equal(
    url,
    "https://test.local/repository/assets/units/demo.png?rev=test-1",
  );
  assert.equal(a.stats().decodedBytes, 80 * 80 * 4);
});
test("draw crops registered frame and preserves foot anchor without touching rules", async () => {
  const a = manager();
  a.configure(manifest());
  await a.request("unit.silla.light");
  const calls = [];
  a.draw(
    { drawImage: (...args) => calls.push(args) },
    "unit.silla.light",
    0,
    0,
    40,
    40,
    { state: "advance", time: 0.25 },
  );
  assert.deepEqual(calls[0].slice(1), [40, 40, 40, 40, 0, 0, 40, 40]);
});
test("missing/unregistered/invalid image keeps procedural fallback and errors do not retry per frame", async () => {
  let calls = 0,
    draws = 0;
  const a = manager({
    loader: async () => {
      calls++;
      throw Error("missing");
    },
  });
  a.configure(manifest());
  await a.request("unit.shared.light");
  for (let i = 0; i < 20; i++)
    a.draw({ drawImage: () => draws++ }, "unit.goguryeo.light", 0, 0, 40, 40, {
      fallback: () => ({}),
    });
  assert.equal(draws, 20);
  assert.equal(calls, 1);
  assert.equal(await a.request("unit.wa.archer"), false);
  assert.equal(Object.keys(a.stats().failures).length, 1);
});
test("decoded dimension, crop bounds and source budget are enforced", async () => {
  for (const [width, height, budget] of [
    [4096, 4096, LIMITS.decodedBytes],
    [30, 30, LIMITS.decodedBytes],
    [80, 80, 100],
  ]) {
    const a = manager({
      budgetBytes: budget,
      loader: async () => ({ width, height }),
    });
    a.configure(manifest());
    assert.equal(await a.request("unit.shared.light"), false);
    assert.equal(a.stats().decodedBytes, 0);
  }
});
test("LRU releases old image without exceeding decoded byte budget", async () => {
  let closed = 0;
  const a = manager({
    budgetBytes: 25600,
    loader: async () => ({ width: 80, height: 80, close: () => closed++ }),
  });
  a.configure(
    manifest({
      "unit.shared.light": entry(),
      "unit.shared.spear": entry("units/other.png"),
    }),
  );
  await a.request("unit.shared.light");
  await a.request("unit.shared.spear");
  assert.equal(a.ready("unit.shared.light"), false);
  assert.equal(a.ready("unit.shared.spear"), true);
  assert.equal(closed, 1);
  assert.equal(
    await a.request("unit.shared.light"),
    false,
    "eviction cooldown prevents a per-frame decode loop",
  );
  assert.equal(a.stats().coolingSources, 1);
  assert.ok(a.stats().peakDecodedBytes <= 25600);
  a.dispose();
  assert.equal(closed, 2);
});
test("at most two sources load concurrently; stale generations cannot install old images", async () => {
  let active = 0,
    peak = 0;
  const pending = [];
  const a = manager({
    loader: () =>
      new Promise((resolve) => {
        active++;
        peak = Math.max(peak, active);
        pending.push(() => {
          active--;
          resolve({ width: 80, height: 80 });
        });
      }),
  });
  a.configure(
    manifest({
      "unit.shared.light": entry(),
      "unit.shared.spear": entry("units/2.png"),
      "unit.shared.archer": entry("units/3.png"),
    }),
  );
  const loading = a.preload([
    "unit.shared.light",
    "unit.shared.spear",
    "unit.shared.archer",
  ]);
  await new Promise((r) => setImmediate(r));
  assert.equal(peak, 2);
  a.configure(manifest({}, "new"));
  for (const done of pending) done();
  assert.deepEqual(await loading, [false, false, false]);
  assert.equal(a.stats().decodedBytes, 0);
  assert.equal(a.stats().queued, 0);
  assert.equal(a.inflight.size, 0);
});
test("invalid reconfiguration is atomic and revision changes invalidate sources", async () => {
  const a = manager();
  a.configure(manifest());
  await a.request("unit.shared.light");
  assert.throws(() => a.configure({}));
  assert.equal(a.ready("unit.shared.light"), true);
  a.configure(manifest(undefined, "new"));
  assert.equal(a.ready("unit.shared.light"), false);
  assert.match(a.url(a.resolve("unit.shared.light")), /rev=new$/);
});
test("presentation copies leave campaign RNG/save data unchanged and isolate mutable collections", () => {
  const w = createWorld(),
    before = JSON.stringify(w),
    v = mapView(w, w.armies[0].id);
  v.settlements[0].natural.push("fake");
  v.armies[0].strength = 0;
  assert.equal(JSON.stringify(w), before);
  assert.ok(v.reachable.size > 0);
});
test("battle snapshots refresh only at simulation steps and never mutate battle", () => {
  const w = createWorld(),
    b = createBattle(
      w,
      [w.armies[0]],
      [w.armies.find((a) => a.owner === "r4")],
      "xuantu",
    ),
    before = JSON.stringify(b);
  const v = battleView(b);
  assert.equal(battleView(b), v);
  v.units[0].strength = 0;
  assert.equal(JSON.stringify(b), before);
  stepBattle(b);
  assert.notEqual(battleView(b), v);
});
test("rendering modules cannot import campaign commands or rule modules", async () => {
  for (const file of [
    "render.js",
    "strategy-map.js",
    "atlas.js",
    ...(await readdir("src/graphics"))
      .filter((n) => n.endsWith(".js"))
      .map((n) => "graphics/" + n),
  ]) {
    const source = await readFile("src/" + file, "utf8");
    assert.doesNotMatch(
      source,
      /from\s+['"][^'"]*\/(world|orders|battle|campaign|economy|recruitment|characters|save|data)\.js/,
    );
  }
});
test("shipped production and example manifests are valid and use only packaged PNGs", async () => {
  for (const name of ["manifest.json", "manifest.example.json"]) {
    const m = validateManifest(
      JSON.parse(await readFile("assets/" + name, "utf8")),
    );
    for (const d of Object.values(m.assets))
      assert.ok((await readFile("assets/" + d.src)).length > 24);
  }
});
