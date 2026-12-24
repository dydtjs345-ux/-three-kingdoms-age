import { addExpansionSites } from "./world-expansion.js?v=0.8.0";
import { initializeHierarchy } from "./hierarchy.js?v=0.8.0";
import { initializeTerritory } from "./territory.js?v=0.8.0";
import {
  FACTIONS,
  SETTLEMENTS,
  EDGES,
  RESOURCES,
  UNITS,
} from "./data.js?v=0.8.0";
import { applyGeography } from "./geography.js?v=0.8.0";
import { REGIONAL_ANCHORS } from "./regions.js?v=0.8.0";
import { foundationFields, canManage } from "./settlements.js?v=0.8.0";
import { LOCATIONS, project } from "./geography.js?v=0.8.0";
export { canManage };
export function makeUnit(w, type, home, extra = {}) {
  return {
    id: `u${w.nextId++}`,
    type,
    home,
    strength: 100,
    wounded: 0,
    experience: 0,
    ...extra,
  };
}
export function createWorld(
  player = "r0",
  seed = 400,
  { expanded = true } = {},
) {
  const w = {
    version: 4,
    mapRevision: 3,
    regions: [],
    dynasties: [],
    offices: [],
    titles: [],
    roads: {},
    movementRules: {
      baseSpeed: 675,
      terrainCost: { plain: 1, forest: 1.2, mountain: 1.6 },
      roadCost: 0.85,
      unitSpeed: { foot: 1, mounted: 1.4, heavy: 0.85, gaema: 0.9 },
    },
    settings: { demography: true },
    demography: { migrationPool: 25000 },
    treaties: {},
    rng: seed,
    nextId: 1,
    year: 400,
    month: 3,
    turn: 0,
    player,
    characters: [],
    settlements: [],
    armies: [],
    relations: {},
    wars: {},
    log: ["서기 400년. 새로운 왕조의 시대가 열렸습니다."],
    pendingBattle: null,
    resolvedBattles: [],
    mercPools: { wa: 600, regional: 800 },
    ended: false,
  };
  (expanded ? FACTIONS : FACTIONS.slice(0, 6)).forEach((f, i) => {
    const base = {
      faction: f.id,
      alive: true,
      treasury: 6500,
      age: 30 + i * 3,
      personality: ["대담", "신중", "완고"][i % 3],
      martial: 55 + i * 4,
      command: 62 + i * 3,
      tactics: 52 + i * 5,
      logistics: 60,
      charisma: 65,
      experience: 0,
      traditions: [f.tradition],
      children: [`h${i}`],
      parent: null,
      liege: null,
      arrears: 0,
      influence: 20,
      spouses: [],
      dynastyId: `house:${f.id}:royal`,
      officeType: "king",
    };
    w.characters.push(
      { ...base, id: `r${i}`, name: f.ruler },
      {
        ...base,
        id: `v${i}`,
        name: [
          "을지헌",
          "진가모",
          "석도",
          "이솔",
          "모용호",
          "우루",
          "왜 연합 대리인",
        ][i],
        treasury: 2400,
        children: [],
        liege: `r${i}`,
        age: 27,
      },
      {
        ...base,
        id: `h${i}`,
        name: `${f.ruler}의 후계`,
        treasury: 0,
        age: 17,
        children: [],
        parent: `r${i}`,
        liege: `r${i}`,
      },
    );
  });
  for (let f = 0; f < (expanded ? FACTIONS.length : 6); f++) {
    const king = w.characters.find((c) => c.id === `r${f}`),
      v = w.characters.find((c) => c.id === `v${f}`),
      h = w.characters.find((c) => c.id === `h${f}`);
    v.officeType = "governor";
    v.dynastyId = `house:${king.faction}:governor`;
    h.officeType = "heir";
    for (const [prefix, name, type, liege] of [
      ["l", "성주", "castellan", v.id],
      ["m", "촌장", "administrator", `l${f}`],
    ])
      w.characters.push({
        ...structuredClone(v),
        id: prefix + f,
        name: FACTIONS[f].ruler + "의 " + name,
        officeType: type,
        liege,
        treasury: 2400,
        children: [],
        parent: null,
        dynastyId: `house:${king.faction}:${type}`,
      });
    for (const role of ["royal", "governor", "castellan", "administrator"])
      w.dynasties.push({
        id: `house:${king.faction}:${role}`,
        name: `${FACTIONS[f].name} ${role === "royal" ? "왕가" : role === "governor" ? "총독가" : role === "castellan" ? "성주가" : "향리 가문"}`,
        faction: king.faction,
        prestige: role === "royal" ? 100 : 10,
      });
    for (let r = 0; r < 4; r++)
      w.regions.push({
        id: `region:${king.faction}:${r}`,
        name: `${FACTIONS[f].name} ${["중심", "서부", "남부", "변경"][r]} 관할`,
        faction: king.faction,
        governor: v.id,
      });
  }
  SETTLEMENTS.forEach((d, i) => {
    const [id, name, f, x, y, terrain, natural, level, type, coast = false] = d;
    const stock = Object.fromEntries(
      RESOURCES.map((r) => [
        r,
        r === "grain" ? 1800 : r === "horses" ? 90 : 120,
      ]),
    );
    const s = {
      id,
      name,
      x,
      y,
      terrain,
      natural,
      coast,
      owner: i % 4 === 3 ? `v${f}` : `r${f}`,
      culture: FACTIONS[f].tradition,
      population: 4200 + (i % 4) * 450,
      manpower: 420 + (i % 4) * 45,
      stock,
      slots: [
        { type: "farm", level: 1 },
        { type: "barracks", level: 2 },
        null,
        null,
      ],
      queue: null,
      recruitQueue: [],
      fort: { level, type },
      siege: null,
      unrest: 0,
      neighbors: [],
    };
    if (i % 4 === 0) s.slots[2] = { type: "market", level: 1 };
    if (natural.includes("horses")) s.slots[3] = { type: "stable", level: 1 };
    if (natural.includes("iron") && !s.slots[3])
      s.slots[3] = { type: "smithy", level: 1 };
    w.settlements.push(s);
    foundationFields(s, i);
    s.geo = LOCATIONS[s.id];
    s.forces.reserve = ["light", "spear", i % 4 === 0 ? "archer" : "light"].map(
      (type) => makeUnit(w, type, s.id, { owner: s.owner }),
    );
    s.forces.garrison = s.fort.level
      ? [makeUnit(w, "spear", s.id, { owner: s.owner, strength: 50 })]
      : [];
    s.manpower = Math.max(
      0,
      Math.floor(s.population * 0.1) - 350 + (s.fort.level ? 0 : 50),
    );
  });
  const kindCycle = [
    "smallVillage",
    "largeVillage",
    "town",
    "castle",
    "mountainFort",
    "fortress",
    "gate",
    "port",
  ];
  for (let f = 0; f < 6; f++)
    for (let j = 0; j < 18; j++) {
      const anchor = REGIONAL_ANCHORS[f][j % 6],
        fiction = j >= 6,
        id = fiction ? `village_${f}_${j - 5}` : anchor[0],
        name = fiction
          ? `${["솔내", "돌샘", "들녘", "북곡", "동평", "하천"][j % 6]} ${j < 12 ? "마을" : "취락"}`
          : anchor[1];
      const geo = fiction
          ? [
              anchor[2] + (j < 12 ? -0.23 : 0.25),
              anchor[3] + (j % 2 ? 0.2 : -0.23),
            ]
          : [anchor[2], anchor[3]],
        stage = fiction
          ? j === 12
            ? 1
            : 0
          : j === 3
            ? 3
            : [0, 2, 5].includes(j)
              ? 2
              : 1,
        site =
          !fiction && j === 0
            ? "fortress"
            : !fiction && j === 1
              ? "gate"
              : !fiction && j === 4
                ? "mountainFort"
                : null;
      const owner = j < 6 ? `v${f}` : j < 12 ? `l${f}` : `r${f}`,
        administrator = j === 6 ? `m${f}` : `admin_${id}`,
        population = fiction
          ? stage
            ? 1800
            : 1200
          : stage === 3
            ? 8000
            : stage === 2
              ? 3600
              : 1800;
      const natural =
        j % 3 === 0
          ? ["grain", "timber", "iron"]
          : j % 3 === 1
            ? ["grain", "stone", "horses"]
            : ["grain", "timber", "fish"];
      const s = {
        id,
        name,
        geo,
        x: 0,
        y: 0,
        owner,
        administrator,
        culture: FACTIONS[f].tradition,
        terrain: j % 3 === 0 ? "plain" : j % 3 === 1 ? "mountain" : "forest",
        natural,
        population,
        manpower: Math.floor(population * 0.1),
        coast: j % 6 === 5,
        stock: Object.fromEntries(
          RESOURCES.map((r) => [r, r === "grain" ? 1200 : 80]),
        ),
        slots: [
          { type: "farm", level: 1 },
          { type: "barracks", level: 1 },
          null,
          null,
        ],
        queue: null,
        recruitQueue: [],
        fort: {
          level: site ? 1 : 0,
          type: j % 3 === 1 ? "mountain" : "earthen",
        },
        siege: null,
        unrest: 0,
        neighbors: [],
        settlementType:
          site ||
          (!fiction && j % 6 === 5
            ? "port"
            : ["smallVillage", "largeVillage", "town", "city"][stage]),
        development: { stage, investment: 0, lastInvestment: -1 },
        history: {
          kind: fiction ? "fictional" : "geographic-reference",
          periodVerified: false,
          note: fiction
            ? "게임을 위한 가상 취락"
            : "실제 지리 위치 참고; 서기400년 명칭·정치 소속 미확인",
        },
      };
      foundationFields(s, j);
      while (s.slots.length < [4, 6, 8, 10][stage]) s.slots.push(null);
      if (!fiction)
        s.forces.reserve = [makeUnit(w, "light", id, { owner, strength: 100 })];
      if (site)
        s.forces.garrison = [makeUnit(w, "spear", id, { owner, strength: 50 })];
      s.manpower -= (!fiction ? 100 : 0) + (site ? 50 : 0);
      if (administrator !== `m${f}`) {
        const base = w.characters.find((c) => c.id === `m${f}`);
        w.characters.push({
          ...structuredClone(base),
          id: administrator,
          name: name + " 관리",
          liege: owner,
          officeType: "administrator",
          treasury: 1200,
        });
      }
      w.settlements.push(s);
    }
  if (expanded) addExpansionSites(w);
  applyGeography(w);
  for (const s of w.settlements.slice(0, 24)) {
    const stage =
      s.mapKind === "capital"
        ? 3
        : s.mapKind === "city"
          ? 2
          : s.fort.level
            ? 1
            : 0;
    s.development.stage = stage;
    s.settlementType =
      s.mapKind === "capital"
        ? "capital"
        : s.mapKind === "fort"
          ? "mountainFort"
          : s.fort.level > 1
            ? "castle"
            : s.coast
              ? "port"
              : ["smallVillage", "largeVillage", "town", "city"][stage];
    while (s.slots.length < [4, 6, 8, 10][stage]) s.slots.push(null);
    s.population = Math.max(
      s.population,
      stage === 3 ? 10000 : stage === 2 ? 6000 : 0,
    );
    s.manpower =
      Math.floor(s.population * 0.1) -
      s.forces.reserve.reduce((n, u) => n + u.strength, 0) -
      s.forces.garrison.reduce((n, u) => n + u.strength, 0);
  }
  for (const [a, b] of EDGES) {
    w.settlements[a].neighbors.push(w.settlements[b].id);
    w.settlements[b].neighbors.push(w.settlements[a].id);
  }
  for (let i = 0; i < 6; i++)
    w.relations[`v${i}>r${i}`] = FACTIONS[i].vassal || 0;
  // Every new site has 3 nearby same-realm links; the original inter-realm routes remain.
  for (const s of w.settlements) {
    const candidates = w.settlements
      .filter((t) => t.id !== s.id && t.culture === s.culture)
      .sort(
        (a, b) =>
          Math.hypot(s.x - a.x, s.y - a.y) - Math.hypot(s.x - b.x, s.y - b.y),
      );
    for (const t of candidates.slice(0, 3)) {
      if (!s.neighbors.includes(t.id)) s.neighbors.push(t.id);
      if (!t.neighbors.includes(s.id)) t.neighbors.push(s.id);
    }
  }
  // Join remote same-culture clusters; island realms remain separate from the mainland.
  if (expanded)
    for (const f of FACTIONS) {
      const sites = w.settlements.filter((s) => s.culture === f.id),
        connected = new Set(sites.slice(0, 1).map((s) => s.id));
      while (connected.size < sites.length) {
        let pair = null,
          distance = Infinity;
        for (const a of sites.filter((s) => connected.has(s.id)))
          for (const b of sites.filter((s) => !connected.has(s.id))) {
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (d < distance) {
              distance = d;
              pair = [a, b];
            }
          }
        if (!pair) break;
        const [a, b] = pair;
        if (!a.neighbors.includes(b.id)) a.neighbors.push(b.id);
        if (!b.neighbors.includes(a.id)) b.neighbors.push(a.id);
        connected.add(b.id);
      }
    }
  for (const s of w.settlements) {
    s.tradeRoutes = s.neighbors.slice(0, 3);
    for (const n of s.tradeRoutes)
      w.roads[[s.id, n].sort().join(":")] = { kind: "track", quality: 1 };
    w.titles.push({
      id: `title:${s.id}`,
      settlement: s.id,
      holder: s.owner,
      administrator: s.administrator,
    });
  }
  for (const c of w.characters) {
    c.parents = c.parent ? [c.parent] : [];
    c.officeId = `office:${c.id}`;
    w.offices.push({
      id: c.officeId,
      holder: c.id,
      type: c.officeType,
      liege: c.liege,
      jurisdiction: w.settlements
        .filter((s) => s.administrator === c.id || s.owner === c.id)
        .map((s) => s.id),
    });
  }
  initializeTerritory(applyGeography(w));
  if (expanded) initializeHierarchy(w, { newCampaign: true });
  return w;
}
export const settlement = (w, id) => w.settlements.find((s) => s.id === id);
export const army = (w, id) => w.armies.find((a) => a.id === id);
export const allUnits = (w) => [
  ...w.armies.flatMap((a) => a.units),
  ...w.settlements.flatMap((s) =>
    Object.values(s.forces || {})
      .filter(Array.isArray)
      .flat(),
  ),
];
export const ownedUnits = (w, owner) =>
  allUnits(w).filter(
    (u) =>
      u.owner === owner ||
      (!u.owner &&
        w.armies.some((a) => a.owner === owner && a.units.includes(u))),
  );
export const strength = (a) => a.units.reduce((n, u) => n + u.strength, 0);
export function armyAt(w, owner, location) {
  // Query only: looking up an empty estate must never mobilize a corps.
  return w.armies.find(
    (a) => a.owner === owner && a.location === location && !a.order,
  );
}
export function ownerFaction(w, owner) {
  return w.characters.find((c) => c.id === owner)?.faction;
}
export function sameRealm(w, a, b) {
  if (a === b) return true;
  const ca = w.characters.find((c) => c.id === a),
    cb = w.characters.find((c) => c.id === b);
  return ca?.faction === cb?.faction;
}
export function availablePopulation(w, s) {
  const used =
    allUnits(w)
      .filter((u) => u.home === s.id && !u.merc)
      .reduce((n, u) => n + u.strength + u.wounded, 0) +
    s.recruitQueue.filter((q) => !q.merc).reduce((n, q) => n + q.count, 0);
  return Math.max(0, Math.floor(s.population * 0.1) - used);
}
