import { person, clamp } from "./people-state.js?v=0.7.0";
import { opinion, changeOpinion } from "./people-life.js?v=0.7.0";
import {
  effectiveSkills,
  normalizeTraits,
  TRAIT_BY_ID,
} from "./people-rules.js?v=0.7.0";
import { initializePortrait, portraitFor } from "./portraits.js?v=0.8.0";
export const PRIVATE_ROLES = {
  general: { name: "무장", skill: "command", wage: 5 },
  steward: { name: "재정 가신", skill: "stewardship", wage: 4 },
  envoy: { name: "사절", skill: "diplomacy", wage: 4 },
  scholar: { name: "학자·교관", skill: "learning", wage: 4 },
  intelligence: { name: "첩보 참모", skill: "intrigue", wage: 4 },
  any: { name: "일반 인재", skill: null, wage: 3 },
};
const fail = (error) => ({ ok: false, error }),
  ok = (extra) => ({ ok: true, ...extra });
const adult = (p) => p?.alive && p.age >= 18;
const active = (row) =>
  row && ["invited", "guest", "member"].includes(row.status);
const hash = (s) =>
  [...String(s)].reduce(
    (h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0,
    2166136261,
  );
function random(c) {
  let x = c.rng | 0;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  return (c.rng = x >>> 0) / 4294967296;
}
export function initializeCourtLife(w) {
  if (!w.people) throw Error("실제 캠페인 인물 원장이 필요합니다.");
  if (!w.courtLife) {
    w.courtLife = {
      version: 1,
      rng: (w.rng ^ 0x7c0a217) >>> 0 || 1,
      revision: 0,
      lastTurn: w.turn,
      rows: {},
      companions: {},
      calls: {},
      cooldowns: {},
      cheats: {},
      sequences: {},
      receipts: {},
      events: [],
      stats: { arrivals: 0, recruited: 0, departed: 0, paid: 0 },
    };
    for (const p of w.characters) initializePortrait(w, p);
  }
  return w;
}
export function privateCourtAuthority(w, actorId, estateId) {
  const p = person(w, actorId),
    e = w.settlements.find((s) => s.id === estateId);
  return !!(
    adult(p) &&
    e &&
    (e.owner === actorId ||
      e.administrator === actorId ||
      e.castellanId === actorId ||
      w.regions.some((r) => r.id === e.regionId && r.governor === actorId)) &&
    (!e.governance?.politicalHold || e.governance.controllerId === actorId)
  );
}
function publicHolders(w) {
  return new Set(
    [
      ...w.settlements.flatMap((s) => [
        s.owner,
        s.administrator,
        s.castellanId,
        ...Object.values(s.civilOffices || {}).map((o) => o.holder),
      ]),
      ...w.regions.map((r) => r.governor),
      ...w.offices.filter((o) => o.jurisdiction?.length).map((o) => o.holder),
      ...Object.values(w.governance?.courts || {}).flatMap((c) =>
        Object.values(c.offices).map((o) => o.holder),
      ),
    ].filter(Boolean),
  );
}
export function courtCandidateAvailable(
  w,
  id,
  { holders = publicHolders(w) } = {},
) {
  const p = person(w, id),
    c = w.courtLife;
  return !!(
    c &&
    adult(p) &&
    p.id !== w.player &&
    !holders.has(id) &&
    !active(c.rows[id]) &&
    !c.companions[id] &&
    (c.cooldowns[id] || 0) <= w.turn
  );
}
function fit(w, p, role) {
  const k = effectiveSkills(w, p),
    key = PRIVATE_ROLES[role]?.skill;
  return key ? k[key] : Object.values(k).reduce((a, b) => a + b, 0) / 6;
}
function chance(w, p, h, role, wage) {
  const origin = w.characters.find(
      (q) => q.alive && q.officeType === "king" && q.faction === p.faction,
    ),
    old = person(w, p.liege);
  return clamp(
    35 +
      fit(w, p, role) * 0.18 +
      opinion(w, p.id, h.id) * 0.25 +
      h.influence * 0.18 +
      Math.max(0, 55 - (old?.alive ? p.loyalty : 20)) * 0.23 +
      Math.max(0, 55 - (origin?.legitimacy ?? 76)) * 0.4 +
      (wage - PRIVATE_ROLES[role].wage) * 5 -
      (p.faction !== h.faction ? 12 : 0) +
      (p.traits.includes("ambitious") ? 8 : 0) -
      (p.traits.includes("loyal") ? 8 : 0),
    5,
    95,
  );
}
function record(w, hostId, estateId, type, personId, message) {
  const c = w.courtLife;
  c.events.push({ turn: w.turn, hostId, estateId, type, personId, message });
  c.events = c.events.slice(-500);
}
function reserve(w, p, h, e, role) {
  return {
    personId: p.id,
    hostId: h.id,
    estateId: e.id,
    fromHome: p.homeEstateId,
    fromFaction: p.faction,
    fromLiege: p.liege,
    role,
    status: "invited",
    companions: [],
    unpaid: 0,
  };
}
function arrive(w, p, h, e, row, reason) {
  const c = w.courtLife;
  Object.assign(row, {
    status: "guest",
    arrived: w.turn,
    until: w.turn + 4 + Math.floor(random(c) * 4),
    reason,
  });
  c.rows[p.id] = row;
  // Abstract household consent, using existing relatives only; children never become employees.
  if (!row.companions.length) {
    const holders = publicHolders(w);
    const family = [
      ...p.spouses
        .map((id) => person(w, id))
        .filter(
          (q) =>
            adult(q) &&
            courtCandidateAvailable(w, q.id, { holders }) &&
            opinion(w, q.id, p.id) >= 0,
        ),
      ...p.children
        .map((id) => person(w, id))
        .filter(
          (q) =>
            q?.alive &&
            q.age < 18 &&
            !holders.has(q.id) &&
            !c.companions[q.id] &&
            !active(c.rows[q.id]),
        ),
    ];
    row.companions = family.map((q) => ({
      personId: q.id,
      fromHome: q.homeEstateId,
      fromFaction: q.faction,
      fromLiege: q.liege,
    }));
    for (const q of family) c.companions[q.id] = p.id;
  }
  c.stats.arrivals++;
  record(w, h.id, e.id, "arrival", p.id, reason);
}
function close(w, row, status, reason) {
  const c = w.courtLife;
  for (const q of row.companions || [])
    if (c.companions[q.personId] === row.personId)
      delete c.companions[q.personId];
  row.status = status;
  row.ended = w.turn;
  c.cooldowns[row.personId] = w.turn + 12;
  if (status === "departed") c.stats.departed++;
  record(w, row.hostId, row.estateId, status, row.personId, reason);
}
function release(w, row, reason) {
  const p = person(w, row.personId),
    c = w.courtLife,
    holders = publicHolders(w);
  if (p?.alive && !holders.has(p.id)) {
    const home = w.settlements.find((s) => s.id === row.fromHome),
      liege = person(w, row.fromLiege);
    if (home) {
      p.homeEstateId = home.id;
      p.faction = row.fromFaction;
      p.liege = liege?.alive && liege.id !== p.id ? liege.id : null;
    }
    for (const x of row.companions) {
      const q = person(w, x.personId);
      if (
        q?.alive &&
        !holders.has(q.id) &&
        c.companions[q.id] === p.id &&
        q.homeEstateId === row.estateId
      ) {
        q.homeEstateId = x.fromHome;
        q.faction = x.fromFaction;
        q.liege = person(w, x.fromLiege)?.alive ? x.fromLiege : null;
      }
    }
  }
  close(w, row, "departed", reason);
}
export function courtLifeCommand(w, cmd) {
  if (
    !cmd ||
    typeof cmd !== "object" ||
    Array.isArray(cmd) ||
    typeof cmd.type !== "string"
  )
    return fail("유효한 궁정 명령 형식이 필요합니다.");
  const c = w.courtLife,
    p = person(w, cmd?.personId),
    h = person(w, cmd?.actorId),
    e = w.settlements.find((s) => s.id === cmd?.estateId);
  if (!c || typeof cmd.id !== "string" || !cmd.id.length || cmd.id.length > 160)
    return fail("궁정 명령 ID가 필요합니다.");
  const signature = JSON.stringify(
    Object.fromEntries(
      Object.entries(cmd)
        .filter(([k]) => k !== "expectedRevision")
        .sort(([a], [b]) => a.localeCompare(b)),
    ),
  );
  if (c.receipts[cmd.id])
    return c.receipts[cmd.id].signature === signature
      ? { ...c.receipts[cmd.id].result, repeated: true }
      : fail("같은 명령 ID의 내용이 다릅니다.");
  if (
    cmd.expectedRevision !== c.revision ||
    !Number.isSafeInteger(cmd.sequence) ||
    cmd.sequence !== (c.sequences[h?.id] || 0) + 1
  )
    return fail("변경되었거나 이미 처리된 궁정 명령입니다.");
  if (!privateCourtAuthority(w, h?.id, e?.id))
    return fail("실제 현지 궁정의 성인 관리 권한이 없습니다.");
  const row = p && c.rows[p.id],
    role = cmd.role || "any",
    type = cmd.type;
  let result = ok();
  if (!PRIVATE_ROLES[role]) return fail("등록된 사적 직무가 필요합니다.");
  switch (type) {
    case "cheat":
      if (h.id !== w.player)
        return fail("현재 플레이어만 치트 설정을 변경할 수 있습니다.");
      c.cheats[h.id] = cmd.enabled === true;
      break;
    case "call": {
      const key = `${h.id}|${e.id}`;
      if (c.calls[key]?.expires > w.turn || h.treasury < 12)
        return fail("모집 공고 비용12 또는 대기 시간을 확인하세요.");
      h.treasury -= 12;
      c.calls[key] = {
        hostId: h.id,
        estateId: e.id,
        role,
        due: w.turn + 1,
        expires: w.turn + 3,
      };
      break;
    }
    case "invite": {
      if (!p || !courtCandidateAvailable(w, p.id) || h.treasury < 5)
        return fail("초청 대상·개인 비용5·대기 시간을 확인하세요.");
      h.treasury -= 5;
      const accepted =
        random(c) * 100 < chance(w, p, h, role, PRIVATE_ROLES[role].wage);
      if (accepted)
        c.rows[p.id] = {
          ...reserve(w, p, h, e, role),
          due: w.turn + (p.faction === h.faction ? 1 : 2),
        };
      else c.cooldowns[p.id] = w.turn + 12;
      result = ok({ accepted });
      break;
    }
    case "recruit": {
      const fee = cmd.fee,
        wage = cmd.wage;
      if (
        !adult(p) ||
        row?.hostId !== h.id ||
        row.estateId !== e.id ||
        row.status !== "guest" ||
        publicHolders(w).has(p.id) ||
        row.lastOffer === w.turn
      )
        return fail("현재 실제 방문객과 한 달 한 번의 제안이 필요합니다.");
      if (
        !Number.isInteger(fee) ||
        fee < 5 ||
        fee > 100 ||
        !Number.isInteger(wage) ||
        wage < PRIVATE_ROLES[role].wage ||
        wage > 20 ||
        h.treasury < fee
      )
        return fail("영입비5–100·월 녹봉3–20·개인 재산을 확인하세요.");
      const accepted =
        random(c) * 100 <
        clamp(chance(w, p, h, role, wage) + (fee - 10) * 0.6, 5, 98);
      row.lastOffer = w.turn;
      if (accepted) {
        h.treasury -= fee;
        p.treasury += fee;
        Object.assign(row, {
          status: "member",
          role,
          wage,
          joined: w.turn,
          unpaid: 0,
          loyalty: clamp(
            42 +
              opinion(w, p.id, h.id) * 0.2 +
              (p.traits.includes("loyal") ? 20 : 0) -
              (p.traits.includes("ambitious") ? 8 : 0),
            15,
            95,
          ),
        });
        p.homeEstateId = e.id;
        p.faction = h.faction;
        p.liege = h.id;
        p.loyalty = row.loyalty;
        const holders = publicHolders(w);
        for (const q of row.companions) {
          const v = person(w, q.personId);
          if (v?.alive && !holders.has(v.id) && c.companions[v.id] === p.id) {
            v.homeEstateId = e.id;
            v.faction = h.faction;
            v.liege = h.id;
          }
        }
        changeOpinion(w, p.id, h.id, 5);
        c.stats.recruited++;
      }
      result = ok({ accepted });
      break;
    }
    case "dismiss":
      if (
        !p?.alive ||
        row?.hostId !== h.id ||
        row.estateId !== e.id ||
        !["guest", "member"].includes(row.status) ||
        publicHolders(w).has(p.id)
      )
        return fail("현재 사적 방문객·가신만 해임할 수 있습니다.");
      if (row.status === "member") release(w, row, "성주가 사임을 통보");
      else close(w, row, "departed", "방문 종료");
      break;
    case "role":
      if (
        !p?.alive ||
        row?.hostId !== h.id ||
        row.estateId !== e.id ||
        row.status !== "member" ||
        !Number.isInteger(cmd.wage) ||
        cmd.wage < PRIVATE_ROLES[role].wage ||
        cmd.wage > 20
      )
        return fail("현재 사적 가신과 유효 녹봉이 필요합니다.");
      row.role = role;
      row.wage = cmd.wage;
      break;
    case "edit": {
      if (
        h.id !== w.player ||
        !c.cheats[h.id] ||
        !p?.alive ||
        row?.hostId !== h.id ||
        row.estateId !== e.id ||
        !["guest", "member"].includes(row.status) ||
        publicHolders(w).has(p.id)
      )
        return fail(
          "치트 ON인 현재 궁정 방문객·사적 가신만 편집할 수 있습니다.",
        );
      const keys = [
        "charisma",
        "intrigue",
        "command",
        "stewardship",
        "learning",
        "martial",
      ];
      if (
        !cmd.skills ||
        keys.some(
          (k) =>
            !Number.isInteger(cmd.skills[k]) ||
            cmd.skills[k] < 0 ||
            cmd.skills[k] > 100,
        ) ||
        Object.keys(cmd.skills).some((k) => !keys.includes(k))
      )
        return fail("실제 여섯 능력치 0–100 정수가 필요합니다.");
      if (
        !Array.isArray(cmd.traits) ||
        cmd.traits.some((id) => !TRAIT_BY_ID[id])
      )
        return fail("등록된 특성만 사용할 수 있습니다.");
      const traits = [...new Set(cmd.traits)],
        checked = normalizeTraits(traits, { npc: true });
      if (checked.length !== traits.length)
        return fail("NPC 성격 최대3개 및 상반 특성 제한을 지켜야 합니다.");
      Object.assign(p, cmd.skills, { traits: checked });
      break;
    }
    default:
      return fail("연결되지 않은 궁정 명령입니다.");
  }
  record(
    w,
    h.id,
    e.id,
    type,
    p?.id || null,
    result.accepted === false
      ? "상대가 제안을 거절했습니다."
      : "실제 캠페인 명령 처리",
  );
  c.revision++;
  c.sequences[h.id] = cmd.sequence;
  c.receipts[cmd.id] = { signature, result };
  if (Object.keys(c.receipts).length > 600)
    delete c.receipts[Object.keys(c.receipts)[0]];
  return result;
}
function internalCommand(w, hostId, estateId, payload) {
  const c = w.courtLife;
  return courtLifeCommand(w, {
    ...payload,
    actorId: hostId,
    estateId,
    id: `private-ai:${hostId}:${w.turn}:${(c.sequences[hostId] || 0) + 1}`,
    sequence: (c.sequences[hostId] || 0) + 1,
    expectedRevision: c.revision,
  });
}
export function courtLifeMonth(w) {
  const c = w.courtLife;
  if (!c || c.lastTurn === w.turn) return;
  for (const p of w.characters) initializePortrait(w, p);
  const holders = publicHolders(w);
  for (const row of Object.values(c.rows).filter(active)) {
    const p = person(w, row.personId),
      e = w.settlements.find((e) => e.id === row.estateId),
      h = person(w, row.hostId);
    if (!p?.alive) {
      close(w, row, "dead", "실제 인물 사망");
      continue;
    }
    if (holders.has(p.id)) {
      close(w, row, "promoted", "공적 관직·영지 보유, 사적 고용 종료");
      continue;
    }
    for (const x of row.companions) {
      const q = person(w, x.personId);
      if (
        !q?.alive ||
        holders.has(q.id) ||
        (row.status === "member" && q.homeEstateId !== row.estateId)
      ) {
        if (c.companions[x.personId] === p.id) delete c.companions[x.personId];
      }
    }
    if (!h?.alive) {
      const heir =
        person(w, h?.successorId) ||
        person(w, e?.castellanId) ||
        person(w, e?.owner);
      if (heir?.alive && privateCourtAuthority(w, heir.id, e.id)) {
        row.hostId = heir.id;
        if (row.status === "member") {
          p.liege = heir.id;
          row.loyalty = clamp(row.loyalty - 12);
        }
        continue;
      }
      release(w, row, "주군 사망 후 계약 종료");
      continue;
    }
    if (!privateCourtAuthority(w, h.id, e?.id)) {
      release(w, row, "궁정 관할 상실");
      continue;
    }
    if (row.status === "invited" && row.due <= w.turn) {
      arrive(w, p, h, e, row, "개별 초청에 응함");
      continue;
    }
    if (row.status === "guest" && row.until <= w.turn) {
      close(w, row, "departed", "방문 기한 종료");
      continue;
    }
    if (row.status === "member") {
      const paid = Math.min(row.wage, Math.max(0, h.treasury));
      h.treasury -= paid;
      p.treasury += paid;
      c.stats.paid += paid;
      row.lastPay = { turn: w.turn, due: row.wage, paid };
      row.unpaid =
        paid === row.wage ? Math.max(0, row.unpaid - 1) : row.unpaid + 1;
      row.loyalty = clamp(
        row.loyalty +
          (paid === row.wage ? 1 : -8) +
          Math.round(opinion(w, p.id, h.id) / 40),
      );
      p.loyalty = row.loyalty;
      if (
        (row.unpaid >= 3 && row.loyalty < 45) ||
        (row.loyalty < 20 && random(c) < 0.3)
      )
        release(w, row, "체불·대우에 따른 이탈");
    }
  }
  const available = w.characters.filter((p) =>
    courtCandidateAvailable(w, p.id, { holders }),
  );
  for (const [key, call] of Object.entries(c.calls)) {
    if (call.expires <= w.turn) {
      delete c.calls[key];
      continue;
    }
    if (
      call.due === w.turn &&
      privateCourtAuthority(w, call.hostId, call.estateId)
    ) {
      const h = person(w, call.hostId),
        e = w.settlements.find((e) => e.id === call.estateId);
      let count = 0;
      for (const p of available
        .filter((p) => p.faction === h.faction)
        .sort((a, b) => fit(w, b, call.role) - fit(w, a, call.role))
        .slice(0, 12)) {
        if (count >= 2) break;
        if (
          courtCandidateAvailable(w, p.id, { holders }) &&
          random(c) * 100 <
            chance(w, p, h, call.role, PRIVATE_ROLES[call.role].wage)
        ) {
          arrive(
            w,
            p,
            h,
            e,
            reserve(w, p, h, e, call.role),
            "공개 초빙 공고에 응함",
          );
          count++;
        }
      }
    }
  }
  // One organic guest per actual local seat every four months. No new people are generated.
  const pools = new Map();
  for (const p of available) {
    if (!pools.has(p.faction)) pools.set(p.faction, []);
    pools.get(p.faction).push(p);
  }
  for (const e of w.settlements) {
    const h = person(w, e.castellanId || e.administrator || e.owner);
    if (!privateCourtAuthority(w, h?.id, e.id)) continue;
    const rows = Object.values(c.rows).filter(
        (r) => r.hostId === h.id && r.estateId === e.id && active(r),
      ),
      guests = rows.filter((r) => r.status === "guest");
    if ((w.turn + hash(e.id)) % 4 === 0 && guests.length < 3) {
      const pool = pools.get(h.faction) || [],
        role = Object.keys(PRIVATE_ROLES)[hash(e.id + w.turn) % 6];
      for (let i = 0; i < 12 && pool.length; i++) {
        const p = pool[Math.floor(random(c) * pool.length)];
        if (courtCandidateAvailable(w, p.id, { holders })) {
          arrive(
            w,
            p,
            h,
            e,
            reserve(w, p, h, e, role),
            "새 기회를 찾아온 인재",
          );
          break;
        }
      }
    }
    if (
      h.id !== w.player &&
      w.turn % 3 === 0 &&
      rows.filter((r) => r.status === "member").length < 3 &&
      guests.length &&
      h.treasury >= 16
    ) {
      const row = guests[0],
        p = person(w, row.personId);
      if (p && fit(w, p, row.role) > 48 && random(c) < 0.35)
        internalCommand(w, h.id, e.id, {
          type: "recruit",
          personId: p.id,
          role: row.role,
          fee: 10,
          wage: PRIVATE_ROLES[row.role].wage,
        });
    }
  }
  c.lastTurn = w.turn;
}
export function courtLifeView(
  w,
  estateId,
  { viewerId = w.player, query = "", role = "any" } = {},
) {
  const c = w.courtLife;
  if (!c) return null;
  const h = person(w, viewerId),
    e = w.settlements.find((e) => e.id === estateId);
  if (!h || !e) return null;
  const summary = (p) => ({
    id: p.id,
    name: p.name,
    age: p.age,
    sex: p.sex,
    nationId: p.faction,
    portrait: portraitFor(w, p).url,
    portraitInfo: portraitFor(w, p),
    skills: effectiveSkills(w, p),
    baseSkills: Object.fromEntries(
      [
        "charisma",
        "intrigue",
        "command",
        "stewardship",
        "learning",
        "martial",
      ].map((k) => [k, p[k]]),
    ),
    traits: [...p.traits],
  });
  const q = query.trim().toLowerCase(),
    holders = publicHolders(w),
    canHost = privateCourtAuthority(w, viewerId, e.id);
  return {
    version: 1,
    revision: c.revision,
    sequence: c.sequences[viewerId] || 0,
    canHost,
    cheat: !!c.cheats[viewerId],
    roles: PRIVATE_ROLES,
    rows: Object.values(c.rows)
      .filter(
        (r) =>
          r.hostId === viewerId &&
          r.estateId === e.id &&
          active(r) &&
          person(w, r.personId)?.alive,
      )
      .map((r) => ({
        person: summary(person(w, r.personId)),
        status: r.status,
        role: r.role,
        wage: r.wage ?? null,
        fee: 10,
        loyalty: r.status === "member" ? Math.round(r.loyalty) : null,
        unpaid: r.unpaid,
        lastPay: r.lastPay || null,
        due: r.due || null,
        companions: r.companions
          .filter((x) => c.companions[x.personId] === r.personId)
          .map((x) => ({ id: x.personId, name: person(w, x.personId)?.name })),
      })),
    candidates: canHost
      ? w.characters
          .filter(
            (p) =>
              courtCandidateAvailable(w, p.id, { holders }) &&
              (!q || `${p.name} ${p.id}`.toLowerCase().includes(q)),
          )
          .map((p) => ({
            p,
            fit: fit(w, p, PRIVATE_ROLES[role] ? role : "any"),
          }))
          .sort((a, b) => b.fit - a.fit || a.p.id.localeCompare(b.p.id))
          .slice(0, 28)
          .map(({ p, fit }) => ({ ...summary(p), fit: Math.round(fit) }))
      : [],
    events: c.events.filter((r) => r.hostId === viewerId).slice(-30),
    stats: { ...c.stats },
  };
}
export function validateCourtLife(w) {
  const errors = [],
    c = w.courtLife;
  if (!c) return errors;
  for (const [id, r] of Object.entries(c.rows))
    if (active(r)) {
      const p = person(w, id);
      if (!p?.alive) errors.push("dead private court " + id);
      if (!person(w, r.hostId)?.alive) errors.push("dead private host " + id);
      if (
        r.status === "member" &&
        (p.liege !== r.hostId ||
          p.homeEstateId !== r.estateId ||
          !Number.isFinite(r.wage) ||
          r.wage < 3)
      )
        errors.push("private contract " + id);
    }
  for (const p of w.characters)
    if (!p.birthplace || !p.portraitId)
      errors.push("portrait identity " + p.id);
  return errors;
}
