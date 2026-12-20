import {
  TRAIT_BY_ID,
  TRAITS,
  normalizeTraits,
  traitModifiers,
} from "./people/traits.mjs";
import {
  evaluateCharacter,
  commanderProfile,
  decideAction,
} from "./people/character-ai.mjs";
export { TRAITS, TRAIT_BY_ID, normalizeTraits, traitModifiers, decideAction };
export const legacyTrait = {
  대담: "brave",
  신중: "cautious",
  완고: "stubborn",
};
export const roleOf = (c) =>
  ({
    king: "king",
    governor: "lord",
    castellan: "castellan",
    commander: "commander",
  })[c.officeType] || "commoner";
export function personModel(w, c) {
  return {
    id: c.id,
    name: c.name,
    realm: c.faction,
    rank: roleOf(c),
    alive: c.alive,
    age: c.age,
    traits: c.traits || [],
    stress: c.stress || 0,
    skills: {
      diplomacy: c.charisma ?? 40,
      intrigue: c.intrigue ?? 40,
      command: c.command ?? 40,
      stewardship: c.stewardship ?? c.logistics ?? 40,
      learning: c.learning ?? 40,
      prowess: c.martial ?? 40,
    },
    liegeId: c.liege,
    estateId: c.homeEstateId,
    spouseId: c.spouses?.[0],
  };
}
export function effectiveSkills(w, c) {
  return evaluateCharacter(personModel(w, c)).skills;
}
export function effectiveStat(w, c, key) {
  if (!w.people) return c?.[key] ?? 0;
  const keys = {
    charisma: "diplomacy",
    martial: "prowess",
    command: "command",
    intrigue: "intrigue",
    stewardship: "stewardship",
    learning: "learning",
    logistics: "stewardship",
  };
  return keys[key]
    ? effectiveSkills(w, c)[keys[key]]
    : key === "tactics"
      ? Math.min(
          100,
          (c.tactics || 40) + (traitModifiers(c.traits).initiative || 0) * 0.4,
        )
      : c[key] || 0;
}
export function campaignCommanderProfile(w, c) {
  if (!w.people) return null;
  return {
    ...commanderProfile(personModel(w, c)),
    experience: c.experience || 0,
    tactics: effectiveStat(w, c, "tactics"),
    combatTraits: (c.traits || []).filter(
      (id) => TRAIT_BY_ID[id]?.category === "combat",
    ),
  };
}
