import { manuscriptById } from "./manuscripts.js?v=0.8.0";
import { person, alive, peopleRandom, clamp } from "./people-state.js?v=0.8.0";
import {
  opinion,
  legalKin,
  changeOpinion,
  marryPeople,
  divorcePeople,
  appointGuardian,
  conceive,
  deathCharacter,
} from "./people-life.js?v=0.8.0";
import { effectiveSkills } from "./people-rules.js?v=0.8.0";
import { canManage } from "./settlements.js?v=0.8.0";
import {
  canGovernNation,
  appointAdministrator,
  transferCrown,
  sovereign,
} from "./hierarchy.js?v=0.8.0";
import { diplomacy } from "./characters.js?v=0.8.0";
const fail = (error) => ({ ok: false, error }),
  ok = (extra) => ({ ok: true, ...extra });
export const CAMPAIGN_COMMANDS = new Set(
  "offerMarriage breakMarriage beginAffair endAffair createPregnancy investigate reveal claim mediation rivalry friendship appointGuardian conceal pay reconcile record offerAlliance openRebellion plot relief tax grantTitle transferEstate punish appointOffice authorizeShelter localRuling createFaction joinFaction transferCrown".split(
    " ",
  ),
);
const home = (w, a) =>
  w.settlements.find((s) => s.id === a?.homeEstateId) ||
  w.settlements.find((s) => s.owner === a?.id);
