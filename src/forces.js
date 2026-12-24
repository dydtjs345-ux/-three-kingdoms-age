import {
  atEstateCenter,
  hexRoute,
  destinationTile,
} from "./hex-movement.js?v=0.8.0";
// Real troop records move between containers; map armies exist only after muster.
import { UNITS, faction } from "./data.js?v=0.8.0";
import {
  army,
  settlement,
  makeUnit,
  ownerFaction,
  availablePopulation,
  canManage,
} from "./world.js?v=0.8.0";
import { commander, atWar } from "./characters.js?v=0.8.0";
const fail = (error) => ({ ok: false, error });
export const garrisonCapacity = (s) =>
  s.fort.level * 150 + (s.development.stage >= 2 ? 100 : 25);
export function forceSummary(w, s, owner) {
  const count = (list) =>
    list
      .filter((u) => !owner || u.owner === owner)
      .reduce((n, u) => n + u.strength, 0);
  return {
    eligible:
      Math.min(s.manpower, availablePopulation(w, s)) +
      s.forces.reserve
        .filter((u) => u.type === "militia" && (!owner || u.owner === owner))
        .reduce((n, u) => n + u.strength, 0),
    training: s.recruitQueue
      .filter((q) => !owner || q.owner === owner)
      .reduce((n, q) => n + q.count, 0),
    reserve: count(s.forces.reserve.filter((u) => u.type !== "militia")),
    garrison: count(s.forces.garrison),
    wounded: s.forces.convalescent.reduce((n, u) => n + u.wounded, 0),
    field: w.armies
      .flatMap((a) => a.units)
      .filter((u) => u.home === s.id && (!owner || u.owner === owner))
      .reduce((n, u) => n + u.strength, 0),
  };
}
function planTake(list, owner, counts) {
  const remaining = { ...counts },
    plan = [];
  for (const u of list) {
    if (u.owner !== owner) continue;
    const n = Math.min(u.strength, remaining[u.type] || 0);
    if (n > 0) {
      plan.push({ u, n });
      remaining[u.type] -= n;
    }
  }
  return Object.values(remaining).some((n) => n > 0) ? null : plan;
}
function takeUnits(w, list, plan) {
  const taken = [];
  for (const { u, n } of plan) {
    if (n === u.strength && !u.wounded) {
      list.splice(list.indexOf(u), 1);
      taken.push(u);
    } else {
      u.strength -= n;
      taken.push({ ...u, id: `u${w.nextId++}`, strength: n, wounded: 0 });
    }
  }
  return taken;
}
export function muster(
  w,
  owner,
  {
    source,
    rally = source,
    commander: leader = owner,
    standing = {},
    levies = 0,
    name = "",
  } = {},
) {
  const s = settlement(w, source),
    r = settlement(w, rally),
    c = commander(w, leader);
  if (
    !canManage(w, owner, s) ||
    !canManage(w, owner, r) ||
    !c?.alive ||
    c.faction !== ownerFaction(w, owner) ||
    w.pendingBattle ||
    s.siege ||
    r.siege
  )
    return fail("관리 영지와 같은 세력의 생존 지휘관이 필요합니다.");
  const counts = Object.entries(standing);
  if (
    !Number.isInteger(levies) ||
    levies < 0 ||
    counts.some(
      ([type, n]) =>
        !UNITS[type] || UNITS[type].militia || !Number.isInteger(n) || n < 0,
    ) ||
    counts.reduce((n, [, v]) => n + v, 0) + levies <= 0
  )
    return fail("동원할 병종별 인원과 징집병 수를 지정하세요.");
  const preparedCount = Math.min(
      levies,
      s.forces.reserve
        .filter((u) => u.owner === owner && u.type === "militia")
        .reduce((n, u) => n + u.strength, 0),
    ),
    rawLevies = levies - preparedCount;
  if (rawLevies > Math.min(s.manpower, availablePopulation(w, s)))
    return fail("징집 가능 인구가 부족합니다.");
  const plan = planTake(s.forces.reserve, owner, standing);
  if (!plan)
    return fail(
      "훈련 완료 상비군이 부족합니다. 이미 동원한 병력은 중복 소집할 수 없습니다.",
    );
  const armyObject = {
    id: `a${w.nextId}`,
    owner,
    commander: leader,
    name: name || `${commander(w, owner).name}의 ${s.name}군`,
    location: s.id,
    source: s.id,
    mobilization: { issuedBy: owner, source: s.id, turn: w.turn },
    tileId: s.centerTileId,
    rallyPoint: r.id === s.id ? null : r.id,
    mobilized: true,
    createdTurn: w.turn,
    readyTurn:
      w.turn +
      (levies
        ? Math.max(1, 2 + (faction(ownerFaction(w, owner)).mobilize || 0))
        : 0),
    units: [],
    order: null,
  };
  // Validate rally reachability before mutating IDs or troops.
  if (r.id !== s.id && !reachable(w, owner, s.id, r.id))
    return fail("집결지는 같은 세력의 연결된 관리 영지여야 합니다.");
  w.nextId++;
  armyObject.units = takeUnits(w, s.forces.reserve, plan);
  const prepared = planTake(s.forces.reserve, owner, {
    militia: preparedCount,
  });
  armyObject.units.push(...takeUnits(w, s.forces.reserve, prepared));
  for (let n = rawLevies; n > 0; n -= 100)
    armyObject.units.push(
      makeUnit(w, "militia", s.id, { owner, strength: Math.min(100, n) }),
    );
  s.manpower -= rawLevies;
  w.armies.push(armyObject);
  commander(w, owner).lastMobilization = w.turn;
  w.log.unshift(
    `${s.name}: ${armyObject.units.reduce((n, u) => n + u.strength, 0)}명 동원`,
  );
  return { ok: true, armyId: armyObject.id };
}
function reachable(w, owner, from, to) {
  if (w.territory)
    return !!hexRoute(
      w,
      { owner, units: [] },
      destinationTile(w, from)?.id,
      destinationTile(w, to)?.id,
    );
  const seen = new Set([from]),
    queue = [from];
  for (let i = 0; i < queue.length; i++)
    for (const n of settlement(w, queue[i]).neighbors) {
      if (
        seen.has(n) ||
        ownerFaction(w, settlement(w, n).owner) !== ownerFaction(w, owner)
      )
        continue;
      if (n === to) return true;
      seen.add(n);
      queue.push(n);
    }
  return from === to;
}
export function setGarrison(w, owner, id, type, count, toGarrison = true) {
  const s = settlement(w, id);
  if (
    !canManage(w, owner, s) ||
    s.siege ||
    w.pendingBattle ||
    !Number.isInteger(count) ||
    count <= 0
  )
    return fail("평온한 관리 영지에서만 수비대를 편성할 수 있습니다.");
  const from = toGarrison ? s.forces.reserve : s.forces.garrison,
    to = toGarrison ? s.forces.garrison : s.forces.reserve;
  if (
    toGarrison &&
    s.forces.garrison.reduce((n, u) => n + u.strength + u.wounded, 0) + count >
      garrisonCapacity(s)
  )
    return fail("수비대 수용 한도를 초과했습니다.");
  const plan = planTake(from, owner, { [type]: count });
  if (!plan) return fail("보유 병력이 부족합니다.");
  to.push(...takeUnits(w, from, plan));
  return { ok: true };
}
export function canStandDown(w, a) {
  if (
    !a ||
    w.pendingBattle ||
    a.order ||
    a.retreatUntil >= w.turn ||
    a.readyTurn > w.turn
  )
    return false;
  const s = settlement(w, a.location);
  if (!canManage(w, a.owner, s) || s.siege || !atEstateCenter(w, a))
    return false;
  if (
    a.units.some(
      (u) =>
        u.home !== a.location || !canManage(w, a.owner, settlement(w, u.home)),
    )
  )
    return false;
  return !w.armies.some(
    (other) =>
      other !== a &&
      other.location === a.location &&
      atWar(w, ownerFaction(w, a.owner), ownerFaction(w, other.owner)),
  );
}
export function demobilizeArmy(w, owner, id) {
  const a = army(w, id);
  if (!a || a.owner !== owner || !canStandDown(w, a))
    return fail(
      "이동·집결·전투·적대 지역에서는 해산할 수 없습니다. 병력의 본거지로 복귀하세요.",
    );
  const units = [...a.units];
  w.armies = w.armies.filter((x) => x !== a);
  for (const u of units) {
    const home = settlement(w, u.home);
    if (u.type === "militia") {
      home.manpower += u.strength;
      if (u.wounded) home.forces.convalescent.push({ ...u, strength: 0 });
    } else home.forces.reserve.push(u);
    home.manpower = Math.min(home.manpower, availablePopulation(w, home));
  }
  w.log.unshift(
    `${a.name || "군단"} 해산: 생존 상비군은 영지로, 징집병은 생업으로 복귀`,
  );
  return { ok: true };
}
export function militaryUpkeep(w, owner) {
  const f = faction(ownerFaction(w, owner)),
    out = {
      training: 0,
      standing: 0,
      garrison: 0,
      field: 0,
      militia: 0,
      buildings: 0,
    };
  const base = (u, n = u.strength + u.wounded) =>
    ((UNITS[u.type].upkeep * n) / 100) *
    ((UNITS[u.type].horses ? f.cavUpkeep : 1) || 1) *
    (u.merc ? f.mercUpkeep || 1 : 1);
  for (const s of w.settlements) {
    for (const u of s.forces?.reserve || [])
      if (u.owner === owner) out.standing += u.type === "militia" ? 0 : base(u);
    for (const u of s.forces?.garrison || [])
      if (u.owner === owner) out.garrison += base(u) * 0.75;
    for (const q of s.recruitQueue)
      if (q.owner === owner) out.training += base(q, q.count);
  }
  for (const a of w.armies.filter((a) => a.owner === owner))
    for (const u of a.units) {
      if (u.type === "militia") out.militia += base(u);
      else {
        out.standing += base(u);
        out.field += base(u) * 0.5;
      }
    }
  return out;
}
