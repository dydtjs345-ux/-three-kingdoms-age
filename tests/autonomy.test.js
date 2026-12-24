import test from "node:test";
import assert from "node:assert/strict";
import { createCampaign } from "../src/campaign-factory.js";
import {
  initializeAutonomy,
  autonomyTurn,
  autonomyOptions,
  executeAutonomyAction,
  autonomyView,
} from "../src/autonomy.js";
import { peopleTurn } from "../src/people-runtime.js";
import { serialize, deserializeCampaign } from "../src/save.js";
const make = () =>
  createCampaign("l0", 400, { population: 3000, governance: true });
test("shadow proposals never change real people, money, RNG, map, troops or time", () => {
  const w = make();
  initializeAutonomy(w);
  w.turn = 1;
  const before = structuredClone(w);
  autonomyTurn(w);
  const meta = w.autonomy;
  w.autonomy = before.autonomy;
  assert.deepEqual(w, before);
  w.autonomy = meta;
  assert(meta.stats.shadow > 200);
  assert(meta.decisions.every((d) => d.shadow));
  const once = JSON.stringify(meta);
  autonomyTurn(w);
  assert.equal(JSON.stringify(meta), once);
});
test("active AI uses the real command router and receipts survive schema6 round trips", () => {
  const w = make();
  initializeAutonomy(w, { mode: "active" });
  let a = w.autonomy,
    p = w.characters.find((p) => p.id === "l0"),
    b = w.characters.find(
      (q) => q.alive && q.age >= 18 && q.id !== p.id && q.faction === p.faction,
    );
  p.treasury = 100;
  const c = {
    id: "social:1",
    actorId: p.id,
    targetId: b.id,
    type: "social",
    expectedRevision: 0,
    sequence: 1,
  };
  assert(executeAutonomyAction(w, c).ok);
  assert.equal(p.treasury, 98);
  const restored = deserializeCampaign(serialize(w));
  assert(executeAutonomyAction(restored, c).repeated);
  assert.equal(restored.characters.find((q) => q.id === p.id).treasury, 98);
  assert(!executeAutonomyAction(restored, { ...c, targetId: "r1" }).ok);
  assert(!executeAutonomyAction(w, { ...c, id: "stale", sequence: 2 }).ok);
  assert(
    !executeAutonomyAction(w, {
      ...c,
      id: "cooldown",
      expectedRevision: a.revision,
      sequence: 2,
    }).ok,
  );
});
test("AI traits, persistent goals, knowledge and political authority are real", () => {
  const w = make();
  initializeAutonomy(w, { mode: "active" });
  const p = w.characters.find((p) => p.id === "r0");
  p.traits = ["greedy"];
  p.treasury = 100;
  const opts = autonomyOptions(w, p.id);
  assert(
    opts.find((o) => o.type === "government:tax" && o.payload.rate === 30),
  );
  const s = (w.people.secrets[0] = {
    id: "hidden",
    active: true,
    kind: "affair",
    actorId: "r1",
    otherId: "l1",
    knownBy: ["r1"],
    revealed: false,
  });
  assert(!autonomyOptions(w, p.id).some((o) => o.secretId === s.id));
  const id = "l0",
    revision = w.autonomy.revision,
    before = JSON.stringify(w);
  assert(
    !executeAutonomyAction(w, {
      id: "unauthorized",
      actorId: id,
      type: "government:tax",
      payload: { type: "tax", estateId: "gungnae", rate: 30 },
      expectedRevision: revision,
      sequence: 1,
    }).ok,
  );
  assert.equal(JSON.stringify(w), before);
  assert(
    !executeAutonomyAction(w, {
      id: "war",
      actorId: id,
      type: "declare-war",
      expectedRevision: revision,
      sequence: 1,
    }).ok,
  );
  const view = autonomyView(w, id);
  assert(!JSON.stringify(view).includes("hidden"));
  assert.equal(view.decisions.length, 0);
});
test("active scheduling replaces old NPC choices; lifecycle and events tick once", () => {
  const w = make();
  initializeAutonomy(w, { mode: "active" });
  w.turn = 1;
  peopleTurn(w, { autoPlayer: true });
  assert.equal(w.people.stats.npcDecisions, w.autonomy.stats.decisions);
  assert(w.autonomy.stats.decisions > 200);
  assert.equal(w.people.turn, 1);
  assert.equal(w.armies.length, 0);
  const r = deserializeCampaign(serialize(w));
  assert.deepEqual(r.autonomy, w.autonomy);
});
