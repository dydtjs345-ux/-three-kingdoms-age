import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash } from "node:crypto";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { createWorld, makeUnit } from "../src/world.js";
import { muster } from "../src/forces.js";
import {
  createBattle,
  stepBattle,
  finishBattle,
  applyBattle,
} from "../src/battle.js";
import { serialize, deserialize, save, load, SAVE_KEY } from "../src/save.js";
import { battleView } from "../src/presentation.js";
import { TacticalEngine as Engine } from "../src/tactical/runtime.js";
import { UNITS } from "../src/data.js";
import { TACTICAL_ROLES } from "../src/tactical/adapter.js";

import { initialBattle } from "./helpers/tactical-world.js";
test("normal initial v4 save, actual muster, pending battle resume and one-time result", async () => {
  const initial = createWorld();
  const storage = new Map(),
    memory = {
      getItem: (k) => storage.get(k) || null,
      setItem: (k, v) => storage.set(k, v),
    };
  save(initial, memory);
  assert.equal(serialize(load(memory)), serialize(initial));
  await mkdir("artifacts", { recursive: true });
  await writeFile(
    "artifacts/tactical-initial-v4-save.json",
    storage.get(SAVE_KEY),
  );
  const w = initialBattle(),
    b = w.pendingBattle;
  const protectedBefore = JSON.stringify([
    w.settlements,
    w.characters,
    w.relations,
    w.wars,
    w.treaties,
    w.turn,
  ]);
  const starts = b.units.map((u) => u.start);
  for (let i = 0; i < 80; i++) stepBattle(b);
  assert.equal(
    JSON.stringify([
      w.settlements,
      w.characters,
      w.relations,
      w.wars,
      w.treaties,
      w.turn,
    ]),
    protectedBefore,
  );
  assert.deepEqual(
    b.tactical.formations.map((f) => f.initial),
    starts,
  );
  await writeFile("artifacts/tactical-pending-v4-save.json", serialize(w));
  const restored = deserialize(serialize(w));
  finishBattle(b);
  finishBattle(restored.pendingBattle);
  assert.equal(JSON.stringify(restored.pendingBattle), JSON.stringify(b));
  assert(
    b.units.every((u) => u.start === u.strength + u.dead + u.battleWounded),
  );
  assert(applyBattle(restored, restored.pendingBattle));
  const applied = serialize(restored);
  assert.equal(applyBattle(restored, b), false);
  assert.equal(serialize(restored), applied);
  assert.equal(serialize(deserialize(applied)), applied);
  await writeFile("artifacts/tactical-resolved-v4-save.json", applied);
});
test("all campaign unit types have explicit roles; asymmetric exact headcounts", () => {
  assert.deepEqual(
    Object.keys(TACTICAL_ROLES).sort(),
    Object.keys(UNITS).sort(),
  );
  const e = new Engine({
    auto: false,
    roster: [
      { side: 0, faction: "silla", role: "spear", count: 17 },
      { side: 1, faction: "gaya", role: "heavy", count: 43 },
    ],
  });
  assert.deepEqual(e.summary().alive, [17, 43]);
  assert.deepEqual(e.summary().loss, [0, 0]);
  assert.throws(
    () =>
      new Engine({
        roster: [{ side: 0, faction: "silla", role: "bogus", count: 17 }],
      }),
  );
});
test("withdraw clears contact and observe flags after actual disengagement", () => {
  const e = new Engine({
    count: 200,
    auto: false,
    seed: 8817,
    deployment: { 3: { x: 865, y: 650 }, 10: { x: 1195, y: 650 } },
  });
  e.issue(10, { type: "assault", target: 3 });
  for (let i = 0; i < 270; i++) e.step(1 / 30);
  e.issue(3, { type: "withdraw" });
  e.issue(10, { type: "withdraw" });
  for (let i = 0; i < 750; i++) e.step(1 / 30);
  assert.equal(
    e.actors.filter((u) => u.engaged && !u.dead && !u.dying).length,
    0,
  );
  assert(e.observe().formations.every((f) => !f.engaged));
  assert.notEqual(e.phase, "clash");
});
test("zero terrain and thin impassable barriers stop centers and complete soldier footprints", () => {
  const opts = {
    auto: false,
    roster: [
      { side: 0, faction: "silla", role: "light", count: 8, x: 480, y: 500 },
      { side: 1, faction: "gaya", role: "spear", count: 8, x: 1900, y: 500 },
    ],
  };
  const e = new Engine({
    ...opts,
    terrainAt: (x) => (x >= 520 && x <= 526 ? { passable: false } : 1),
  });
  e.issue(0, { type: "advance", x: 900, y: 500 });
  for (let i = 0; i < 180; i++) e.step(1 / 30);
  assert(e.formations[0].x < 520);
  assert(e.formations[0].units.every((u) => u.x + u.rx < 520));
  const z = new Engine({ ...opts, terrainAt: () => 0 }),
    x = z.formations[0].x;
  z.issue(0, { type: "advance", x: 900, y: 500 });
  z.step(1);
  assert.equal(z.formations[0].x, x);
});
test("automatic handoff clears manual priority only on the selected side", () => {
  const e = new Engine({ auto: false });
  e.issue(0, { type: "defend" });
  e.issue(8, { type: "defend" });
  assert(e.setAutomatic(0).ok);
  assert.equal(e.formations[0].manualOrder, false);
  assert.equal(e.formations[8].manualOrder, true);
  for (let i = 0; i < 40; i++) e.step(1 / 30);
  assert.equal(e.formations[0].order.source, "auto");
  assert.equal(e.formations[8].order.source, "manual");
  assert.equal(e.formations[9].order.source, "initial");
});
test("tactical snapshot restores RNG, charge/waypoint state and input partitions exactly", () => {
  const e = new Engine({ count: 200, seed: 77, auto: true });
  for (let i = 0; i < 450; i++) e.step(1 / 30);
  const saved = JSON.parse(JSON.stringify(e.snapshot())),
    r = Engine.restore(saved);
  for (let i = 0; i < 300; i++) e.step(1 / 30);
  for (let i = 0; i < 600; i++) r.step(1 / 60);
  assert.equal(JSON.stringify(e.snapshot()), JSON.stringify(r.snapshot()));
});
test("read-only tactical views and all original art hashes remain unchanged", async () => {
  const w = initialBattle(),
    before = serialize(w),
    view = battleView(w.pendingBattle);
  view.tactical.formations[0].units[0].x = 0;
  assert.equal(serialize(w), before);
  const manifest = JSON.parse(
    await readFile("docs/tactical/original-assets.json", "utf8"),
  );
  for (const [name, hash] of Object.entries(manifest))
    assert.equal(
      createHash("sha256")
        .update(await readFile(`assets/tactical/sasha/${name}`))
        .digest("hex"),
      hash,
    );
});

