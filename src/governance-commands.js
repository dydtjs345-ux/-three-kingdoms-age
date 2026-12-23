import { effectiveStat } from "./people-rules.js?v=0.7.0";
import { estateResources } from "./territory.js?v=0.7.0";
import {
  GOV_OFFICES,
  GOV_BUILDINGS,
  ensureCourt,
  govPerson,
  govRecord,
  govBuildingLevel,
  governanceCapacity,
  publicGrain,
  rounded as N,
  clamp,
} from "./governance-state.js?v=0.7.0";
import {
  governmentEffect,
  governmentOfficer,
} from "./governance-economy.js?v=0.7.0";
import {
  applyGovernmentChoice,
  governmentChoices,
  governmentPoliticalMonth,
  pendingGovernment,
} from "./governance-politics.js?v=0.7.0";

const fail = (error) => ({ ok: false, error });
const signature = (c) =>
  JSON.stringify(
    Object.fromEntries(
      Object.entries(c)
        .filter(([k]) => k !== "expectedRevision")
        .sort(([a], [b]) => a.localeCompare(b)),
    ),
  );
export function eligibleGovernmentOfficer(
  w,
  actor,
  id,
  officeId,
  occupied = null,
) {
  const c = govPerson(w, actor),
    p = govPerson(w, id);
  if (
    !c?.alive ||
    !p?.alive ||
    p.age < 18 ||
    p.faction !== c.faction ||
    p.id === actor ||
    p.officeType === "king"
  )
    return false;
  if (
    occupied
      ? occupied.has(id) && occupied.get(id) !== `${actor}:${officeId}`
      : Object.values(w.governance.courts).some((c) =>
          Object.entries(c.offices).some(
            ([key, slot]) =>
              slot.holder === id && (c.actorId !== actor || key !== officeId),
          ),
        )
  )
    return false;
  // Territorial office and central portfolio are distinct; a king cannot recruit
  // somebody else's sworn retainer through a local lord's menu.
  return (
    p.liege === actor ||
    (!p.liege && p.faction === c.faction) ||
    w.settlements.some(
      (s) =>
        s.owner === actor && (s.administrator === id || s.castellanId === id),
    ) ||
    (c.officeType === "king" && p.liege === actor)
  );
}
export function governmentGrainPrice(w, s) {
  return +(
    0.2 *
    ([3, 4, 5, 6, 7].includes(w.month) ? 1.2 : 0.88) *
    (w.governance.scenario === "drought" ? 1.8 : 1) *
    (s.coast ? 0.82 : 1)
  ).toFixed(3);
}
export function governanceCommand(w, c) {
  if (
    !w.governance ||
    !c ||
    typeof c.id !== "string" ||
    !c.id.length ||
    c.id.length >= 160
  )
    return fail("고유 내정 명령 ID와 활성 캠페인이 필요합니다.");
  const old = w.governance.receipts[c.id],
    sig = signature(c);
  if (old)
    return old.signature === sig
      ? { ok: true, unchanged: true }
      : fail("같은 명령 ID에 다른 요청을 사용할 수 없습니다.");
  if (c.expectedRevision !== w.governance.revision)
    return fail("내정 상태가 변경되었습니다. 다시 확인하세요.");
  const actor = govPerson(w, c.actorId),
    court = w.governance.courts[c.actorId],
    s = w.settlements.find((s) => s.id === c.estateId),
    o = GOV_OFFICES.find((o) => o.id === c.officeId);
  if (!actor?.alive || actor.age < 18 || !court || court.successorId)
    return fail("관할을 가진 생존 성인의 공공 계정이 필요합니다.");
  const local = [
    "tax",
    "policy",
    "build",
    "relief",
    "buy-grain",
    "sell-grain",
    "fund-estate",
  ];
  if (
    local.includes(c.type) &&
    (!s || s.owner !== actor.id || s.governance.politicalHold)
  )
    return fail(
      "실제 직할령의 평온한 통제권이 필요합니다. 봉신령에 강제할 수 없습니다.",
    );
  if (c.type === "political-choice") {
    const r = applyGovernmentChoice(w, court, c);
    if (!r.ok) return r;
  } else if (c.type === "tax") {
    if (![5, 10, 15, 20, 25, 30, 35].includes(c.rate))
      return fail("세율 범위 오류");
    s.governance.tax = c.rate;
  } else if (c.type === "policy") {
    if (!["balanced", "relief", "store"].includes(c.policy))
      return fail("구휼 정책 오류");
    s.governance.policy = c.policy;
  } else if (c.type === "appoint") {
    if (
      !o ||
      (c.personId !== null &&
        !eligibleGovernmentOfficer(w, actor.id, c.personId, o.id))
    )
      return fail("자국 성인·소속·중복 관직 조건을 확인하세요.");
    if (court.offices[o.id].holder === c.personId)
      return fail("변경이 없습니다.");
    const previous = govPerson(w, court.offices[o.id].holder);
    if (previous) previous.loyalty = clamp((previous.loyalty ?? 50) - 3);
    court.offices[o.id].holder = c.personId;
  } else if (c.type === "task") {
    if (
      !o ||
      !governmentOfficer(w, actor.id, o.id) ||
      !o.tasks.some((t) => t[0] === c.taskId)
    )
      return fail("재임 관직에 허용된 업무가 필요합니다.");
    court.offices[o.id].task = c.taskId;
  } else if (c.type === "salary") {
    if (!o || ![50, 100, 150].includes(c.salary)) return fail("봉급 비율 오류");
    court.offices[o.id].salary = c.salary;
  } else if (c.type === "transfer-private") {
    if (c.amount !== 200 || actor.treasury < 200)
      return fail("개인 재산 200금이 필요합니다.");
    actor.treasury -= 200;
    court.cash += 200;
  } else if (c.type === "fund-estate") {
    if (c.amount !== 100 || court.cash < 100)
      return fail("공공 국고 100금이 필요합니다.");
    court.cash -= 100;
    s.treasury += 100;
  } else if (c.type === "relief") {
    if (
      ![50, 100, 500, 1000, 2000].includes(c.amount) ||
      publicGrain(s) < c.amount
    )
      return fail("사용 가능한 공공 곡물이 부족합니다.");
    s.stock.grain -= c.amount;
    s.governance.houseGrain += c.amount;
    s.satisfaction = clamp(
      s.satisfaction +
        Math.min(5, (c.amount / Math.max(1, s.population * 0.01)) * 15),
    );
  } else if (c.type === "buy-grain" || c.type === "sell-grain") {
    if (![50, 100, 500, 1000, 2000].includes(c.amount))
      return fail("곡물 거래량 오류");
    const price = governmentGrainPrice(w, s);
    if (c.type === "buy-grain") {
      const cost = N(c.amount * price);
      if (
        publicGrain(s) + c.amount > governanceCapacity(s) ||
        court.cash < cost
      )
        return fail("공공 국고 또는 곡창 용량 부족");
      court.cash -= cost;
      s.stock.grain += c.amount;
    } else {
      if (publicGrain(s) - c.amount < s.population * 0.005)
        return fail("최소 식량 비축을 남겨야 합니다.");
      s.stock.grain -= c.amount;
      court.cash += N(c.amount * price * 0.65);
    }
  } else if (c.type === "tribute") {
    const v = s && govPerson(w, s.owner);
    if (
      !v ||
      v.liege !== actor.id ||
      s.governance.politicalHold ||
      ![10, 15, 20, 22, 25, 30].includes(c.rate)
    )
      return fail("직속 봉신과 유효한 공납 협정이 필요합니다.");
    if (
      c.rate > s.governance.tribute &&
      (v.loyalty ?? 50) + governmentEffect(w, actor.id, "envoy") * 20 <
        (c.rate - s.governance.tribute) * 5 + 55
    )
      return fail("봉신이 인상 요구를 거절했습니다.");
    v.loyalty = clamp(
      (v.loyalty ?? 50) - (c.rate - s.governance.tribute) * 1.5,
    );
    s.governance.tribute = c.rate;
  } else if (c.type === "build") {
    const b = Object.hasOwn(GOV_BUILDINGS, c.building)
        ? GOV_BUILDINGS[c.building]
        : null,
      type = c.building === "workshop" ? "agriWorkshop" : c.building,
      existing = s.slots.findIndex((b) => b?.type === type),
      slot = existing >= 0 ? existing : s.slots.findIndex((b) => !b),
      level = (existing >= 0 ? s.slots[existing].level : 0) + 1;
    if (!b || s.queue || slot < 0 || level > 4)
      return fail("일반 4슬롯과 하나의 공사 대기열을 확인하세요.");
    if (
      c.building === "irrigation" &&
      (!(s.coast || s.waterAccess) || s.terrain === "mountain")
    )
      return fail("수원에 접근 가능한 평야·삼림이 필요합니다.");
    if (
      c.building === "workshop" &&
      (s.stock.iron < 80 ||
        (!estateResources(w, s).includes("iron") &&
          !(s.coast && s.tradeRoutes.length)))
    )
      return fail("현지 철 80과 산지 또는 수운 교역 접근이 필요합니다.");
    if (court.cash < b.cash * level || s.stock.timber < b.timber * level)
      return fail("공공 국고 또는 목재 부족");
    court.cash -= b.cash * level;
    s.stock.timber -= b.timber * level;
    if (c.building === "workshop") s.stock.iron -= 80;
    s.queue = {
      kind: "building",
      type,
      slot,
      level,
      remaining: b.turns + level - 1,
      tileId: s.slots[slot]?.tileId || s.centerTileId,
      resource: null,
      funding: "government",
    };
  } else if (c.type === "recover") {
    const ev = w.governance.evidence.find(
        (e) =>
          e.id === c.evidenceId &&
          e.courtId === actor.id &&
          e.knownBy.includes(actor.id),
      ),
      p = ev && govPerson(w, ev.personId);
    if (!ev || ev.closed || !p)
      return fail("관할과 증거 열람 권한이 있는 미해결 증거가 필요합니다.");
    const seized = Math.min(p.treasury, ev.cash);
    p.treasury -= seized;
    court.cash += seized;
    ev.closed = true;
    ev.recovered = seized;
    p.loyalty = clamp((p.loyalty ?? 50) - 12);
  } else return fail("지원하지 않는 내정 명령입니다.");
  w.governance.receipts[c.id] = { signature: sig, turn: w.turn };
  w.governance.revision++;
  govRecord(
    w,
    actor.id,
    c.type,
    `${actor.name}: ${c.type} 명령 반영`,
    s?.id || null,
    c.type === "recover" ? [actor.id] : null,
  );
  return { ok: true };
}
export function automaticGovernmentChoices(
  w,
  { autoPlayer = false, onlyPlayer = false } = {},
) {
  if (!w.governance) return;
  const occupied = new Map(
    Object.values(w.governance.courts).flatMap((c) =>
      Object.entries(c.offices)
        .filter(([, s]) => s.holder)
        .map(([id, s]) => [s.holder, `${c.actorId}:${id}`]),
    ),
  );
  for (const court of Object.values(w.governance.courts)) {
    const p = govPerson(w, court.actorId);
    if (!p?.alive || p.age < 18 || court.successorId) continue;
    if (onlyPlayer && p.id !== w.player) continue;
    if (p.id === w.player && !autoPlayer) continue;
    // NPCs use exactly the same eligibility, funding, locks and command validator.
    const empty = GOV_OFFICES.find((o) => !court.offices[o.id].holder);
    if (!onlyPlayer && empty && w.turn % 3 === 0) {
      const candidate = w.characters
        .filter((c) =>
          eligibleGovernmentOfficer(w, p.id, c.id, empty.id, occupied),
        )
        .map((p) => ({ p, skill: effectiveStat(w, p, empty.skill) }))
        .sort(
          (a, b) => b.skill - a.skill || a.p.id.localeCompare(b.p.id),
        )[0]?.p;
      if (candidate) {
        const r = governanceCommand(w, {
          id: `government-ai:${p.id}:${w.turn}:appoint`,
          expectedRevision: w.governance.revision,
          actorId: p.id,
          type: "appoint",
          officeId: empty.id,
          personId: candidate.id,
        });
        if (r.ok) occupied.set(candidate.id, `${p.id}:${empty.id}`);
      }
    }
    const d = court.politics.disputes.find(
      (d) => d.id === court.politics.active,
    );
    if (!d?.pending) continue;
    // Conservative observer decisions are explicit. Real NPC disposition weights
    // mediation/refusal, while no NPC creates field armies or declares a war here.
    const harsh =
      p.id !== w.player &&
      (p.traits || []).includes("callous") &&
      (p.traits || []).includes("stubborn") &&
      d.ignored < 2;
    const choice = harsh
      ? "refuse"
      : court.cash >= 100 && d.negotiated < 1
        ? "mediate"
        : "concede";
    governanceCommand(w, {
      id: `government-ai:${p.id}:${w.turn}:${d.id}:choice`,
      expectedRevision: w.governance.revision,
      actorId: p.id,
      type: "political-choice",
      disputeId: d.id,
      choiceId: choice,
    });
  }
}
export function afterGovernmentMonth(w, options) {
  if (!w.governance) return;
  governmentPoliticalMonth(w);
  automaticGovernmentChoices(w, options);
}
