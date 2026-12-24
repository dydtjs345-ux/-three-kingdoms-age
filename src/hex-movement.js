import { tile, nearestLand, MinHeap } from "./hex.js?v=0.8.0";
import { faction, UNITS } from "./data.js?v=0.8.0";
import { atWar, allied } from "./characters.js?v=0.8.0";
const character = (w, id) => w.characters.find((c) => c.id === id);
const nation = (w, id) => character(w, id)?.faction;
export const destinationTile = (w, id) =>
  tile(w, id) || tile(w, w.settlements.find((s) => s.id === id)?.centerTileId);
export const armyTile = (w, a) =>
  tile(w, a.tileId) || destinationTile(w, a.location);
export const atEstateCenter = (w, a, id = a.location) =>
  !w.territory ||
  a.tileId === w.settlements.find((s) => s.id === id)?.centerTileId;
export function hexBudget(w, a) {
  let men = 0,
    time = 0;
  for (const u of a.units) {
    men += u.strength;
    const speed =
      w.movementRules?.unitSpeed?.[u.type] ??
      w.movementRules?.unitSpeed?.[UNITS[u.type].horses ? "mounted" : "foot"] ??
      1;
    time += u.strength / speed;
  }
  return (
    (w.movementRules?.hexBudget || 3) *
    (faction(nation(w, a.owner)).movement || 1) *
    (time ? men / time : 1)
  );
}
export const hexEnterCost = (w, t) =>
  Math.max(0.25, (t.moveCost || 1) * (t.road ? 0.8 : 1));
function canEnter(w, a, t) {
  return (
    t?.land &&
    (!t.nationId ||
      t.nationId === nation(w, a.owner) ||
      atWar(w, nation(w, a.owner), t.nationId) ||
      allied(w, nation(w, a.owner), t.nationId))
  );
}
const trees = new WeakMap();
function search(w, a, from) {
  let cache = trees.get(w);
  if (!cache) {
    cache = new Map();
    trees.set(w, cache);
  }
  const key = [
    from,
    nation(w, a.owner),
    w.turn,
    w.territory.revision,
    JSON.stringify(w.wars),
    JSON.stringify(w.treaties),
  ].join("|");
  if (cache.has(key)) return cache.get(key);
  const cost = new Map([[from, 0]]),
    parent = new Map(),
    heap = new MinHeap();
  heap.push({ id: from, cost: 0 });
  while (heap.length) {
    const p = heap.pop();
    if (p.cost > cost.get(p.id)) continue;
    for (const id of tile(w, p.id).neighbors) {
      const t = tile(w, id);
      if (!canEnter(w, a, t)) continue;
      const n = p.cost + hexEnterCost(w, t);
      if (n >= (cost.get(id) ?? Infinity)) continue;
      cost.set(id, n);
      parent.set(id, p.id);
      heap.push({ id, cost: n });
    }
  }
  const result = { cost, parent };
  if (cache.size > 7) cache.clear();
  cache.set(key, result);
  return result;
}
export function hexRoute(w, a, from, to) {
  if (!tile(w, from) || !tile(w, to) || from === to)
    return from === to ? [] : null;
  const result = search(w, a, from);
  if (!result.cost.has(to)) return null;
  const path = [];
  for (let id = to; id !== from; id = result.parent.get(id)) {
    if (!id) return null;
    path.unshift(id);
  }
  return path;
}
export const reachableHexes = (w, a) =>
  new Set(search(w, a, armyTile(w, a).id).cost.keys());