test("spectator 30Hz and fast resolution use the same commander decisions and outcome", () => {
  const w = initialBattle(),
    a = w.pendingBattle,
    b = structuredClone(a);
  finishBattle(a);
  while (!b.finished) stepBattle(b, 1 / 30);
  assert.equal(JSON.stringify(a), JSON.stringify(b));
});

test("commander tactics changes actual targets and personality changes reaction latency", async () => {
  const { commandBattle } = await import("../src/tactical/policy.js");
  const make = () =>
    new Engine({
      auto: false,
      roster: [
        {
          side: 0,
          faction: "silla",
          role: "lightcav",
          count: 8,
          x: 600,
          y: 600,
        },
        { side: 1, faction: "gaya", role: "spear", count: 8, x: 1200, y: 600 },
        { side: 1, faction: "gaya", role: "archer", count: 8, x: 1300, y: 600 },
      ],
    });
  const novice = make(),
    expert = make();
  const b = (c) => ({
    tick: 0,
    decisions: [],
    sides: [{ commander: c }, { commander: { tactics: 20, command: 20 } }],
  });
  commandBattle(
    novice,
    b({ tactics: 20, command: 20, personality: "대담" }),
    () => 0,
  );
  commandBattle(
    expert,
    b({ tactics: 90, command: 90, personality: "신중" }),
    () => 0,
  );
  assert.equal(novice.formations[0].order.target, 1);
  assert.equal(expert.formations[0].order.target, 2);
  const bold = make(),
    careful = make();
  commandBattle(
    bold,
    b({ tactics: 60, command: 60, personality: "대담" }),
    () => 0,
  );
  commandBattle(
    careful,
    b({ tactics: 60, command: 60, personality: "신중" }),
    () => 0,
  );
  assert(careful.formations[0].nextDecision > bold.formations[0].nextDecision);
});

test("hex terrain supplied after battle creation reaches tactical movement before tick 1", () => {
  const b = initialBattle().pendingBattle;
  b.terrain = "forest";
  stepBattle(b);
  assert.equal(b.tactical.options.groundSpeed, 0.84);
  assert.equal(b.tactical.terrain, "forest");
});

test("latest main Hwarang sword morale resistance reaches tactical casualties and nearby rout pressure", () => {
  const w = initialBattle();
  w.armies[0].units[0].type = "hwarangSword";
  const b = createBattle(w, [w.armies[0]], [w.armies[1]], "hanseong");
  assert.equal(b.tactical.formations[0].moraleLoss, 0.72);
  const a = Engine.restore(b.tactical),
    ordinary = Engine.restore(b.tactical);
  ordinary.formations[0].moraleLoss = 1;
  for (const e of [a, ordinary]) {
    e.formations[0].recentLoss = 3;
    e.formations[0].pressure = 0.5;
  }
  for (let i = 0; i < 60; i++) {
    globalThis.BattleMorale.update(a, 1 / 30);
    globalThis.BattleMorale.update(ordinary, 1 / 30);
  }
  assert(a.formations[0].morale > ordinary.formations[0].morale);
});

test("all current campaign troop types run through actual tactical combat with conserved IDs and counts", () => {
  const w = initialBattle(),
    types = Object.keys(UNITS);
  for (const a of w.armies)
    a.units = types.map((type) =>
      makeUnit(w, type, a.location, { owner: a.owner, strength: 3 }),
    );
  const b = createBattle(w, [w.armies[0]], [w.armies[1]], "hanseong"),
    ids = b.units.map((u) => u.id);
  finishBattle(b);
  assert.deepEqual(
    b.units.map((u) => u.id),
    ids,
  );
  assert.equal(b.tactical.formations.length, types.length * 2);
  assert(
    b.units.every(
      (u) =>
        u.start === u.strength + u.dead + u.battleWounded &&
        u.strength >= 0 &&
        u.ammo >= 0,
    ),
  );
});
