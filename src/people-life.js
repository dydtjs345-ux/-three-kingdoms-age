import {
  person,
  alive,
  peopleRandom,
  ageAt,
  clamp,
} from "./people-state.js?v=0.7.0";
import { transferGovernmentAuthority } from "./governance-state.js?v=0.7.0";
import {
  TRAITS,
  TRAIT_BY_ID,
  normalizeTraits,
  traitModifiers,
  effectiveSkills,
} from "./people-rules.js?v=0.7.0";
import { inheritTraits } from "./people/traits.mjs";
const fail = (error) => ({ ok: false, error });
export const legalKin = (w, a, b) => {
  if (!a || !b) return false;
  if (a.id === b.id) return true;
  const ancestors = (c) => {
    const out = new Set();
    let layer = c.parents || [];
    for (let i = 0; i < 3; i++) {
      for (const id of layer) out.add(id);
      layer = layer.flatMap((id) => person(w, id)?.parents || []);
    }
    return out;
  };
  const aa = ancestors(a),
    bb = ancestors(b);
  return aa.has(b.id) || bb.has(a.id) || [...aa].some((id) => bb.has(id));
};
export function opinion(w, a, b) {
  const c = person(w, a),
    d = person(w, b);
  if (!c || !d) return 0;
  const ma = traitModifiers(c.traits),
    mb = traitModifiers(d.traits);
  const shared = (c.traits || []).filter(
    (t) => d.traits?.includes(t) && TRAIT_BY_ID[t]?.category === "personality",
  ).length;
  return clamp(
    (w.relations[`${a}>${b}`] || 0) +
      (ma.opinion || 0) +
      (mb.opinion || 0) * 0.4 +
      shared * 3,
    -100,
    100,
  );
}
export function changeOpinion(w, a, b, n) {
  const k = `${a}>${b}`;
  w.relations[k] = clamp((w.relations[k] || 0) + n, -100, 100);
}
export function marryPeople(
  w,
  actorId,
  targetId,
  { arrangedBy = actorId } = {},
) {
  const a = person(w, actorId),
    b = person(w, targetId),
    authority = person(w, arrangedBy);
  if (
    !w.people ||
    !a?.alive ||
    !b?.alive ||
    a.id === b.id ||
    a.age < 18 ||
    b.age < 18 ||
    a.spouses.length ||
    b.spouses.length ||
    legalKin(w, a, b)
  )
    return fail("성인·생존·미혼·비근친 당사자가 필요합니다.");
  if (
    arrangedBy !== actorId &&
    !a.parents.includes(arrangedBy) &&
    a.liege !== arrangedBy
  )
    return fail("혼인 제안 권한이 없습니다.");
  if (!authority?.alive) return fail("제안자가 사망했습니다.");
  const acceptance = clamp(
    0.55 +
      opinion(w, b.id, a.id) / 220 +
      effectiveSkills(w, a).diplomacy / 350 -
      b.stress / 300,
    0.08,
    0.95,
  );
  if (peopleRandom(w) > acceptance) {
    changeOpinion(w, b.id, a.id, -2);
    return {
      ok: true,
      accepted: false,
      message: "상대가 혼인 제안을 거절했습니다.",
    };
  }
  a.spouses.push(b.id);
  b.spouses.push(a.id);
  changeOpinion(w, a.id, b.id, 12);
  changeOpinion(w, b.id, a.id, 12);
  w.people.stats.marriages++;
  // A personal marriage pact is distinct from a national military treaty.
  w.people.marriagePacts ??= [];
  w.people.marriagePacts.push({
    id: `marriage:${w.nextId++}`,
    a: a.id,
    b: b.id,
    nations: [a.faction, b.faction],
    turn: w.turn,
    active: true,
  });
  w.log.unshift(
    `${a.name} · ${b.name} 혼인. 가문 혼인 약약 체결 (국가 군사동맹은 별도).`,
  );
  return { ok: true, accepted: true };
}
export function divorcePeople(w, aId, bId) {
  const a = person(w, aId),
    b = person(w, bId);
  if (!a?.alive || !b?.alive || !a.spouses.includes(b.id))
    return fail("해소할 혼인이 없습니다.");
  a.spouses = a.spouses.filter((id) => id !== b.id);
  b.spouses = b.spouses.filter((id) => id !== a.id);
  for (const p of w.people.marriagePacts || [])
    if ([p.a, p.b].includes(aId) && [p.a, p.b].includes(bId)) p.active = false;
  changeOpinion(w, bId, aId, -15);
  return { ok: true };
}
export function appointGuardian(w, actorId, childId, guardianId) {
  const a = person(w, actorId),
    c = person(w, childId),
    g = person(w, guardianId);
  if (
    !a?.alive ||
    !c?.alive ||
    !g?.alive ||
    c.age >= 18 ||
    g.age < 18 ||
    !(c.parents.includes(a.id) || c.liege === a.id)
  )
    return fail("미성년 가족 또는 피보호자에 대한 교육 권한이 필요합니다.");
  if (c.faction !== g.faction && opinion(w, g.id, a.id) < 15)
    return fail("타국 교사의 동의 관계가 필요합니다.");
  c.guardianId = g.id;
  return { ok: true };
}
export function designateHeir(w, actorId, heirId) {
  const a = person(w, actorId),
    h = person(w, heirId);
  if (
    !a?.alive ||
    !h?.alive ||
    !a.children.includes(h.id) ||
    h.faction !== a.faction
  )
    return fail("같은 국가의 생존 법적 자녀만 후계자로 지정할 수 있습니다.");
  a.designatedHeir = h.id;
  return { ok: true };
}
export function deathCharacter(w, id, cause = "노화") {
  const c = person(w, id);
  if (!c?.alive) return fail("이미 사망한 인물입니다.");
  const heirs = [
    c.designatedHeir,
    ...c.children,
    c.liege,
    ...w.characters
      .filter((x) => x.alive && x.faction === c.faction && x.id !== id)
      .sort((a, b) => (b.influence || 0) - (a.influence || 0))
      .map((x) => x.id),
  ];
  const heir = heirs
    .map((id) => person(w, id))
    .find((x) => x?.alive && x.id !== c.id && x.faction === c.faction);
  if (!heir)
    return fail("국가의 유효한 계승자가 없어 사망 처리를 보류했습니다.");
  const inheritedAuthority =
    w.settlements.some(
      (s) => s.owner === id || s.administrator === id || s.castellanId === id,
    ) ||
    w.regions.some((r) => r.governor === id) ||
    w.offices.some((o) => o.holder === id && o.jurisdiction?.length);
  c.alive = false;
  c.deathTurn = w.turn;
  c.deathCause = cause;
  w.people.stats.deaths++;
  for (const sid of c.spouses) {
    const s = person(w, sid);
    if (s) s.spouses = s.spouses.filter((x) => x !== id);
  }
  c.spouses = [];
  for (const p of w.people.marriagePacts || [])
    if (p.a === id || p.b === id) p.active = false;
  c.pregnancy = null;
  for (const s of w.settlements) {
    if (s.owner === id) s.owner = heir.id;
    if (s.administrator === id) s.administrator = heir.id;
    if (s.castellanId === id) s.castellanId = heir.id;
    for (const q of s.recruitQueue) if (q.owner === id) q.owner = heir.id;
    for (const units of Object.values(s.forces))
      if (Array.isArray(units))
        for (const u of units) if (u.owner === id) u.owner = heir.id;
  }
  for (const p of w.regions) if (p.governor === id) p.governor = heir.id;
  for (const o of w.offices) {
    if (o.holder === id) o.holder = heir.id;
    if (o.liege === id) o.liege = heir.id;
    if (o.liege === o.holder) o.liege = null;
  }
  for (const t of w.titles) {
    if (t.holder === id) t.holder = heir.id;
    if (t.administrator === id) t.administrator = heir.id;
  }
  for (const a of w.armies) {
    if (a.owner === id) {
      a.owner = heir.id;
      for (const u of a.units) u.owner = heir.id;
    }
    if (a.commander === id) a.commander = heir.id;
  }
  for (const p of w.characters) {
    if (p.id !== heir.id && p.liege === id) p.liege = heir.id;
    if (p.guardianId === id) p.guardianId = null;
  }
  if (
    c.officeType === "king" ||
    (["governor", "castellan"].includes(c.officeType) &&
      !["king", "governor"].includes(heir.officeType))
  )
    heir.officeType = c.officeType;
  // Inheriting an ordinary parent's private estate/money does not resign an
  // existing employment contract. Public succession still transfers allegiance.
  if (w.courtLife?.rows[heir.id]?.status !== "member" || inheritedAuthority)
    heir.liege = c.liege === heir.id ? null : c.liege;
  heir.treasury += c.treasury;
  c.treasury = 0;
  if (w.courtLife) c.successorId = heir.id;
  transferGovernmentAuthority(w, c.id, heir.id);
  w.people.stats.successions++;
  const flag = {
    gwanggaeto: "gwanggaetoDead",
    ashin: "asinDead",
    naemul: "naemulDead",
  }[c.historicalId];
  if (flag) w.encounters.facts[flag] = true;
  if (w.player === id && !w.people.observer) {
    w.people.heirChoices = {
      deceasedId: id,
      options: [
        heir.id,
        ...c.children.filter(
          (x) =>
            alive(w, x) && person(w, x).faction === c.faction && x !== heir.id,
        ),
      ],
      inheritedBy: heir.id,
    };
  }
  w.log.unshift(
    `${c.name} 사망 (${cause}). ${heir.name}에게 실제 영지·관직·재산 계승.`,
  );
  return { ok: true, heirId: heir.id };
}
export function continueAsHeir(w, id) {
  const pending = w.people?.heirChoices,
    c = person(w, id);
  if (!pending || !pending.options.includes(id) || !c?.alive)
    return fail("허용된 생존 후계자를 선택하세요.");
  if (w.encounters?.pending && w.encounters.pending.actorId !== id) {
    w.encounters.resolved[w.encounters.pending.id] = w.turn;
    w.encounters.pending = null;
  }
  w.player = id;
  w.people.heirChoices = null;
  w.people.observer = false;
  return { ok: true };
}
export function continueAsObserver(w) {
  w.people.heirChoices = null;
  w.people.observer = true;
  return { ok: true };
}
export function conceive(w, motherId, fatherId, { secretId = null } = {}) {
  const m = person(w, motherId),
    f = person(w, fatherId);
  const secret = w.people.secrets.find(
    (z) =>
      z.id === secretId &&
      z.kind === "affair" &&
      z.active &&
      z.knownBy.includes(motherId) &&
      [z.actorId, z.otherId].includes(fatherId),
  );
  if (
    !m?.alive ||
    !f?.alive ||
    m.sex !== "f" ||
    f.sex !== "m" ||
    m.age < 18 ||
    f.age < 18 ||
    m.age > 43 ||
    m.pregnancy ||
    legalKin(w, m, f) ||
    (!m.spouses.includes(f.id) && !secret)
  )
    return fail("임신 조건을 충족하지 않습니다.");
  m.pregnancy = {
    due: w.turn + 9,
    fatherId: f.id,
    legalFatherId: m.spouses[0] || null,
    secretId,
  };
  m.nextConception = w.turn + 24;
  return { ok: true };
}
function birth(w, m) {
  const pr = m.pregnancy;
  m.pregnancy = null;
  const f = person(w, pr.fatherId),
    legal = person(w, pr.legalFatherId);
  const id = `person:${w.nextId++}`,
    r = () => peopleRandom(w),
    traits = inheritTraits(m.traits, f?.traits || [], r);
  const c = {
    id,
    name: `${m.name.split(" ")[0]}의 자녀 ${w.people.stats.births + 1}`,
    faction: m.faction,
    alive: true,
    sex: r() < 0.5 ? "f" : "m",
    birthTurn: w.turn,
    age: 0,
    treasury: 0,
    traits,
    personality: "성장 중",
    martial: 20,
    command: 20,
    charisma: 25,
    intrigue: 20,
    stewardship: 20,
    learning: 25,
    tactics: 20,
    logistics: 20,
    stress: 0,
    health: 70,
    prestige: 0,
    legitimacy: 60,
    loyalty: 60,
    influence: 0,
    experience: 0,
    arrears: 0,
    parents: [m.id, ...(legal ? [legal.id] : [])],
    parent: m.id,
    children: [],
    spouses: [],
    dynastyId: m.dynastyId,
    homeEstateId: m.homeEstateId,
    liege: m.liege,
    officeType: "child",
    traditions: [m.faction],
  };
  w.characters.push(c);
  m.children.push(id);
  if (legal && !legal.children.includes(id)) legal.children.push(id);
  w.people.stats.births++;
  if (f && f.id !== legal?.id)
    w.people.secrets.push({
      id: `secret:${w.nextId++}`,
      kind: "lineage",
      actorId: m.id,
      otherId: f.id,
      childId: id,
      knownBy: [m.id],
      revealed: false,
      active: true,
      turn: w.turn,
    });
  w.log.unshift(`${m.name}의 가문에 ${c.name} 출생.`);
}
function evolveTraits(w, c, id) {
  const unknown = c.traits.filter((t) => !TRAIT_BY_ID[t]);
  c.traits = [
    ...normalizeTraits([...c.traits, id], {
      npc: c.id !== w.player,
      allowContradictions: c.id === w.player && c.cheat,
    }),
    ...unknown,
  ];
}
export function lifecycleTurn(w) {
  const r = () => peopleRandom(w),
    cohort = w.characters.filter((c) => c.alive),
    cap = Math.max(100, Math.ceil(w.people.stats.initial * 1.3));
  let living = cohort.length;
  for (const c of cohort) {
    const age = ageAt(w, c);
    c.age = age;
    if ((w.turn - c.birthTurn) % 12 === 0) {
      const mods = traitModifiers(c.traits);
      const raw =
        age < 2
          ? 0.025
          : age < 16
            ? 0.0015
            : age < 42
              ? 0.003
              : age < 58
                ? 0.012
                : age < 70
                  ? 0.045
                  : age < 80
                    ? 0.12
                    : age < 90
                      ? 0.26
                      : 0.48;
      if (
        r() <
        clamp(
          raw * (1 - (mods.health || 0) / 130) + (c.stress || 0) * 0.00002,
          0.0001,
          0.75,
        )
      ) {
        const result = deathCharacter(w, c.id, age < 55 ? "질병" : "노화");
        if (result.ok) {
          living--;
          continue;
        }
      }
      c.stress = clamp(c.stress - 3 + (mods.stress || 0) * 0.08);
      if (age >= 6 && age < 18) {
        const g =
          person(w, c.guardianId) ||
          c.parents
            .map((id) => person(w, id))
            .find((x) => x?.alive && x.age >= 18);
        if (g?.alive) {
          const skills = effectiveSkills(w, g),
            key = Object.keys(skills).sort((a, b) => skills[b] - skills[a])[0];
          const flat =
            { diplomacy: "charisma", prowess: "martial" }[key] || key;
          c[flat] = clamp(
            (c[flat] || 20) + 1 + (skills.learning >= 60 ? 1 : 0),
          );
          if (age === 12 || age === 17) {
            const pool = TRAITS.filter(
              (t) => t.category === "education" && (t.modifiers[key] || 0) > 0,
            );
            const t = pool[Math.floor(r() * pool.length)];
            if (t) {
              evolveTraits(w, c, t.id);
              w.people.stats.educated++;
            }
          }
        }
      }
      if (age >= 47 && r() < 0.075) {
        const pool = TRAITS.filter((t) => t.category === "health");
        evolveTraits(w, c, pool[Math.floor(r() * pool.length)].id);
      }
      if (age >= 19 && r() < 0.032) {
        const pool = TRAITS.filter((t) => t.category === "acquired");
        evolveTraits(w, c, pool[Math.floor(r() * pool.length)].id);
      }
      if (age === 18) {
        c.officeType = c.officeType === "child" ? "courtier" : c.officeType;
        const pool = TRAITS.filter((t) => t.category === "personality");
        evolveTraits(w, c, pool[Math.floor(r() * pool.length)].id);
      }
    }
    if (c.pregnancy?.due <= w.turn) {
      birth(w, c);
      living++;
      continue;
    }
    if (
      living < cap &&
      c.sex === "f" &&
      age >= 18 &&
      age <= 43 &&
      !c.pregnancy &&
      (c.nextConception || 0) <= w.turn
    ) {
      const f = person(w, c.spouses[0]);
      if (
        f?.alive &&
        f.sex === "m" &&
        f.age >= 18 &&
        r() <
          (age <= 35 ? 0.027 : age <= 40 ? 0.015 : 0.005) *
            (1 + (traitModifiers(c.traits).fertility || 0) / 120)
      )
        conceive(w, c.id, f.id);
    }
  }
  if (w.turn % 3 === 0) {
    const pools = new Map();
    for (const c of w.characters)
      if (c.alive && c.age >= 18 && c.age < 48 && !c.spouses.length) {
        const key = c.faction + ":" + c.sex;
        if (!pools.has(key)) pools.set(key, []);
        pools.get(key).push(c);
      }
    for (const [key, females] of pools)
      if (key.endsWith(":f")) {
        const males = pools.get(key.slice(0, -1) + "m") || [];
        for (let i = 0; i < Math.min(12, females.length, males.length); i++) {
          const m = males[(Math.floor(r() * males.length) + i) % males.length],
            f = females[i];
          if (
            f.id !== w.player &&
            m.id !== w.player &&
            !m.spouses.length &&
            !f.spouses.length &&
            !legalKin(w, m, f)
          )
            marryPeople(w, m.id, f.id);
        }
      }
  }
}
