// Rules ported from the autonomy 0.1 handoff. No fixture, life tick or second economy.
import { person, clamp } from "./people-state.js?v=0.8.0";
import { effectiveSkills, traitModifiers } from "./people-rules.js?v=0.8.0";
import {
  opinion,
  changeOpinion,
  legalKin,
  designateHeir,
} from "./people-life.js?v=0.8.0";
import {
  dispatchCampaignCommand,
  commandError,
} from "./people-politics.js?v=0.8.0";
import {
  governanceCommand,
  eligibleGovernmentOfficer,
} from "./governance-commands.js?v=0.8.0";
import { GOV_OFFICES, publicGrain } from "./governance-state.js?v=0.8.0";
import { canManage } from "./settlements.js?v=0.8.0";
import { sovereign, canGovernNation } from "./hierarchy.js?v=0.8.0";

const fail = (error) => ({ ok: false, error });
const ok = (extra) => ({ ok: true, ...extra });
const adult = (p) => p?.alive && p.age >= 18;
const priority = (p) =>
  ["king", "governor", "castellan", "commander"].includes(p.officeType);
const hash = (value) =>
  [...String(value)].reduce(
    (h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0,
    2166136261,
  );
const ambition = (p) =>
  clamp(
    45 +
      (traitModifiers(p.traits).drivePolitics || 0) +
      (p.traits.includes("ambitious") ? 22 : 0),
  );
function random(a) {
  let x = a.rng | 0;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  return (a.rng = x >>> 0) / 4294967296;
}
function meta(w, id) {
  return (w.autonomy.people[id] ??= {
    cool: {},
    goal: null,
    memories: [],
    last: null,
  });
}
export function initializeAutonomy(w, { mode = "shadow" } = {}) {
  if (!w.people || !["shadow", "active"].includes(mode))
    throw Error("실제 캠페인과 AI 모드를 확인하세요.");
  if (!w.autonomy)
    w.autonomy = {
      version: 1,
      mode,
      revision: 0,
      lastTurn: w.turn,
      rng: (w.rng ^ 0x172bda1) >>> 0 || 1,
      cursor: 0,
      people: {},
      decisions: [],
      claims: [],
      lastHolders: Object.fromEntries(w.titles.map((t) => [t.id, t.holder])),
      receipts: {},
      stats: { decisions: 0, accepted: 0, rejected: 0, shadow: 0 },
    };
  return w;
}
function goal(w, p) {
  const m = meta(w, p.id);
  if (m.goal?.until > w.turn) return m.goal;
  const owns = w.settlements.some((s) => s.owner === p.id);
  const label =
    p.officeType === "king"
      ? p.traits.includes("greedy")
        ? "국고 확대"
        : "왕국 안정과 계승"
      : w.autonomy.claims.some(
            (c) => c.claimantId === p.id && c.status === "open",
          )
        ? "계승권 인정"
        : owns
          ? "영지와 가문의 성장"
          : p.officeType === "commander"
            ? "전공과 신임"
            : ambition(p) > 65
              ? "관직과 영향력"
              : p.children.length
                ? "자녀와 가문 육성"
                : "재산과 관계 형성";
  return (m.goal = {
    label,
    until: w.turn + 24 + (hash(p.id + ":" + w.turn) % 24),
  });
}
function remember(w, p, other, kind, value) {
  const m = meta(w, p.id);
  m.memories.push({ otherId: other?.id || null, kind, value, turn: w.turn });
  m.memories = m.memories.slice(-18);
}
function bond(w, p, b, n) {
  changeOpinion(w, p.id, b.id, n);
  changeOpinion(w, b.id, p.id, n > 0 ? n * 0.8 : n * 1.15);
  remember(w, p, b, n > 0 ? "은혜" : "원한", n);
  remember(w, b, p, n > 0 ? "은혜" : "원한", n);
}

// Candidate construction reads public state and actor-owned memories/knowledge only.
export function autonomyOptions(w, actorId, { pool = null } = {}) {
  const p = person(w, actorId),
    a = w.autonomy;
  if (!a || !adult(p)) return [];
  const m = meta(w, p.id),
    k = effectiveSkills(w, p),
    z = traitModifiers(p.traits),
    g = goal(w, p),
    out = [];
  const add = (type, score, reason, data = {}) => {
    if ((m.cool[type] ?? 0) > w.turn) return;
    if (
      (/가문|자녀/.test(g.label) && /marry|educate|social/.test(type)) ||
      (/영지|국고/.test(g.label) && /government/.test(type)) ||
      (/관직/.test(g.label) && /lobby|service/.test(type)) ||
      (/계승/.test(g.label) && /claim|heir/.test(type))
    )
      score += 7;
    out.push({
      type,
      score: score - Math.max(0, p.stress - 45) * 0.15 + (random(a) - 0.5) * 5,
      reason,
      ...data,
    });
  };
  add("rest", p.stress > 65 ? 95 : 12 + p.stress * 0.35, "스트레스와 휴식");
  const all =
    pool ||
    w.characters.filter(
      (q) => adult(q) && q.faction === p.faction && q.id !== p.id,
    );
  const sample = [];
  for (let i = 0; i < 14 && all.length; i++) {
    const b = all[Math.floor(random(a) * all.length)];
    if (b?.id !== p.id && !sample.includes(b)) sample.push(b);
  }
  const b = sample.sort(
    (b, c) => opinion(w, p.id, c.id) - opinion(w, p.id, b.id),
  )[0];
  if (b && p.treasury >= 2) {
    add(
      "social",
      30 + k.diplomacy * 0.25 + (z.driveSocial || 0),
      "방향성 관계·실제 접대 비용",
      { targetId: b.id },
    );
    if (opinion(w, p.id, b.id) < -18)
      add("rival", 34 + (z.driveIntrigue || 0), "공개된 갈등과 원한", {
        targetId: b.id,
      });
  }
  if (!p.spouses.length && p.treasury >= 5) {
    const partner = sample.find(
      (b) =>
        b.id !== w.player &&
        !b.spouses.length &&
        b.sex !== p.sex &&
        !legalKin(w, p, b) &&
        Math.abs(p.age - b.age) <= 20,
    );
    if (partner)
      add(
        "marry",
        48 + k.diplomacy * 0.22 + (z.driveRomance || 0),
        "성인·가계·상대의 동의",
        { targetId: partner.id },
      );
  }
  const child = p.children
    .map((id) => person(w, id))
    .find((c) => c?.alive && c.age < 18);
  if (child && p.treasury >= 4)
    add(
      "educate",
      52 + k.learning * 0.3 + (z.driveEducation || 0),
      "실제 자녀와 후견 교육",
      { targetId: child.id },
    );
  const king = person(w, sovereign(w, p.faction));
  if (p.liege && p.treasury >= 7 && ambition(p) > 58)
    add(
      "lobby",
      36 + k.diplomacy * 0.22 + ambition(p) * 0.2,
      "실제 주군에게 접견",
      { targetId: p.liege },
    );
  if (p.officeType === "commander" && king && p.treasury >= 8)
    add(
      "service",
      42 + k.command * 0.35 + p.loyalty * 0.22 + (z.driveWar || 0),
      "수비·군사 행정 임무, 야전 동원 아님",
      { targetId: king.id },
    );
  if (p.officeType === "commander" && p.loyalty < 40)
    add("refuse-service", 60 + ambition(p) * 0.18, "낮은 충성으로 임무 거절", {
      targetId: king?.id,
    });
  if (
    priority(p) &&
    b &&
    opinion(w, p.id, b.id) < -25 &&
    p.influence >= 23 &&
    p.treasury >= 15
  )
    add(
      "plot",
      28 + k.intrigue * 0.25 + (z.driveIntrigue || 0),
      "공개된 경쟁 대상에 대한 모의",
      { targetId: b.id },
    );
  if (priority(p) && b && p.treasury >= 10 && opinion(w, p.id, b.id) < -10)
    add(
      "investigate",
      30 + k.intrigue * 0.2 + (z.driveIntrigue || 0),
      "알고 있는 대상의 평판 조사",
      { targetId: b.id },
    );
  for (const s of w.people.secrets
    .filter((s) => s.knownBy.includes(p.id) && !s.revealed)
    .slice(-5)) {
    if (s.proven || s.kind !== "plot")
      add(
        "disclose",
        26 + k.intrigue * 0.22 + (z.driveIntrigue || 0),
        "직접 알고 있는 증거",
        { secretId: s.id },
      );
    if (
      s.kind === "affair" &&
      s.actorId !== p.id &&
      s.otherId !== p.id &&
      p.treasury >= 4
    )
      add(
        "blackmail",
        51 + k.intrigue * 0.3 + (z.driveIntrigue || 0),
        "실제로 아는 비밀과 당사자",
        { secretId: s.id, targetId: s.actorId },
      );
  }
  const claim = a.claims.find(
    (c) =>
      c.status === "open" &&
      c.nationId === p.faction &&
      c.claimantId !== p.id &&
      !c.positions?.[p.id],
  );
  if (priority(p) && claim)
    add(
      "assess-claim",
      58 + k.learning * 0.25 + (p.traits.includes("just") ? 15 : 0),
      "혈통 증거 인정과 정치 지지 구분",
      { claimId: claim.id },
    );
  if (
    priority(p) &&
    p.id !== king?.id &&
    ambition(p) > 65 &&
    p.influence >= 38 &&
    p.treasury >= 35 &&
    !w.people.factions.some((f) => f.active && f.members.includes(p.id)) &&
    (king?.legitimacy < 55 ||
      a.claims.some((c) => c.claimantId === p.id && c.status === "open"))
  )
    add(
      "form-faction",
      50 + ambition(p) * 0.25 - (p.loyalty || 60) * 0.35,
      "명분·정통성·야심과 실제 비용",
    );
  const f = w.people.factions.find(
    (f) =>
      f.active &&
      f.nationId === p.faction &&
      !f.members.includes(p.id) &&
      opinion(w, p.id, f.leaderId) >= 10,
  );
  if (priority(p) && f && p.loyalty < 65 && p.treasury >= 15)
    add("join-faction", 45 + ambition(p) * 0.25, "실제 파벌 지도자와 관계", {
      factionId: f.id,
    });
  if (p.id === king?.id) {
    if (!person(w, p.designatedHeir)?.alive) {
      const heir = p.children
        .map((id) => person(w, id))
        .filter((c) => c?.alive)
        .sort(
          (a, b) => b.charisma + b.stewardship - a.charisma - a.stewardship,
        )[0];
      if (heir) add("heir", 98, "살아 있는 실제 후계자", { targetId: heir.id });
    }
    const rival = sample.find(
      (q) => q.officeType === "king" && q.faction !== p.faction,
    );
    if (rival)
      add("diplomacy", 35 + k.diplomacy * 0.3, "양국 군주 권한 검증", {
        targetId: rival.id,
      });
  }
  if (w.governance) {
    const estates = w.settlements.filter(
        (s) => s.owner === p.id && !s.governance.politicalHold,
      ),
      court = w.governance.courts[p.id];
    for (const e of estates.slice(0, 3)) {
      const desired = p.traits.includes("greedy")
        ? 30
        : e.satisfaction < 45
          ? 5
          : 15;
      if (e.governance.tax !== desired)
        add(
          "government:tax",
          54 + Math.max(0, 60 - e.satisfaction) * 0.5 + (z.driveEstate || 0),
          "실제 직할령의 민심과 성격",
          { payload: { type: "tax", estateId: e.id, rate: desired } },
        );
      if (e.satisfaction < 55 && publicGrain(e) >= 100)
        add(
          "government:relief",
          60 + (100 - e.satisfaction) * 0.25,
          "실제 공공 곡창 구휼",
          { payload: { type: "relief", estateId: e.id, amount: 100 } },
        );
      if (court?.cash > 650 && !e.queue && e.slots.some((s) => !s))
        add(
          "government:build",
          53 + k.stewardship * 0.35,
          "기존 공역 슬롯·원료·금고 검사",
          { payload: { type: "build", estateId: e.id, building: "granary" } },
        );
    }
    if (court)
      for (const def of GOV_OFFICES) {
        if (court.offices[def.id].holder) continue;
        const q = all.find((q) =>
          eligibleGovernmentOfficer(w, p.id, q.id, def.id),
        );
        if (q)
          add(
            "government:appoint",
            48 + k.stewardship * 0.2,
            "기존 공적 임명 권한",
            { payload: { type: "appoint", officeId: def.id, personId: q.id } },
          );
      }
    const evidence = w.governance.evidence.find(
      (e) => !e.closed && e.knownBy?.includes(p.id),
    );
    if (evidence)
      add(
        "government:recover",
        70 + (p.traits.includes("just") ? 15 : 0),
        "발각된 실제 장부 증거",
        { payload: { type: "recover", evidenceId: evidence.id } },
      );
  }
  return out.sort((a, b) => b.score - a.score);
}

// This internal campaign router is also used by player-facing adapters. The caller
// supplies the authorized actor; UI adapters always bind that actor to world.player.
export function executeAutonomyAction(w, c) {
  if (
    !c ||
    typeof c !== "object" ||
    Array.isArray(c) ||
    typeof c.type !== "string"
  )
    return fail("유효한 인물 명령 형식이 필요합니다.");
  const a = w.autonomy,
    p = person(w, c?.actorId);
  if (!a || typeof c.id !== "string" || !c.id.length || c.id.length > 160)
    return fail("고유 AI 명령 ID가 필요합니다.");
  const sig = JSON.stringify(
    Object.fromEntries(
      Object.entries(c)
        .filter(([k]) => k !== "expectedRevision")
        .sort(([a], [b]) => a.localeCompare(b)),
    ),
  );
  if (a.receipts[c.id])
    return a.receipts[c.id].signature === sig
      ? { ...a.receipts[c.id].result, repeated: true }
      : fail("같은 명령 ID의 내용이 다릅니다.");
  if (c.expectedRevision !== a.revision || !adult(p))
    return fail("변경된 상태 또는 성인 권한을 확인하세요.");
  const m = a.people[p.id] || {
      cool: {},
      goal: null,
      memories: [],
      last: null,
    },
    b = person(w, c.targetId),
    type = c.type;
  if (!Number.isSafeInteger(c.sequence) || c.sequence !== (m.sequence || 0) + 1)
    return fail("인물별 명령 순서가 변경되었습니다.");
  if (
    p.id !== w.player &&
    b?.id === w.player &&
    ["marry", "affair", "divorce", "diplomacy"].includes(type)
  )
    return fail("플레이어의 직접 응답이 필요합니다.");
  if ((m.cool[type] ?? 0) > w.turn) return fail("행동 대기 시간입니다.");
  let cost = 0,
    duration = 6,
    result;
  const cmd = { actorId: p.id, otherId: b?.id };
  const mapped = {
    social: "friendship",
    rival: "rivalry",
    marry: "offerMarriage",
    divorce: "breakMarriage",
    affair: "beginAffair",
    plot: "plot",
    disclose: "reveal",
    diplomacy: "offerAlliance",
  };
  if (mapped[type]) {
    Object.assign(cmd, { type: mapped[type], secretId: c.secretId });
    const error = commandError(w, cmd);
    if (error) return fail(error);
    cost =
      {
        social: 2,
        rival: 4,
        marry: 5,
        divorce: 10,
        affair: 5,
        plot: 15,
        diplomacy: 12,
      }[type] || 0;
    duration = ["marry", "affair", "diplomacy"].includes(type)
      ? 12
      : type === "plot"
        ? 24
        : 6;
  } else if (type.startsWith("government:")) {
    if (!w.governance || type !== `government:${c.payload?.type}`)
      return fail("내정 명령 종류가 다릅니다.");
    result = governanceCommand(w, {
      ...c.payload,
      id: `autonomy:${c.id}`,
      actorId: p.id,
      expectedRevision: w.governance.revision,
    });
  } else
    switch (type) {
      case "rest":
        p.stress = clamp(p.stress - 12);
        duration = 1;
        result = ok();
        break;
      case "educate":
        if (!b?.alive || b.age >= 18 || !p.children.includes(b.id))
          return fail("실제 미성년 자녀만 교육할 수 있습니다.");
        cost = 4;
        break;
      case "lobby":
        if (!adult(b) || p.liege !== b.id)
          return fail("직속 주군에 대한 접견 권한이 없습니다.");
        cost = 7;
        break;
      case "service":
      case "refuse-service":
        if (
          p.officeType !== "commander" ||
          b?.id !== sovereign(w, p.faction) ||
          (type === "refuse-service" && p.loyalty >= 40)
        )
          return fail("해당 군사 행정 임무 권한이 없습니다.");
        cost = type === "service" ? 8 : 0;
        break;
      case "heir":
        if (!b?.alive || !p.children.includes(b.id))
          return fail("실제 생존 자녀 후계자가 필요합니다.");
        result = designateHeir(w, p.id, b.id);
        duration = 12;
        break;
      case "investigate":
        if (
          !priority(p) ||
          !adult(b) ||
          b.id === p.id ||
          b.faction !== p.faction
        )
          return fail("알고 있는 자국 인물의 조사가 필요합니다.");
        cost = 10;
        duration = 18;
        break;
      case "bribe":
        if (
          !priority(p) ||
          !adult(b) ||
          !priority(b) ||
          b.id === p.id ||
          b.faction !== p.faction
        )
          return fail("실제 정치적 당사자가 필요합니다.");
        cost = 12;
        duration = 12;
        break;
      case "blackmail": {
        const s = w.people.secrets.find(
          (s) =>
            s.id === c.secretId &&
            s.active &&
            !s.revealed &&
            s.knownBy.includes(p.id) &&
            s.actorId === b?.id &&
            s.actorId !== p.id &&
            s.otherId !== p.id,
        );
        if (!s || !adult(b))
          return fail("직접 아는 유효 비밀과 당사자가 필요합니다.");
        cost = 4;
        duration = 24;
        break;
      }
      case "form-faction":
        if (
          !priority(p) ||
          p.id === sovereign(w, p.faction) ||
          p.influence < 38 ||
          w.people.factions.some((f) => f.active && f.members.includes(p.id)) ||
          !(
            person(w, sovereign(w, p.faction))?.legitimacy < 55 ||
            a.claims.some((c) => c.claimantId === p.id && c.status === "open")
          )
        )
          return fail("검증된 명분·영향력·파벌 조건이 부족합니다.");
        cost = 35;
        break;
      case "join-faction":
        if (
          !w.people.factions.some(
            (f) =>
              f.id === c.factionId &&
              f.active &&
              f.nationId === p.faction &&
              !f.members.includes(p.id),
          )
        )
          return fail("가입할 실제 파벌이 없습니다.");
        cost = 15;
        break;
      case "assess-claim": {
        const claim = a.claims.find(
          (q) =>
            q.id === c.claimId &&
            q.status === "open" &&
            q.nationId === p.faction &&
            q.claimantId !== p.id,
        );
        if (!claim || !priority(p) || claim.positions?.[p.id])
          return fail("심의할 공개 청구권이 없습니다.");
        const q = person(w, claim.claimantId);
        if (!q?.alive) return fail("청구인이 사망했습니다.");
        claim.positions ??= {};
        claim.positions[p.id] = {
          recognition:
            claim.evidence >= 55 &&
            (effectiveSkills(w, p).learning >= 40 || p.traits.includes("just")),
          support:
            opinion(w, p.id, q.id) * 0.4 +
              (100 - p.loyalty) * 0.32 +
              (claim.evidence >= 55 ? 16 : 0) +
              (p.dynastyId === q.dynastyId ? 16 : 0) >=
            36,
          turn: w.turn,
        };
        result = ok();
        duration = 12;
        break;
      }
      default:
        return fail(
          "연결되지 않은 명령입니다. 자동 선전포고·동원·영토 이전은 실행하지 않습니다.",
        );
    }
  if (p.treasury < cost) return fail(`개인 재산 ${cost} 필요`);
  if (!result) {
    a.people[p.id] = m;
    p.treasury -= cost;
    if (mapped[type]) result = dispatchCampaignCommand(w, cmd);
    else
      switch (type) {
        case "educate": {
          result = dispatchCampaignCommand(w, {
            type: "appointGuardian",
            actorId: p.id,
            childId: b.id,
            guardianId: p.id,
          });
          break;
        }
        case "lobby":
          bond(w, p, b, 6);
          p.influence = clamp(p.influence + 3);
          result = ok();
          break;
        case "service":
          p.experience += 2;
          p.loyalty = clamp(p.loyalty + 2);
          bond(w, p, b, 3);
          result = ok();
          break;
        case "refuse-service":
          bond(w, p, b, -8);
          p.influence = clamp(p.influence - 2);
          result = ok();
          break;
        case "investigate": {
          const s = w.people.secrets.find(
            (s) =>
              s.active &&
              !s.revealed &&
              !s.knownBy.includes(p.id) &&
              (s.actorId === b.id || s.otherId === b.id),
          );
          if (
            s &&
            random(a) * 100 <
              clamp(
                20 +
                  (effectiveSkills(w, p).intrigue -
                    effectiveSkills(w, b).intrigue) *
                    0.6,
                3,
                70,
              )
          )
            s.knownBy.push(p.id);
          result = ok({ found: !!s?.knownBy.includes(p.id) });
          break;
        }
        case "bribe":
          if (
            random(a) * 100 <
            clamp(
              35 +
                ambition(b) * 0.3 +
                opinion(w, b.id, p.id) * 0.25 -
                (b.traits.includes("honest") ? 35 : 0),
              5,
              90,
            )
          ) {
            b.treasury += 12;
            bond(w, p, b, 8);
            result = ok({ accepted: true });
          } else {
            p.treasury += 12;
            bond(w, p, b, -3);
            result = ok({ accepted: false });
          }
          break;
        case "blackmail": {
          const paid =
            b.treasury >= 16 &&
            random(a) * 100 <
              clamp(
                50 -
                  opinion(w, b.id, p.id) * 0.25 +
                  (b.traits.includes("cautious") ? 20 : 0),
                5,
                90,
              );
          if (paid) {
            b.treasury -= 16;
            p.treasury += 16;
          }
          bond(w, p, b, -12);
          result = ok({ accepted: paid });
          break;
        }
        case "form-faction":
          result = dispatchCampaignCommand(w, {
            type: "createFaction",
            actorId: p.id,
            goal: "공개 명분에 따른 권한 협상",
          });
          break;
        case "join-faction":
          result = dispatchCampaignCommand(w, {
            type: "joinFaction",
            actorId: p.id,
            factionId: c.factionId,
          });
          break;
      }
    if (!result?.ok) {
      p.treasury += cost;
      return result || fail("지원하지 않는 행동입니다.");
    }
  }
  if (!result.ok) return result;
  a.people[p.id] = m;
  m.cool[type] = w.turn + duration;
  m.sequence = c.sequence;
  a.revision++;
  a.receipts[c.id] = { signature: sig, result };
  // Keep the latest receipt per actor/action: cooldown and world revision also
  // prevent an evicted old command from being replayed after its save round trip.
  if (Object.keys(a.receipts).length > 1200)
    delete a.receipts[Object.keys(a.receipts)[0]];
  return result;
}

function updateClaims(w) {
  const a = w.autonomy;
  for (const t of w.titles) {
    const previous = a.lastHolders[t.id];
    if (previous && previous !== t.holder) {
      const dead = person(w, previous);
      if (dead && !dead.alive)
        for (const id of dead.children) {
          const p = person(w, id);
          if (p?.alive && p.id !== t.holder) {
            const key = `succession:${t.id}:${previous}:${id}`;
            if (!a.claims.some((c) => c.id === key))
              a.claims.push({
                id: key,
                nationId: p.faction,
                titleId: t.id,
                claimantId: id,
                incumbentId: t.holder,
                evidence: 70,
                status: "open",
                turn: w.turn,
                positions: {},
              });
          }
        }
    }
    a.lastHolders[t.id] = t.holder;
  }
  for (const c of a.claims)
    if (c.status === "open" && !person(w, c.claimantId)?.alive)
      c.status = "expired";
  a.claims = a.claims
    .filter((c) => c.status === "open" || w.turn - c.turn < 120)
    .slice(-500);
}
export function autonomyTurn(w) {
  const a = w.autonomy;
  if (!a || a.lastTurn === w.turn) return;
  updateClaims(w);
  const adults = w.characters.filter(adult),
    selected = new Set();
  for (const p of adults)
    if (p.officeType === "king" || (priority(p) && w.turn % 3 === 0))
      selected.add(p.id);
  const ordinary = adults.filter((p) => !priority(p));
  for (
    let i = 0, n = Math.ceil(ordinary.length / 10);
    i < n && ordinary.length;
    i++
  )
    selected.add(ordinary[a.cursor++ % ordinary.length].id);
  const pools = new Map();
  for (const p of adults) {
    if (!pools.has(p.faction)) pools.set(p.faction, []);
    pools.get(p.faction).push(p);
  }
  for (const id of selected) {
    if (id === w.player && !w.people.observer) continue;
    const p = person(w, id),
      options = autonomyOptions(w, id, { pool: pools.get(p.faction) }),
      chosen = options[0];
    if (!chosen) continue;
    const result =
      a.mode === "shadow"
        ? ok({ shadow: true })
        : executeAutonomyAction(w, {
            ...chosen,
            actorId: id,
            id: `ai:${w.turn}:${id}`,
            sequence: (meta(w, id).sequence || 0) + 1,
            expectedRevision: a.revision,
          });
    const row = {
      turn: w.turn,
      actorId: id,
      goal: meta(w, id).goal?.label,
      chosen: { ...chosen },
      options: options.slice(0, 8),
      ok: result.ok,
      error: result.error || null,
      shadow: a.mode === "shadow",
    };
    a.stats.decisions++;
    a.stats[
      a.mode === "shadow" ? "shadow" : result.ok ? "accepted" : "rejected"
    ]++;
    a.decisions.push(row);
    meta(w, id).last = row;
    if (a.mode === "active") {
      p.lastDecision = { ...chosen, turn: w.turn, ok: result.ok };
      w.people.stats.npcDecisions++;
    }
  }
  a.decisions = a.decisions.slice(-900);
  a.lastTurn = w.turn;
}
export function autonomyView(
  w,
  viewerId = w.player,
  { observer = false } = {},
) {
  if (!w.autonomy) return null;
  return {
    version: 1,
    mode: w.autonomy.mode,
    stats: { ...w.autonomy.stats },
    self: structuredClone(w.autonomy.people[viewerId] || null),
    decisions: structuredClone(
      w.autonomy.decisions
        .filter((d) => observer || d.actorId === viewerId)
        .slice(-30),
    ),
    claims: structuredClone(w.autonomy.claims),
  };
}
