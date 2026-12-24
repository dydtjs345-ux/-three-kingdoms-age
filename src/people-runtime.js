import {
  initializePeople,
  person,
  peopleRandom,
  clamp,
} from "./people-state.js?v=0.8.0";
import {
  personModel,
  decideAction,
  traitModifiers,
  TRAIT_BY_ID,
  normalizeTraits,
} from "./people-rules.js?v=0.8.0";
import {
  lifecycleTurn,
  continueAsHeir,
  continueAsObserver,
  opinion,
  changeOpinion,
  appointGuardian,
} from "./people-life.js?v=0.8.0";
import {
  politicalTurn,
  dispatchCampaignCommand,
} from "./people-politics.js?v=0.8.0";
import {
  encounterTurn,
  pickCounterpart,
} from "./campaign-encounters.js?v=0.8.0";
import { investSettlement, canManage } from "./settlements.js?v=0.8.0";
import { autonomyTurn } from "./autonomy.js?v=0.8.0";
export function peopleTurn(w, { autoPlayer = false } = {}) {
  if (!w.people) return;
  lifecycleTurn(w);
  politicalTurn(w);
  if (autoPlayer && w.people.heirChoices) {
    const id = w.people.heirChoices.options.find((id) => person(w, id)?.alive);
    if (id) continueAsHeir(w, id);
    else continueAsObserver(w);
  }
  const actors = w.characters.filter((c) => c.alive && c.age >= 18),
    estates = Object.fromEntries(
      w.settlements.map((s) => [
        s.id,
        { ownerId: s.owner, stability: s.satisfaction },
      ]),
    );
  if (w.autonomy?.mode !== "active")
    for (let i = 0; i < 48 && actors.length; i++) {
      const c = actors[w.people.cursor++ % actors.length];
      if (c.id === w.player && !w.people.observer) continue;
      const target = pickCounterpart(w, c),
        s = w.settlements.find((s) => canManage(w, c.id, s)),
        available = ["rest"];
      if (c.liege) available.push("politics");
      if (s) available.push("estate");
      if (
        c.children.some((id) => person(w, id)?.alive && person(w, id).age < 18)
      )
        available.push("education");
      if (
        target &&
        c.influence >= 23 &&
        (traitModifiers(c.traits).driveIntrigue || 0) > 5
      )
        available.push("intrigue");
      const intent = decideAction(
        { month: w.turn, startYear: 400, estates },
        personModel(w, c),
        () => peopleRandom(w),
        {
          targetId: target,
          estateNeed: s ? 100 - s.satisfaction : 0,
          available,
        },
      );
      c.lastDecision = { ...intent, turn: w.turn };
      w.people.stats.npcDecisions++;
      if (intent.type === "rest") c.stress = clamp(c.stress - 2);
      else if (intent.type === "estate" && s && c.treasury >= 250)
        investSettlement(w, c.id, s.id);
      else if (intent.type === "education") {
        const child = c.children.find(
          (id) => person(w, id)?.alive && person(w, id).age < 18,
        );
        appointGuardian(w, c.id, child, c.id);
        // Parent self education uses the lifecycle's legal-parent fallback if no other teacher exists.
      } else if (intent.type === "politics") {
        if (
          (traitModifiers(c.traits).drivePolitics || 0) > 8 &&
          !w.people.factions.some((f) => f.active && f.members.includes(c.id))
        ) {
          const f = w.people.factions.find(
            (f) =>
              f.active &&
              f.nationId === c.faction &&
              person(w, f.leaderId)?.alive &&
              opinion(w, c.id, f.leaderId) >= 10,
          );
          dispatchCampaignCommand(
            w,
            f
              ? { type: "joinFaction", actorId: c.id, factionId: f.id }
              : { type: "createFaction", actorId: c.id },
          );
        } else if (c.liege)
          changeOpinion(
            w,
            c.id,
            c.liege,
            (traitModifiers(c.traits).loyalty || 0) >= 0 ? 1 : -1,
          );
      } else if (intent.type === "intrigue" && target)
        dispatchCampaignCommand(w, {
          type: "plot",
          actorId: c.id,
          otherId: target,
        });
    }
  autonomyTurn(w);
  encounterTurn(w, { autoPlayer });
  if (w.turn % 12 === 0) {
    w.people.history.push({
      year: w.year,
      living: w.characters.filter((c) => c.alive).length,
      ...w.people.stats,
    });
    if (w.people.history.length > 150) w.people.history.shift();
  }
  w.people.turn = w.turn;
}
export function customizeCampaignPerson(w, id, custom) {
  const c = person(w, id);
  if (!c?.alive || id !== w.player)
    return {
      ok: false,
      error: "현재 플레이어만 생성기에서 변경할 수 있습니다.",
    };
  const { name, age, sex, cheat = false, traits = [], skills = {} } = custom;
  if (
    typeof name !== "string" ||
    !name.trim() ||
    /[<>&\x00-\x1f]/.test(name) ||
    name.trim().length > 40 ||
    !Number.isInteger(age) ||
    age < 18 ||
    age > 80 ||
    !["m", "f"].includes(sex) ||
    !Array.isArray(traits) ||
    traits.some((id) => !TRAIT_BY_ID[id])
  )
    return {
      ok: false,
      error: "이름·성인 나이(18–80)·성별·등록 특성을 확인하세요.",
    };
  const normalized = normalizeTraits(traits, {
    npc: false,
    allowContradictions: cheat,
  });
  if (normalized.length !== new Set(traits).size)
    return {
      ok: false,
      error: "치트 OFF에서는 상충하는 특성을 함께 선택할 수 없습니다.",
    };
  const cost =
    normalized.reduce((n, id) => n + TRAIT_BY_ID[id].cost, 0) +
    Object.values(skills).reduce((n, v) => n + Math.max(0, v - 40), 0);
  if (!cheat && cost > 100)
    return {
      ok: false,
      error: `생성 포인트 ${cost}/100 초과. 특성 개수 자체는 제한하지 않습니다.`,
    };
  if (
    Object.entries(skills).some(
      ([k, v]) =>
        ![
          "martial",
          "command",
          "tactics",
          "logistics",
          "charisma",
          "intrigue",
          "stewardship",
          "learning",
        ].includes(k) ||
        !Number.isInteger(v) ||
        v < 0 ||
        v > 100,
    )
  )
    return { ok: false, error: "능력치는 0–100 정수여야 합니다." };
  Object.assign(c, {
    name: name.trim(),
    age,
    sex,
    cheat,
    traits: normalized,
    birthTurn: w.turn - age * 12,
    custom: true,
    ...skills,
  });
  return { ok: true };
}
