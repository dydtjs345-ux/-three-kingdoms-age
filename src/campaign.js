import { peopleTurn } from "./people-runtime.js?v=0.8.0";
import { courtLifeMonth } from "./court-life.js?v=0.8.0";
import { consumeGovernmentGrain } from "./governance-economy.js?v=0.8.0";
import { pendingGovernment } from "./governance-politics.js?v=0.8.0";
import {
  afterGovernmentMonth,
  automaticGovernmentChoices,
} from "./governance-commands.js?v=0.8.0";
import { tile } from "./hex.js?v=0.8.0";
import { advanceHexArmies, atEstateCenter } from "./hex-movement.js?v=0.8.0";
import { syncTerritory } from "./territory.js?v=0.8.0";
import {
  commander,
  atWar,
  relation,
  succession,
  allied,
} from "./characters.js?v=0.8.0";
import {
  army,
  settlement,
  ownerFaction,
  strength,
  sameRealm,
  availablePopulation,
  canManage,
} from "./world.js?v=0.8.0";
import { economyTurn, build, fail } from "./economy.js?v=0.8.0";
import { recruitmentTurn } from "./recruitment.js?v=0.8.0";
import { marchPlan } from "./orders.js?v=0.8.0";
import { createBattle } from "./battle.js?v=0.8.0";
import {
  tacticalWaiting,
  applyInterimTacticalLosses,
  continueTacticalBattle,
  reconcileTacticalTroops,
} from "./tactical-engine.js?v=0.8.0";
import { makeMarchLeg, normalizeMarch } from "./movement.js?v=0.8.0";
import { settlementsTurn } from "./settlements.js?v=0.8.0";
import { stopAIMilitaryOrders } from "./military-policy.js?v=0.8.0";
export function move(w, owner, armyId, to) {
  if (w.pendingBattle?.sides.some((s) => s.armyIds.includes(armyId)))
    return fail("교전 중인 군단은 전투 종료 전에 이동할 수 없습니다.");
  const plan = marchPlan(w, owner, armyId, to);
  if (!plan.ok) return plan;
  army(w, armyId).order = plan.order;
  army(w, armyId).rallyPoint = null;
  return { ok: true };
}
export function capture(w, s, owner) {
  const previous = s.owner;
  s.owner = owner;
  s.administrator = owner;
  if (w.hierarchyRevision) s.castellanId = owner;
  for (const key of ["reserve", "garrison"]) {
    const kept = [];
    for (const u of s.forces[key]) {
      if (u.owner !== owner) {
        u.captive = true;
        s.forces.prisoners.push(u);
      } else kept.push(u);
    }
    s.forces[key] = kept;
  }
  const title = w.titles?.find((t) => t.settlement === s.id);
  if (title) {
    title.holder = owner;
    title.administrator = owner;
  }
  s.siege = null;
  s.unrest = 25;
  w.log.unshift(`${commander(w, owner).name}: ${s.name} 점령`);
  relation(w, previous, owner, -15);
  syncTerritory(w);
}
export function findEngagement(w) {
  if (w.territory) return findHexEngagement(w);
  if (w.pendingBattle) return w.pendingBattle;
  for (const s of w.settlements) {
    const all = w.armies.filter(
      (a) =>
        a.location === s.id && strength(a) > 0 && !(a.retreatUntil >= w.turn),
    );
    const attacker = all.find(
      (a) =>
        a.owner === w.player &&
        !sameRealm(w, a.owner, s.owner) &&
        atWar(w, ownerFaction(w, a.owner), ownerFaction(w, s.owner)),
    );
    if (!attacker) continue;
    const af = ownerFaction(w, attacker.owner),
      attackers = all.filter((a) => ownerFaction(w, a.owner) === af),
      defenders = all.filter((a) => atWar(w, af, ownerFaction(w, a.owner)));
    if (
      s.forces.garrison.some((u) => u.strength > 0) &&
      !(s.garrisonDefeatedUntil > w.turn) &&
      atWar(w, af, ownerFaction(w, s.owner))
    ) {
      defenders.push({
        id: `garrison:${s.id}`,
        owner: s.owner,
        commander: s.administrator || s.owner,
        location: s.id,
        units: s.forces.garrison,
      });
    }
    if (defenders.length) {
      w.pendingBattle = createBattle(w, attackers, defenders, s.id);
      return w.pendingBattle;
    }
    if (s.fort.level > 0) {
      if (!s.siege || s.siege.owner !== attacker.owner) {
        s.siege = {
          owner: attacker.owner,
          progress: 0,
          required: s.fort.level * 2 + 1,
        };
        w.log.unshift(`${s.name} 포위 시작: 성곽은 즉시 함락되지 않습니다.`);
      }
    } else capture(w, s, attacker.owner);
  }
  return null;
}
function siegeTurn(w) {
  for (const s of w.settlements.filter((s) => s.siege)) {
    if (w.pendingBattle?.location === s.id) continue;
    const besiegers = w.armies.filter(
      (a) =>
        a.location === s.id &&
        atEstateCenter(w, a, s.id) &&
        a.owner === s.siege.owner &&
        strength(a) > 0,
    );
    if (!besiegers.length) {
      s.siege = null;
      continue;
    }
    const n = besiegers.reduce((n, a) => n + strength(a), 0),
      cost = Math.ceil(n * 0.15);
    const supply =
      settlement(w, besiegers[0].units.find((u) => !u.merc)?.home) || s;
    if (!canManage(w, s.siege.owner, supply) || supply.stock.grain < cost) {
      w.log.unshift(`${s.name} 포위군 보급 부족`);
      continue;
    }
    consumeGovernmentGrain(supply, cost);
    s.siege.progress += n >= 100 ? 1 : 0;
    if (s.siege.progress >= s.siege.required) capture(w, s, s.siege.owner);
  }
}
// Civil administration only. Military AI is deliberately absent during this
// development stage, even when a player or an old save has declared wars.
export function aiTurn(w) {
  stopAIMilitaryOrders(w);
  for (const c of w.characters.filter(
    (c) =>
      c.alive &&
      c.id !== w.player &&
      w.settlements.some((s) => s.owner === c.id),
  )) {
    const own = w.settlements.filter(
      (s) => s.owner === c.id && s.administrator !== w.player,
    );
    if (w.turn % 3 === 0) {
      const s = own.find((s) => !s.siege);
      if (s) {
        if (!s.queue && c.treasury > 2400) {
          const empty = s.slots.findIndex((b) => !b);
          if (empty >= 0)
            build(
              w,
              c.id,
              s.id,
              empty,
              s.stock.grain < 400 ? "farm" : "market",
            );
        }
      }
    }
  }
}
export function nextTurn(w, { ai = true, autoPlayer = false } = {}) {
  if (
    w.people &&
    !autoPlayer &&
    (w.encounters?.pending || w.people.heirChoices)
  )
    return fail("사건 또는 후계자 선택을 먼저 마쳐야 합니다.");
  if (w.pendingBattle && !tacticalWaiting(w.pendingBattle))
    return fail("전투를 먼저 마쳐야 합니다.");
  if (pendingGovernment(w)) {
    if (!autoPlayer) return fail("내정 청원 선택을 먼저 마쳐야 합니다.");
    automaticGovernmentChoices(w, { autoPlayer: true, onlyPlayer: true });
  }
  const continuingBattle = w.pendingBattle;
  if (continuingBattle) applyInterimTacticalLosses(w, continuingBattle);
  if (ai) aiTurn(w);
  w.turn++;
  w.month++;
  if (w.month > 12) {
    w.month = 1;
    w.year++;
  }
  economyTurn(w);
  if (continuingBattle) reconcileTacticalTroops(w, continuingBattle);
  recruitmentTurn(w);
  if (continuingBattle) reconcileTacticalTroops(w, continuingBattle);
  if (!w.people) succession(w);
  for (const a of w.armies)
    if (
      a.rallyPoint &&
      (!w.territory
        ? a.rallyPoint !== a.location
        : !atEstateCenter(w, a, a.rallyPoint)) &&
      !a.order &&
      !(a.readyTurn > w.turn)
    ) {
      const p = marchPlan(w, a.owner, a.id, a.rallyPoint);
      if (p.ok) a.order = p.order;
    }
  settlementsTurn(w);
  if (w.territory) {
    advanceHexArmies(w, findEngagement);
  } else {
    for (const a of w.armies)
      if (a.order) {
        a.order = normalizeMarch(w, a);
        a.order.elapsed++;
        a.order.remaining--;
        a.order.distanceRemaining = Math.max(
          0,
          (a.order.distance * a.order.remaining) / a.order.total,
        );
      }
    // Opposing marches on the same graph edge meet instead of swapping past each other.
    for (let i = 0; i < w.armies.length; i++)
      for (let j = i + 1; j < w.armies.length; j++) {
        const a = w.armies[i],
          b = w.armies[j];
        if (
          !a.order ||
          !b.order ||
          !atWar(w, ownerFaction(w, a.owner), ownerFaction(w, b.owner))
        )
          continue;
        if (
          a.order.from === b.order.to &&
          a.order.to === b.order.from &&
          a.order.elapsed / a.order.total + b.order.elapsed / b.order.total >= 1
        ) {
          const location = a.order.to;
          a.previousLocation = a.order.from;
          b.previousLocation = b.order.from;
          a.location = b.location = location;
          a.order = b.order = null;
          a.rallyPoint = b.rallyPoint = null;
          w.log.unshift(
            `${settlement(w, location).name} 방면에서 행군 군단 조우`,
          );
        }
      }
    for (const a of w.armies)
      if (a.order && a.order.remaining <= 0) {
        a.previousLocation = a.location;
        a.location = a.order.to;
        a.continueRoute = a.order;
        a.order = null;
      }
    for (const a of w.armies)
      if (a.continueRoute) {
        const o = a.continueRoute;
        delete a.continueRoute;
        if (
          o.route?.length &&
          (sameRealm(w, a.owner, settlement(w, a.location).owner) ||
            allied(
              w,
              ownerFaction(w, a.owner),
              ownerFaction(w, settlement(w, a.location).owner),
            ))
        ) {
          const target = settlement(w, o.route[0]);
          if (
            target &&
            (sameRealm(w, a.owner, target.owner) ||
              allied(
                w,
                ownerFaction(w, a.owner),
                ownerFaction(w, target.owner),
              ) ||
              atWar(w, ownerFaction(w, a.owner), ownerFaction(w, target.owner)))
          )
            a.order = makeMarchLeg(
              w,
              a,
              o.route[0],
              o.route.slice(1),
              o.destination,
            );
        }
      }
    for (const a of w.armies)
      if (a.rallyPoint === a.location) a.rallyPoint = null;
  }
  siegeTurn(w);
  findEngagement(w);
  for (const s of w.settlements) {
    if (!s.governance) s.unrest = Math.max(0, s.unrest - 1);
    s.manpower = Math.min(s.manpower, availablePopulation(w, s));
  }
  peopleTurn(w, { autoPlayer });
  afterGovernmentMonth(w, { autoPlayer });
  courtLifeMonth(w);
  if (continuingBattle) continueTacticalBattle(continuingBattle, w.turn, w);
  syncTerritory(w);
  w.log = w.log.slice(0, 80);
  const holdings = w.settlements.filter(
    (s) => ownerFaction(w, s.owner) === ownerFaction(w, w.player),
  ).length;
  if (holdings === w.settlements.length && !w.ended) {
    w.ended = true;
    w.log.unshift(
      "모든 거점 통일! 왕조의 새 시대가 열렸습니다. 계속 플레이할 수 있습니다.",
    );
  }
  return { ok: true };
}

