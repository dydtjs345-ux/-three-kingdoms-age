import { person } from "./people-state.js?v=0.8.0";
// Additive schema6 state. These are real public accounts, never copies of private
// character money or of settlement stocks. Upgrading does not move any balance.
export const GOV_OFFICES = [
  {
    id: "treasurer",
    name: "재정관",
    skill: "stewardship",
    pay: 16,
    tasks: [
      ["collect-tax", "세입 정리"],
      ["develop-land", "영지 개발"],
      ["audit-grain", "곡창 관리"],
    ],
  },
  {
    id: "envoy",
    name: "외교관",
    skill: "charisma",
    pay: 12,
    tasks: [
      ["negotiate", "교역 협상"],
      ["improve-relations", "봉신 중재"],
      ["domestic-affairs", "궁정 교섭"],
    ],
  },
  {
    id: "commander",
    name: "군사관",
    skill: "command",
    pay: 14,
    tasks: [
      ["garrison", "치안 순찰"],
      ["military-stores", "군량 비축"],
      ["training", "수비 준비"],
    ],
  },
  {
    id: "spymaster",
    name: "첩보관",
    skill: "intrigue",
    pay: 12,
    tasks: [
      ["investigate", "장부 감사"],
      ["protect", "관청 감찰"],
      ["report", "민심 보고"],
    ],
  },
];
export const GOV_BUILDINGS = {
  irrigation: { name: "수로·저수지", cash: 480, timber: 150, turns: 5 },
  granary: { name: "공공 곡창", cash: 320, timber: 110, turns: 4 },
  market: { name: "장시 정비", cash: 360, timber: 100, turns: 4 },
  workshop: { name: "철제 농기구 공방", cash: 430, timber: 130, turns: 5 },
};
export const clamp = (n, a = 0, b = 100) => Math.max(a, Math.min(b, n));
export const rounded = (n) => Math.max(0, Math.round(n));
export const govPerson = (w, id) => person(w, id);
export function ensureCourt(w, id) {
  if (!id || !govPerson(w, id)?.alive) return null;
  const g = w.governance;
  return (g.courts[id] ??= {
    id: `council:${id}`,
    actorId: id,
    cash: 0,
    readiness: 0,
    offices: Object.fromEntries(
      GOV_OFFICES.map((o) => [
        o.id,
        {
          id: `council-office:${id}:${o.id}`,
          holder: null,
          task: o.tasks[0][0],
          salary: 100,
        },
      ]),
    ),
    last: null,
    politics: {
      active: null,
      disputes: [],
      actors: {},
      cooldown: 0,
      conflict: null,
      archive: [],
    },
  });
}
export function initializeGovernance(
  w,
  { seed = w.rng, scenario = "seasonal" } = {},
) {
  if (w.governance) return w;
  if (!w.people) throw Error("실제 인물 캠페인이 필요합니다.");
  if (!["seasonal", "normal", "drought", "border"].includes(scenario))
    throw Error("기후 설정 오류");
  w.governance = {
    version: 1,
    revision: 0,
    seed: seed >>> 0,
    scenario,
    lastTurn: w.turn,
    courts: {},
    evidence: [],
    leaks: [],
    receipts: {},
    records: [],
  };
  for (const s of w.settlements) {
    s.governance = {
      tax: 15,
      policy: "balanced",
      houseGrain: 0,
      grainCap: Math.max(s.stock.grain, Math.ceil(s.population * 0.04) + 100),
      populationCap: Math.max(1000, s.population * 1.5),
      development: 0,
      reserve: 0,
      heldCash: 0,
      politicalHold: false,
      tribute: 22,
      arrears: 0,
      reportedArrears: 0,
      last: null,
    };
    let c = govPerson(w, s.owner);
    const seen = new Set();
    while (c?.alive && !seen.has(c.id)) {
      seen.add(c.id);
      ensureCourt(w, c.id);
      c = govPerson(w, c.liege);
    }
  }
  return w;
}
export const govBuildingLevel = (s, type) =>
  [...s.slots, ...(s.legacyBuildings || [])]
    .filter((b) => b?.type === type)
    .reduce((n, b) => n + b.level, 0);
export function governanceCapacity(s) {
  return s.governance.grainCap + govBuildingLevel(s, "granary") * 1500;
}
export const publicGrain = (s) => s.stock.grain - (s.governance?.reserve || 0);
export function govRandom(w, salt) {
  let a = (w.governance.seed + Math.imul(w.turn + 1, 0x9e3779b9)) >>> 0;
  for (const ch of String(salt))
    a = Math.imul(a ^ ch.charCodeAt(0), 0x85ebca6b) >>> 0;
  a ^= a >>> 16;
  a = Math.imul(a, 0x7feb352d);
  a ^= a >>> 15;
  a = Math.imul(a, 0x846ca68b);
  a ^= a >>> 16;
  return (a >>> 0) / 4294967296;
}
export function govRecord(
  w,
  courtId,
  kind,
  text,
  estateId = null,
  knownBy = null,
) {
  w.governance.records.push({
    id: `government-record:${w.nextId++}`,
    turn: w.turn,
    courtId,
    kind,
    text,
    estateId,
    knownBy,
  });
  if (w.governance.records.length > 240) w.governance.records.shift();
}
export function transferGovernmentAuthority(w, from, to) {
  const g = w.governance;
  if (!g) return;
  for (const s of w.settlements)
    if (s.governance?.controllerId === from) s.governance.controllerId = to;
  for (const court of Object.values(g.courts))
    for (const slot of Object.values(court.offices))
      if (slot.holder === from) slot.holder = null;
  const old = g.courts[from];
  if (!old) return;
  const next = ensureCourt(w, to),
    amount = old.cash;
  next.cash += amount;
  old.cash = 0;
  for (const o of GOV_OFFICES) {
    if (!next.offices[o.id].holder && old.offices[o.id].holder)
      next.offices[o.id] = { ...old.offices[o.id], id: next.offices[o.id].id };
    old.offices[o.id].holder = null;
  }
  for (const ev of g.evidence)
    if (ev.courtId === from) {
      ev.courtId = to;
      if (!ev.knownBy.includes(to)) ev.knownBy.push(to);
    }
  for (const leak of g.leaks) if (leak.courtId === from) leak.courtId = to;
  // Public disputes and committed stores follow the actual, already validated
  // successor. No title, private wealth or ownership is changed by this helper.
  if (old.politics.active) {
    next.politics.disputes.push(...old.politics.disputes);
    if (!next.politics.active) next.politics.active = old.politics.active;
    Object.assign(next.politics.actors, old.politics.actors);
    if (old.politics.conflict)
      next.politics.archive.push(old.politics.conflict);
    next.politics.archive.push(...old.politics.archive);
    old.politics.active = null;
    old.politics.disputes = [];
    old.politics.conflict = null;
    old.politics.archive = [];
    old.politics.actors = {};
  }
  govRecord(
    w,
    to,
    "public-succession",
    `공공 계정 ${amount}금의 관리권 승계 · 개인 재산과 구분`,
  );
  old.successorId = to;
  g.revision++;
}
