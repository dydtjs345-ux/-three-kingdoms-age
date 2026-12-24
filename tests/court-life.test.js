import test from "node:test";
import assert from "node:assert/strict";
import { createCampaign } from "../src/campaign-factory.js";
import {
  campaignStartOptions,
  startAtCampaignSeat,
} from "../src/campaign-start.js";
import {
  courtLifeCommand,
  courtLifeMonth,
  courtLifeView,
  validateCourtLife,
} from "../src/court-life.js";
import { person, validatePeople } from "../src/people-state.js";
import { validateHierarchy } from "../src/hierarchy.js";
import { portraitFor } from "../src/portraits.js";
import { serialize, deserializeCampaign } from "../src/save.js";
import { effectiveSkills } from "../src/people-rules.js";
import { deathCharacter } from "../src/people-life.js";
const make = () =>
  createCampaign("l0", 400, {
    population: 3000,
    governance: true,
    courtLife: true,
  });
function send(w, type, extra = {}) {
  const c = w.courtLife,
    p = person(w, w.player),
    estateId = w.settlements.find(
      (s) => s.administrator === p.id || s.owner === p.id,
    )?.id;
  return courtLifeCommand(w, {
    actorId: p.id,
    estateId,
    type,
    role: "general",
    ...extra,
    id: `test:${p.id}:${(c.sequences[p.id] || 0) + 1}`,
    sequence: (c.sequences[p.id] || 0) + 1,
    expectedRevision: c.revision,
  });
}
test("all 200 actual castle seats and seven nations, custom transfer is only the selected office", () => {
  const w = createCampaign("r0", 400, { population: 3000 }),
    rows = campaignStartOptions(w),
    castles = rows.filter((s) => s.kind === "castellan");
  assert.equal(castles.length, 200);
  assert.equal(new Set(castles.map((r) => r.nationId)).size, 7);
  const row = castles.find((r) => r.estateId === "gungnae"),
    old = person(w, row.holderId),
    before = structuredClone(old),
    resources = JSON.stringify(
      w.settlements.map((s) => ({
        id: s.id,
        owner: s.owner,
        stock: s.stock,
        treasury: s.treasury,
        forces: s.forces,
      })),
    );
  const result = startAtCampaignSeat(w, row, {
    custom: {
      name: "새 성주",
      sex: "f",
      age: 25,
      skills: { command: 40 },
      traits: [],
    },
  });
  assert(result.ok);
  const p = person(w, w.player);
  assert.deepEqual(old, before);
  assert.equal(p.treasury, 100);
  assert.deepEqual(p.parents, []);
  assert.deepEqual(p.spouses, []);
  assert.deepEqual(p.children, []);
  assert.equal(p.historicalId, null);
  assert.equal(
    JSON.stringify(
      w.settlements.map((s) => ({
        id: s.id,
        owner: s.owner,
        stock: s.stock,
        treasury: s.treasury,
        forces: s.forces,
      })),
    ),
    resources,
  );
  assert.equal(
    w.settlements.find((s) => s.id === row.estateId).administrator,
    p.id,
  );
  validatePeople(w);
  validateHierarchy(w);
  assert(!startAtCampaignSeat(w, row).ok);
});
test("invitations, actual fee and private monthly wage do not duplicate people or public resources", () => {
  const w = make(),
    p = person(w, w.player),
    count = w.characters.length,
    e = w.settlements.find((s) => s.administrator === p.id || s.owner === p.id),
    funds = e.treasury,
    stock = structuredClone(e.stock);
  p.treasury = 1000;
  const view = courtLifeView(w, e.id);
  let guest;
  for (const candidate of view.candidates) {
    const r = send(w, "invite", { personId: candidate.id });
    if (r.accepted) {
      guest = person(w, candidate.id);
      break;
    }
  }
  assert(guest);
  w.turn = 2;
  courtLifeMonth(w);
  const row = w.courtLife.rows[guest.id];
  assert.equal(row.status, "guest");
  const before = p.treasury + guest.treasury,
    fee = 50;
  let r = send(w, "recruit", { personId: guest.id, fee, wage: 20 });
  if (!r.accepted) {
    w.turn++;
    courtLifeMonth(w);
    r = send(w, "recruit", { personId: guest.id, fee, wage: 20 });
  }
  assert(r.accepted);
  assert.equal(p.treasury + guest.treasury, before);
  assert.equal(guest.liege, p.id);
  assert.equal(guest.homeEstateId, e.id);
  const wallet = guest.treasury;
  w.turn++;
  courtLifeMonth(w);
  assert.equal(guest.treasury, wallet + 20);
  assert.equal(w.courtLife.rows[guest.id].lastPay.paid, 20);
  assert.equal(w.characters.length, count);
  assert.equal(e.treasury, funds);
  assert.deepEqual(e.stock, stock);
  assert.deepEqual(validateCourtLife(w), []);
  validatePeople(w);
  const parent = w.characters.find(
    (q) =>
      q.id.startsWith("npc:") &&
      q.id !== guest.id &&
      q.faction === guest.faction,
  );
  parent.children.push(guest.id);
  guest.parents.push(parent.id);
  parent.designatedHeir = guest.id;
  const employer = guest.liege;
  assert(deathCharacter(w, parent.id, "상속 회귀 검사").ok);
  assert.equal(
    guest.liege,
    employer,
    "ordinary family inheritance preserves a real private employment contract",
  );
  assert.deepEqual(validateCourtLife(w), []);
  validatePeople(w);
  const raw = serialize(w),
    loaded = deserializeCampaign(raw);
  assert.deepEqual(loaded.courtLife, w.courtLife);
});
test("cheat validation and edits affect actual skills, guests never grant public authority", () => {
  const w = make(),
    e = w.settlements.find(
      (s) => s.administrator === w.player || s.owner === w.player,
    );
  person(w, w.player).treasury = 1000;
  let guest;
  for (const p of courtLifeView(w, e.id).candidates) {
    if (send(w, "invite", { personId: p.id }).accepted) {
      guest = person(w, p.id);
      break;
    }
  }
  w.turn = 2;
  courtLifeMonth(w);
  const skills = {
    charisma: 100,
    intrigue: 100,
    command: 100,
    stewardship: 100,
    learning: 100,
    martial: 100,
  };
  const before = JSON.stringify(w);
  assert(
    !send(w, "edit", { personId: guest.id, skills, traits: ["brave"] }).ok,
  );
  assert.equal(JSON.stringify(w), before);
  assert(send(w, "cheat", { enabled: true }).ok);
  assert(send(w, "edit", { personId: guest.id, skills, traits: ["brave"] }).ok);
  assert.equal(effectiveSkills(w, guest).command, 100);
  const unchanged = JSON.stringify(w);
  assert(
    !send(w, "edit", {
      personId: guest.id,
      skills,
      traits: ["brave", "craven"],
    }).ok,
  );
  assert.equal(JSON.stringify(w), unchanged);
  assert(send(w, "cheat", { enabled: false }).ok);
  assert.equal(guest.command, 100);
  const view = JSON.stringify(courtLifeView(w, e.id));
  assert(!view.includes("knownBy"));
  assert(!view.includes("treasury"));
  assert(!w.offices.some((o) => o.holder === guest.id));
});
test("portraits preserve origin and saved face across migration, aging and death", () => {
  const w = make(),
    p = w.characters.find((p) => p.faction === "wa" && p.id.startsWith("npc:")),
    old = portraitFor(w, p),
    origin = structuredClone(p.birthplace);
  p.faction = "baekje";
  p.homeEstateId = "gungnae";
  p.age = 70;
  assert.equal(portraitFor(w, p).identity, old.identity);
  assert.equal(portraitFor(w, p).stage, 4);
  assert.deepEqual(p.birthplace, origin);
  assert(old.shared);
  p.birthTurn = -25 * 12;
  assert(deathCharacter(w, p.id, "검증").ok);
  assert.equal(portraitFor(w, p).stage, 2);
  w.turn = 600;
  assert.equal(portraitFor(w, p).stage, 2);
  const restored = deserializeCampaign(serialize(w));
  assert.equal(person(restored, p.id).portraitId, p.portraitId);
});
