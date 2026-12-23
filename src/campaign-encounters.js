import {
  consumeGovernmentGrain,
  storeGovernmentGrain,
} from "./governance-economy.js?v=0.7.0";
import {
  MANUSCRIPTS,
  manuscriptById,
  followIds,
} from "./manuscripts.js?v=0.7.0";
import { matches, kinship } from "./people/frozen-v4/legacy/engine.mjs";
import { person, alive, peopleRandom, clamp } from "./people-state.js?v=0.7.0";
import { opinion, changeOpinion } from "./people-life.js?v=0.7.0";
import {
  effectiveSkills,
  traitModifiers,
  roleOf,
} from "./people-rules.js?v=0.7.0";
import {
  commandError,
  dispatchCampaignCommand,
} from "./people-politics.js?v=0.7.0";
import { availablePopulation } from "./world.js?v=0.7.0";
const fail = (error) => ({ ok: false, error }),
  pair = (a, b) => a + "|" + b,
  listed = (v, x) => (Array.isArray(v) ? v.includes(x) : v === x);
const roots = MANUSCRIPTS.filter(
  (e) => !e.follow && !e.system && !followIds.has(e.id),
);
const historyByYear = new Map();
for (const e of roots.filter((e) => e.kind === "history")) {
  const lo = e.when?.minYear ?? e.requires?.yearMin,
    hi = e.when?.maxYear ?? e.requires?.yearMax;
  if (Number.isInteger(lo) && Number.isInteger(hi) && hi - lo <= 100)
    for (let y = lo; y <= hi; y++) {
      if (!historyByYear.has(y)) historyByYear.set(y, []);
      historyByYear.get(y).push(e);
    }
}
const fiction = roots.filter((e) => e.kind === "fiction");
export const encounterCatalogue = () =>
  MANUSCRIPTS.map((e) => ({
    id: e.id,
    title: e.title,
    kind: e.kind,
    theme: e.theme,
    follow: followIds.has(e.id),
    source: e.source || null,
  }));
