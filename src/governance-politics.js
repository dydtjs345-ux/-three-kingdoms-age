import { opinion } from "./people-life.js?v=0.7.0";
import {
  govPerson,
  govRecord,
  publicGrain,
  rounded as N,
  clamp,
} from "./governance-state.js?v=0.7.0";
const fail = (error) => ({ ok: false, error });
const current = (court) =>
  court.politics.disputes.find((d) => d.id === court.politics.active);
export const governmentSites = (w, id) =>
  w.settlements.filter(
    (s) => s.owner === id || govPerson(w, s.owner)?.liege === id,
  );
const isVassal = (court, s) => s.owner !== court.actorId;
const controls = (w, a) => {
  const s = w.settlements.find((s) => s.id === a.estateId);
  return s && (s.owner === a.id || s.administrator === a.id);
};
function actors(w, court) {
  const sites = governmentSites(w, court.actorId),
    result = new Map(),
    add = (id, s) => {
      const p = govPerson(w, id);
      if (
        !p?.alive ||
        p.age < 18 ||
        id === court.actorId ||
        p.faction !== govPerson(w, court.actorId)?.faction
      )
        return;
      const previous = court.politics.actors[id];
      if (result.has(id)) return;
      const a = previous || {
        id,
        estateId: s.id,
        grievance: 0,
        recognition: false,
        stance: "neutral",
        pledge: { cash: 0, grain: 0 },
        contribution: { cash: 0, grain: 0 },
      };
      if (!sites.some((s) => s.id === a.estateId)) a.estateId = s.id;
      a.controller = controls(w, a);
      result.set(id, a);
    };
  for (const s of sites) {
    add(s.owner, s);
    add(s.administrator, s);
  }
  for (const slot of Object.values(court.offices))
    if (slot.holder && sites.length)
      add(
        slot.holder,
        sites.find((s) => s.administrator === slot.holder) || sites[0],
      );
  court.politics.actors = Object.fromEntries(result);
  return [...result.values()];
}
function facts(w, court, s) {
  const r = s.governance.last,
    vassal = isVassal(court, s),
    loyalty = govPerson(w, s.owner)?.loyalty ?? 50;
  return {
    tax: s.governance.tax,
    tribute: s.governance.tribute,
    opinion: s.satisfaction,
    unrest: s.unrest,
    hunger: r?.hunger || 0,
    arrears:
      vassal && r
        ? Math.max(0, (r.tributePromised || 0) - (r.tributePaid || 0))
        : 0,
    loyalty,
  };
}
function grounds(w, court, s) {
  const v = facts(w, court, s),
    why = [];
  if (!isVassal(court, s) && v.tax >= 25 && v.opinion < 52)
    why.push(`직할 세율 ${v.tax}% · 민심 악화`);
  if (v.hunger > 0.12)
    why.push(`실제 식량 부족 ${Math.round(v.hunger * 100)}%`);
  if (isVassal(court, s) && (v.loyalty < 52 || v.arrears >= 3))
    why.push("공납 협력 악화 · 요구와 실납부 차이");
  if (v.unrest >= 55) why.push(`지역 불만 ${Math.round(v.unrest)}`);
  return why;
}
const traits = (w, a) => {
  const p = govPerson(w, a.id),
    t = new Set(p.traits || []);
  return {
    p,
    justice: clamp(
      60 +
        (t.has("just") ? 25 : 0) +
        (t.has("honest") ? 15 : 0) -
        (t.has("callous") ? 25 : 0),
    ),
    ambition: clamp(40 + (t.has("ambitious") ? 45 : 0)),
    fear: clamp(20 + (t.has("cautious") ? 20 : 0)),
    affinity: clamp(50 + opinion(w, a.id, a.authorityId) * 0.5),
    loyalty: p.loyalty ?? 50,
  };
};
function refresh(w, court, d, syncFaction = true) {
  const list = actors(w, court),
    site = w.settlements.find((s) => s.id === d.estateId);
  if (!site) return;
  const basis = grounds(w, court, site);
  if (basis.length) d.reasons = basis;
  const lead = list.find((a) => a.estateId === d.estateId);
  for (const a of list) {
    a.authorityId = court.actorId;
    const x = traits(w, a),
      local = a.estateId === d.estateId,
      kin = local || x.p.dynastyId === govPerson(w, lead?.id)?.dynastyId;
    a.recognition =
      d.reasons.length > 0 &&
      (local ? x.justice >= 55 : x.justice >= 70 || a.grievance > 40);
    const dis = local ? d.escalation * 1.1 : d.escalation * 0.55;
    const reform =
      (a.recognition ? 24 : 0) +
      a.grievance * 0.76 +
      dis +
      (kin ? 13 : 0) +
      x.ambition * 0.2 -
      x.loyalty * 0.3 -
      x.affinity * 0.23 -
      x.fear * 0.1;
    const gov =
      x.loyalty * 0.52 +
      x.affinity * 0.28 +
      x.fear * 0.16 +
      (govPerson(w, court.actorId)?.legitimacy ?? 50) * 0.2 -
      a.grievance * 0.62 -
      dis;
    a.stance =
      reform >= 49 && reform > gov + 6
        ? "reform"
        : gov >= 48
          ? "government"
          : "neutral";
    const s = w.settlements.find((s) => s.id === a.estateId),
      cash =
        s.governance.heldCash +
        (isVassal(court, s) ? w.governance.courts[s.owner]?.cash || 0 : 0);
    a.pledge =
      d.phase === "petition" || !a.controller || a.stance === "neutral"
        ? { cash: 0, grain: 0 }
        : {
            cash: Math.min(a.stance === "reform" ? 150 : 100, N(cash * 0.2)),
            grain: Math.min(
              a.stance === "reform" ? 350 : 300,
              Math.max(0, N((publicGrain(s) - s.population * 0.0065) * 0.12)),
            ),
          };
  }
  d.reformCount = list.filter((a) => a.stance === "reform").length;
  d.governmentCount = list.filter((a) => a.stance === "government").length;
  if (d.factionId && syncFaction) {
    const f = w.people.factions.find((f) => f.id === d.factionId);
    if (f) {
      f.members = list.filter((a) => a.stance === "reform").map((a) => a.id);
      if (f.members.length && !f.members.includes(f.leaderId))
        f.leaderId = f.members[0];
      f.active = f.members.length > 0;
    }
  }
}
export function governmentPoliticalMonth(w) {
  if (!w.governance || w.governance.lastPoliticalTurn === w.turn) return;
  for (const court of Object.values(w.governance.courts)) {
    if (!govPerson(w, court.actorId)?.alive || court.successorId) continue;
    const list = actors(w, court),
      sites = governmentSites(w, court.actorId);
    for (const a of list) {
      a.authorityId = court.actorId;
      const s = sites.find((s) => s.id === a.estateId),
        v = facts(w, court, s),
        x = traits(w, a);
      let score =
        Math.max(0, 60 - v.opinion) * 0.37 +
        Math.max(0, v.unrest - 22) * 0.28 +
        v.hunger * 25;
      score += isVassal(court, s)
        ? Math.max(0, 65 - v.loyalty) * 0.72 +
          Math.max(0, v.tribute - 22) * 1.6 +
          Math.min(10, v.arrears * 0.45)
        : Math.max(0, v.tax - 18) * 0.85;
      const target = clamp(
        score * (0.55 + (a.controller ? 90 : 45) / 150) - x.loyalty * 0.055,
        0,
        85,
      );
      a.grievance = clamp(
        a.grievance +
          (target - a.grievance) * (target > a.grievance ? 0.33 : 0.2),
      );
    }
    let d = current(court);
    if (govPerson(w, court.actorId).age < 18) {
      if (d) {
        d.pending = false;
        d.deferredUntilAdult = true;
      }
      continue; // Fiscal staff continue, but no invented regent makes political choices.
    }
    if (d?.deferredUntilAdult) {
      d.pending = true;
      delete d.deferredUntilAdult;
    }
    if (d && (d.closed || !sites.some((s) => s.id === d.estateId))) {
      court.politics.active = null;
      d = null;
    }
    if (!d) {
      d = court.politics.disputes.find(
        (d) => !d.closed && sites.some((s) => s.id === d.estateId),
      );
      if (d) {
        court.politics.active = d.id;
        if (d.conflictId) {
          const conflict = court.politics.archive.find(
            (c) => c.id === d.conflictId,
          );
          if (conflict) court.politics.conflict = conflict;
        }
      }
    }
    if (d?.phase === "war") continue;
    if (d) {
      refresh(w, court, d);
      if (!d.pending && w.turn >= d.nextReview) {
        const affected = list.filter((a) => a.estateId === d.estateId),
          mean =
            affected.reduce((n, a) => n + a.grievance, 0) /
            Math.max(1, affected.length);
        if (mean < 21 && d.escalation < 20)
          settle(w, court, d, "민생 회복과 합의에 따라 분쟁 종결");
        else d.pending = true;
      }
    } else if (w.turn >= court.politics.cooldown) {
      const candidate = sites
        .map((s) => ({
          s,
          reasons: grounds(w, court, s),
          pressure:
            list
              .filter((a) => a.estateId === s.id)
              .reduce((n, a) => n + a.grievance, 0) /
            Math.max(1, list.filter((a) => a.estateId === s.id).length),
        }))
        .filter((c) => c.reasons.length && c.pressure >= 27)
        .sort(
          (a, b) => b.pressure - a.pressure || a.s.id.localeCompare(b.s.id),
        )[0];
      if (candidate) {
        d = {
          id: `government-petition:${w.nextId++}`,
          estateId: candidate.s.id,
          phase: "petition",
          opened: w.turn,
          escalation: 0,
          reasons: candidate.reasons,
          ignored: 0,
          negotiated: 0,
          closed: false,
          pending: true,
        };
        court.politics.active = d.id;
        court.politics.disputes.push(d);
        refresh(w, court, d);
        govRecord(
          w,
          court.actorId,
          "petition",
          `${candidate.s.name}: ${d.reasons.join(" / ")}`,
          candidate.s.id,
        );
      }
    }
  }
  w.governance.lastPoliticalTurn = w.turn;
}
function settle(w, court, d, text) {
  d.closed = true;
  d.pending = false;
  d.phase = "truce";
  d.settled = w.turn;
  court.politics.cooldown = w.turn + 5;
  for (const id of d.heldEstateIds || []) {
    const s = w.settlements.find((s) => s.id === id);
    if (s?.governance.holdDisputeId === d.id) {
      s.governance.politicalHold = false;
      delete s.governance.holdDisputeId;
      delete s.governance.controllerId;
    }
  }
  for (const a of Object.values(court.politics.actors)) {
    a.grievance = clamp(a.grievance - 14);
    a.stance = "neutral";
    a.pledge = { cash: 0, grain: 0 };
  }
  const faction = w.people.factions.find((f) => f.id === d.factionId);
  if (faction) faction.active = false;
  govRecord(w, court.actorId, "settlement", text, d.estateId);
}
function concede(w, court, d) {
  const s = w.settlements.find((s) => s.id === d.estateId),
    g = s.governance;
  if (isVassal(court, s)) g.tribute = Math.max(10, g.tribute - 8);
  else g.tax = Math.max(5, g.tax - 10);
  const donor = isVassal(court, s)
    ? w.settlements.find(
        (site) =>
          site.owner === court.actorId &&
          !site.governance.politicalHold &&
          publicGrain(site) > 0,
      )
    : s;
  const relief = donor ? Math.min(1000, publicGrain(donor)) : 0;
  if (donor) donor.stock.grain -= relief;
  g.houseGrain += relief;
  s.satisfaction = clamp(s.satisfaction + 11);
  s.unrest = clamp(s.unrest - 12);
  for (const a of Object.values(court.politics.actors).filter(
    (a) => a.estateId === s.id,
  )) {
    a.grievance = clamp(a.grievance - 22);
    const p = govPerson(w, a.id);
    p.loyalty = clamp((p.loyalty ?? 50) + 4);
    const key = `${p.id}>${court.actorId}`;
    w.relations[key] = clamp((w.relations[key] || 0) + 9, -100, 100);
  }
}
export function governmentChoices(w, court) {
  const d = current(court);
  if (!d) return [];
  if (!governmentSites(w, court.actorId).some((s) => s.id === d.estateId))
    return [];
  if (d.phase === "war")
    return d.lastTalk === w.turn
      ? []
      : [
          { id: "truce", label: "휴전 교섭 · 120금" },
          { id: "truce-generous", label: "더 큰 양보와 휴전 · 220금" },
        ];
  if (!d.pending) return [];
  const options = [
    { id: "concede", label: "청원 수용 · 세율·공납 감면과 실제 구휼" },
    { id: "mediate", label: "조정 회의 · 공공 국고 100금" },
    { id: "refuse", label: "청원 거절 · 관계·충성·정통성 하락" },
  ];
  if (d.phase === "withhold")
    options.push({
      id: "enforce",
      label: "강경 대응 · 공공 국고 최대250금·실제 지원 물자 확정",
    });
  return options;
}
export function pendingGovernment(w, actor = w.player) {
  const c = w.governance?.courts[actor],
    d = c && current(c);
  return govPerson(w, actor)?.age >= 18 &&
    d?.pending &&
    governmentChoices(w, c).length
    ? {
        courtId: actor,
        dispute: structuredClone(d),
        choices: governmentChoices(w, c),
      }
    : null;
}
export function applyGovernmentChoice(w, court, c) {
  const d = current(court);
  if (
    !d ||
    d.id !== c.disputeId ||
    !governmentChoices(w, court).some((x) => x.id === c.choiceId)
  )
    return fail("현재 활성 분쟁의 유효한 선택이 필요합니다.");
  const s = w.settlements.find((s) => s.id === d.estateId),
    ruler = govPerson(w, court.actorId);
  if (c.choiceId === "concede") {
    concede(w, court, d);
    ruler.legitimacy = clamp((ruler.legitimacy ?? 50) + 3);
    settle(w, court, d, "청원 수용 · 부담 완화와 구휼");
  } else if (c.choiceId === "mediate") {
    if (court.cash < 100) return fail("조정 비용 100금 부족");
    court.cash -= 100;
    d.negotiated++;
    d.escalation = Math.max(0, d.escalation - 8);
    d.pending = false;
    d.nextReview = w.turn + 2;
    s.satisfaction = clamp(s.satisfaction + 4);
    for (const a of Object.values(court.politics.actors).filter(
      (a) => a.estateId === s.id,
    )) {
      a.grievance = clamp(a.grievance - 12);
      const key = `${a.id}>${court.actorId}`;
      w.relations[key] = clamp((w.relations[key] || 0) + 4, -100, 100);
    }
    refresh(w, court, d);
  } else if (c.choiceId === "refuse") {
    d.ignored++;
    d.escalation = clamp(d.escalation + 19);
    s.satisfaction = clamp(s.satisfaction - 5);
    s.unrest = clamp(s.unrest + 5);
    ruler.legitimacy = clamp((ruler.legitimacy ?? 50) - 3);
    for (const a of Object.values(court.politics.actors).filter(
      (a) => a.estateId === s.id,
    )) {
      a.grievance = clamp(a.grievance + 13);
      const p = govPerson(w, a.id);
      p.loyalty = clamp((p.loyalty ?? 50) - 3);
      const key = `${p.id}>${court.actorId}`;
      w.relations[key] = clamp((w.relations[key] || 0) - 7, -100, 100);
    }
    d.phase = "faction";
    refresh(w, court, d);
    if (!d.factionId) {
      d.factionId = `government-faction:${d.id}`;
      const members = Object.values(court.politics.actors)
        .filter((a) => a.stance === "reform")
        .map((a) => a.id);
      w.people.factions.push({
        id: d.factionId,
        leaderId: members[0] || null,
        nationId: ruler.faction,
        members,
        goal: "세율·공납 감면",
        active: members.length > 0,
        source: "governance",
        disputeId: d.id,
      });
    }
    if (d.reformCount >= 2 && d.ignored >= 2) {
      const supporters = Object.values(court.politics.actors).filter(
        (a) => a.stance === "reform" && a.controller && controls(w, a),
      );
      if (supporters.length) {
        d.phase = "withhold";
        d.heldEstateIds = [];
        for (const a of supporters) {
          const site = w.settlements.find((s) => s.id === a.estateId);
          if (!site.governance.politicalHold) {
            site.governance.politicalHold = true;
            site.governance.holdDisputeId = d.id;
            site.governance.controllerId = a.id;
            d.heldEstateIds.push(site.id);
          }
        }
      }
    }
    d.pending = false;
    d.nextReview = w.turn + 1;
  } else if (c.choiceId === "enforce") {
    const preview = { ...court, politics: structuredClone(court.politics) },
      previewDispute = preview.politics.disputes.find((x) => x.id === d.id);
    refresh(w, preview, previewDispute, false);
    const people = Object.values(preview.politics.actors),
      reform = people.filter((a) => a.stance === "reform"),
      gov = people.filter((a) => a.stance === "government");
    if (
      reform.length < 2 ||
      !gov.length ||
      !reform.some(
        (a) =>
          a.controller &&
          controls(w, a) &&
          w.settlements.find((s) => s.id === a.estateId).governance
            .politicalHold &&
          (a.pledge.cash || a.pledge.grain),
      ) ||
      court.cash < 100
    )
      return fail("확인 가능한 양측 지지와 물자가 부족합니다.");
    refresh(w, court, d);
    const conflict = {
      id: `government-conflict:${d.id}`,
      status: "civil-war",
      started: w.turn,
      claim: { cash: 0, grain: 0 },
      government: { cash: 0, grain: 0 },
      centralCash: 0,
      ownerTransfer: false,
      closed: false,
      contributions: [],
    };
    for (const a of Object.values(court.politics.actors)) {
      if (!a.controller || !controls(w, a) || a.stance === "neutral") continue;
      const site = w.settlements.find((s) => s.id === a.estateId),
        g = site.governance,
        rebel = a.stance === "reform";
      if (rebel !== g.politicalHold) continue;
      const localCourt = isVassal(court, site)
          ? w.governance.courts[site.owner]
          : null,
        pool = g.heldCash + (localCourt?.cash || 0),
        cash = Math.min(a.pledge.cash, pool),
        grain = Math.min(
          a.pledge.grain,
          Math.max(0, publicGrain(site) - N(site.population * 0.0065)),
        );
      const held = Math.min(g.heldCash, cash);
      g.heldCash -= held;
      if (localCourt) localCourt.cash -= cash - held;
      site.stock.grain -= grain;
      const side = rebel ? conflict.claim : conflict.government;
      side.cash += cash;
      side.grain += grain;
      a.contribution = { cash, grain };
      conflict.contributions.push({
        personId: a.id,
        estateId: site.id,
        side: rebel ? "claim" : "government",
        cash,
        grain,
      });
    }
    conflict.centralCash = Math.min(court.cash, 250);
    court.cash -= conflict.centralCash;
    conflict.government.cash += conflict.centralCash;
    if (court.politics.conflict)
      court.politics.archive.push(court.politics.conflict);
    court.politics.conflict = conflict;
    d.conflictId = conflict.id;
    d.phase = "war";
    d.pending = false;
    ruler.legitimacy = clamp((ruler.legitimacy ?? 50) - 7);
  } else {
    const generous = c.choiceId === "truce-generous",
      cost = generous ? 220 : 120;
    if (court.cash < cost) return fail(`휴전 교섭 비용 ${cost}금 부족`);
    court.cash -= cost;
    d.lastTalk = w.turn;
    const rebels = Object.values(court.politics.actors).filter(
      (a) => a.stance === "reform",
    );
    const mean =
      rebels.reduce((n, a) => {
        a.authorityId = court.actorId;
        const x = traits(w, a);
        return (
          n +
          x.loyalty * 0.25 +
          x.affinity * 0.16 -
          a.grievance * 0.55 -
          x.ambition * 0.1
        );
      }, 0) / Math.max(1, rebels.length);
    if ((generous ? 62 : 42) + mean >= 34) {
      concede(w, court, d);
      if (generous) {
        if (isVassal(court, s))
          s.governance.tribute = Math.max(10, s.governance.tribute - 5);
        else s.governance.tax = Math.max(5, s.governance.tax - 5);
      }
      court.politics.conflict.status = "ceasefire";
      court.politics.conflict.closed = true;
      court.politics.conflict.ended = w.turn;
      settle(w, court, d, "조건부 휴전 체결 · 확정 물자 장부 보존");
    } else
      govRecord(
        w,
        court.actorId,
        "mediation",
        `휴전 교섭 거절 · ${cost}금 지출`,
        s.id,
      );
  }
  return { ok: true };
}
