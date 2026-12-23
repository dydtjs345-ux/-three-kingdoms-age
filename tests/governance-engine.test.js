import test from "node:test";
import assert from "node:assert/strict";
import { createCampaign } from "../src/campaign-factory.js";
import { economyTurn, trade, build } from "../src/economy.js";
import { serialize, deserializeCampaign } from "../src/save.js";
import { nextTurn } from "../src/campaign.js";
import {
  governanceCommand,
  eligibleGovernmentOfficer,
} from "../src/governance-commands.js";
import {
  governmentPoliticalMonth,
  pendingGovernment,
  governmentChoices,
} from "../src/governance-politics.js";
import {
  GOV_OFFICES,
  govPerson,
  publicGrain,
} from "../src/governance-state.js";
import { validateGovernmentLedger } from "../src/governance-economy.js";
import { appointAdministrator } from "../src/hierarchy.js";
import { validatePeople } from "../src/people-state.js";
import { courtSnapshot } from "../src/campaign-court.js";
import {
  governmentView,
  validateGovernmentState,
} from "../src/governance-view.js";
const base = () =>
  createCampaign("r0", 400, {
    population: 400,
    governance: { scenario: "normal" },
  });
let serial = 0;
const cmd = (w, type, p = {}, actorId = w.player) =>
  governanceCommand(w, {
    id: `test-gov:${++serial}`,
    expectedRevision: w.governance.revision,
    actorId,
    type,
    ...p,
  });
const apply = (w, type, p = {}, actor) => {
  const r = cmd(w, type, p, actor);
  assert.ok(r.ok, r.error);
  return r;
};
function month(w) {
  w.turn++;
  w.month++;
  if (w.month > 12) {
    w.month = 1;
    w.year++;
  }
  economyTurn(w);
  governmentPoliticalMonth(w);
  validateGovernmentLedger(w);
}
const court = (w) => w.governance.courts[w.player];
const cash = (w) =>
  Object.values(w.governance.courts).reduce((n, c) => n + c.cash, 0) +
  w.settlements.reduce((n, s) => n + s.governance.heldCash + s.treasury, 0);
const grain = (w) => w.settlements.reduce((n, s) => n + s.stock.grain, 0);
function high() {
  const w = base();
  for (const s of w.settlements.filter((s) => s.owner === w.player)) {
    apply(w, "tax", { estateId: s.id, rate: 35 });
    const p = govPerson(w, s.administrator);
    if (p.id !== w.player) {
      p.loyalty = 0;
      p.traits = ["just", "ambitious", "stubborn"];
      w.relations[`${p.id}>${w.player}`] = -100;
    }
  }
  const loyal = govPerson(w, "g0");
  loyal.loyalty = 100;
  loyal.traits = ["loyal", "just", "calm"];
  w.relations[`g0>${w.player}`] = 100;
  apply(w, "appoint", { officeId: "treasurer", personId: "g0" });
  assert.ok(
    courtSnapshot(w, { personId: "g0" }).person.offices.some(
      (o) => o.id === "council-office:r0:treasurer" && o.name === "재정관",
    ),
  );
  return w;
}
function petition(w = high()) {
  for (let i = 0; i < 80 && !pendingGovernment(w); i++) month(w);
  assert.ok(pendingGovernment(w), "real pressure must produce a petition");
  return w;
}
function decision(w, choiceId) {
  apply(w, "political-choice", {
    disputeId: court(w).politics.active,
    choiceId,
  });
}
function withheld() {
  const w = petition();
  decision(w, "refuse");
  petition(w);
  decision(w, "refuse");
  petition(w);
  assert.equal(pendingGovernment(w).dispute.phase, "withhold");
  return w;
}