function context(w, aId, bId) {
  const a = person(w, aId),
    b = person(w, bId);
  if (!a?.alive || !b?.alive || a.id === b.id) return null;
  const estate =
    w.settlements.find((s) => s.id === a.homeEstateId) ||
    w.settlements.find((s) => s.owner === a.id);
  if (!estate) return null;
  const people = Object.fromEntries(
    [...new Set([a.id, b.id, ...a.parents, ...b.parents])]
      .map((id) => [id, person(w, id)])
      .filter(([, c]) => c),
  );
  const kin = kinship({ people }, a, b),
    authority =
      a.faction !== b.faction
        ? "foreign"
        : b.liege === a.id
          ? "vassal"
          : a.liege === b.id
            ? "liege"
            : a.liege && a.liege === b.liege
              ? "peer"
              : "court";
  const foreign = a.faction !== b.faction ? b.faction : null,
    key = [a.faction, b.faction].sort().join(":"),
    treaty = w.treaties[key];
  const status = !foreign
    ? "domestic"
    : w.wars[key]
      ? "war"
      : treaty?.kind === "alliance"
        ? "allied"
        : treaty?.kind === "truce" && treaty.until > w.turn
          ? "truce"
          : "neutral";
  const adapt = (c) => ({
    ...c,
    rank: c.officeType === "governor" ? "governor" : roleOf(c),
    gold: c.treasury,
    skills: effectiveSkills(w, c),
  });
  const aa = adapt(a),
    bb = adapt(b),
    ward = a.children
      .map((id) => person(w, id))
      .find((c) => c?.alive && c.age < 18 && !c.guardianId);
  const rel = opinion(w, b.id, a.id),
    personal =
      kin === "spouse"
        ? "spouse"
        : kin !== "none"
          ? "family"
          : rel >= 55
            ? "friend"
            : rel <= -45
              ? "rival"
              : "neutral";
  const e = {
    ...estate,
    owner: estate.owner,
    grain: estate.stock.grain,
    stability: estate.satisfaction,
    wealth: estate.development.stage * 20,
  };
  return {
    a: aa,
    b: bb,
    e,
    estate,
    authority,
    foreign,
    realmStatus: status,
    status,
    realmScore: rel,
    opinion: rel,
    loyalty: b.loyalty || 50,
    personal,
    tie: personal,
    kin,
    ward,
    owns: estate.owner === a.id,
    year: w.year,
    season: ["winter", "spring", "summer", "autumn"][
      Math.floor((w.month - 1) / 3)
    ],
    court:
      a.faction === b.faction &&
      [a.liege, b.liege].some(
        (id) => id === a.id || id === b.id || a.liege === b.liege,
      ),
  };
}
const oldWorld = (w) => ({
  facts: w.encounters.facts,
  events: { flags: w.encounters.tokens },
});
function requires(w, c, req = {}) {
  for (const [k, v] of Object.entries(req)) {
    const checks = {
      yearMin: () => c.year >= v,
      yearMax: () => c.year <= v,
      faction: () => listed(v, c.a.faction),
      otherFaction: () => listed(v, c.b.faction),
      actorHistorical: () => !!c.a.historicalId && listed(v, c.a.historicalId),
      otherHistorical: () => !!c.b.historicalId && listed(v, c.b.historicalId),
      fact: () => w.encounters.facts[v] === true,
      token: () => !!w.encounters.tokens[pair(c.a.id, c.b.id) + "|" + v],
      minAge: () => c.a.age >= v,
      otherMinAge: () => c.b.age >= v,
      minOpinion: () => c.opinion >= v,
      maxOpinion: () => c.opinion <= v,
      minInfluence: () => c.a.influence >= v,
      minOtherInfluence: () => c.b.influence >= v,
      minGold: () => c.a.gold >= v,
      maxGold: () => c.a.gold <= v,
      minStress: () => c.a.stress >= v,
      statuses: () => listed(v, c.status),
      relation: () =>
        [c.kin, c.personal, c.authority, c.court ? "court" : null].includes(v),
      bothSingle: () =>
        !c.a.spouses.length && !c.b.spouses.length && c.kin === "none",
      needsMarriage: () =>
        (c.a.spouses.length || c.b.spouses.length) && c.kin === "none",
    };
    if (!checks[k]?.()) return false;
  }
  return true;
}
export function encounterEligible(
  w,
  id,
  aId,
  bId,
  { scheduled = false, bound = null } = {},
) {
  const e = manuscriptById.get(id),
    c = bound || context(w, aId, bId);
  if (!e || !c || c.a.age < 16) return false;
  if (e.kind === "history" && w.encounters.seen[id]) return false;
  if (
    e.id === "fam-cracked-resting-stone" &&
    [...new Set([...c.a.parents, ...c.b.parents])].filter(
      (id) => person(w, id) && !person(w, id).alive,
    ).length < 2
  )
    return false;
  if (
    e.id === "fam-unnamed-pledge" &&
    !w.people.secrets.some(
      (z) =>
        z.kind === "lineage" &&
        z.active &&
        !z.revealed &&
        z.knownBy.includes(aId) &&
        [z.childId, z.otherId].includes(bId),
    )
  )
    return false;
  if (!scheduled && (w.encounters.cooldowns[pair(aId, id)] || 0) > w.turn)
    return false;
  return e.legacy
    ? matches(oldWorld(w), c, e.when)
    : (e.roles.includes("any") ||
        e.roles.includes(c.authority) ||
        e.roles.includes(c.kin !== "none" ? "kin" : "none") ||
        (e.roles.includes("spouse") && c.kin === "spouse") ||
        (e.roles.includes("court") && c.court)) &&
        requires(w, c, e.requires);
}
function commandFor(w, e, c, ch, pending = {}) {
  let type = ch.command,
    extra = {};
  if (type === "grantTitle" && e.id === "realm-empty-stool") {
    type = "appointOffice";
    extra.office = "grain-clerk";
  }
  if (type === "grantTitle" && e.id === "realm-stool-witnesses") {
    type = "appointOffice";
    extra.office = "archive-custodian";
  }
  if (type === "grantTitle" && e.id === "realm-shore-shelters")
    type = "authorizeShelter";
  let title = w.titles.find(
    (t) => t.holder === c.a.id && t.settlement === c.estate.id,
  );
  if (e.id === "court-field") {
    type = "transferEstate";
    title = w.titles.find(
      (t) =>
        t.holder === c.a.id &&
        t.previousHolder === c.b.id &&
        t.settlement !== c.estate.id,
    );
  }
  return {
    type,
    actorId: c.a.id,
    otherId: c.b.id,
    estateId: type === "transferEstate" ? title?.settlement : c.estate.id,
    titleId: title?.id,
    secretId: pending.secretId || null,
    rootId: e.id,
    choiceId: ch.id,
    ruling: ch.ruling,
    ...extra,
  };
}
function legacyError(w, c, effects) {
  for (const [act, who, key, n] of effects || []) {
    if (act === "add") {
      const target =
        who === "actor"
          ? person(w, c.a.id)
          : who === "other"
            ? person(w, c.b.id)
            : c.estate;
      if (
        who === "estate" &&
        target.owner !== c.a.id &&
        target.administrator !== c.a.id
      )
        return "영지 관리 권한이 없습니다.";
      if (
        ["gold", "grain"].includes(key) &&
        n < 0 &&
        (key === "gold" ? target.treasury : target.stock?.grain) < -n
      )
        return "실제 재산 또는 곡물 부족";
      if (
        ![
          "gold",
          "grain",
          "prestige",
          "legitimacy",
          "stress",
          "stability",
          "wealth",
          "population",
        ].includes(key)
      )
        return "아직 지원하지 않는 원본 효과";
    } else if (
      !["opinion", "loyalty", "diplomacy", "flag", "guardian"].includes(act)
    )
      return "아직 지원하지 않는 원본 명령";
  }
  return null;
}
function choiceError(w, e, c, ch, pending) {
  if (e.legacy) {
    if (!matches(oldWorld(w), c, ch.when))
      return "현재 선택 조건을 충족하지 않습니다.";
    return legacyError(w, c, ch.effects);
  }
  return ch.command ? commandError(w, commandFor(w, e, c, ch, pending)) : null;
}
const privateEvent = (e) =>
  !!e.secret || ["intrigue", "affair"].includes(e.theme);
