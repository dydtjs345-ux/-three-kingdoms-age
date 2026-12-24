import { PORTRAIT_BANK } from "./portrait-bank.mjs";
export { PORTRAIT_BANK };
export const PORTRAIT_STAGES = [
  "유년기",
  "청년기",
  "성년기",
  "중년기",
  "말년기",
];
const hash = (s) =>
  [...String(s)].reduce(
    (h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0,
    2166136261,
  );
export const ageStage = (age) =>
  age <= 12 ? 0 : age <= 24 ? 1 : age <= 39 ? 2 : age <= 59 ? 3 : 4;
export function portraitIdentity(w, p) {
  const origin = p.birthplace?.realm || p.faction,
    sex = p.sex === "f" ? "f" : "m";
  const regional = PORTRAIT_BANK.filter((id) =>
    id.startsWith(`${origin}-${sex}`),
  );
  // The handoff has five clothing banks. Northern/Wa people use a disclosed
  // shared bank rather than being relabelled as people of a different nation.
  const pool = regional.length
    ? regional
    : PORTRAIT_BANK.filter((id) => id.split("-")[1].startsWith(sex));
  return pool[
    hash(`${w.people?.stats.initial}|${p.id}|${origin}`) % pool.length
  ];
}
export function initializePortrait(w, p) {
  p.birthplace ??= { realm: p.faction, estateId: p.homeEstateId || null };
  p.portraitId ??= portraitIdentity(w, p);
}
export function portraitFor(w, p) {
  const identity = p.portraitId || portraitIdentity(w, p),
    age = p.alive
      ? p.age
      : Math.max(0, Math.floor(((p.deathTurn ?? w.turn) - p.birthTurn) / 12)),
    stage = ageStage(age);
  return {
    identity,
    stage,
    label: PORTRAIT_STAGES[stage],
    origin: p.birthplace?.realm || p.faction,
    url: `./assets/portraits/${PORTRAIT_BANK.includes(identity) ? identity : portraitIdentity(w, p)}-${stage}.webp`,
    shared: !PORTRAIT_BANK.some((id) =>
      id.startsWith(`${p.birthplace?.realm || p.faction}-`),
    ),
    available: PORTRAIT_BANK.includes(identity),
  };
}
