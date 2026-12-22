import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createCampaign } from "../src/campaign-factory.js";
import { courtSnapshot, executeCourtIntent } from "../src/campaign-court.js";
import { serialize, deserializeCampaign } from "../src/save.js";
import { validateHierarchy } from "../src/hierarchy.js";
import { validatePeople } from "../src/people-state.js";

const original = createCampaign("r0", 400);
const command = (w, type, details = {}, revision = 5) => {
  const sequence = (w.courtCommands?.sequence || 0) + 1;
  return {
    type,
    actorId: w.player,
    sequence,
    commandId: `court:${w.player}:${sequence}`,
    expectedRevision: revision,
    ...details,
  };
};
const w = structuredClone(original),
  first = w.settlements[0];
w.people.secrets.push({
  id: "private-projection-canary",
  kind: "plot",
  knownBy: ["r1"],
  actorId: "r1",
  otherId: "r2",
  active: true,
});
w.encounters.journal.push({
  id: "hidden-journal",
  scope: "secret",
  knownBy: ["r1"],
  title: "private-journal-canary",
  text: "private",
});
const raw = serialize(w),
  view = courtSnapshot(w, { personId: w.player, estateId: first.id });
assert.equal(
  serialize(w),
  raw,
  "views may not initialize or mutate the campaign",
);
assert.deepEqual(view.counts, {
  people: 3000,
  living: 3000,
  nations: 7,
  provinces: 50,
  cities: 200,
  villages: 1000,
});
assert.equal(view.person.id, w.player);
assert.deepEqual(
  view.person.family.children.map((c) => c.id),
  w.characters.find((c) => c.id === w.player).children,
);
assert.equal(view.roles[3].holder.id, first.administrator);
assert.equal(view.estate.population, first.population);
assert.equal(view.estate.treasury, first.treasury);
assert.ok(!JSON.stringify(view).includes("private-projection-canary"));
assert.ok(!JSON.stringify(view).includes("private-journal-canary"));
view.person.family.children[0].name = "view mutation";
view.estate.stock.grain = -123;
assert.equal(serialize(w), raw, "DTO edits may not mutate the source");
const target = w.characters.find((c) => c.id === "g0");
assert.equal(
  courtSnapshot(w, { query: target.id }).directory.people.some(
    (c) => c.id === target.id,
  ),
  true,
);
assert.ok(courtSnapshot(w, { page: 9999 }).directory.people.length <= 30);

// Every privilege goes through the campaign validator, including forged UI submissions.
for (const role of ["l0", "g0"]) {
  const denied = structuredClone(original);
  denied.player = role;
  const before = serialize(denied);
  const result = executeCourtIntent(
    denied,
    command(denied, "appoint-administrator", {
      estateId: first.id,
      personId: "g0",
    }),
    5,
  );
  assert.equal(result.ok, false);
  assert.equal(serialize(denied), before);
}
const allowed = structuredClone(original),
  estate = allowed.settlements[0];
const oldOwner = estate.owner,
  oldTitles = structuredClone(allowed.titles);
const minor = allowed.characters.find(
  (c) => c.alive && c.age < 18 && c.faction === "goguryeo",
);
const beforeMinor = serialize(allowed);
assert.equal(
  executeCourtIntent(
    allowed,
    command(allowed, "appoint-administrator", {
      estateId: estate.id,
      personId: minor.id,
    }),
    5,
  ).ok,
  false,
);
assert.equal(serialize(allowed), beforeMinor);
const appointment = command(allowed, "appoint-administrator", {
  estateId: estate.id,
  personId: "g0",
});
assert.equal(executeCourtIntent(allowed, appointment, 5).ok, true);
assert.equal(estate.administrator, "g0");
assert.equal(estate.owner, oldOwner);
assert.deepEqual(allowed.titles, oldTitles);
const once = serialize(allowed);
assert.equal(executeCourtIntent(allowed, appointment, 5).ok, false);
assert.equal(serialize(allowed), once);
const restored = deserializeCampaign(once);
assert.equal(executeCourtIntent(restored, appointment, 5).ok, false);
assert.equal(serialize(restored), once);
validateHierarchy(restored);
validatePeople(restored);

const money = structuredClone(original),
  account = money.settlements[0],
  player = money.characters.find((c) => c.id === money.player);
const total = player.treasury + account.treasury;
const deposit = command(money, "transfer-funds", {
  estateId: account.id,
  amount: 100,
});
assert.equal(
  executeCourtIntent(money, deposit, 6).ok,
  false,
  "stale confirmation",
);
assert.equal(
  executeCourtIntent(money, { ...deposit, actorId: "r1" }, 5).ok,
  false,
  "forged actor",
);
assert.equal(executeCourtIntent(money, deposit, 5).ok, true);
assert.equal(player.treasury + account.treasury, total);
const saved = serialize(money);
assert.equal(
  executeCourtIntent(
    money,
    command(money, "transfer-funds", { estateId: account.id, amount: -1e15 }),
    5,
  ).ok,
  false,
);
assert.equal(serialize(money), saved, "insufficient funds must be atomic");
assert.equal(
  executeCourtIntent(
    money,
    command(money, "transfer-funds", { estateId: account.id, amount: NaN }),
    5,
  ).ok,
  false,
);
money.encounters.pending = { id: "pending" };
const paused = serialize(money);
assert.equal(
  executeCourtIntent(
    money,
    command(money, "relief", { estateId: account.id }),
    5,
  ).ok,
  false,
);
assert.equal(serialize(money), paused);
money.encounters.pending = null;
const beforeRelief = { treasury: player.treasury, budget: account.treasury };
assert.equal(
  executeCourtIntent(
    money,
    command(money, "relief", { estateId: account.id }),
    5,
  ).ok,
  true,
);
assert.equal(player.treasury, beforeRelief.treasury - 9);
assert.equal(account.treasury, beforeRelief.budget + 9);

// Schema6 remains unchanged; optional command receipts survive JSON persistence.
assert.deepEqual(deserializeCampaign(serialize(money)), money);
const oldRaw = gunzipSync(
  readFileSync(new URL("./fixtures/v04-world.json.gz", import.meta.url)),
).toString();
const old = deserializeCampaign(oldRaw);
const oldBefore = serialize(old),
  oldView = courtSnapshot(old);
assert.equal(oldView.counts.cities, 132);
assert.equal(serialize(old), oldBefore);
assert.equal(
  old.courtCommands,
  undefined,
  "opening a migrated save does not add a ledger",
);
console.log(
  "v08 court: canonical projections, privacy, pagination, permissions, atomic costs, stale/repeated commands and old saves PASS",
);