const text = (w, c, s, hide = false) =>
  String(s || "").replace(
    /\{(host|visitor|place|realm|ward)\}/g,
    (_, k) =>
      ({
        host: c.a.name,
        visitor: hide ? "상대" : c.b.name,
        place: c.estate.name,
        realm: c.foreign || "이웃 나라",
        ward: c.ward?.name || "어린 가족",
      })[k],
  );
export function visibleEncounter(w) {
  const p = w.encounters?.pending;
  if (!p || p.actorId !== w.player) return null;
  const e = manuscriptById.get(p.eventId),
    c = context(w, p.actorId, p.otherId);
  if (!e || !c)
    return {
      id: p.id,
      title: "당사자 상태 변경",
      scene: "사건의 당사자가 사라졌습니다.",
      choices: [{ id: "@decline", label: "사건을 닫는다", available: true }],
    };
  const scene =
    e.scenes?.find((s) => matches(oldWorld(w), c, s.when))?.text || e.scene;
  const secret = w.people.secrets.find((z) => z.id === p.secretId),
    hide =
      p.secretSubject &&
      secret &&
      !secret.revealed &&
      !secret.knownBy.includes(w.player);
  return {
    id: p.id,
    eventId: e.id,
    title: e.title,
    kind: e.kind,
    scene: text(w, c, scene, hide),
    source: e.source || null,
    choices: [
      ...e.choices.map((ch) => {
        const error = choiceError(w, e, c, ch, p);
        return {
          id: ch.id,
          label: text(w, c, ch.label, hide),
          available: !error,
          error,
          followUp: !!(ch.next || ch.then?.id),
        };
      }),
      { id: "@decline", label: "이번에는 관여하지 않는다", available: true },
    ],
  };
}
export function openEncounter(
  w,
  eventId,
  actorId,
  otherId,
  { scheduled = false, secretId = null, secretSubject = false } = {},
) {
  if (w.encounters.pending && actorId === w.player)
    return fail("미해결 사건이 있습니다.");
  if (!encounterEligible(w, eventId, actorId, otherId, { scheduled }))
    return fail("실제 캠페인 사건 전제가 불충족합니다.");
  const pending = {
    id: `encounter:${w.encounters.next++}`,
    eventId,
    actorId,
    otherId,
    openedTurn: w.turn,
    scheduled,
    secretId,
    secretSubject,
  };
  w.encounters.stats.opened++;
  if (actorId === w.player && !w.people.observer) {
    w.encounters.pending = pending;
    return { ok: true, pending: true };
  }
  return resolveRecord(w, pending, null);
}
function applyLegacy(w, c, effects) {
  for (const [act, who, key, n] of effects || []) {
    if (act === "add") {
      const target =
        who === "actor"
          ? person(w, c.a.id)
          : who === "other"
            ? person(w, c.b.id)
            : c.estate;
      if (key === "grain") {
        if (n < 0) consumeGovernmentGrain(target, -n);
        else storeGovernmentGrain(target, n);
      } else if (key === "gold")
        target.treasury = Math.max(0, target.treasury + n);
      else if (key === "stability")
        target.satisfaction = clamp(target.satisfaction + n);
      else if (key === "wealth")
        target.development.investment = Math.max(
          0,
          target.development.investment + n,
        );
      else {
        target[key] = Math.max(
          key === "prestige" ? -100 : 0,
          (target[key] || 0) + n,
        );
        if (["stress", "legitimacy"].includes(key))
          target[key] = clamp(target[key]);
        if (key === "population")
          target.manpower = Math.min(
            target.manpower,
            availablePopulation(w, target),
          );
      }
    } else if (act === "opinion") changeOpinion(w, c.b.id, c.a.id, who);
    else if (act === "loyalty" && c.b.liege === c.a.id)
      person(w, c.b.id).loyalty = clamp((c.b.loyalty || 50) + who);
    else if (act === "diplomacy" && c.foreign)
      changeOpinion(w, c.a.id, c.b.id, who);
    else if (act === "flag")
      w.encounters.tokens[pair(c.a.id, c.b.id) + "|" + who] = true;
    else if (act === "guardian")
      dispatchCampaignCommand(w, {
        type: "appointGuardian",
        actorId: c.a.id,
        otherId: c.b.id,
      });
  }
}
function resolveRecord(w, pending, choiceId) {
  const e = manuscriptById.get(pending.eventId),
    c = context(w, pending.actorId, pending.otherId);
  if (w.encounters.resolved[pending.id]) return fail("이미 처리한 사건입니다.");
  if (!c || !e) return fail("사건 당사자가 유효하지 않습니다.");
  const choices = e.choices.filter((ch) => !choiceError(w, e, c, ch, pending));
  const mods = traitModifiers(person(w, c.a.id).traits);
  const ranked = choices
    .map((ch, i) => ({
      ch,
      score:
        (ch.command === "pay"
          ? mods.driveEstate
          : ch.command === "plot"
            ? mods.driveIntrigue
            : ch.command === "offerMarriage"
              ? mods.driveRomance
              : ch.command === "openRebellion"
                ? mods.driveWar
                : mods.drivePolitics) || 0,
      i,
    }))
    .sort((a, b) => b.score - a.score || a.i - b.i);
  const chosen =
    choiceId === "@decline"
      ? null
      : choiceId
        ? e.choices.find((ch) => ch.id === choiceId)
        : ranked[0]?.ch;
  if (choiceId && choiceId !== "@decline" && !chosen)
    return fail("선택지 ID가 없습니다.");
  if (chosen) {
    const error = choiceError(w, e, c, chosen, pending);
    if (error) return fail(error);
  }
  let report = { ok: true },
    prose = "관여하지 않았습니다.";
  if (chosen) {
    const skills = effectiveSkills(w, person(w, c.a.id));
    const risk =
      typeof chosen.risk === "number"
        ? clamp(
            chosen.risk +
              (c.b.skills.intrigue - skills.intrigue) / 190 +
              c.a.stress / 500,
            0.02,
            0.9,
          )
        : null;
    if (risk !== null && peopleRandom(w) < risk)
      report = { ok: true, success: false, message: "시도는 실패했습니다." };
    else if (e.legacy) {
      applyLegacy(w, c, chosen.effects);
      if (
        chosen.risk &&
        typeof chosen.risk === "object" &&
        peopleRandom(w) <
          clamp(
            chosen.risk.chance - (skills[chosen.risk.skill] || 0) * 0.004,
            0.08,
            0.88,
          )
      ) {
        const error = legacyError(w, c, chosen.risk.effects);
        if (!error) applyLegacy(w, c, chosen.risk.effects);
        report.legacyRisk = true;
      }
    } else if (chosen.command)
      report = dispatchCampaignCommand(w, commandFor(w, e, c, chosen, pending));
    prose =
      report.ok && report.success !== false && report.accepted !== false
        ? text(w, c, report.legacyRisk ? chosen.risk.text : chosen.result)
        : report.message ||
          report.error ||
          "조건이 달라져 성사되지 않았습니다.";
    const next = chosen.next || chosen.then?.id;
    if (
      next &&
      report.ok &&
      report.success !== false &&
      report.accepted !== false &&
      (!report.legacyRisk || !chosen.then?.onSuccess)
    )
      w.encounters.queue.push({
        id: `queue:${w.nextId++}`,
        eventId: next,
        actorId: c.a.id,
        otherId: c.b.id,
        secretId: report.secretId || pending.secretId,
        due: w.turn + Math.max(1, chosen.delay || chosen.then?.delay || 1),
      });
  }
  const scope =
    privateEvent(e) ||
    pending.secretId ||
    report.secretId ||
    ["plot", "beginAffair", "endAffair"].includes(chosen?.command)
      ? "private"
      : "known";
  const row = {
    id: pending.id,
    eventId: e.id,
    choiceId: chosen?.id || "@decline",
    actorId: c.a.id,
    otherId: c.b.id,
    turn: w.turn,
    title: e.title,
    text: prose,
    scope,
    knownBy: scope === "private" ? [c.a.id] : [c.a.id, c.b.id],
    success: report.ok && report.success !== false && report.accepted !== false,
  };
  w.encounters.journal.push(row);
  if (w.encounters.journal.length > 256) w.encounters.journal.shift();
  w.encounters.resolved[pending.id] = w.turn;
  w.encounters.cooldowns[pair(c.a.id, e.id)] = w.turn + (e.cooldown || 18);
  if (e.kind === "history") w.encounters.seen[e.id] = true;
  w.encounters.stats.resolved++;
  if (c.a.id !== w.player) {
    w.encounters.stats.npc++;
    w.people.stats.npcEvents++;
  }
  if (w.encounters.pending?.id === pending.id) w.encounters.pending = null;
  return { ok: true, result: row, report };
}
export function resolveEncounter(w, id, choiceId) {
  const p = w.encounters?.pending;
  if (!p || p.id !== id || p.actorId !== w.player)
    return fail("현재 플레이어의 유효한 대기 사건이 아닙니다.");
  if (!alive(w, p.actorId) || !alive(w, p.otherId)) {
    w.encounters.pending = null;
    w.encounters.resolved[id] = w.turn;
    return { ok: true, closed: true };
  }
  if (
    !encounterEligible(w, p.eventId, p.actorId, p.otherId, {
      scheduled: p.scheduled,
    })
  )
    return fail("사건 전제가 변했습니다.");
  return resolveRecord(w, p, choiceId);
}
export function visibleJournal(w, viewerId = w.player) {
  return (w.encounters?.journal || [])
    .filter((r) => r.scope === "public" || r.knownBy.includes(viewerId))
    .map((r) => ({ ...r, knownBy: undefined }));
}
export function pickCounterpart(w, c) {
  for (const id of [...c.spouses, c.liege, ...c.parents, ...c.children])
    if (id !== c.id && alive(w, id)) return id;
  return w.characters.find(
    (x) => x.alive && x.id !== c.id && x.faction === c.faction,
  )?.id;
}
export function encounterTurn(w, { autoPlayer = false } = {}) {
  const state = w.encounters;
  for (const q of [...state.queue].filter((q) => q.due <= w.turn)) {
    if (q.actorId === w.player && state.pending) continue;
    state.queue = state.queue.filter((x) => x.id !== q.id);
    if (alive(w, q.actorId) && alive(w, q.otherId))
      openEncounter(w, q.eventId, q.actorId, q.otherId, {
        scheduled: true,
        secretId: q.secretId,
      });
  }
  const actors = w.characters.filter((c) => c.alive && c.age >= 16),
    important = person(w, w.player);
  const jobs = [];
  if (important?.alive && !state.pending && w.turn % 3 === 1)
    jobs.push(important);
  for (let i = 0; i < 16 && actors.length; i++) {
    const c = actors[state.cursor++ % actors.length];
    if (c.id !== w.player) jobs.push(c);
  }
  for (const a of jobs) {
    let other = person(w, pickCounterpart(w, a));
    if (!other) continue;
    const candidates = [];
    for (const e of historyByYear.get(w.year) || []) {
      let b = other;
      const desired = e.requires?.otherHistorical || e.when?.otherHistorical;
      if (desired)
        b =
          w.characters.find(
            (c) => c.alive && listed(desired, c.historicalId),
          ) || b;
      if (encounterEligible(w, e.id, a.id, b.id)) candidates.push({ e, b });
    }
    const bound = context(w, a.id, other.id);
    const offset = Math.floor(peopleRandom(w) * fiction.length);
    for (let i = 0; i < 40; i++) {
      const e = fiction[(offset + i) % fiction.length];
      if (encounterEligible(w, e.id, a.id, other.id, { bound }))
        candidates.push({ e, b: other });
    }
    const chosen = candidates.length
      ? candidates[Math.floor(peopleRandom(w) * candidates.length)]
      : null;
    if (chosen) openEncounter(w, chosen.e.id, a.id, chosen.b.id);
  }
  if (autoPlayer && state.pending) {
    const p = state.pending;
    const choice = visibleEncounter(w)?.choices.find(
      (c) => c.available && c.id !== "@decline",
    );
    resolveEncounter(w, p.id, choice?.id || "@decline");
  }
  // Persisted ledgers are bounded after old receipts can no longer be replayed as current pending IDs.
  if (w.turn % 60 === 0)
    for (const [id, turn] of Object.entries(state.resolved))
      if (turn < w.turn - 120) delete state.resolved[id];
}
