import assert from "node:assert/strict";
import { createCampaign } from "../src/campaign-factory.js";
import { initializeGovernance } from "../src/governance-state.js";
import { ensureCourt } from "../src/governance-state.js";
import { economyTurn, upkeep } from "../src/economy.js";
import { nextTurn } from "../src/campaign.js";
import { serialize, deserializeCampaign } from "../src/save.js";
import { validateGovernmentLedger } from "../src/governance-economy.js";
import { deathCharacter } from "../src/people-life.js";
import { governanceCommand } from "../src/governance-commands.js";

const w = createCampaign("r0", 400);
const before = serialize(w),
  old = JSON.parse(before);
initializeGovernance(w, { scenario: "normal" });
assert.equal(w.version, 6);
assert.equal(w.characters.length, 3000);
assert.deepEqual(w.characters, old.characters);
assert.deepEqual(
  w.settlements.map(({ governance, ...s }) => s),
  old.settlements,
);
assert.deepEqual(w.armies, old.armies);
assert.deepEqual(w.tiles, old.tiles);
assert.equal(
  Object.values(w.governance.courts).reduce((n, c) => n + c.cash, 0),
  0,
);
assert.ok(!serialize(w).includes("송하성"));
// Fund a real vassal's public operation through the same explicit command, so the
// first month exercises actual paid tribute as well as insufficient-funds cases.
for (let i = 0; i < Math.ceil((upkeep(w, "v0") + 200) / 200); i++)
  assert.ok(
    governanceCommand(w, {
      id: `ledger-vassal-funding:${i}`,
      expectedRevision: w.governance.revision,
      actorId: "v0",
      type: "transfer-private",
      amount: 200,
    }).ok,
  );
const totalCash = (w) =>
  w.characters.reduce((n, c) => n + c.treasury, 0) +
  w.settlements.reduce((n, s) => n + s.treasury + s.governance.heldCash, 0) +
  Object.values(w.governance.courts).reduce((n, c) => n + c.cash, 0);
const cash = totalCash(w),
  personalUpkeep = w.characters
    .filter((c) => c.alive)
    .reduce((n, c) => n + Math.min(c.treasury, upkeep(w, c.id)), 0);
w.turn++;
w.month++;
economyTurn(w);
validateGovernmentLedger(w);
const taxes = w.settlements.reduce(
  (n, s) => n + s.governance.last.received + s.governance.last.theft,
  0,
);
const admin = Object.values(w.governance.courts).reduce(
  (n, c) => n + c.last.administration,
  0,
);
assert.equal(
  totalCash(w),
  cash + taxes - personalUpkeep - admin,
  "all cash across actual people/estates/public accounts reconciles; no old private tax or tribute duplication",
);
assert.ok(w.settlements[0].governance.last.harvest > 0);
assert.ok(
  Object.values(w.governance.courts).some((c) => c.last.tributePaid > 0),
);
assert.throws(() => economyTurn(w), /중복/);
const x = deserializeCampaign(serialize(w));
assert.deepEqual(x, w);
assert.equal(nextTurn(w, { autoPlayer: true }).ok, true);
assert.equal(nextTurn(x, { autoPlayer: true }).ok, true);
assert.deepEqual(x, w);
validateGovernmentLedger(w);
const p = w.characters.find((c) => c.id === w.player),
  publicBefore = w.governance.courts[p.id].cash;
const death = deathCharacter(w, p.id, "장부 검증");
assert.equal(death.ok, true);
assert.equal(w.governance.courts[p.id].cash, 0);
assert.ok(w.governance.courts[death.heirId].cash >= publicBefore);
assert.equal(
  deserializeCampaign(serialize(old)).governance,
  undefined,
  "old save is not silently enrolled in a different economy",
);
console.log(
  "governance: real 200-estate monthly grain/cash/resource ledgers, direct/vassal, additive schema6, determinism and public succession PASS",
);

// A retired former holder may work privately for an unlanded castellan. Closing
// its empty public account must not create that employer's court mid-ledger.
const retired = createCampaign("r0", 400, { governance: true });
const former = retired.characters.find((c) => c.id.startsWith("npc:"));
const employer = retired.characters.find(
  (c) => c.officeType === "castellan" && !retired.governance.courts[c.id],
);
assert(employer);
former.liege = employer.id;
ensureCourt(retired, former.id);
retired.turn++;
retired.month++;
economyTurn(retired);
validateGovernmentLedger(retired);
assert.equal(retired.governance.courts[employer.id], undefined);
