import { FACTIONS } from "./data.js?v=0.8.0";
import {
  legacyTrait,
  normalizeTraits,
  TRAITS,
  TRAIT_BY_ID,
} from "./people-rules.js?v=0.8.0";
const indices = new WeakMap();
export function peopleIndex(w) {
  let x = indices.get(w);
  if (!x || x.list !== w.characters || x.n !== w.characters.length) {
    x = {
      list: w.characters,
      n: w.characters.length,
      map: new Map(w.characters.map((c) => [c.id, c])),
    };
    indices.set(w, x);
  }
  return x.map;
}
export const person = (w, id) => peopleIndex(w).get(id);
export const alive = (w, id) => !!person(w, id)?.alive;
export const clamp = (n, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, n));
export function peopleRandom(w) {
  let t = (w.people.rng += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  w.people.rng >>>= 0;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const ageAt = (w, c) =>
  Math.max(0, Math.floor((w.turn - c.birthTurn) / 12));
const hash = (s) =>
  [...s].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 17);
export function initializePeople(w, { population = 0 } = {}) {
  if (w.people) return w;
  w.people = {
    revision: 1,
    rng: (w.rng ^ 0xa07d710) >>> 0,
    cursor: 0,
    turn: w.turn,
    stats: {
      initial: w.characters.filter((c) => c.alive).length,
      births: 0,
      deaths: 0,
      marriages: 0,
      educated: 0,
      npcDecisions: 0,
      npcEvents: 0,
      successions: 0,
    },
    secrets: [],
    rebellions: [],
    factions: [],
    heirChoices: null,
    observer: false,
    history: [],
  };
  for (const c of w.characters) {
    const h = hash(c.id);
    c.birthTurn ??= w.turn - (c.age || 0) * 12;
    c.sex ??= /^[rvhlmg][0-6]$/.test(c.id) ? "m" : h % 2 ? "f" : "m";
    c.traits ??= [legacyTrait[c.personality]].filter(Boolean);
    const unknown = c.traits.filter((t) => !TRAIT_BY_ID[t]);
    c.traits = [
      ...normalizeTraits(c.traits, {
        npc: c.id !== w.player,
        allowContradictions: c.id === w.player && c.cheat === true,
      }),
      ...unknown,
    ];
    c.intrigue ??= 35 + (h % 31);
    c.stewardship ??= c.logistics || 40;
    c.learning ??= 35 + ((h >>> 3) % 31);
    c.stress ??= 10;
    c.health ??= 70;
    c.prestige ??= 0;
    c.legitimacy ??= 60;
    c.loyalty ??= 60;
    c.spouses = [...new Set(c.spouses || [])];
    c.parents = [...new Set(c.parents || (c.parent ? [c.parent] : []))];
    c.children = [...new Set(c.children || [])];
    c.homeEstateId ??=
      w.settlements.find((s) => s.owner === c.id || s.administrator === c.id)
        ?.id ||
      w.settlements.find((s) => person(w, s.owner)?.faction === c.faction)?.id;
  }
  // Reconcile only recorded legal family. Never fabricate legacy relatives.
  for (const c of w.characters)
    for (const id of c.parents) {
      const p = person(w, id);
      if (p && !p.children.includes(c.id)) p.children.push(c.id);
    }
  for (const c of w.characters)
    for (const id of c.children) {
      const p = person(w, id);
      if (p && !p.parents.includes(c.id)) p.parents.push(c.id);
    }
  for (const [f, nation] of FACTIONS.entries())
    if (population > 0 && !person(w, "g" + f)) {
      const king = person(w, "r" + f);
      if (king)
        w.characters.push({
          ...structuredClone(king),
          id: "g" + f,
          name: nation.name + " 무장",
          officeType: "commander",
          liege: king.id,
          treasury: 500,
          parents: [],
          children: [],
          spouses: [],
          historicalId: null,
        });
    }
  const pools = Object.fromEntries(
    [
      "personality",
      "innate",
      "genetic",
      "education",
      "combat",
      "health",
      "lifestyle",
    ].map((k) => [k, TRAITS.filter((t) => t.category === k).map((t) => t.id)]),
  );
  const pick = (a) => a[Math.floor(peopleRandom(w) * a.length)];
  const before = w.characters.length;
  while (w.characters.length < population) {
    const i = w.characters.length - before,
      f = i % FACTIONS.length,
      nation = FACTIONS[f],
      home = w.settlements.filter(
        (s) => person(w, s.owner)?.faction === nation.id,
      )[
        i %
          w.settlements.filter((s) => person(w, s.owner)?.faction === nation.id)
            .length
      ];
    const age = 18 + Math.floor(peopleRandom(w) * 43),
      traits = normalizeTraits(
        [
          pick(pools.personality),
          pick(pools.personality),
          pick(pools.personality),
          pick(pools.genetic),
          pick(pools.education),
          ...(peopleRandom(w) < 0.45 ? [pick(pools.innate)] : []),
          ...(peopleRandom(w) < 0.5 ? [pick(pools.lifestyle)] : []),
        ],
        { npc: true },
      );
    w.characters.push({
      id: `npc:${w.nextId++}`,
      name: `${["솔", "연", "하", "진", "온", "설", "서"][f]}${i + 1}`,
      faction: nation.id,
      alive: true,
      sex: i % 2 ? "f" : "m",
      birthTurn: w.turn - age * 12,
      age,
      treasury: 80,
      personality: "가상 인물",
      traits,
      martial: 25 + Math.floor(peopleRandom(w) * 45),
      command: 25 + Math.floor(peopleRandom(w) * 45),
      tactics: 35,
      logistics: 40,
      charisma: 35 + Math.floor(peopleRandom(w) * 35),
      intrigue: 25 + Math.floor(peopleRandom(w) * 40),
      stewardship: 35 + Math.floor(peopleRandom(w) * 35),
      learning: 35 + Math.floor(peopleRandom(w) * 35),
      stress: 10,
      health: 70,
      prestige: 0,
      legitimacy: 50,
      loyalty: 60,
      influence: 10,
      experience: 0,
      arrears: 0,
      officeType: "courtier",
      liege: `r${f}`,
      homeEstateId: home?.id,
      spouses: [],
      parents: [],
      children: [],
      traditions: [nation.id],
      dynastyId: `house:npc:${Math.floor(i / 6)}`,
      history: { kind: "fictional" },
    });
  }
  w.people.stats.initial = w.characters.filter((c) => c.alive).length;
  w.version = 6;
  w.encounters ??= {
    revision: 1,
    next: 1,
    cursor: 0,
    pending: null,
    queue: [],
    resolved: {},
    cooldowns: {},
    seen: {},
    tokens: {},
    facts: {},
    journal: [],
    stats: { opened: 0, resolved: 0, npc: 0 },
  };
  return w;
}
export function validatePeople(w) {
  if (!w.people) return;
  const ids = new Set(w.characters.map((c) => c.id));
  if (ids.size !== w.characters.length) throw Error("인물 ID 중복");
  for (const c of w.characters) {
    if (
      !Number.isFinite(c.birthTurn) ||
      !Number.isFinite(c.treasury) ||
      c.treasury < 0 ||
      !["m", "f"].includes(c.sex)
    )
      throw Error("인물 기본 정보 손상");
    if (
      c.alive &&
      c.id !== w.player &&
      (c.traits || []).filter((t) => TRAIT_BY_ID[t]?.category === "personality")
        .length > 3
    )
      throw Error("NPC 성격 제한 초과");
    for (const p of c.parents)
      if (!ids.has(p) || !person(w, p).children.includes(c.id))
        throw Error("부모·자녀 참조 손상");
    for (const id of c.spouses)
      if (
        !ids.has(id) ||
        !person(w, id).spouses.includes(c.id) ||
        (c.alive && !person(w, id).alive)
      )
        throw Error("혼인 참조 손상");
    if (c.liege === c.id) throw Error("자기 자신을 주군으로 참조");
  }
  for (const s of w.settlements)
    if (!person(w, s.owner)?.alive || !person(w, s.administrator)?.alive)
      throw Error("사망한 영지 관리자");
  const stats = w.people.stats,
    living = w.characters.filter((c) => c.alive).length;
  if (stats.initial + stats.births - stats.deaths !== living)
    throw Error("인구 회계 불일치");
}
