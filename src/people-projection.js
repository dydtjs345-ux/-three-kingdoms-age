import { campaignCommanderProfile } from "./people-rules.js?v=0.8.0";
// Phase 1: a read-only adapter for the v0.6 campaign. Never start a second world,
// change a save or use synthetic people-lab IDs as real campaign owners.
import { TRAIT_BY_ID, CATEGORIES, normalizeTraits } from "./people/traits.mjs";
import { evaluateCharacter, commanderProfile } from "./people/character-ai.mjs";
const legacy = Object.freeze({
  대담: "brave",
  신중: "cautious",
  완고: "stubborn",
});
const rank = Object.freeze({
  king: "king",
  governor: "lord",
  castellan: "castellan",
  administrator: "commoner",
  heir: "commoner",
  formerKing: "commoner",
});
const num = (v) =>
  Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : undefined;
const ids = (a) =>
  Array.isArray(a) ? a.filter((x) => typeof x === "string") : [];
export const PEOPLE_INTERFACE_VERSION = 1;
export function campaignPersonProfile(w, id) {
  const c = w.characters.find((x) => x.id === id);
  if (!c) return null;
  const raw = ids(c.traits),
    explicit = raw.filter((t) => Object.hasOwn(TRAIT_BY_ID, t));
  const fallback = explicit.some(
    (t) => TRAIT_BY_ID[t].category === "personality",
  )
    ? []
    : [legacy[c.personality]].filter(Boolean);
  // Existing custom traits are not removed from the save. Only recognized IDs affect this projection.
  const traitIds = normalizeTraits([...explicit, ...fallback], {
    npc: id !== w.player,
    allowContradictions: id === w.player && c.cheat === true,
  });
  const skills = {
    diplomacy: num(c.charisma),
    intrigue: num(c.intrigue),
    command: num(c.command),
    stewardship: num(c.stewardship),
    learning: num(c.learning),
    prowess: num(c.martial),
  };
  // Unknown abilities remain unknown; commander scoring is withheld until its relevant inputs exist.
  const p = {
    id: c.id,
    name: c.name,
    realm: c.faction,
    rank: rank[c.officeType] ?? "commoner",
    alive: c.alive !== false,
    age: c.age,
    traits: traitIds,
    skills,
    stress: num(c.stress),
  };
  const evaluation = evaluateCharacter(p);
  const effectiveSkills = Object.fromEntries(
    Object.keys(skills).map((k) => [
      k,
      skills[k] === undefined ? null : evaluation.skills[k],
    ]),
  );
  const commanderReady =
    p.alive &&
    ["command", "diplomacy", "intrigue", "stewardship", "prowess"].every(
      (k) => skills[k] !== undefined,
    ) &&
    p.stress !== undefined;
  const known = (list) =>
    [...new Set(list)].filter(
      (x) => x !== id && w.characters.some((v) => v.id === x),
    );
  const parents = known([
    c.parent,
    ...ids(c.parents),
    ...w.characters
      .filter((x) => ids(x.children).includes(id))
      .map((x) => x.id),
  ]);
  const children = known([
    ...ids(c.children),
    ...w.characters
      .filter((x) => x.parent === id || ids(x.parents).includes(id))
      .map((x) => x.id),
  ]);
  const spouses = known(ids(c.spouses));
  const siblings = known(
    w.characters
      .filter((x) =>
        parents.some(
          (q) =>
            x.parent === q ||
            ids(x.parents).includes(q) ||
            ids(w.characters.find((z) => z.id === q)?.children).includes(x.id),
        ),
      )
      .map((x) => x.id),
  );
  const summary = (list) =>
    list.map((x) => {
      const v = w.characters.find((z) => z.id === x);
      return { id: x, name: v.name, alive: v.alive !== false, age: v.age };
    });
  return {
    interfaceVersion: PEOPLE_INTERFACE_VERSION,
    id: c.id,
    name: c.name,
    nationId: c.faction,
    rank: p.rank,
    alive: p.alive,
    age: c.age,
    houseId: c.dynastyId ?? null,
    traits: traitIds.map((t) => {
      const v = TRAIT_BY_ID[t];
      return {
        id: t,
        name: v.name,
        category: CATEGORIES[v.category],
        description: v.description,
        modifiers: { ...v.modifiers },
        source:
          fallback.includes(t) && !explicit.includes(t)
            ? "legacy-personality"
            : "saved-trait",
      };
    }),
    unknownTraitIds: raw.filter((t) => !Object.hasOwn(TRAIT_BY_ID, t)),
    baseSkills: Object.fromEntries(
      Object.entries(skills).map(([k, v]) => [k, v ?? null]),
    ),
    effectiveSkills,
    family: {
      parents: summary(parents),
      spouses: summary(spouses),
      children: summary(children),
      siblings: summary(siblings),
    },
    liegeId: c.liege ?? null,
    directEstateIds: w.settlements
      .filter((s) => s.owner === id)
      .map((s) => s.id),
    commander: w.people
      ? campaignCommanderProfile(w, c)
      : commanderReady
        ? commanderProfile(p)
        : null,
  };
}
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        ch
      ],
  );
const skillNames = {
  diplomacy: "외교",
  intrigue: "계략",
  command: "지휘",
  stewardship: "관리",
  learning: "학식",
  prowess: "무력",
};
export function campaignPeoplePanel(w, id) {
  const p = campaignPersonProfile(w, id);
  if (!p) return "";
  const traitRows = p.traits
    .map(
      (t) =>
        `<div class="character-card"><b>${esc(t.name)} · ${esc(t.category)}</b><p>${esc(t.description)}</p></div>`,
    )
    .join("");
  const abilities = Object.entries(p.effectiveSkills)
    .map(
      ([k, n]) =>
        `${skillNames[k]} ${n === null ? "미기록" : `${p.baseSkills[k]} → ${n}`}`,
    )
    .join(" · ");
  const family = Object.entries({
    parents: "부모",
    spouses: "배우자",
    children: "자녀",
    siblings: "형제자매",
  })
    .map(
      ([k, label]) =>
        `<p><b>${label}</b> · ${p.family[k].map((x) => `${esc(x.name)}${x.alive ? "" : " (사망)"}`).join(", ") || "기록 없음"}</p>`,
    )
    .join("");
  return `<div class="section-title" style="margin-top:20px">인물 특성</div>${traitRows || '<p class="rule-note">확인된 특성 없음</p>'}<p class="rule-note">${esc(abilities)}<br>${w.people ? "특성이 실제 캠페인 규칙에 적용됩니다." : "특성 반영 예상값 · 기존 경제와 전투에는 아직 반영되지 않습니다."}${p.unknownTraitIds.length ? " 기존 미매핑 특성 " + p.unknownTraitIds.length + "개는 보존됩니다." : ""}</p><div class="section-title">가계 기록</div><div class="character-card">${family}</div><p class="rule-note">기록된 혈족만 표시합니다. 혼인·출산·후계자 선택은 아직 연결하지 않았습니다.</p>`;
}
