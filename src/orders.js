import {
  hexMarchPlan,
  hexCancel,
  hexRoute,
  destinationTile,
  armyTile,
} from "./hex-movement.js?v=0.8.0";
// Campaign commands shared by player UI and AI. No resource/population duplication.
import { army, settlement, ownerFaction, sameRealm } from "./world.js?v=0.8.0";
import { commander, atWar, allied } from "./characters.js?v=0.8.0";
import {
  movementProfile,
  makeMarchLeg,
  normalizeMarch,
  remainingTurns,
} from "./movement.js?v=0.8.0";
const fail = (error) => ({ ok: false, error });
export function assignCommander(w, owner, id, characterId) {
  const a = army(w, id),
    c = commander(w, characterId);
  if (
    !a ||
    a.owner !== owner ||
    !c?.alive ||
    c.faction !== ownerFaction(w, owner) ||
    w.pendingBattle
  )
    return fail("소유한 군대와 같은 세력의 생존 지휘관이 필요합니다.");
  a.commander = characterId;
  return { ok: true };
}
export function detach(w, owner, id, unitIds) {
  const a = army(w, id),
    ids = new Set(unitIds);
  if (
    !a ||
    a.owner !== owner ||
    a.order ||
    w.pendingBattle ||
    !ids.size ||
    ids.size >= a.units.length ||
    [...ids].some((id) => !a.units.some((u) => u.id === id))
  )
    return fail(
      "정지한 군대에서 일부 부대를 선택하세요. 최소 한 부대는 남겨야 합니다.",
    );
  const other = {
    id: `a${w.nextId++}`,
    name: "분견대",
    owner,
    commander: a.commander,
    location: a.location,
    tileId: a.tileId,
    source: a.source,
    ...(a.mobilization ? { mobilization: { ...a.mobilization } } : {}),
    createdTurn: a.createdTurn,
    readyTurn: a.readyTurn,
    order: null,
    units: a.units.filter((u) => ids.has(u.id)),
  };
  a.units = a.units.filter((u) => !ids.has(u.id));
  w.armies.push(other);
  w.log.unshift(
    `${settlement(w, a.location).name}: ${other.units.length}개 부대 분리`,
  );
  return { ok: true, armyId: other.id };
}
export function mergeArmies(w, owner, from, to) {
  const a = army(w, from),
    b = army(w, to);
  if (
    !a ||
    !b ||
    a === b ||
    a.owner !== owner ||
    b.owner !== owner ||
    a.location !== b.location ||
    (w.territory && a.tileId !== b.tileId) ||
    a.order ||
    b.order ||
    w.pendingBattle
  )
    return fail("같은 장소에서 정지한 직속 군대끼리만 합류할 수 있습니다.");
  b.units.push(...a.units);
  w.armies = w.armies.filter((x) => x !== a);
  w.log.unshift(`${settlement(w, b.location).name}: 군대 합류`);
  return { ok: true, armyId: b.id };
}
export function routeTo(w, owner, from, to, marchingArmy = null) {
  if (w.territory) {
    const a = marchingArmy || { owner, units: [] };
    return hexRoute(
      w,
      a,
      destinationTile(w, from)?.id,
      destinationTile(w, to)?.id,
    );
  }
  if (!settlement(w, from) || !settlement(w, to) || from === to) return null;
  const f = ownerFaction(w, owner),
    queue = [{ id: from, path: [], cost: 0 }],
    best = new Map([[from, 0]]);
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const current = queue.shift();
    if (current.cost > best.get(current.id)) continue;
    if (current.id === to) return current.path;
    for (const n of settlement(w, current.id).neighbors) {
      const target = settlement(w, n),
        tf = ownerFaction(w, target.owner),
        friendly = sameRealm(w, owner, target.owner) || allied(w, f, tf);
      if (!friendly && !(n === to && atWar(w, f, tf))) continue;
      const cost =
        current.cost +
        (marchingArmy
          ? movementProfile(w, marchingArmy, current.id, n).turns
          : 1);
      if (cost < (best.get(n) ?? Infinity)) {
        best.set(n, cost);
        queue.push({ id: n, path: [...current.path, n], cost });
      }
    }
  }
  return null;
}
export function marchPlan(w, owner, id, to) {
  if (w.territory) return hexMarchPlan(w, owner, id, to);
  const a = army(w, id);
  if (
    !a ||
    a.owner !== owner ||
    !a.units.some((u) => u.strength > 0) ||
    w.pendingBattle
  )
    return fail("소유한 군단과 유효한 목적지가 필요합니다.");
  if (a.readyTurn > w.turn)
    return fail(`집결 중입니다. ${a.readyTurn - w.turn}턴 남음`);
  if (a.retreatUntil >= w.turn) return fail("패전 후 재편 중입니다.");
  let order;
  const current = a.order && normalizeMarch(w, a);
  if (current?.elapsed > 0) {
    const tail = current.to === to ? [] : routeTo(w, owner, current.to, to, a);
    if (!tail) return fail("현재 구간 이후 통과 가능한 경로가 없습니다.");
    order = { ...current, destination: to, route: tail };
    delete order.stopAfterLeg;
  } else {
    const path = routeTo(w, owner, a.location, to, a);
    if (!path)
      return fail(
        "통과 가능한 경로가 없습니다. 중간은 같은 세력·동맹 영지, 적 목적지는 선전포고가 필요합니다.",
      );
    order = makeMarchLeg(w, a, path[0], path.slice(1), to);
  }
  return {
    ok: true,
    order,
    path: [order.to, ...order.route],
    totalTurns: remainingTurns(w, a, order),
  };
}
export function cancelMarch(w, owner, id) {
  if (w.territory) return hexCancel(w, owner, id);
  const a = army(w, id);
  if (!a || a.owner !== owner || w.pendingBattle)
    return fail("이동 명령 취소 불가");
  const current = a.order && normalizeMarch(w, a);
  if (current?.elapsed > 0) {
    a.order = {
      ...current,
      route: [],
      destination: current.to,
      stopAfterLeg: true,
    };
    return { ok: true, finishingLeg: true };
  }
  a.order = null;
  return { ok: true };
}
