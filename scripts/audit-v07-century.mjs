import { createCampaign } from "../src/campaign-factory.js";
import { nextTurn } from "../src/campaign.js";
import { validatePeople } from "../src/people-state.js";
import { validateHierarchy } from "../src/hierarchy.js";
import { serialize, deserializeCampaign } from "../src/save.js";
import { allUnits } from "../src/world.js";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { MANUSCRIPTS } from "../src/manuscripts.js";
import { validateGovernmentLedger } from "../src/governance-economy.js";
import { validateGovernmentState } from "../src/governance-view.js";
import { courtSnapshot, executeCourtIntent } from "../src/campaign-court.js";
import { validateCourtLife } from "../src/court-life.js";
await mkdir("artifacts", { recursive: true });
const courtUI = process.env.COURT_UI === "1";
const governance = process.env.GOVERNANCE === "1";
const modules = process.env.MODULES === "1";
let courtCommands = 0;
const seed = Number(process.env.SEED || 400),
  w = createCampaign("r0", seed, { population: 3000, governance, modules }),
  years = [],
  start = performance.now();
const initialUnitIds = allUnits(w).map((u) => u.id),
  content = JSON.stringify(MANUSCRIPTS);
for (let i = 0; i < 1200; i++) {
  const t = performance.now(),
    result = nextTurn(w, { autoPlayer: true });
  assert.ok(result.ok, result.error);
  assert.equal(w.armies.length, 0);
  if (governance) validateGovernmentLedger(w);
  if (w.turn % 12 === 0) {
    validatePeople(w);
    validateHierarchy(w);
    if (modules) {
      const errors = validateCourtLife(w);
      if (errors.length) {
        await writeFile("artifacts/modules-century-failure.json", serialize(w));
        console.error(
          "PRIVATE COURT FAILURE",
          errors.map((error) => {
            const id = error.split(" ").at(-1);
            return {
              error,
              row: w.courtLife.rows[id],
              person: w.characters.find((p) => p.id === id),
            };
          }),
        );
      }
      assert.deepEqual(errors, []);
    }
    if (governance) validateGovernmentState(w);
    if (courtUI) {
      const before = serialize(w),
        v = courtSnapshot(w);
      assert.equal(
        serialize(w),
        before,
        "court projection must remain pure over a century",
      );
      assert.equal(v.counts.people, w.characters.length);
      const s = w.settlements.find((s) => s.owner === w.player),
        c = w.characters.find((c) => c.id === w.player);
      if (
        s &&
        c.alive &&
        c.treasury >= 1 &&
        !w.encounters.pending &&
        !w.people.heirChoices
      ) {
        const sequence = (w.courtCommands?.sequence || 0) + 1;
        const cmd = {
          type: "transfer-funds",
          actorId: w.player,
          estateId: s.id,
          amount: 1,
          sequence,
          commandId: `court:${w.player}:${sequence}`,
          expectedRevision: w.turn,
        };
        const total = c.treasury + s.treasury;
        assert.ok(executeCourtIntent(w, cmd, w.turn).ok);
        assert.equal(c.treasury + s.treasury, total);
        assert.equal(executeCourtIntent(w, cmd, w.turn).ok, false);
        courtCommands++;
      }
    }
    const row = {
      year: w.year,
      turn: w.turn,
      living: w.characters.filter((c) => c.alive).length,
      total: w.characters.length,
      ...w.people.stats,
      ms: Math.round(performance.now() - start),
    };
    years.push(row);
    console.log(JSON.stringify(row));
  }
  if (w.turn % 120 === 0) {
    const r = deserializeCampaign(serialize(w));
    assert.deepEqual(r, w);
  }
}
assert.equal(w.turn, 1200);
assert.equal(w.year, 500);
assert.ok(
  w.people.stats.births > 0 &&
    w.people.stats.deaths > 0 &&
    w.people.stats.educated > 0 &&
    w.people.stats.npcEvents > 0,
);
assert.equal(content, JSON.stringify(MANUSCRIPTS));
const result = {
  seed,
  initial: 3000,
  years: 100,
  turns: 1200,
  elapsedMs: performance.now() - start,
  saveBytes: serialize(w).length * 2,
  stats: w.people.stats,
  annual: years,
  armies: w.armies.length,
  sourceManuscriptsUnchanged: true,
  courtUI,
  courtCommands,
  governance,
  modules,
  autonomy: modules ? { ...w.autonomy.stats } : null,
  privateCourt: modules ? { ...w.courtLife.stats } : null,
  government: governance
    ? {
        lastTurn: w.governance.lastTurn,
        courts: Object.keys(w.governance.courts).length,
        commands: Object.keys(w.governance.receipts).length,
        evidence: w.governance.evidence.length,
        petitions: Object.values(w.governance.courts).reduce(
          (n, c) => n + c.politics.disputes.length,
          0,
        ),
      }
    : null,
};
if (courtUI) assert.ok(courtCommands > 0);
await writeFile(
  `artifacts/${modules ? "modules" : governance ? "governance" : courtUI ? "v08" : "v07"}-century-${seed}.json`,
  JSON.stringify(result, null, 2),
);
await writeFile(
  `artifacts/${modules ? "modules" : governance ? "governance" : courtUI ? "v08" : "v07"}-century-${seed}-save.json`,
  serialize(w),
);
console.log("CENTURY PASS", JSON.stringify(result.stats));
