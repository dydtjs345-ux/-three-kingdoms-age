import test from "node:test";
import assert from "node:assert/strict";
import { createCampaign } from "../src/campaign-factory.js";
import {
  MANUSCRIPTS,
  MANUSCRIPT_STATS,
  manuscriptById,
} from "../src/manuscripts.js";
import {
  openEncounter,
  visibleEncounter,
  resolveEncounter,
  encounterTurn,
  visibleJournal,
  encounterEligible,
} from "../src/campaign-encounters.js";
import { nextTurn } from "../src/campaign.js";
import { serialize, deserializeCampaign } from "../src/save.js";
import { dispatchCampaignCommand } from "../src/people-politics.js";
import { person, validatePeople } from "../src/people-state.js";
import { campaignCommanderProfile } from "../src/people-rules.js";
import { createBattle, finishBattle } from "../src/battle.js";
import { muster } from "../src/forces.js";
const world = () => createCampaign("r0", 400, { population: 400 });
test("all 1000 manuscripts preserve source IDs, 200 history and 800 fiction, and choice/chain references", () => {
  assert.equal(MANUSCRIPTS.length, 1000);
  assert.equal(MANUSCRIPT_STATS.history, 200);
  assert.equal(MANUSCRIPT_STATS.fiction, 800);
  assert.equal(new Set(MANUSCRIPTS.map((e) => e.id)).size, 1000);
  for (const e of MANUSCRIPTS)
    for (const ch of e.choices) {
      const next = ch.next || ch.then?.id;
      if (next) assert.ok(manuscriptById.has(next), e.id);
    }
});
test("player event pauses actual monthly progression, applies once, survives save, and queues authored follow-ups", () => {
  const w = world();
  const e = MANUSCRIPTS.find((e) => e.id === "core-general-glory");
  person(w, "r0").influence = 40;
  assert.ok(openEncounter(w, e.id, "r0", "v0").ok);
  const pending = visibleEncounter(w);
  assert.ok(pending);
  const before = w.turn;
  assert.equal(nextTurn(w).ok, false);
  assert.equal(w.turn, before);
  const r = deserializeCampaign(serialize(w));
  assert.deepEqual(visibleEncounter(r), pending);
  const choice = pending.choices.find((c) => c.followUp && c.available);
  assert.ok(choice);
  const result = resolveEncounter(w, pending.id, choice.id);
  assert.ok(result.ok);
  assert.ok(w.encounters.queue.length);
  const saved = serialize(w);
  assert.equal(resolveEncounter(w, pending.id, choice.id).ok, false);
  assert.equal(serialize(w), saved);
  for (let i = 0; i < 4; i++) nextTurn(w, { autoPlayer: true });
  assert.ok(w.encounters.stats.resolved >= 1);
});
test("original economic effects affect real personal/estate accounts and history does not fire from year alone", () => {
  const w = world();
  assert.equal(encounterEligible(w, "silla-plea", "r0", "r2"), false);
  w.encounters.facts.sillaUnderPressure = true;
  assert.ok(openEncounter(w, "silla-plea", "r0", "r2").ok);
  const event = visibleEncounter(w),
    before = w.settlements[0].stock.grain;
  const result = resolveEncounter(w, event.id, "supply");
  assert.ok(result.ok);
  assert.ok(w.settlements[0].stock.grain < before);
  assert.equal(w.armies.length, 0);
  assert.equal(w.encounters.seen["silla-plea"], true);
  assert.equal(openEncounter(w, "silla-plea", "r0", "r2").ok, false);
});
test("NPC decisions are independent and private journal rows do not leak to other viewers", () => {
  const w = world();
  for (let i = 0; i < 6; i++) nextTurn(w, { autoPlayer: true });
  assert.ok(w.people.stats.npcDecisions > 0);
  assert.ok(w.people.stats.npcEvents > 0);
  const secret = {
    id: "private-test",
    actorId: "v0",
    otherId: "r0",
    scope: "private",
    knownBy: ["v0"],
    text: "비밀",
    eventId: "x",
  };
  w.encounters.journal.push(secret);
  assert.equal(
    visibleJournal(w, "r0").some((r) => r.id === secret.id),
    false,
  );
  assert.equal(
    visibleJournal(w, "v0").some((r) => r.id === secret.id),
    true,
  );
  validatePeople(w);
});
test("political commands cannot bypass territory, national alliance, crown, proof or manuscript permissions", () => {
  const w = world();
  for (const actor of ["l0", "v0", "m0", "g0"])
    for (const type of ["offerAlliance", "transferCrown"]) {
      const before = serialize(w);
      assert.equal(
        dispatchCampaignCommand(w, { type, actorId: actor, otherId: "r1" }).ok,
        false,
      );
      assert.equal(serialize(w), before);
    }
  assert.equal(
    dispatchCampaignCommand(w, {
      type: "localRuling",
      actorId: "r0",
      rootId: "made-up",
      choiceId: "x",
      ruling: "publish",
    }).ok,
    false,
  );
  assert.equal(
    dispatchCampaignCommand(w, {
      type: "reveal",
      actorId: "r0",
      otherId: "v0",
      secretId: "missing",
    }).ok,
    false,
  );
  const title = w.titles.find((t) => t.holder === "r0");
  assert.ok(
    dispatchCampaignCommand(w, {
      type: "grantTitle",
      actorId: "r0",
      otherId: "v0",
      titleId: title.id,
    }).ok,
  );
  assert.equal(
    w.settlements.find((s) => s.id === title.settlement).owner,
    "r0",
  );
});
test("same troops receive distinct live tactical choices from commander traits, without a preset winner", () => {
  function battle(traits) {
    const w = world();
    person(w, "r0").traits = traits;
    for (const c of w.characters) c.treasury = 1e6;
    const a = muster(w, "r0", { source: "gungnae", standing: { light: 100 } }),
      d = muster(w, "r1", { source: "hanseong", standing: { light: 100 } });
    assert.ok(a.ok && d.ok);
    const b = createBattle(
      w,
      [w.armies.find((x) => x.id === a.armyId)],
      [w.armies.find((x) => x.id === d.armyId)],
      "gungnae",
    );
    assert.equal(b.winner, null);
    assert.equal(b.finished, false);
    finishBattle(b);
    return b;
  }
  const a = battle(["brave", "combat-impetuous", "combat-sword-focus"]),
    b = battle(["cautious", "combat-hold-ground", "combat-shield-drill"]);
  assert.notEqual(
    a.sides[0].commanderProfile.preferredPosture,
    b.sides[0].commanderProfile.preferredPosture,
  );
  assert.notDeepEqual(a.decisions, b.decisions);
  assert.ok(a.finished && b.finished);
});

test("a political scene that starts a plot stays private even when the manuscript theme is public politics", () => {
  const w = world();
  person(w, "r0").influence = 60;
  assert.ok(
    openEncounter(w, "core-glory-review", "r0", "v0", { scheduled: true }).ok,
  );
  const p = visibleEncounter(w);
  assert.ok(resolveEncounter(w, p.id, "plot").ok);
  const row = w.encounters.journal.at(-1);
  assert.equal(row.scope, "private");
  assert.equal(
    visibleJournal(w, "v0").some((r) => r.id === row.id),
    false,
  );
});
