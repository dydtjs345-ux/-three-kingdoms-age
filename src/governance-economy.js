import { effectiveStat } from "./people-rules.js?v=0.8.0";
import {
  GOV_OFFICES,
  ensureCourt,
  govPerson,
  govRandom,
  govRecord,
  govBuildingLevel,
  governanceCapacity,
  publicGrain,
  rounded as N,
  clamp,
} from "./governance-state.js?v=0.8.0";

export function governmentOfficer(w, actor, office) {
  const c = w.governance?.courts[actor],
    slot = c?.offices[office],
    p = govPerson(w, slot?.holder);
  return p?.alive && p.age >= 18 && p.faction === govPerson(w, actor)?.faction
    ? p
    : null;
}
export const governmentEffect = (w, actor, office) => {
  const p = governmentOfficer(w, actor, office);
  return p
    ? effectiveStat(w, p, GOV_OFFICES.find((o) => o.id === office).skill) / 100
    : 0;
};
export const governmentTask = (w, actor, office, task) =>
  !!governmentOfficer(w, actor, office) &&
  w.governance.courts[actor].offices[office].task === task;
export function officialIntegrity(p) {
  const t = new Set(p?.traits || []);
  return clamp(
    65 +
      (t.has("honest") ? 25 : 0) +
      (t.has("just") ? 15 : 0) +
      (t.has("diligent") ? 5 : 0) -
      (t.has("greedy") ? 42 : 0) -
      (t.has("deceitful") ? 30 : 0) -
      (t.has("ambitious") ? 12 : 0),
  );
}
export function climateFactor(w, s) {
  const g = w.governance,
    scenario =
      g.scenario === "seasonal"
        ? govRandom(
            { ...w, turn: Math.floor(w.turn / 12) },
            `climate:${s.regionId}`,
          ) < 0.1
          ? "drought"
          : "normal"
        : g.scenario;
  return (
    (0.89 + govRandom(w, `weather:${s.id}`) * 0.22) *
    (scenario === "drought"
      ? 0.36
      : scenario === "border" && s.siege
        ? 0.82
        : 1)
  );
}
export function governmentProductionFactor(w, s) {
  if (!s.governance) return 1;
  return (
    climateFactor(w, s) *
    (s.queue?.remaining > 0 ? 0.94 : 1) *
    (0.72 + (0.28 * s.security) / 100) *
    (1 - Math.max(0, s.unrest - 45) * 0.006) *
    (1 + s.governance.development / 240)
  );
}
export function beginGovernmentMonth(w) {
  if (!w.governance) return;
  const g = w.governance;
  if (g.lastTurn === w.turn) throw Error("같은 월 내정 장부 중복 실행");
  const month = { turn: w.turn, courts: {}, estates: {} };
  g.month = month;
  for (const s of w.settlements) {
    let c = govPerson(w, s.owner);
    const seen = new Set();
    while (c?.alive && !seen.has(c.id)) {
      seen.add(c.id);
      ensureCourt(w, c.id);
      c = govPerson(w, c.liege);
    }
    month.estates[s.id] = {
      openingPublic: publicGrain(s),
      openingReserve: s.governance.reserve,
      openingHouse: s.governance.houseGrain,
      openingLocal: s.treasury,
      openingHeld: s.governance.heldCash,
      openingPopulation: s.population,
      openingStock: { ...s.stock },
    };
  }
  for (const c of Object.values(g.courts)) {
    for (const slot of Object.values(c.offices))
      if (
        slot.holder &&
        !governmentOfficer(
          w,
          c.actorId,
          Object.keys(c.offices).find((k) => c.offices[k] === slot),
        )
      )
        slot.holder = null;
    const r = (month.courts[c.actorId] = {
      turn: w.turn,
      openingCash: c.cash,
      directTax: 0,
      tributeReceived: 0,
      tributePromised: 0,
      tributePaid: 0,
      officialSalaries: 0,
      administratorSalaries: 0,
      legacyMaintenance: 0,
      localAllocation: 0,
      administration: 0,
      withheldRevenue: 0,
      salaries: [],
    });
    if (!govPerson(w, c.actorId)?.alive) continue;
    for (const o of GOV_OFFICES) {
      const p = governmentOfficer(w, c.actorId, o.id);
      if (!p) continue;
      const due = N((o.pay * c.offices[o.id].salary) / 100),
        paid = Math.min(c.cash, due);
      c.cash -= paid;
      p.treasury += paid;
      r.officialSalaries += paid;
      p.loyalty = clamp(
        (p.loyalty ?? 50) +
          (paid >= o.pay ? 0.12 : -0.9 * (1 - paid / o.pay)) +
          (paid > o.pay ? 0.18 : 0),
      );
      r.salaries.push({
        officeId: c.offices[o.id].id,
        personId: p.id,
        due,
        paid,
        unpaid: due - paid,
      });
    }
    if (governmentTask(w, c.actorId, "treasurer", "develop-land")) {
      const cost = N(32 + governmentEffect(w, c.actorId, "treasurer") * 25),
        paid = Math.min(c.cash, cost);
      c.cash -= paid;
      r.administration += paid;
      r.developmentFund = paid === cost;
    }
    if (governmentTask(w, c.actorId, "commander", "training")) {
      const eff = governmentEffect(w, c.actorId, "commander"),
        cost = N(24 + eff * 20);
      if (c.cash >= cost) {
        c.cash -= cost;
        r.administration += cost;
        c.readiness = clamp(c.readiness + eff * 3);
      }
    }
  }
}
export function governmentEstateMonth(w, s, production, baseTax, inputs = {}) {
  const g = s.governance,
    court = ensureCourt(w, s.owner),
    r = w.governance.month.estates[s.id],
    cr = w.governance.month.courts[s.owner];
  const actor = s.owner,
    eff = governmentEffect(w, actor, "treasurer"),
    dipl = governmentEffect(w, actor, "envoy"),
    mil = governmentEffect(w, actor, "commander"),
    intel = governmentEffect(w, actor, "spymaster");
  const harvest = production.grain || 0,
    pop = s.population,
    foodNeed = N(pop * 0.0098),
    oldPopulation = s.population;
  for (const [key, n] of Object.entries(production))
    if (key !== "grain") s.stock[key] += n;
  g.houseGrain += harvest;
  const grainTax = Math.min(N((harvest * g.tax) / 100), g.houseGrain);
  g.houseGrain -= grainTax;
  s.stock.grain += grainTax;
  const reserveFloor = N(
    pop *
      0.01 *
      (g.policy === "store" ? 0.8 : g.policy === "relief" ? 0.08 : 0.35),
  );
  const relief = Math.min(
    Math.max(0, foodNeed - g.houseGrain),
    Math.max(0, publicGrain(s) - reserveFloor),
  );
  s.stock.grain -= relief;
  g.houseGrain += relief;
  const eaten = Math.min(foodNeed, g.houseGrain);
  g.houseGrain -= eaten;
  const hunger = (foodNeed - eaten) / Math.max(1, foodNeed);
  const assessed = N(
    ((baseTax * g.tax) / 15) *
      climateFactor(w, s) *
      (1 + 0.08 * govBuildingLevel(s, "agriWorkshop")) *
      (governmentTask(w, actor, "envoy", "negotiate") ? 1 + 0.2 * dipl : 1),
  );
  const rate = clamp(
    0.65 +
      0.28 * eff +
      (governmentTask(w, actor, "treasurer", "collect-tax") ? 0.1 * eff : 0) -
      hunger * 0.38 -
      (s.satisfaction < 45 ? 0.16 : 0) -
      Math.max(0, s.unrest - 50) * 0.004,
    0,
    1,
  );
  const paidTax = N(assessed * rate),
    unpaid = assessed - paidTax;
  g.arrears += unpaid;
  const f = governmentOfficer(w, actor, "treasurer");
  let theft = 0;
  if (f) {
    let risk =
      Math.max(0, (78 - officialIntegrity(f)) / 100) *
        (0.35 + (100 - (f.loyalty ?? 50)) / 200) +
      Math.max(0, 100 - court.offices.treasurer.salary) / 500;
    if (governmentTask(w, actor, "spymaster", "protect"))
      risk *= 1 - 0.56 * intel;
    if (govRandom(w, `theft:${s.id}`) < clamp(risk * 2.9, 0, 1))
      theft = Math.min(
        paidTax,
        N(
          paidTax *
            clamp(
              risk * (0.55 + govRandom(w, `theft-size:${s.id}`) * 0.45),
              0,
              0.55,
            ),
        ),
      );
    if (theft) {
      f.treasury += theft;
      const existing = w.governance.leaks.find(
        (x) =>
          x.estateId === s.id &&
          x.courtId === actor &&
          x.personId === f.id &&
          !x.discovered,
      );
      if (existing) {
        existing.cash += theft;
        existing.lastTurn = w.turn;
      } else
        w.governance.leaks.push({
          id: `government-leak:${w.nextId++}`,
          estateId: s.id,
          courtId: actor,
          personId: f.id,
          turn: w.turn,
          lastTurn: w.turn,
          cash: theft,
          discovered: false,
        });
    }
  }
  const received = paidTax - theft;
  g.reportedArrears += unpaid + theft;
  let localAllocation = 0,
    administratorSalary = 0;
  if (g.politicalHold) {
    g.heldCash += received;
    cr.withheldRevenue += received;
  } else {
    court.cash += received;
    cr.directTax += received;
    localAllocation = Math.floor(received * 0.1);
    court.cash -= localAllocation;
    s.treasury += localAllocation;
    cr.localAllocation += localAllocation;
    const administrator = govPerson(w, s.administrator);
    if (administrator?.alive && administrator.id !== actor) {
      administratorSalary = Math.min(court.cash, Math.floor(received * 0.25));
      court.cash -= administratorSalary;
      administrator.treasury += administratorSalary;
      cr.administratorSalaries += administratorSalary;
    }
  }
  let transferred = 0;
  if (governmentTask(w, actor, "commander", "military-stores")) {
    transferred = Math.min(
      100 + N(mil * 150),
      Math.max(0, publicGrain(s) - N(pop * 0.012)),
    );
    g.reserve += transferred;
  }
  const storageLoss = Math.min(
    publicGrain(s),
    N(
      publicGrain(s) *
        Math.max(
          0.003,
          0.018 -
            govBuildingLevel(s, "granary") * 0.003 -
            (governmentTask(w, actor, "treasurer", "audit-grain")
              ? 0.01 * eff
              : 0),
        ),
    ),
  );
  s.stock.grain -= storageLoss;
  const overflow = Math.max(0, publicGrain(s) - governanceCapacity(s));
  s.stock.grain -= overflow;
  g.houseGrain += overflow;
  const privateSpoil = N(Math.max(0, g.houseGrain - pop * 0.034) * 0.06);
  g.houseGrain -= privateSpoil;
  s.satisfaction = clamp(
    s.satisfaction +
      (g.tax <= 10 ? 0.4 : g.tax <= 15 ? 0.12 : 0) -
      Math.max(0, g.tax - 15) * 0.15 -
      hunger * 9 +
      (relief > 0 ? 0.38 : 0) -
      (s.queue?.remaining > 0 ? 0.1 : 0),
  );
  s.security = clamp(
    s.security +
      (governmentTask(w, actor, "commander", "garrison") ? mil * 0.68 : 0) +
      (governmentTask(w, actor, "spymaster", "protect") ? intel * 0.25 : 0) +
      (s.satisfaction - 55) * 0.018 -
      hunger * 3,
  );
  s.unrest = clamp(
    s.unrest +
      Math.max(0, 55 - s.satisfaction) * 0.055 +
      Math.max(0, 50 - s.security) * 0.06 +
      hunger * 5 -
      (s.satisfaction > 65 ? 0.32 : 0),
  );
  const growth =
    (hunger > 0.01
      ? -0.0065 * hunger
      : 0.0014 * (0.45 + s.satisfaction / 100)) -
    (s.satisfaction < 45 ? (45 - s.satisfaction) * 0.00013 : 0) -
    (s.security < 35 ? 0.003 : 0);
  s.population = clamp(
    N(
      pop *
        (1 + growth) *
        Math.max(
          0.4,
          1 - (Math.max(0, pop - g.populationCap) / g.populationCap) * 0.03,
        ),
    ),
    0,
    g.populationCap * 1.2,
  );
  s.manpower = Math.max(
    0,
    s.manpower +
      Math.floor(s.population * 0.1) -
      Math.floor(oldPopulation * 0.1),
  );
  if (cr.developmentFund && s.satisfaction >= 40) {
    g.development = clamp(g.development + 0.09 + 0.12 * eff, 0, 95);
    if (s.queue) s.queue.remaining -= 0.3 * eff;
  }
  Object.assign(r, {
    id: s.id,
    ownerId: actor,
    withheld: g.politicalHold,
    harvest,
    foodNeed,
    eaten,
    hunger,
    grainTax,
    relief,
    assessed,
    received,
    unpaid,
    theft,
    localAllocation,
    administratorSalary,
    storageLoss,
    overflow,
    privateSpoil,
    transferred,
    production: { ...production },
    inputs: { ...inputs },
    afterCivilGrain: s.stock.grain,
  });
  s.production = production;
  s.economy.tax = received;
  s.economy.food = harvest;
}
export function consumeGovernmentGrain(s, demand, record = false) {
  const used = Math.min(s.stock.grain, demand);
  s.stock.grain -= used;
  if (s.governance) {
    const reserveUse = Math.min(used, s.governance.reserve);
    s.governance.reserve -= reserveUse;
    if (record)
      s.governance.monthlyReserveUse =
        (s.governance.monthlyReserveUse || 0) + reserveUse;
  }
  return used;
}
export function storeGovernmentGrain(s, amount = 0) {
  s.stock.grain += amount;
  if (s.governance) {
    const overflow = Math.max(0, publicGrain(s) - governanceCapacity(s));
    s.stock.grain -= overflow;
    s.governance.houseGrain += overflow;
  }
}
export function finishGovernmentMonth(w) {
  const g = w.governance;
  if (!g) return;
  const month = g.month;
  for (const s of w.settlements) {
    const r = month.estates[s.id],
      sg = s.governance;
    if (!r.id) continue;
    const totalMilitaryUse = r.afterCivilGrain - s.stock.grain,
      reserveUse = sg.monthlyReserveUse || 0;
    delete sg.monthlyReserveUse;
    Object.assign(r, {
      militaryUse: totalMilitaryUse - reserveUse,
      reserveUse,
      closingPublic: publicGrain(s),
      closingReserve: sg.reserve,
      closingHouse: sg.houseGrain,
      closingLocal: s.treasury,
      closingHeld: sg.heldCash,
      closingPopulation: s.population,
      closingStock: { ...s.stock },
    });
    sg.last = r;
  }
  for (const c of Object.values(g.courts)) {
    const actor = govPerson(w, c.actorId),
      r = month.courts[c.actorId];
    if (!actor?.alive) continue;
    const own = w.settlements.filter((s) => s.owner === actor.id),
      eff = governmentEffect(w, actor.id, "envoy");
    const cost = N(
      12 +
        own.reduce((n, s) => n + s.population, 0) * 0.0015 +
        own.reduce((n, s) => n + Math.max(0, s.unrest - 55) * 0.6, 0),
    );
    const admin = Math.min(c.cash, cost);
    c.cash -= admin;
    r.administration += admin;
    if (governmentTask(w, actor.id, "envoy", "domestic-affairs"))
      for (const slot of Object.values(c.offices)) {
        const p = govPerson(w, slot.holder);
        if (p) p.loyalty = clamp((p.loyalty ?? 50) + 0.1 * eff);
      }
    const liege = govPerson(w, actor.liege),
      // A former landholder's private employer is not a new tributary court.
      // Only actual holdings owe tribute; their entire liege chain was opened
      // by beginGovernmentMonth before any cash/food transaction.
      parent = own.length && liege?.alive ? ensureCourt(w, liege.id) : null;
    if (parent) {
      for (const s of own) {
        const er = s.governance.last,
          sg = s.governance,
          due = N((er.assessed * sg.tribute) / 100),
          willing = clamp(
            ((actor.loyalty ?? 50) + 15) / 100 - er.hunger * 0.6,
            0,
            1,
          );
        const paid = sg.politicalHold
          ? 0
          : Math.min(due, N(due * willing), Math.max(0, c.cash - 90));
        c.cash -= paid;
        parent.cash += paid;
        r.tributePromised += due;
        r.tributePaid += paid;
        month.courts[parent.actorId].tributeReceived += paid;
        Object.assign(er, { tributePromised: due, tributePaid: paid });
        actor.loyalty = clamp(
          (actor.loyalty ?? 50) +
            (governmentTask(w, liege.id, "envoy", "improve-relations")
              ? governmentEffect(w, liege.id, "envoy") * 0.65
              : 0.05) -
            er.hunger * 3 -
            (sg.tribute > 22 ? (sg.tribute - 22) * 0.055 : 0),
        );
      }
    }
    const intel = governmentOfficer(w, actor.id, "spymaster");
    if (intel && governmentTask(w, actor.id, "spymaster", "investigate")) {
      const leak = g.leaks.find(
        (x) =>
          !x.discovered &&
          x.courtId === actor.id &&
          govRandom(w, `audit:${x.id}`) <
            0.12 + (effectiveStat(w, intel, "intrigue") / 100) * 0.55,
      );
      if (leak) {
        leak.discovered = true;
        const e = {
          id: `government-evidence:${w.nextId++}`,
          courtId: actor.id,
          personId: leak.personId,
          estateId: leak.estateId,
          cash: leak.cash,
          turn: w.turn,
          closed: false,
          knownBy: [actor.id, intel.id],
        };
        g.evidence.push(e);
        g.leaks = g.leaks.filter((x) => x.id !== leak.id);
        w.people.secrets.push({
          id: `government-secret:${w.nextId++}`,
          kind: "corruption",
          actorId: leak.personId,
          otherId: actor.id,
          estateId: leak.estateId,
          knownBy: [actor.id, intel.id],
          active: true,
          revealed: false,
          proven: true,
          turn: w.turn,
          evidenceId: e.id,
        });
        govRecord(
          w,
          actor.id,
          "audit",
          `장부 조사에서 실제 부정 수취 ${e.cash}금의 증거를 확보했습니다.`,
          e.estateId,
          e.knownBy,
        );
      }
    }
    if (governmentTask(w, actor.id, "spymaster", "report"))
      for (const s of own)
        if (
          s.satisfaction <
            55 + governmentEffect(w, actor.id, "spymaster") * 15 ||
          s.unrest > 65 - governmentEffect(w, actor.id, "spymaster") * 20
        )
          govRecord(
            w,
            actor.id,
            "report",
            `${s.name} 민심 ${Math.round(s.satisfaction)} · 불만 ${Math.round(s.unrest)}`,
            s.id,
          );
  }
  for (const c of Object.values(g.courts)) {
    const r = month.courts[c.actorId];
    r.endingCash = c.cash;
    c.last = r;
  }
  g.lastTurn = w.turn;
  g.revision++;
  delete g.month;
}
export function validateGovernmentLedger(w) {
  if (!w.governance) return true;
  const eq = (a, b, label) => {
    if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(a - b) > 1e-6)
      throw Error(`내정 회계 불일치: ${label} (${a} != ${b})`);
  };
  for (const s of w.settlements) {
    const r = s.governance.last;
    if (!r) continue;
    eq(
      r.openingPublic +
        r.grainTax -
        r.relief -
        r.transferred -
        r.storageLoss -
        r.overflow -
        r.militaryUse,
      r.closingPublic,
      s.id + ":공공 곡창",
    );
    eq(
      r.openingReserve + r.transferred - r.reserveUse,
      r.closingReserve,
      s.id + ":군량 분류",
    );
    eq(
      r.openingHouse +
        r.harvest -
        r.grainTax +
        r.relief -
        r.eaten +
        r.overflow -
        r.privateSpoil,
      r.closingHouse,
      s.id + ":가구 식량",
    );
    eq(r.openingLocal + r.localAllocation, r.closingLocal, s.id + ":현지 금고");
    eq(
      r.openingHeld + (r.withheld ? r.received : 0),
      r.closingHeld,
      s.id + ":보류금",
    );
    for (const [key, opening] of Object.entries(r.openingStock))
      if (key !== "grain")
        eq(
          opening + (r.production[key] || 0) - (r.inputs[key] || 0),
          r.closingStock[key],
          s.id + ":" + key,
        );
  }
  for (const c of Object.values(w.governance.courts)) {
    const r = c.last;
    if (!r) continue;
    eq(
      r.openingCash +
        r.directTax +
        r.tributeReceived -
        r.tributePaid -
        r.officialSalaries -
        r.administratorSalaries -
        (r.legacyMaintenance || 0) -
        r.localAllocation -
        r.administration,
      r.endingCash,
      c.id + ":공공 재화",
    );
  }
  return true;
}
