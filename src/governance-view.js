import {
  GOV_OFFICES,
  GOV_BUILDINGS,
  govPerson,
  govBuildingLevel,
  governanceCapacity,
  publicGrain,
} from "./governance-state.js?v=0.7.0";
import { effectiveStat } from "./people-rules.js?v=0.7.0";
import {
  eligibleGovernmentOfficer,
  governmentGrainPrice,
} from "./governance-commands.js?v=0.7.0";
import { governmentChoices } from "./governance-politics.js?v=0.7.0";
export function governmentView(
  w,
  estateId,
  viewerId = w.player,
  candidateQuery = "",
) {
  if (!w.governance) return { enabled: false };
  const g = w.governance,
    court =
      g.courts[viewerId] ||
      Object.values(g.courts).find((c) =>
        Object.values(c.offices).some((o) => o.holder === viewerId),
      ),
    s =
      w.settlements.find((s) => s.id === estateId) ||
      w.settlements.find((s) => s.owner === viewerId) ||
      w.settlements[0];
  const person = (id) => {
    const p = govPerson(w, id);
    return p
      ? {
          id: p.id,
          name: p.name,
          alive: p.alive,
          age: p.age,
          loyalty: p.loyalty ?? 50,
        }
      : null;
  };
  const canGovern =
    court?.actorId === viewerId &&
    govPerson(w, viewerId)?.alive &&
    govPerson(w, viewerId).age >= 18;
  const occupied = new Map(
    Object.values(g.courts).flatMap((c) =>
      Object.entries(c.offices)
        .filter(([, s]) => s.holder)
        .map(([id, s]) => [s.holder, `${c.actorId}:${id}`]),
    ),
  );
  const candidates = canGovern
    ? w.characters.filter(
        (p) =>
          (!candidateQuery ||
            `${p.name} ${p.id}`
              .toLowerCase()
              .includes(candidateQuery.toLowerCase())) &&
          GOV_OFFICES.some((o) =>
            eligibleGovernmentOfficer(w, viewerId, p.id, o.id, occupied),
          ),
      )
    : [];
  const r = s.governance.last,
    ledger = r
      ? Object.fromEntries(
          [
            "turn",
            "id",
            "ownerId",
            "openingPublic",
            "openingReserve",
            "openingHouse",
            "openingLocal",
            "openingHeld",
            "openingPopulation",
            "harvest",
            "foodNeed",
            "eaten",
            "hunger",
            "grainTax",
            "relief",
            "assessed",
            "received",
            "localAllocation",
            "administratorSalary",
            "storageLoss",
            "overflow",
            "privateSpoil",
            "transferred",
            "militaryUse",
            "reserveUse",
            "closingPublic",
            "closingReserve",
            "closingHouse",
            "closingLocal",
            "closingHeld",
            "closingPopulation",
            "tributePromised",
            "tributePaid",
          ].map((k) => [k, k === "turn" ? g.lastTurn : (r[k] ?? 0)]),
        )
      : null;
  if (ledger) ledger.shortfall = r.assessed - r.received;
  const d = court?.politics.disputes.find(
    (d) => d.id === court.politics.active,
  );
  return {
    enabled: true,
    revision: g.revision,
    canGovern,
    actorId: court?.actorId || null,
    cash: court?.cash || 0,
    readiness: court?.readiness || 0,
    offices: court
      ? GOV_OFFICES.map((o) => ({
          id: o.id,
          stableId: court.offices[o.id].id,
          name: o.name,
          skill: o.skill,
          pay: o.pay,
          tasks: o.tasks.map((t) => [...t]),
          ...court.offices[o.id],
          id:o.id,
          holder: person(court.offices[o.id].holder),
          skillValue: court.offices[o.id].holder
            ? effectiveStat(
                w,
                govPerson(w, court.offices[o.id].holder),
                o.skill,
              )
            : 0,
        }))
      : [],
    candidateCount: candidates.length,
    candidates: candidates
      .slice(0, 80)
      .map((p) => ({
        id: p.id,
        name: p.name,
        loyalty: p.loyalty ?? 50,
        skills: Object.fromEntries(
          GOV_OFFICES.map((o) => [o.id, effectiveStat(w, p, o.skill)]),
        ),
      })),
    estate: {
      id: s.id,
      name: s.name,
      ownerId: s.owner,
      direct: s.owner === viewerId,
      locked: s.governance.politicalHold,
      tax: s.governance.tax,
      policy: s.governance.policy,
      tribute: s.governance.tribute,
      publicGrain: publicGrain(s),
      militaryReserve: s.governance.reserve,
      houseGrain: s.governance.houseGrain,
      capacity: governanceCapacity(s),
      heldCash: s.governance.heldCash,
      grainPrice: governmentGrainPrice(w, s),
      buildings: Object.entries(GOV_BUILDINGS).map(([id, b]) => ({
        id,
        ...b,
        level: govBuildingLevel(s, id === "workshop" ? "agriWorkshop" : id),
      })),
    },
    ledger,
    courtLedger: court?.last ? structuredClone(court.last) : null,
    vassals: w.settlements
      .filter((s) => govPerson(w, s.owner)?.liege === viewerId)
      .map((s) => ({
        id: s.id,
        name: s.name,
        owner: person(s.owner),
        rate: s.governance.tribute,
        due: s.governance.last?.tributePromised || 0,
        paid: s.governance.last?.tributePaid || 0,
        locked: s.governance.politicalHold,
      })),
    evidence: g.evidence
      .filter((e) => e.knownBy.includes(viewerId))
      .map((e) => ({
        id: e.id,
        person: person(e.personId),
        estateId: e.estateId,
        cash: e.cash,
        turn: e.turn,
        closed: e.closed,
        recovered: e.recovered || 0,
      })),
    records: g.records
      .filter(
        (r) =>
          (r.courtId === court?.actorId || r.courtId === viewerId) &&
          (!r.knownBy || r.knownBy.includes(viewerId)),
      )
      .slice(-40)
      .map(({ knownBy, ...r }) => ({ ...r })),
    politics: d
      ? {
          id: d.id,
          estateId: d.estateId,
          phase: d.phase,
          reasons: [...d.reasons],
          pending: d.pending,
          reformCount: d.reformCount || 0,
          governmentCount: d.governmentCount || 0,
          choices: governmentChoices(w, court),
          actors: Object.values(court.politics.actors).map((a) => ({
            person: person(a.id),
            estateId: a.estateId,
            controller: a.controller,
            grievance: Math.round(a.grievance),
            recognition: a.recognition,
            stance: a.stance,
            pledge: { ...a.pledge },
            contribution: { ...a.contribution },
          })),
          conflict: court.politics.conflict
            ? structuredClone(court.politics.conflict)
            : null,
        }
      : null,
  };
}
export function validateGovernmentState(w) {
  if (!w.governance) return true;
  const holders = new Set(),
    ids = new Set();
  for (const c of Object.values(w.governance.courts)) {
    if (!Number.isFinite(c.cash) || c.cash < 0) throw Error("공공 국고 오류");
    if (!govPerson(w, c.actorId)) throw Error("내정 국가/인물 ID 오류");
    for (const slot of Object.values(c.offices)) {
      if (ids.has(slot.id)) throw Error("관직 ID 중복");
      ids.add(slot.id);
      if (slot.holder) {
        if (holders.has(slot.holder) || !govPerson(w, slot.holder)?.alive)
          throw Error("관직 소유/생존 오류");
        holders.add(slot.holder);
      }
    }
    for (const d of c.politics.disputes) {
      if (ids.has(d.id) || !w.settlements.some((s) => s.id === d.estateId))
        throw Error("청원 ID 오류");
      ids.add(d.id);
    }
    for (const cf of [c.politics.conflict, ...c.politics.archive].filter(
      Boolean,
    ))
      for (const side of ["claim", "government"])
        for (const key of ["cash", "grain"])
          if (!Number.isFinite(cf[side][key]) || cf[side][key] < 0)
            throw Error("분쟁 확정 물자 오류");
  }
  for (const s of w.settlements) {
    const g = s.governance;
    for (const value of [
      g.houseGrain,
      g.reserve,
      g.heldCash,
      s.stock.grain,
      s.treasury,
      s.population,
    ])
      if (!Number.isFinite(value) || value < 0)
        throw Error("내정 영지 재고 오류");
    if (publicGrain(s) < 0 || publicGrain(s) > governanceCapacity(s))
      throw Error("곡창/군량 한도 오류");
  }
  for (const e of w.governance.evidence)
    if (
      !govPerson(w, e.personId) ||
      !w.settlements.some((s) => s.id === e.estateId) ||
      !e.knownBy.every((id) => govPerson(w, id))
    )
      throw Error("감사 증거 ID 오류");
  return true;
}
