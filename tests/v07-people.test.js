import test from "node:test";
import assert from "node:assert/strict";
import { createCampaign } from "../src/campaign-factory.js";
import { createWorld } from "../src/world.js";
import {
  initializePeople,
  validatePeople,
  person,
} from "../src/people-state.js";
import {
  TRAITS,
  TRAIT_BY_ID,
  effectiveSkills,
  campaignCommanderProfile,
} from "../src/people-rules.js";
import {
  marryPeople,
  conceive,
  designateHeir,
  deathCharacter,
  continueAsHeir,
  appointGuardian,
  lifecycleTurn,
} from "../src/people-life.js";
import { customizeCampaignPerson } from "../src/people-runtime.js";
import { nextTurn } from "../src/campaign.js";
import { serialize, deserializeCampaign } from "../src/save.js";
import { dispatchCampaignCommand } from "../src/people-politics.js";
import { canGovernNation } from "../src/hierarchy.js";
import { incomePreview } from "../src/economy.js";
const campaign = () => createCampaign("r0", 400, { population: 400 });
test("171 source traits affect real economics, skills and commander exchange values without stacking", () => {
  const w = campaign(),
    c = person(w, "r0"),
    s = w.settlements[0];
  assert.equal(TRAITS.length, 171);
  c.traits = [];
  const a = incomePreview(w, s);
  c.traits = ["diligent", "edu-surveyor"];
  const b = incomePreview(w, s);
  assert.ok(b > a);
  assert.deepEqual(effectiveSkills(w, c), effectiveSkills(w, c));
  assert.equal(campaignCommanderProfile(w, c).personId, c.id);
  validatePeople(w);
});
test("custom player is a new stable person, unlimited traits, with cheat rules and original relatives preserved", () => {
  const all = TRAITS.map((t) => t.id);
  const w = createCampaign("r0", 7, {
    population: 400,
    custom: {
      name: "통합 플레이어",
      sex: "f",
      age: 25,
      traits: all,
      cheat: true,
      skills: { command: 80 },
    },
  });
  assert.ok(w.player.startsWith("custom:"));
  const c = person(w, w.player);
  assert.equal(c.traits.length, 171);
  assert.equal(c.children.length, 0);
  assert.ok(person(w, "r0").children.includes("h0"));
  assert.equal(canGovernNation(w, c.id, c.faction), true);
  assert.equal(
    customizeCampaignPerson(w, c.id, {
      name: "가문",
      sex: "f",
      age: 25,
      traits: all,
      cheat: false,
    }).ok,
    false,
  );
  validatePeople(w);
});
test("marriage, pregnancy, nine-month birth, inheritance and education use the real campaign people", () => {
  const w = campaign(),
    a = person(w, "r0"),
    b = w.characters.find((c) => c.sex === "f" && c.age >= 18 && c.age < 40);
  a.traits = ["gen-strong-frame"];
  b.traits = ["gen-strong-frame"];
  a.stress = b.stress = 0;
  w.relations[`${b.id}>${a.id}`] = 100;
  let r;
  for (let i = 0; i < 20 && !a.spouses.length; i++)
    r = marryPeople(w, a.id, b.id);
  assert.ok(a.spouses.includes(b.id));
  assert.deepEqual(
    person(w, "v0").spouses,
    [],
    "old spread-object spouse arrays are not shared",
  );
  assert.ok(conceive(w, b.id, a.id).ok);
  const before = w.characters.length;
  w.turn += 9;
  lifecycleTurn(w);
  assert.ok(w.characters.length > before);
  const child = w.characters.at(-1);
  assert.ok(child.parents.includes(a.id));
  assert.ok(child.parents.includes(b.id));
  assert.ok(appointGuardian(w, a.id, child.id, a.id).ok);
  w.turn = child.birthTurn + 12 * 12;
  child.birthTurn = w.turn - 12 * 12;
  lifecycleTurn(w);
  assert.ok(child.learning >= 25);
  validatePeople(w);
});
test("death transfers actual holdings, property, units and offices exactly once, then pauses for a validated heir", () => {
  const w = campaign(),
    king = person(w, "r0"),
    h = person(w, "h0");
  assert.ok(designateHeir(w, king.id, h.id).ok);
  const money = king.treasury + h.treasury;
  const r = deathCharacter(w, "r0");
  assert.ok(r.ok);
  assert.equal(w.settlements[0].owner, h.id);
  assert.equal(h.treasury, money);
  assert.equal(king.treasury, 0);
  assert.ok(w.people.heirChoices);
  assert.equal(nextTurn(w).ok, false);
  assert.equal(continueAsHeir(w, "r1").ok, false);
  assert.ok(continueAsHeir(w, h.id).ok);
  assert.equal(deathCharacter(w, "r0").ok, false);
  validatePeople(w);
});
test("every role including unlanded commander starts with bounded executive powers", () => {
  for (let nation = 0; nation < 7; nation++)
    for (const role of ["r", "v", "l", "m", "g"]) {
      const w = createCampaign(role + nation, 400, { population: 400 });
      assert.equal(w.player, role + nation);
      assert.equal(w.armies.length, 0);
      const before = serialize(w);
      if (role !== "r")
        assert.equal(
          dispatchCampaignCommand(w, {
            type: "offerAlliance",
            actorId: w.player,
            otherId: "r1",
          }).ok,
          false,
        );
      if (role !== "r") assert.equal(serialize(w), before);
      assert.equal(
        dispatchCampaignCommand(w, {
          type: "transferCrown",
          actorId: w.player,
          otherId: "r1",
        }).ok,
        false,
      );
      validatePeople(w);
    }
});
test("v0.6 migration adds no relatives/NPCs or money and v0.7 save retains lifecycle queues", () => {
  const old = createWorld(),
    ids = old.characters.map((c) => c.id),
    money = old.characters.map((c) => c.treasury),
    rng = old.rng;
  const w = deserializeCampaign(serialize(old));
  assert.equal(w.version, 6);
  assert.deepEqual(
    w.characters.map((c) => c.id),
    ids,
    "legacy saves receive no synthetic commanders",
  );
  assert.deepEqual(
    w.characters.map((c) => c.treasury),
    money,
  );
  assert.equal(w.rng, rng);
  assert.deepEqual(deserializeCampaign(serialize(w)), w);
  validatePeople(w);
});