export function hexRemaining(w, a, o = a.order) {
  if (!o) return 0;
  const cost =
    o.remainingCost +
    (o.route || []).reduce((n, id) => n + hexEnterCost(w, tile(w, id)), 0);
  return Math.max(1, Math.ceil((cost - 1e-8) / hexBudget(w, a)));
}
function orderFor(w, a, path, destination) {
  if (!path?.length) return null;
  const cost = hexEnterCost(w, tile(w, path[0])),
    o = {
      kind: "hex",
      from: armyTile(w, a).id,
      to: path[0],
      route: path.slice(1),
      destination,
      remainingCost: cost,
      segmentCost: cost,
      elapsed: 0,
      total: 0,
      remaining: 0,
    };
  o.total = o.remaining = hexRemaining(w, a, o);
  return o;
}
export function hexMarchPlan(w, owner, id, target) {
  const a = w.armies.find((a) => a.id === id),
    dest = destinationTile(w, target);
  if (
    !a ||
    a.owner !== owner ||
    !dest?.land ||
    !a.units.some((u) => u.strength > 0) ||
    w.pendingBattle ||
    a.readyTurn > w.turn ||
    a.retreatUntil >= w.turn
  )
    return {
      ok: false,
      error: "소유한 군단·준비 상태·육지 목적지를 확인하세요.",
    };
  let o;
  const current = a.order?.kind === "hex" ? a.order : null;
  if (current && current.remainingCost < current.segmentCost) {
    const tail = hexRoute(w, a, current.to, dest.id);
    if (!tail)
      return {
        ok: false,
        error: "현재 구간 이후 통과 가능한 육각 경로가 없습니다.",
      };
    o = { ...current, route: tail, destination: dest.id };
    delete o.stopAfterLeg;
    o.remaining = hexRemaining(w, a, o);
    o.total = o.elapsed + o.remaining;
  } else {
    const path = hexRoute(w, a, armyTile(w, a).id, dest.id);
    o = orderFor(w, a, path, dest.id);
  }
  if (!o)
    return {
      ok: false,
      error:
        "통과 가능한 육각 경로가 없습니다. 중립국 통행에는 동맹이 필요합니다.",
    };
  return {
    ok: true,
    order: o,
    path: [o.to, ...o.route],
    totalTurns: hexRemaining(w, a, o),
  };
}
export function hexCancel(w, owner, id) {
  const a = w.armies.find((a) => a.id === id);
  if (!a || a.owner !== owner || w.pendingBattle)
    return { ok: false, error: "이동 명령 취소 불가" };
  a.rallyPoint = null;
  const o = a.order;
  if (o && o.remainingCost < o.segmentCost) {
    o.route = [];
    o.destination = o.to;
    o.stopAfterLeg = true;
    o.remaining = hexRemaining(w, a);
    return { ok: true, finishingLeg: true };
  }
  a.order = null;
  return { ok: true };
}
export function hexPosition(w, a) {
  const t = armyTile(w, a),
    o = a.order;
  if (o?.kind === "hex") {
    const b = tile(w, o.to),
      p = 1 - o.remainingCost / o.segmentCost;
    return { x: t.x + (b.x - t.x) * p, y: t.y + (b.y - t.y) * p };
  }
  return { x: t.x, y: t.y };
}
export function advanceHexArmies(w, encounter) {
  for (const a of w.armies) {
    let o = a.order;
    if (!o || o.kind !== "hex" || a.readyTurn > w.turn) continue;
    let budget = hexBudget(w, a);
    a.hexTravelled = [];
    o.elapsed++;
    while (o && budget > 1e-8) {
      const target = tile(w, o.to);
      if (!canEnter(w, a, target)) {
        a.order = null;
        w.log.unshift("육각 경로 통행권 상실: 이동 중단");
        break;
      }
      if (budget + 1e-8 < o.remainingCost) {
        o.remainingCost -= budget;
        budget = 0;
        break;
      }
      budget -= o.remainingCost;
      a.previousTileId = a.tileId;
      a.previousLocation = a.location;
      a.tileId = target.id;
      if (target.estateId) a.location = target.estateId;
      a.hexTravelled.push(target.id);
      if (!o.route.length) {
        a.order = null;
        o = null;
      } else {
        const next = o.route.shift();
        o.from = target.id;
        o.to = next;
        o.segmentCost = o.remainingCost = hexEnterCost(w, tile(w, next));
      }
      encounter(w);
      if (w.pendingBattle) {
        a.order = null;
        return;
      }
      if (!a.order) break;
    }
    if (a.order) a.order.remaining = hexRemaining(w, a);
    if (a.rallyPoint && atEstateCenter(w, a, a.rallyPoint)) a.rallyPoint = null;
  }
}
export function migrateHexOrders(w) {
  if (!w.territory) return;
  for (const a of w.armies) {
    if (!a.tileId) {
      const s = w.settlements.find((s) => s.id === a.location);
      a.tileId = s?.centerTileId || nearestLand(w, 0, 0).id;
    }
    if (!a.order || a.order.kind === "hex") continue;
    const old = a.order;
    a.migratedOrder = { ...old };
    const dest = destinationTile(
        w,
        old.destination || old.route?.at(-1) || old.to,
      ),
      path = dest && hexRoute(w, a, a.tileId, dest.id);
    a.order = orderFor(w, a, path, dest?.id);
    if (!a.order)
      w.log.unshift(
        `${a.name || "군단"}: 새 국경에서 기존 행군 경로를 재확인하세요. 원래 명령은 보존했습니다.`,
      );
  }
}
