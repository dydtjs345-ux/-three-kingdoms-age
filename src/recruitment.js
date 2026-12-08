import { UNITS, faction } from "./data.js?v=0.2-terrain-1";
import { commander, atWar } from "./characters.js?v=0.2-terrain-1";
import {
  armyAt,
  makeUnit,
  settlement,
  availablePopulation,
} from "./world.js?v=0.2-terrain-1";
import { fail } from "./economy.js?v=0.2-terrain-1";
export function recruit(w, owner, id, type) {
  const s = settlement(w, id),
    c = commander(w, owner),
    d = UNITS[type];
  if (!s || s.owner !== owner || !d)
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
  const barracks = s.slots.find((b) => b?.type === "barracks")?.level || 0;
  if (s.recruitQueue.filter((q) => !q.merc).length >= barracks)
    return fail("병영의 동시 훈련 한도를 초과했습니다.");
  if (d.facility && !s.slots.some((b) => b?.type === d.facility))
    return fail(
      `${d.facility === "stable" ? "마구간" : "대장간"}이 필요합니다.`,
    );
  const stable = s.slots.find((b) => b?.type === "stable")?.level || 0;
  if (
    d.horses &&
    s.recruitQueue.filter((q) => UNITS[q.type].horses).length >= stable
  )
    return fail("마구간 훈련 한도 초과");
  if (s.manpower < 100 || availablePopulation(w, s) < 100)
    return fail("가용 인구 100명이 필요합니다.");
  const cost = Math.round(d.cost * (faction(c.faction).equipment || 1));
  const resources = {
    grain: 25,
    iron: d.iron || 0,
    horses: d.horses || 0,
    timber: d.timber || 0,
  };
  if (
    c.treasury < cost ||
    Object.entries(resources).some(([r, n]) => s.stock[r] < n)
  )
    return fail("금 또는 모집 물자가 부족합니다.");
  c.treasury -= cost;
  s.manpower -= 100;
  for (const [r, n] of Object.entries(resources)) s.stock[r] -= n;
  s.recruitQueue.push({
    type,
    count: 100,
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
    s.owner !== owner ||
    !["wa", "regional"].includes(pool) ||
    !(pool === "wa" ? ["sword", "archer"] : ["light", "spear"]).includes(type)
  )
    return fail("용병 계약 불가");
  if (pool === "wa" && !["baekje", "gaya"].includes(c.faction))
    return fail("왜 교역망은 백제·가야만 접근합니다.");
  const count =
    w.armies
      .filter((a) => a.owner === owner)
      .flatMap((a) => a.units)
      .filter((u) => u.merc).length +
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
  const existingContracts = new Set(
    w.armies
      .flatMap((a) => a.units)
      .filter((u) => u.merc)
      .map((u) => u.id),
  );
  for (const s of w.settlements) {
    const next = [];
    for (const q of s.recruitQueue) {
      if (q.owner !== s.owner) {
        if (q.merc) w.mercPools[q.merc.pool] += q.count;
        else
          s.manpower = Math.min(
            availablePopulation(w, s) + q.count,
            s.manpower + q.count,
          );
        continue;
      }
      if (--q.remaining <= 0) {
        armyAt(w, q.owner, s.id).units.push(
          makeUnit(w, q.type, s.id, q.merc ? { merc: q.merc } : {}),
        );
        w.log.unshift(`${s.name}: ${UNITS[q.type].name} 100명 도착`);
      } else next.push(q);
    }
    s.recruitQueue = next;
  }
  for (const a of w.armies) {
    const c = commander(w, a.owner);
    for (const u of [...a.units])
      if (
        u.type === "militia" &&
        !w.characters.some(
          (other) => other.alive && atWar(w, c.faction, other.faction),
        )
      )
        disband(w, a.owner, a.id, u.id);
    a.units = a.units.filter((u) => {
      if (!u.merc || !existingContracts.has(u.id)) return true;
      if (--u.merc.months <= 0 || c.arrears >= 2) {
        w.mercPools[u.merc.pool] += u.strength + u.wounded;
        w.log.unshift(`${c.name}: 용병 계약 종료`);
        return false;
      }
      return true;
    });
  }
}
export function disband(w, owner, armyId, unitId) {
  const a = w.armies.find((a) => a.id === armyId && a.owner === owner),
    u = a?.units.find((u) => u.id === unitId);
  if (!u) return fail("부대 없음");
  if (u.merc) w.mercPools[u.merc.pool] += u.strength + u.wounded;
  else {
    const s = settlement(w, u.home);
    s.manpower += u.strength + u.wounded;
  }
  a.units = a.units.filter((x) => x !== u);
  return { ok: true };
}
export function replenish(w, owner, armyId, unitId) {
  const a = w.armies.find((a) => a.id === armyId && a.owner === owner),
    u = a?.units.find((u) => u.id === unitId),
    c = commander(w, owner);
  if (!u || u.merc || u.type === "militia") return fail("상비군만 보충 가능");
  const s = settlement(w, u.home),
    d = UNITS[u.type];
  if (d.facility && !s.slots.some((b) => b?.type === d.facility))
    return fail("보충에 필요한 기존 시설이 없습니다.");
  const n = Math.min(
    100 - u.strength - u.wounded,
    s.manpower,
    availablePopulation(w, s),
  );
  if (a.location !== s.id || s.owner !== owner || n <= 0)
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