export function commandError(w, cmd) {
  const a = person(w, cmd.actorId),
    b = person(w, cmd.otherId),
    s = w.settlements.find((s) => s.id === cmd.estateId) || home(w, a),
    t = cmd.type;
  if (!w.people || !a?.alive || !CAMPAIGN_COMMANDS.has(t))
    return "명령 또는 생존 인물 정보가 없습니다.";
  if (cmd.otherId && (!b?.alive || b.id === a.id))
    return "생존한 다른 대상이 필요합니다.";
  if (
    [
      "offerMarriage",
      "breakMarriage",
      "beginAffair",
      "endAffair",
      "createPregnancy",
      "rivalry",
      "friendship",
      "offerAlliance",
      "openRebellion",
      "plot",
      "grantTitle",
      "transferEstate",
      "punish",
      "appointOffice",
      "transferCrown",
    ].includes(t) &&
    !b
  )
    return "대상 인물이 필요합니다.";
  if (
    t === "offerMarriage" &&
    (a.age < 18 ||
      b.age < 18 ||
      a.spouses.length ||
      b.spouses.length ||
      legalKin(w, a, b))
  )
    return "성인·미혼·비근친 혼인 조건이 필요합니다.";
  if (
    t === "beginAffair" &&
    (a.age < 18 ||
      b.age < 18 ||
      legalKin(w, a, b) ||
      a.spouses.includes(b.id) ||
      !(a.spouses.length || b.spouses.length))
  )
    return "성인 당사자와 비근친 관계 조건이 필요합니다.";
  if (a.age < 18 && !["record", "reconcile", "friendship"].includes(t))
    return "성인 권한이 필요합니다.";
  if (
    ["relief", "tax", "authorizeShelter", "localRuling"].includes(t) &&
    (!s || !canManage(w, a.id, s))
  )
    return "해당 영지의 실제 관리 권한이 없습니다.";
  if (t === "pay" && a.treasury < 8) return "개인 재산 8금 필요";
  if (t === "relief" && a.treasury < 9) return "개인 재산 9금 필요";
  if (t === "authorizeShelter" && a.treasury < 7) return "개인 재산 7금 필요";
  if (t === "tax" && s.stock.grain - (s.governance?.reserve || 0) < 8)
    return "현지 공공 곡물 8 필요";
  if (
    ["transferEstate", "appointOffice"].includes(t) &&
    s?.governance?.politicalHold
  )
    return "통제권 분쟁을 먼저 해결해야 합니다.";
  if (
    t === "offerAlliance" &&
    (!canGovernNation(w, a.id, a.faction) ||
      !canGovernNation(w, b.id, b.faction))
  )
    return "양국 군주만 국가 동맹을 체결할 수 있습니다.";
  if (
    t === "transferCrown" &&
    (!canGovernNation(w, a.id, a.faction) || a.faction !== b.faction)
  )
    return "국왕만 자국 인물에게 왕위를 이양할 수 있습니다.";
  if (["grantTitle", "transferEstate"].includes(t)) {
    const title = w.titles.find((x) => x.id === cmd.titleId);
    if (
      !title ||
      title.holder !== a.id ||
      b.faction !== a.faction ||
      title.rank === "king"
    )
      return "자신의 검증된 자국 작위가 필요합니다. 왕위는 별도 권한입니다.";
    if (
      t === "transferEstate" &&
      (!s || s.owner !== a.id || title.settlement !== s.id)
    )
      return "이양할 영지의 실제 소유권이 필요합니다.";
  }
  if (
    t === "appointOffice" &&
    (!s || !canManage(w, a.id, s) || a.faction !== b.faction || b.age < 18)
  )
    return "자국 성인에 대한 현지 임명 권한이 필요합니다.";
  if (
    t === "punish" &&
    b.liege !== a.id &&
    !canGovernNation(w, a.id, b.faction)
  )
    return "해당 인물에 대한 관할권이 없습니다.";
  if (
    t === "openRebellion" &&
    (a.liege !== b.id ||
      a.faction !== b.faction ||
      a.influence < 38 ||
      w.people.rebellions.some((x) => x.active && x.actorId === a.id))
  )
    return "직속 주군에 대한 근거와 영향력 38이 필요합니다.";
  if (
    ["plot", "beginAffair"].includes(t) &&
    a.influence < (t === "plot" ? 23 : 0)
  )
    return "모의에 필요한 영향력이 부족합니다.";
  if (
    ["reveal", "endAffair"].includes(t) ||
    (["investigate", "conceal"].includes(t) && cmd.secretId)
  ) {
    const z = w.people.secrets.find(
      (z) =>
        z.id === cmd.secretId &&
        (t !== "endAffair" || z.active) &&
        z.knownBy.includes(a.id),
    );
    if (!z) return "권한 있는 구체적 비밀 기록이 필요합니다.";
    if (t === "reveal" && !z.proven && z.kind === "plot")
      return "공표하기 전에 증거를 조사해야 합니다.";
  }
  return null;
}
export function dispatchCampaignCommand(w, cmd) {
  const error = commandError(w, cmd);
  if (error) return fail(error);
  const a = person(w, cmd.actorId),
    b = person(w, cmd.otherId),
    s = w.settlements.find((s) => s.id === cmd.estateId) || home(w, a);
  const bond = (n) => {
    if (b) {
      changeOpinion(w, a.id, b.id, n);
      changeOpinion(w, b.id, a.id, n);
    }
  };
  const z = w.people.secrets.find((z) => z.id === cmd.secretId);
  switch (cmd.type) {
    case "offerMarriage":
      return marryPeople(w, a.id, b.id);
    case "breakMarriage":
      return divorcePeople(w, a.id, b.id);
    case "createPregnancy": {
      const m = [a, b].find((p) => p.sex === "f"),
        f = [a, b].find((p) => p.sex === "m");
      return m && f
        ? conceive(w, m.id, f.id, { secretId: cmd.secretId })
        : fail("임신 조건 불충족");
    }
    case "appointGuardian": {
      const child =
        person(w, cmd.childId) ||
        a.children
          .map((id) => person(w, id))
          .find((c) => c?.alive && c.age < 18);
      return child
        ? appointGuardian(w, a.id, child.id, b?.id || cmd.guardianId)
        : fail("교육할 법적 자녀가 없습니다.");
    }
    case "pay":
      a.treasury -= 8;
      if (b) b.treasury += 8;
      bond(5);
      break;
    case "relief":
      a.treasury -= 9;
      s.treasury += 9;
      s.satisfaction = clamp(s.satisfaction + 5);
      s.unrest = clamp(s.unrest - 5);
      bond(4);
      break;
    case "tax":
      s.stock.grain -= 8;
      s.treasury += 11;
      s.unrest = clamp(s.unrest + 5);
      bond(-3);
      break;
    case "authorizeShelter":
      a.treasury -= 7;
      s.treasury += 7;
      s.shelterUntil = w.turn + 6;
      s.satisfaction = clamp(s.satisfaction + 4);
      break;
    case "offerAlliance":
      return diplomacy(w, a.id, b.id, "alliance");
    case "transferCrown":
      return transferCrown(w, a.id, a.faction, b.id);
    case "grantTitle": {
      const t = w.titles.find((t) => t.id === cmd.titleId);
      t.previousHolder = t.holder;
      t.holder = b.id;
      t.version = (t.version || 0) + 1;
      break;
    }
    case "transferEstate": {
      const t = w.titles.find((t) => t.id === cmd.titleId);
      s.owner = b.id;
      s.administrator = b.id;
      s.castellanId = b.id;
      t.previousHolder = t.holder;
      t.holder = b.id;
      t.version = (t.version || 0) + 1;
      break;
    }
    case "appointOffice": {
      if (cmd.office === "administrator")
        return appointAdministrator(w, a.id, s.id, b.id);
      if (!["grain-clerk", "archive-custodian"].includes(cmd.office))
        return fail("지원하지 않는 실무 관직입니다.");
      s.civilOffices ??= {};
      s.civilOffices[cmd.office] = {
        holder: b.id,
        appointed: w.turn,
        authority: a.id,
      };
      bond(6);
      break;
    }
    case "openRebellion": {
      const rebellion = {
        id: `revolt:${w.nextId++}`,
        actorId: a.id,
        liegeId: b.id,
        nationId: a.faction,
        turn: w.turn,
        due: w.turn + 5,
        active: true,
      };
      w.people.rebellions.push(rebellion);
      for (const e of w.settlements)
        if (e.owner === a.id) {
          e.unrest = clamp(e.unrest + 20);
          e.rebelWithholding = true;
        }
      bond(-20);
      break;
    }
    case "createFaction": {
      if (w.people.factions.some((f) => f.active && f.members.includes(a.id)))
        return fail("이미 파벌에 가입했습니다.");
      w.people.factions.push({
        id: `faction:${w.nextId++}`,
        leaderId: a.id,
        nationId: a.faction,
        members: [a.id],
        goal: cmd.goal || "권한 확대",
        active: true,
      });
      a.influence += 2;
      break;
    }
    case "joinFaction": {
      const f = w.people.factions.find(
        (f) => f.id === cmd.factionId && f.active && f.nationId === a.faction,
      );
      if (!f || f.members.includes(a.id))
        return fail("가입할 같은 국가 파벌이 없습니다.");
      f.members.push(a.id);
      a.influence += 2;
      break;
    }
    case "plot":
    case "beginAffair": {
      if (
        cmd.type === "beginAffair" &&
        (a.age < 18 ||
          b.age < 18 ||
          a.spouses.includes(b.id) ||
          !(a.spouses.length || b.spouses.length))
      )
        return fail("성인 당사자와 혼외 관계 조건이 필요합니다.");
      if (
        w.people.secrets.some(
          (z) =>
            z.active &&
            z.kind === (cmd.type === "plot" ? "plot" : "affair") &&
            z.actorId === a.id &&
            z.otherId === b.id,
        )
      )
        return fail("이미 진행 중인 비밀입니다.");
      const secret = {
        id: `secret:${w.nextId++}`,
        kind: cmd.type === "plot" ? "plot" : "affair",
        actorId: a.id,
        otherId: b.id,
        knownBy: cmd.type === "plot" ? [a.id] : [a.id, b.id],
        active: true,
        revealed: false,
        proven: false,
        turn: w.turn,
        due: cmd.type === "plot" ? w.turn + 3 : null,
      };
      w.people.secrets.push(secret);
      return ok({ secretId: secret.id });
    }
    case "investigate":
      if (!z) {
        a.cases ??= [];
        a.cases.push({
          targetId: b?.id,
          estateId: s?.id,
          turn: w.turn,
          rootId: cmd.rootId,
        });
        if (a.cases.length > 24) a.cases.shift();
        a.stress = clamp(a.stress + 1);
        return ok({
          message:
            "조사를 기록했습니다. 확인되지 않은 비밀은 공개하지 않습니다.",
        });
      }
      z.proven =
        peopleRandom(w) <
        clamp(0.3 + effectiveSkills(w, a).intrigue / 150, 0.1, 0.95);
      return ok({ proven: z.proven, secretId: z.id });
    case "reveal":
      z.revealed = true;
      changeOpinion(w, z.otherId, z.actorId, -15);
      return ok({ secretId: z.id });
    case "conceal":
      a.stress = clamp(a.stress - 3);
      return ok({ secretId: z?.id });
    case "endAffair":
      z.active = false;
      return ok({ secretId: z.id });
    case "claim":
      a.claims ??= [];
      if (cmd.titleId && !a.claims.includes(cmd.titleId))
        a.claims.push(cmd.titleId);
      a.influence += 2;
      break;
    case "rivalry":
      bond(-12);
      break;
    case "friendship":
      bond(10);
      break;
    case "mediation":
    case "reconcile":
      bond(6);
      a.stress = clamp(a.stress - 3);
      break;
    case "punish":
      b.influence = clamp(b.influence - 10);
      b.stress = clamp(b.stress + 8);
      bond(-10);
      break;
    case "localRuling": {
      const allowed = [
        "mediate",
        "support",
        "record",
        "investigate",
        "publish",
        "defer",
        "fund",
        "repair",
        "relief",
        "train",
        "negotiate",
        "audit",
        "refuse",
        "listen",
        "settle",
        "compromise",
        "wait",
        "recognize",
        "distribute",
        "reserve",
      ];
      // The manuscript's own ruling identifier is retained as a bounded civil decision.
      if (
        !manuscriptById
          .get(cmd.rootId)
          ?.choices.some(
            (ch) =>
              ch.id === cmd.choiceId &&
              ch.command === "localRuling" &&
              ch.ruling === cmd.ruling,
          )
      )
        return fail("검증된 원고의 판정 ID가 필요합니다.");
      s.rulings ??= [];
      s.rulings.push({
        id: cmd.rootId,
        choice: cmd.choiceId,
        ruling: cmd.ruling,
        actorId: a.id,
        turn: w.turn,
      });
      if (s.rulings.length > 48) s.rulings.shift();
      s.satisfaction = clamp(s.satisfaction + 2);
      a.prestige += 1;
      bond(2);
      break;
    }
    case "record":
      a.prestige += 1;
      break;
  }
  return ok();
}
export function politicalTurn(w) {
  for (const faction of w.people.factions) {
    faction.members = [
      ...new Set(faction.members.filter((id) => alive(w, id))),
    ];
    if (!faction.members.length) faction.active = false;
    else if (!alive(w, faction.leaderId)) faction.leaderId = faction.members[0];
  }
  for (const r of w.people.rebellions)
    if (r.active && r.due <= w.turn) {
      const a = person(w, r.actorId),
        b = person(w, r.liegeId);
      r.active = false;
      if (!a?.alive || !b?.alive) {
        r.result = "당사자 사망";
        continue;
      }
      const supporters = w.people.factions
        .filter((f) => f.active && f.members.includes(a.id))
        .reduce((n, f) => n + f.members.length, 0);
      const success =
        peopleRandom(w) <
        clamp(
          0.2 +
            (effectiveSkills(w, a).intrigue - effectiveSkills(w, b).intrigue) /
              180 +
            supporters * 0.025,
          0.05,
          0.85,
        );
      r.result = success ? "양보" : "진압";
      a.influence = clamp(a.influence + (success ? 10 : -12));
      b.legitimacy = clamp(b.legitimacy + (success ? -8 : 5));
      for (const s of w.settlements)
        if (s.owner === a.id) {
          s.rebelWithholding = false;
          s.unrest = clamp(s.unrest - 10);
          if (!success) {
            const fine = Math.min(a.treasury, 50);
            a.treasury -= fine;
            b.treasury += fine;
          }
        }
      w.log.unshift(
        `${a.name}의 반란: ${r.result}. 야전군은 자동 동원하지 않습니다.`,
      );
    }
  for (const z of w.people.secrets)
    if (z.active && z.kind === "plot" && z.due && z.due <= w.turn) {
      z.due = null;
      const a = person(w, z.actorId),
        b = person(w, z.otherId);
      if (!a?.alive || !b?.alive) {
        z.active = false;
        continue;
      }
      const success =
        peopleRandom(w) <
        clamp(
          0.15 +
            (effectiveSkills(w, a).intrigue - effectiveSkills(w, b).intrigue) /
              180,
          0.03,
          0.7,
        );
      z.proven = !success;
      if (success) deathCharacter(w, b.id, "비밀 모의");
      z.active = false;
      w.encounters.queue.push({
        id: `queue:${w.nextId++}`,
        eventId: "core-plot-review",
        actorId: a.id,
        otherId: b.id,
        secretId: z.id,
        due: w.turn + 1,
      });
    }
  for (const p of w.people.marriagePacts || [])
    if (p.active) {
      if (
        !alive(w, p.a) ||
        !alive(w, p.b) ||
        !person(w, p.a).spouses.includes(p.b)
      )
        p.active = false;
      else if (w.turn % 12 === 0) {
        changeOpinion(w, p.a, p.b, 2);
        changeOpinion(w, p.b, p.a, 2);
      }
    }
}