test("all four portfolios and 12 tasks use real living adults; duplicates and foreign/minor appointments reject atomically", () => {
  const w = base();
  assert.equal(GOV_OFFICES.flatMap((o) => o.tasks).length, 12);
  apply(w, "appoint", { officeId: "treasurer", personId: "g0" });
  for (const p of [
    { officeId: "envoy", personId: "g0" },
    { officeId: "envoy", personId: "r1" },
    { officeId: "envoy", personId: "h0" },
  ]) {
    const before = serialize(w);
    assert.equal(cmd(w, "appoint", p).ok, false);
    assert.equal(serialize(w), before);
  }
  apply(w, "task", { officeId: "treasurer", taskId: "develop-land" });
  apply(w, "salary", { officeId: "treasurer", salary: 150 });
  apply(w, "appoint", { officeId: "treasurer", personId: null });
  assert.equal(
    cmd(w, "task", { officeId: "treasurer", taskId: "collect-tax" }).ok,
    false,
  );
  assert.equal(
    cmd(w, "salary", { officeId: "treasurer", salary: 900 }).ok,
    false,
  );
  const view = governmentView(w);
  assert.deepEqual(
    view.offices.map((o) => o.id),
    ["treasurer", "envoy", "commander", "spymaster"],
  );
  assert.equal(new Set(view.offices.map((o) => o.stableId)).size, 4);
});
test("salaries debit public money and credit the actual officer once; private funding is explicit and conserved", () => {
  const w = base(),
    p = govPerson(w, "g0"),
    privateBefore = govPerson(w, "r0").treasury;
  apply(w, "transfer-private", { amount: 200 });
  assert.equal(court(w).cash, 200);
  assert.equal(govPerson(w, "r0").treasury, privateBefore - 200);
  apply(w, "appoint", { officeId: "treasurer", personId: p.id });
  apply(w, "salary", { officeId: "treasurer", salary: 150 });
  const old = p.treasury;
  month(w);
  const pay = court(w).last.salaries.find((x) => x.personId === p.id);
  assert.equal(pay.paid, 24);
  assert.equal(pay.unpaid, 0);
  assert.ok(p.treasury >= old + 24);
  assert.ok(p.loyalty > 50);
  const id = {
    id: "one-funding",
    actorId: w.player,
    type: "transfer-private",
    amount: 200,
    expectedRevision: w.governance.revision,
  };
  assert.ok(governanceCommand(w, id).ok);
  const saved = serialize(w);
  assert.ok(governanceCommand(w, id).unchanged);
  assert.equal(serialize(w), saved);
  assert.equal(governanceCommand(w, { ...id, amount: 400 }).ok, false);
  assert.equal(serialize(w), saved);
});
test("high management cannot erase greedy dishonest theft; audit disclosure and recovery are evidence gated", () => {
  const w = base(),
    p = govPerson(w, "g0"),
    intel = w.characters.find(
      (c) =>
        c.id !== p.id &&
        eligibleGovernmentOfficer(w, w.player, c.id, "spymaster"),
    );
  p.traits = ["greedy", "deceitful", "ambitious"];
  p.loyalty = 15;
  p.stewardship = 96;
  intel.intrigue = 100;
  assert.ok(eligibleGovernmentOfficer(w, w.player, p.id, "treasurer"));
  apply(w, "appoint", { officeId: "treasurer", personId: p.id });
  apply(w, "appoint", { officeId: "spymaster", personId: intel.id });
  for (let i = 0; i < 12; i++) month(w);
  assert.ok(w.governance.evidence.some((e) => e.personId === p.id));
  const e = w.governance.evidence.find((e) => e.personId === p.id),
    before = court(w).cash,
    wealth = p.treasury;
  const raw = serialize(w),
    view = governmentView(w, e.estateId);
  assert.equal(view.ledger.theft, undefined);
  assert.equal(view.ledger.unpaid, undefined);
  assert.equal(view.leaks, undefined);
  assert.equal(view.candidates[0]?.integrity, undefined);
  assert.equal(
    governmentView(w, e.estateId, "r1").evidence.some((x) => x.id === e.id),
    false,
  );
  assert.equal(
    serialize(w),
    raw,
    "public projection does not mutate audit or fiscal state",
  );
  apply(w, "recover", { evidenceId: e.id });
  assert.equal(court(w).cash - before, Math.min(wealth, e.cash));
  assert.equal(p.treasury, wealth - Math.min(wealth, e.cash));
  assert.equal(cmd(w, "recover", { evidenceId: e.id }).ok, false);
  assert.equal(cmd(w, "recover", { evidenceId: e.id }, "l0").ok, false);
});
test("direct/vassal rights, negotiation refusal and two kinds of treasury cannot be bypassed", () => {
  const w = base(),
    s = w.settlements.find((s) => s.owner === "v0");
  assert.ok(s);
  const before = serialize(w);
  for (const type of ["tax", "relief", "buy-grain", "build"])
    assert.equal(
      cmd(w, type, {
        estateId: s.id,
        rate: 35,
        amount: 100,
        building: "market",
      }).ok,
      false,
    );
  assert.equal(serialize(w), before);
  assert.equal(cmd(w, "tribute", { estateId: s.id, rate: 30 }).ok, false);
  apply(w, "tribute", { estateId: s.id, rate: 15 });
  assert.equal(s.governance.tribute, 15);
  assert.equal(s.owner, "v0");
});
test("construction occupies an ordinary slot, shares one queue, checks water/iron, charges upfront once and finishes in the actual estate", () => {
  const w = base(),
    s = w.settlements.find(
      (s) => s.owner === w.player && s.slots.some((b) => !b),
    ),
    owner = s.owner;
  s.stock.timber = 2000;
  court(w).cash = 3000;
  const slot = s.slots.findIndex((b) => !b),
    old = court(w).cash;
  const before = serialize(w);
  assert.equal(
    cmd(w, "build", { estateId: s.id, building: "constructor" }).ok,
    false,
  );
  assert.equal(serialize(w), before);
  apply(w, "build", { estateId: s.id, building: "granary" });
  assert.equal(court(w).cash, old - 320);
  assert.equal(s.queue.slot, slot);
  assert.equal(s.slots.length, 4);
  assert.equal(
    cmd(w, "build", { estateId: s.id, building: "market" }).ok,
    false,
  );
  for (let i = 0; i < 5; i++) month(w);
  assert.equal(s.slots[slot].type, "granary");
  assert.equal(s.slots[slot].level, 1);
  assert.equal(s.queue, null);
  assert.equal(s.owner, owner);
  const dry = w.settlements.find(
    (s) => s.owner === w.player && s.terrain === "mountain",
  );
  assert.equal(
    cmd(w, "build", { estateId: dry.id, building: "irrigation" }).ok,
    false,
  );
});
test("drought uses real production; relief policy spends finite stocks and reduces actual hunger", () => {
  const balanced = base();
  balanced.governance.scenario = "drought";
  balanced.month = 12;
  balanced.settlements[0].stock.grain = 50;
  balanced.settlements[0].governance.houseGrain = 0;
  const relief = structuredClone(balanced),
    normal = structuredClone(balanced);
  normal.governance.scenario = "normal";
  apply(relief, "policy", {
    estateId: relief.settlements[0].id,
    policy: "relief",
  });
  month(balanced);
  month(relief);
  month(normal);
  assert.ok(
    balanced.settlements[0].governance.last.hunger >
      relief.settlements[0].governance.last.hunger,
  );
  assert.ok(
    normal.settlements[0].governance.last.harvest >
      balanced.settlements[0].governance.last.harvest,
  );
  assert.ok(
    relief.settlements[0].governance.last.relief >
      balanced.settlements[0].governance.last.relief,
  );
});
test("real estate and military upkeep is charged once from public funds, without refilling private wealth", () => {
  const w = base(),
    p = govPerson(w, w.player);
  p.treasury = 0;
  court(w).cash = 10000;
  month(w);
  assert.ok(court(w).last.legacyMaintenance > 0);
  assert.equal(p.treasury, 0);
  assert.equal(p.arrears, 0);
  validateGovernmentState(w);
});
test("a failed enforcement preview cannot mutate factions, promises or economic state", () => {
  const w = withheld();
  court(w).cash = 0;
  for (const s of w.settlements) {
    s.stock.grain = 0;
    s.governance.reserve = 0;
    s.governance.heldCash = 0;
  }
  const before = serialize(w);
  assert.equal(
    cmd(w, "political-choice", {
      disputeId: court(w).politics.active,
      choiceId: "enforce",
    }).ok,
    false,
  );
  assert.equal(serialize(w), before);
});
test("household food and public/military grain are conserved through relief, buy/sell and reservation", () => {
  const w = base(),
    s = w.settlements[0];
  court(w).cash = 1000;
  const old = s.stock.grain,
    house = s.governance.houseGrain;
  apply(w, "relief", { estateId: s.id, amount: 100 });
  assert.equal(s.stock.grain, old - 100);
  assert.equal(s.governance.houseGrain, house + 100);
  apply(w, "buy-grain", { estateId: s.id, amount: 50 });
  apply(w, "sell-grain", { estateId: s.id, amount: 50 });
  assert.equal(s.stock.grain, old - 100);
  apply(w, "appoint", { officeId: "commander", personId: "g0" });
  apply(w, "task", { officeId: "commander", taskId: "military-stores" });
  month(w);
  assert.ok(s.governance.reserve > 0);
  validateGovernmentLedger(w);
  assert.equal(
    trade(w, w.player, s.id, "grain", -Math.ceil(publicGrain(s) + 1)).ok,
    false,
  );
});
test("petitions arise from actual taxes/people/food and stop the actual campaign; concession changes the real policy and grain", () => {
  const w = petition(),
    pending = pendingGovernment(w),
    before = serialize(w);
  assert.ok(pending.dispute.reasons.some((x) => x.includes("35%")));
  assert.equal(nextTurn(w).ok, false);
  assert.equal(serialize(w), before);
  const s = w.settlements.find((s) => s.id === pending.dispute.estateId),
    rate = s.governance.tax;
  decision(w, "concede");
  assert.equal(s.governance.tax, rate - 10);
  assert.equal(pendingGovernment(w), null);
  assert.equal(court(w).politics.conflict, null);
});
test("withholding is a real account and blocks central legacy construction/trade/appointments without changing ownership", () => {
  const w = withheld(),
    s = w.settlements.find((s) => s.governance.politicalHold);
  assert.ok(s.governance.heldCash > 0);
  const before = serialize(w);
  assert.equal(cmd(w, "tax", { estateId: s.id, rate: 5 }).ok, false);
  assert.equal(trade(w, w.player, s.id, "grain", -1).ok, false);
  assert.equal(build(w, w.player, s.id, 0, "market").ok, false);
  assert.equal(appointAdministrator(w, w.player, s.id, "g0").ok, false);
  assert.equal(serialize(w), before);
  assert.ok(
    w.people.factions.some((f) => f.source === "governance" && f.active),
  );
  assert.equal(court(w).politics.conflict, null);
});
test("explicit conflict commitments debit actual stocks once; no troops, casualties, titles or owners are invented", () => {
  const w = withheld(),
    properties = w.settlements.map((s) => [s.owner, s.administrator]),
    titles = structuredClone(w.titles),
    beforeCash = cash(w),
    beforeGrain = grain(w);
  decision(w, "enforce");
  const conflict = court(w).politics.conflict;
  assert.equal(conflict.status, "civil-war");
  assert.ok(conflict.claim.grain > 0);
  assert.equal(
    beforeCash - cash(w),
    conflict.claim.cash + conflict.government.cash,
  );
  assert.equal(
    beforeGrain - grain(w),
    conflict.claim.grain + conflict.government.grain,
  );
  assert.deepEqual(
    w.settlements.map((s) => [s.owner, s.administrator]),
    properties,
  );
  assert.deepEqual(w.titles, titles);
  assert.equal(w.armies.length, 0);
  const saved = serialize(w),
    restored = deserializeCampaign(saved);
  assert.deepEqual(restored, w);
  assert.equal(
    cmd(w, "political-choice", {
      disputeId: court(w).politics.active,
      choiceId: "enforce",
    }).ok,
    false,
  );
  assert.equal(serialize(w), saved);
  const commitments = structuredClone(conflict);
  for (const a of Object.values(court(w).politics.actors))
    if (a.stance === "reform") {
      a.grievance = 100;
      govPerson(w, a.id).loyalty = 0;
      w.relations[`${a.id}>${w.player}`] = -100;
    }
  decision(w, "truce");
  assert.equal(conflict.status, "civil-war");
  assert.equal(governmentChoices(w, court(w)).length, 0);
  month(w);
  for (const a of Object.values(court(w).politics.actors))
    if (a.stance === "reform") {
      a.grievance = 0;
      govPerson(w, a.id).loyalty = 100;
      w.relations[`${a.id}>${w.player}`] = 100;
    }
  decision(w, "truce-generous");
  assert.equal(conflict.status, "ceasefire");
  assert.deepEqual(conflict.claim, commitments.claim);
  assert.deepEqual(conflict.government, commitments.government);
  assert.equal(
    w.settlements.some((s) => s.governance.politicalHold),
    false,
  );
  validatePeople(w);
});
