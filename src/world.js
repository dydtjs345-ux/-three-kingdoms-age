import {
  FACTIONS,
  SETTLEMENTS,
  EDGES,
  RESOURCES,
  UNITS,
} from "./data.js?v=0.2-terrain-1";
import { applyGeography } from "./geography.js?v=0.2-terrain-1";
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
export function createWorld(player = "r0", seed = 400) {
  const w = {
    version: 2,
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
  FACTIONS.forEach((f, i) => {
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
    };
    w.characters.push(
      { ...base, id: `r${i}`, name: f.ruler },
      {
        ...base,
        id: `v${i}`,
        name: ["을지헌", "진가모", "석도", "이솔", "모용호", "우루"][i],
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
    const army = {
      id: `a${w.nextId++}`,
      owner: s.owner,
      commander: s.owner,
      location: id,
      units: [],
      order: null,
    };
    for (const t of ["light", "spear", i % 4 === 0 ? "archer" : "light"]) {
      army.units.push(makeUnit(w, t, id));
      s.manpower -= 100;
    }
    w.armies.push(army);
  });
  for (const [a, b] of EDGES) {
    w.settlements[a].neighbors.push(w.settlements[b].id);
    w.settlements[b].neighbors.push(w.settlements[a].id);
  }
  for (let i = 0; i < 6; i++)
    w.relations[`v${i}>r${i}`] = FACTIONS[i].vassal || 0;
  for (let i = 0; i < 6; i++)
    for (let j = i + 1; j < 6; j++)
      w.wars[[FACTIONS[i].id, FACTIONS[j].id].sort().join(":")] = true;
  return applyGeography(w);
}
export const settlement = (w, id) => w.settlements.find((s) => s.id === id);
export const army = (w, id) => w.armies.find((a) => a.id === id);
export const strength = (a) => a.units.reduce((n, u) => n + u.strength, 0);
export function armyAt(w, owner, location) {
  let a = w.armies.find(
    (a) => a.owner === owner && a.location === location && !a.order,
  );
  if (!a) {
    a = {
      id: `a${w.nextId++}`,
      owner,
      commander: owner,
      location,
      units: [],
      order: null,
    };
    w.armies.push(a);
  }
  return a;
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
    w.armies
      .flatMap((a) => a.units)
      .filter((u) => u.home === s.id && !u.merc)
      .reduce((n, u) => n + u.strength + u.wounded, 0) +
    s.recruitQueue.filter((q) => !q.merc).reduce((n, q) => n + q.count, 0);
  return Math.max(0, Math.floor(s.population * 0.1) - used);
}
