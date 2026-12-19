import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { createWorld, allUnits } from "../src/world.js";
import {
  deserialize,
  serialize,
  save,
  load,
  storageSerialize,
  SAVE_KEY,
} from "../src/save.js";
import {
  validateHierarchy,
  transferCrown,
  canGovernNation,
  appointAdministrator,
} from "../src/hierarchy.js";
import { diplomacy, succession } from "../src/characters.js";
import {
  estateSnapshot,
  villageSnapshot,
  integrationSnapshot,
  encounterContext,
  tacticalContext,
} from "../src/integration.js";
import { landContains, project } from "../src/geography.js";
import { canManage } from "../src/settlements.js";
import { economyTurn, build } from "../src/economy.js";
import { muster } from "../src/forces.js";
import { nextTurn } from "../src/campaign.js";
import { tile } from "../src/hex.js";

test("expanded atlas is deterministic, stable, referenced, independently governed, and geographically includes western Japan", () => {
  const w = createWorld(),
    b = createWorld();
  validateHierarchy(w);
  assert.equal(w.regions.length, 50);
  assert.equal(w.settlements.length, 200);
  assert.equal(w.villages.length, 1000);
  assert.deepEqual(w, b);
  assert.equal(new Set(w.regions.map((p) => p.governor)).size, 50);
  assert.equal(new Set(w.settlements.map((s) => s.castellanId)).size, 200);
  for (const geo of [
    [130.7, 32.8],
    [135.8, 34.48],
    [126.6, 33.4],
    [121, 44.5],
    [129, 46],
  ])
    assert.ok(landContains(...project(geo)), geo.join(","));
  for (const s of w.settlements) {
    assert.equal(s.villageIds.length, 5);
    assert.ok(
      w.regions.find((p) => p.id === s.regionId).estateIds.includes(s.id),
    );
  }
  for (const v of w.villages) {
    assert.equal(v.history.kind, "fictional");
    assert.equal(tile(w, v.tileId).estateId, v.estateId);
  }
  for (const role of ["r", "v", "l", "m"])
    for (let f = 0; f < 7; f++)
      assert.ok(
        w.settlements.some((s) => canManage(w, role + f, s)),
        role + f,
      );
});
test("national political commands reject lords, forged titles and foreign crown transfers atomically", () => {
  const w = createWorld();
  w.relations["r1>l0"] = 100;
  w.relations["r1>v0"] = 100;
  for (const actor of ["l0", "v0", "m0"])
    for (const action of ["alliance", "war", "truce"]) {
      const before = serialize(w);
      assert.equal(diplomacy(w, actor, "r1", action).ok, false);
      assert.equal(serialize(w), before);
    }
  w.titles.push({ id: "fake-royalty", rank: "king", holder: "l0" });
  assert.equal(canGovernNation(w, "l0", "goguryeo"), false);
  for (const [actor, target] of [
    ["l0", "r1"],
    ["r0", "r1"],
    ["r0", "r0"],
  ]) {
    const before = serialize(w);
    assert.equal(transferCrown(w, actor, "goguryeo", target).ok, false);
    assert.equal(serialize(w), before);
  }
  w.wars["baekje:goguryeo"] = true;
  assert.ok(diplomacy(w, "l0", "r1", "gift").ok);
  assert.equal(w.wars["baekje:goguryeo"], true);
  const holdings = w.settlements.map((s) => s.owner),
    titles = serialize(w.titles);
  assert.ok(transferCrown(w, "r0", "goguryeo", "h0").ok);
  assert.equal(canGovernNation(w, "r0", "goguryeo"), false);
  assert.equal(canGovernNation(w, "h0", "goguryeo"), true);
  assert.deepEqual(
    w.settlements.map((s) => s.owner),
    holdings,
  );
  assert.equal(serialize(w.titles), titles);
});
test("governors appoint only inside their province, without transferring land, title or money", () => {
  const w = createWorld(),
    s = w.settlements.find((s) => s.regionId === "region:goguryeo:0"),
    other = w.settlements.find((s) => s.regionId === "region:goguryeo:1");
  const before = serialize(w);
  assert.equal(appointAdministrator(w, "v0", other.id, "l0").ok, false);
  assert.equal(serialize(w), before);
  const owner = s.owner,
    title = serialize(w.titles),
    money = w.characters.map((c) => c.treasury);
  assert.ok(appointAdministrator(w, "v0", s.id, "l0").ok);
  assert.ok(canManage(w, "l0", s));
  assert.equal(s.owner, owner);
  assert.equal(serialize(w.titles), title);
  assert.deepEqual(
    w.characters.map((c) => c.treasury),
    money,
  );
});
test("population/resource economics and village shares never create duplicate stock or manpower", () => {
  const w = createWorld(),
    s = w.settlements[0];
  w.settings.demography = false;
  const total = s.population,
    grain = s.stock.grain,
    man = s.manpower;
  const snapshots = s.villageIds.map((id) => villageSnapshot(w, id));
  assert.ok(snapshots.reduce((n, v) => n + v.population, 0) < total);
  assert.ok(snapshots.reduce((n, v) => n + v.stock.grain, 0) < grain);
  assert.ok(snapshots.reduce((n, v) => n + v.manpower, 0) < man);
  const a = createWorld(),
    b = createWorld();
  b.settlements[0].population *= 2;
  economyTurn(a);
  economyTurn(b);
  assert.ok(
    b.settlements[0].production.grain > a.settlements[0].production.grain,
  );
  assert.ok(b.settlements[0].economy.tax > a.settlements[0].economy.tax);
  const coast = w.settlements.find(
    (s) =>
      s.slots.some((b) => !b) &&
      s.tileIds.some((id) => tile(w, id).waterAccess && tile(w, id).buildable),
  );
  assert.ok(
    build(
      w,
      coast.owner,
      coast.id,
      coast.slots.findIndex((b) => !b),
      "port",
    ).ok,
  );
  for (let i = 0; i < 12; i++) assert.ok(nextTurn(w).ok);
  assert.equal(w.armies.length, 0);
});
test("versioned integration snapshots detach state and reject invalid encounter/battle references", () => {
  const w = createWorld();
  w.characters[0].traits = ["brave"];
  const data = integrationSnapshot(w);
  assert.equal(data.interfaceVersion, 1);
  data.characters[0].traits.push("fake");
  assert.deepEqual(w.characters[0].traits, ["brave"]);
  const s = w.settlements[0];
  assert.equal(
    encounterContext(w, {
      characterId: "r0",
      estateId: s.id,
      villageId: s.villageIds[0],
    }).estate.id,
    s.id,
  );
  assert.throws(() =>
    encounterContext(w, { characterId: "missing", estateId: s.id }),
  );
  assert.throws(() => tacticalContext(w, ["missing"]));
  const m = muster(w, "r0", { source: s.id, standing: { light: 25 } });
  assert.ok(m.ok);
  assert.equal(tacticalContext(w, [m.armyId]).armies.length, 1);
  assert.deepEqual(estateSnapshot(w, s.id).villageIds, s.villageIds);
});
test("real main v4 save migrates without changing geography, money, ownership, queues, RNG or troops", async () => {
  const raw = gunzipSync(
    await readFile(new URL("./fixtures/v04-world.json.gz", import.meta.url)),
  ).toString();
  const old = JSON.parse(raw),
    w = deserialize(raw);
  assert.equal(w.worldEdition, "legacy-preserved");
  assert.equal(w.version, 5);
  assert.equal(w.settlements.length, 132);
  assert.equal(w.villages.length, 0);
  assert.deepEqual(w.tiles, old.tiles);
  assert.equal(w.rng, old.rng);
  assert.deepEqual(
    w.characters.map((c) => [c.id, c.treasury]),
    old.characters.map((c) => [c.id, c.treasury]),
  );
  assert.deepEqual(
    w.settlements.map((s) => [
      s.id,
      s.x,
      s.y,
      s.owner,
      s.administrator,
      s.stock,
      s.queue,
      s.recruitQueue,
      s.forces,
    ]),
    old.settlements.map((s) => [
      s.id,
      s.x,
      s.y,
      s.owner,
      s.administrator,
      s.stock,
      s.queue,
      s.recruitQueue,
      s.forces,
    ]),
  );
  assert.deepEqual(allUnits(w), allUnits(old));
  assert.deepEqual(deserialize(serialize(w)), w);
  validateHierarchy(w);
});
test("compact browser storage roundtrip fits quota and rejects broken village links", () => {
  const w = createWorld(),
    raw = storageSerialize(w);
  assert.ok(raw.length * 2 < 4 * 1024 * 1024);
  assert.deepEqual(deserialize(raw), w);
  const storage = {
    values: new Map(),
    getItem(k) {
      return this.values.get(k) || null;
    },
    setItem(k, v) {
      this.values.set(k, v);
    },
  };
  save(w, storage);
  assert.deepEqual(load(storage), w);
  assert.ok(storage.getItem(SAVE_KEY));
  const bad = structuredClone(w);
  bad.villages[0].estateId = "missing";
  assert.throws(() => deserialize(serialize(bad)));
});
test("succession ignores foreign heirs and updates the actual sovereign office", () => {
  const w = createWorld();
  const c = w.characters.find((c) => c.id === "r0");
  c.children = ["r1"];
  c.age = 80;
  w.month = 1;
  // A deterministic RNG value that triggers the first mortality roll.
  w.rng = 7;
  for (let i = 0; i < 400 && c.alive; i++) succession(w);
  assert.equal(c.alive, false);
  assert.notEqual(
    w.offices.find((o) => o.type === "king" && o.nationId === "goguryeo")
      .holder,
    "r1",
  );
});

test("estate budget transfers conserve money and fail atomically outside management authority", async () => {
  const { transferEstateFunds } = await import("../src/economy.js");
  const w = createWorld(),
    s = w.settlements[0],
    c = w.characters.find((c) => c.id === s.owner);
  const total = c.treasury + s.treasury;
  assert.ok(transferEstateFunds(w, c.id, s.id, 100).ok);
  assert.equal(c.treasury + s.treasury, total);
  assert.ok(transferEstateFunds(w, c.id, s.id, -100).ok);
  assert.equal(c.treasury + s.treasury, total);
  for (const [actor, amount] of [
    ["r1", 100],
    [c.id, -1e9],
    [c.id, 0],
    [c.id, 0.5],
  ]) {
    const before = serialize(w);
    assert.equal(transferEstateFunds(w, actor, s.id, amount).ok, false);
    assert.equal(serialize(w), before);
  }
});
