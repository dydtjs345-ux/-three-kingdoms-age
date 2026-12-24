import { atEstateCenter } from "./hex-movement.js?v=0.8.0";
import { estateBuildings } from "./settlements.js?v=0.8.0";
import { UNITS, faction } from "./data.js?v=0.8.0";
import { commander, atWar } from "./characters.js?v=0.8.0";
import {
  allUnits,
  canManage,
  makeUnit,
  settlement,
  availablePopulation,
} from "./world.js?v=0.8.0";
import { fail } from "./economy.js?v=0.8.0";
export function recruit(w, owner, id, type, count = 100) {
  const s = settlement(w, id),
    c = commander(w, owner),
    d = UNITS[type];
  if (!s || !canManage(w, owner, s) || !d)
    return fail("직할령에서만 모집할 수 있습니다.");
  if (
    d.militia &&
    !w.characters.some(
      (other) => other.alive && atWar(w, c.faction, other.faction),
    )
  )
    return fail("평화 중에는 향병을 동원하지 않습니다.");
  if (d.tradition && !c.traditions.includes(d.tradition))
    return fail("보유한 군사 전통과 맞지 않습니다.");
  if (!Number.isInteger(count) || count < 25 || count > 500 || count % 25)
    return fail("모집 인원은 25명 단위, 최대500명입니다.");
  const squads = Math.ceil(count / 100);
  const barracks =
    estateBuildings(s).find((b) => b?.type === "barracks")?.level || 0;
  if (s.recruitQueue.filter((q) => !q.merc).length + squads > barracks)
    return fail("병영의 동시 훈련 한도를 초과했습니다.");
  if (d.facility && !estateBuildings(s).some((b) => b?.type === d.facility))
    return fail(
      `${d.facility === "stable" ? "마구간" : "대장간"}이 필요합니다.`,
    );
  const stable =
    estateBuildings(s).find((b) => b?.type === "stable")?.level || 0;
  if (
    d.horses &&
    s.recruitQueue.filter((q) => UNITS[q.type].horses).length + squads > stable
  )
    return fail("마구간 훈련 한도 초과");
  if (s.manpower < count || availablePopulation(w, s) < count)
    return fail("가용 인구 100명이 필요합니다.");
  const cost = Math.round(
    (d.cost * (faction(c.faction).equipment || 1) * count) / 100,
  );
  const resources = {
    grain: Math.ceil(count * 0.25),
    iron: Math.ceil(((d.iron || 0) * count) / 100),
    horses: Math.ceil(((d.horses || 0) * count) / 100),
    timber: Math.ceil(((d.timber || 0) * count) / 100),
  };
  if (
    c.treasury < cost ||
    Object.entries(resources).some(([r, n]) => s.stock[r] < n)
  )
    return fail("금 또는 모집 물자가 부족합니다.");
  c.treasury -= cost;
  s.manpower -= count;
  for (const [r, n] of Object.entries(resources)) s.stock[r] -= n;
  for (let n = count; n > 0; n -= 100)
    s.recruitQueue.push({
      type,
      count: Math.min(100, n),
      owner,
      remaining: d.militia
        ? Math.max(1, 2 + (faction(c.faction).mobilize || 0))
        : d.turns,
    });
  return { ok: true };
}
export function hireMercenary(
  w,
  owner,
  id,
  pool = "regional",
  type = pool === "wa" ? "sword" : "light",
) {
  const s = settlement(w, id),
    c = commander(w, owner),
    f = faction(c.faction);
  if (
    !s ||
    !canManage(w, owner, s) ||
    !["wa", "regional"].includes(pool) ||
    !(pool === "wa" ? ["sword", "archer"] : ["light", "spear"]).includes(type)
  )
    return fail("용병 계약 불가");
  if (pool === "wa" && !["baekje", "gaya"].includes(c.faction))
    return fail("왜 교역망은 백제·가야만 접근합니다.");
  const count =
    allUnits(w).filter((u) => u.owner === owner && u.merc).length +
    w.settlements
      .flatMap((s) => s.recruitQueue)
      .filter((q) => q.owner === owner && q.merc).length;
  if (count >= Math.floor(2 * (f.mercPool || 1)))
    return fail("동시 용병 계약 한도");
  const cost = Math.round(600 * (pool === "wa" ? f.mercCost || 1 : 1));
  if (w.mercPools[pool] < 100 || c.treasury < cost)
    return fail("공유 용병 풀 또는 계약금 부족");
  w.mercPools[pool] -= 100;
  c.treasury -= cost;
  s.recruitQueue.push({
    type,
    count: 100,
    remaining: 2,
    owner,
    merc: { pool, months: 8 },
  });
  return { ok: true };
}
export function recruitmentTurn(w) {
  const existing = new Set(
    allUnits(w)
      .filter((u) => u.merc)
      .map((u) => u.id),
  );
  for (const s of w.settlements) {
    const next = [];
    for (const q of s.recruitQueue) {
      if (!canManage(w, q.owner, s)) {
        if (q.merc) w.mercPools[q.merc.pool] += q.count;
        else s.manpower += q.count;
        continue;
      }
      if (--q.remaining <= 0) {
        s.forces.reserve.push(
          makeUnit(w, q.type, s.id, {
            strength: q.count,
            owner: q.owner,
            ...(q.merc ? { merc: q.merc } : {}),
          }),
        );
        w.log.unshift(
          `${s.name}: ${UNITS[q.type].name} ${q.count}명 훈련 완료 (미동원)`,
        );
      } else next.push(q);
    }
    s.recruitQueue = next;
    for (const u of [...s.forces.convalescent]) {
      const n = Math.min(u.wounded, 8);
      u.wounded -= n;
      s.manpower += n;
    }
    s.forces.convalescent = s.forces.convalescent.filter((u) => u.wounded > 0);
  }
  const containers = [
    ...w.armies.map((a) => a.units),
    ...w.settlements.flatMap((s) => [s.forces.reserve, s.forces.garrison]),
  ];
  for (const list of containers)
    for (let i = list.length - 1; i >= 0; i--) {
      const u = list[i],
        c = commander(w, u.owner);
      if (
        u.merc &&
        existing.has(u.id) &&
        (--u.merc.months <= 0 || c.arrears >= 2)
      ) {
        w.mercPools[u.merc.pool] += u.strength + u.wounded;
        list.splice(i, 1);
      }
    }
  w.armies = w.armies.filter((a) =>
    a.units.some((u) => u.strength + u.wounded > 0),
  );
}
export function disband(w, owner, armyId, unitId) {
  const a = w.armies.find((a) => a.id === armyId && a.owner === owner),
    u = a?.units.find((u) => u.id === unitId);
  if (!u) return fail("부대 없음");
  if (
    w.pendingBattle ||
    a.order ||
    a.location !== u.home ||
    !atEstateCenter(w, a, u.home) ||
    !canManage(w, owner, settlement(w, u.home))
  )
    return fail("안전한 본거지에서만 복무 해제할 수 있습니다.");
  if (u.merc) w.mercPools[u.merc.pool] += u.strength + u.wounded;
  else {
    const s = settlement(w, u.home);
    s.manpower += u.strength + u.wounded;
  }
  a.units = a.units.filter((x) => x !== u);
  if (!a.units.length) w.armies = w.armies.filter((x) => x !== a);
  return { ok: true };
}
export function replenish(w, owner, armyId, unitId) {
  const a = w.armies.find((a) => a.id === armyId && a.owner === owner),
    u = a?.units.find((u) => u.id === unitId),
    c = commander(w, owner);
  if (!u || u.merc || u.type === "militia") return fail("상비군만 보충 가능");
  const s = settlement(w, u.home),
    d = UNITS[u.type];
  if (d.facility && !estateBuildings(s).some((b) => b?.type === d.facility))
    return fail("보충에 필요한 기존 시설이 없습니다.");
  const n = Math.min(
    100 - u.strength - u.wounded,
    s.manpower,
    availablePopulation(w, s),
  );
  if (
    !atEstateCenter(w, a, s.id) ||
    a.location !== s.id ||
    !canManage(w, owner, s) ||
    n <= 0
  )
    return fail("본거지에서 가용 인구가 필요합니다.");
  const gold = Math.ceil((d.cost * 0.45 * n) / 100);
  const resources = {
    grain: Math.ceil(n * 0.15),
    iron: Math.ceil(((d.iron || 0) * n) / 100),
    horses: Math.ceil(((d.horses || 0) * n) / 100),
    timber: Math.ceil(((d.timber || 0) * n) / 100),
  };
  if (
    c.treasury < gold ||
    Object.entries(resources).some(([r, v]) => s.stock[r] < v)
  )
    return fail("보충 비용 부족");
  c.treasury -= gold;
  for (const [r, v] of Object.entries(resources)) s.stock[r] -= v;
  s.manpower -= n;
  u.experience *= u.strength / (u.strength + n);
  u.strength += n;
  return { ok: true };
}