function findHexEngagement(w) {
  if (w.pendingBattle) return w.pendingBattle;
  for (const a of w.armies.filter(
    (a) =>
      a.owner === w.player && strength(a) > 0 && !(a.retreatUntil >= w.turn),
  )) {
    const t = tile(w, a.tileId);
    if (!t) continue;
    const s = settlement(w, t.estateId) || settlement(w, a.location),
      af = ownerFaction(w, a.owner);
    const present = w.armies.filter(
        (b) =>
          b.tileId === t.id && strength(b) > 0 && !(b.retreatUntil >= w.turn),
      ),
      attackers = present.filter((b) => ownerFaction(w, b.owner) === af),
      defenders = present.filter((b) => atWar(w, af, ownerFaction(w, b.owner)));
    const hostileCenter =
      t.id === s.centerTileId && atWar(w, af, ownerFaction(w, s.owner));
    if (
      hostileCenter &&
      s.forces.garrison.some((u) => u.strength > 0) &&
      !(s.garrisonDefeatedUntil > w.turn)
    )
      defenders.push({
        id: `garrison:${s.id}`,
        owner: s.owner,
        commander: s.administrator || s.owner,
        location: s.id,
        units: s.forces.garrison,
      });
    if (defenders.length) {
      w.pendingBattle = createBattle(w, attackers, defenders, s.id);
      w.pendingBattle.tileId = t.id;
      w.pendingBattle.terrain = ["forest", "mountain"].includes(t.terrain)
        ? t.terrain
        : "plain";
      return w.pendingBattle;
    }
    if (hostileCenter) {
      if (s.fort.level) {
        if (!s.siege)
          s.siege = {
            owner: a.owner,
            progress: 0,
            required: s.fort.level * 2 + 1,
          };
      } else capture(w, s, a.owner);
    }
  }
  return null;
}