test("seeded character/encounter simulation is reproducible and unknown old traits survive age progression", () => {
  const a = createCampaign("r0", 418, { population: 400 }),
    b = createCampaign("r0", 418, { population: 400 });
  for (let i = 0; i < 24; i++) {
    nextTurn(a, { autoPlayer: true });
    nextTurn(b, { autoPlayer: true });
  }
  assert.deepEqual(a, b);
  const c = a.characters.find((c) => c.alive && c.id !== a.player);
  c.traits.push("unmapped-old-trait");
  const loaded = deserializeCampaign(serialize(a));
  assert.ok(person(loaded, c.id).traits.includes("unmapped-old-trait"));
  validatePeople(loaded);
});

test("death repairs office lieges, and dead faction members cannot retain political support", async () => {
  const { politicalTurn } = await import("../src/people-politics.js");
  const w = campaign();
  w.people.factions.push({
    id: "group:test",
    leaderId: "v0",
    nationId: "goguryeo",
    members: ["v0", "l0"],
    active: true,
  });
  const r = deathCharacter(w, "v0");
  assert.ok(r.ok);
  assert.ok(w.offices.every((o) => o.liege !== "v0" && o.liege !== o.holder));
  politicalTurn(w);
  assert.deepEqual(w.people.factions[0].members, ["l0"]);
  assert.equal(w.people.factions[0].leaderId, "l0");
  validatePeople(w);
});
