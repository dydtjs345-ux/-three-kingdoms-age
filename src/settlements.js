import {
  DEVELOPMENT,
  SETTLEMENT_TYPES,
  OFFICE_TYPES,
} from "./regions.js?v=0.7.0";
import { FACTIONS } from "./data.js?v=0.7.0";
export { DEVELOPMENT, SETTLEMENT_TYPES, OFFICE_TYPES };
export const canManage = (w, actor, s) =>
  !!s &&
  (s.owner === actor || s.administrator === actor) &&
  (!s.governance?.politicalHold || s.governance.controllerId === actor) &&
  !!w.characters.find((c) => c.id === actor && c.alive);
export function slotCapacity() {
  return 4;
}
export const estateBuildings = (s) => [
  ...s.slots,
  ...(s.legacyBuildings || []),
];
export const buildingAt = (s, i) =>
  i < 4 ? s.slots[i] : s.legacyBuildings?.[i - 4];
export function putBuilding(s, i, b) {
  if (i < 4) s.slots[i] = b;
  else {
    s.legacyBuildings ??= [];
    s.legacyBuildings[i - 4] = b;
  }
}
export function foundationFields(s, index = 0) {
  s.administrator ??= s.owner;
  s.regionId ??= `region:${s.culture}:${index % 4}`;
  s.settlementType ??=
    s.mapKind === "capital"
      ? "capital"
      : s.fort.type === "mountain" && s.fort.level > 0
        ? "mountainFort"
        : s.fort.level > 1
          ? "castle"
          : s.coast
            ? "port"
            : "smallVillage";
  s.development ??= { stage: 0, investment: 0, lastInvestment: -1 };
  s.history ??= {
    kind: "historical-core",
    periodVerified: false,
    note: "기존 주요 거점; 위치·시대 상태는 근사치",
  };
  s.security ??= 70;
  s.satisfaction ??= 70;
  s.economy ??= { scale: 1, tax: 0, food: 0 };
  s.tradeRoutes ??= [];
  s.forces ??= { reserve: [], garrison: [], convalescent: [], prisoners: [] };
  for (const k of ["reserve", "garrison", "convalescent", "prisoners"])
    s.forces[k] ??= [];
  s.defenses ??= {
    site:
      s.fort.type === "mountain"
        ? "mountainFort"
        : s.fort.level > 0
          ? "castle"
          : null,
    wallLevel: s.fort.level,
  };
  return s;
}
export function developmentInfo(s) {
  return DEVELOPMENT[s.development.stage];
}
export function promoteSettlement(w, actor, id) {
  const s = w.settlements.find((s) => s.id === id),
    c = w.characters.find((c) => c.id === actor),
    next = s && DEVELOPMENT[(s.development?.stage || 0) + 1];
  if (!canManage(w, actor, s) || !next || s.queue || s.siege)
    return {
      ok: false,
      error: "관리 권한과 비어 있는 공사 대기열이 필요합니다.",
    };
  if (
    s.population < next.population ||
    s.satisfaction < 55 ||
    c.treasury < next.cost ||
    s.stock.grain - (s.governance?.reserve || 0) < 200
  )
    return {
      ok: false,
      error: `인구 ${next.population}, 만족도55, ${next.cost}금, 군량200이 필요합니다.`,
    };
  c.treasury -= next.cost;
  s.stock.grain -= 200;
  s.development.stage++;
  while (s.slots.length < next.slots) s.slots.push(null);
  c.influence = (c.influence || 0) + 10;
  if (
    !["capital", "port", "castle", "mountainFort", "fortress", "gate"].includes(
      s.settlementType,
    )
  )
    s.settlementType = [
      "smallVillage",
      "largeVillage",
      "town",
      "city",
      "metropolis",
    ][s.development.stage];
  s.mapKind = s.development.stage >= 2 ? "city" : "village";
  if (s.settlementType === "capital") s.mapKind = "capital";
  w.log.unshift(`${s.name}: ${next.name} 승격 (일반4슬롯·성벽 별도)`);
  return { ok: true };
}
export function investSettlement(w, actor, id) {
  const s = w.settlements.find((s) => s.id === id),
    c = w.characters.find((c) => c.id === actor);
  if (
    !canManage(w, actor, s) ||
    s.siege ||
    s.development.lastInvestment === w.turn ||
    c.treasury < 250 ||
    s.stock.grain - (s.governance?.reserve || 0) < 60 ||
    (w.demography?.migrationPool || 0) < 75
  )
    return {
      ok: false,
      error: "매월 한 번: 250금·군량60·이주민75와 평온한 영지가 필요합니다.",
    };
  c.treasury -= 250;
  s.stock.grain -= 60;
  w.demography.migrationPool -= 75;
  const before = s.population;
  s.population += 75;
  s.manpower += Math.floor(s.population * 0.1) - Math.floor(before * 0.1);
  s.satisfaction = Math.min(100, s.satisfaction + 2);
  s.development.lastInvestment = w.turn;
  s.development.investment++;
  c.influence = (c.influence || 0) + 1;
  w.log.unshift(`${s.name}: 민생 투자, 이주민75명 정착`);
  return { ok: true };
}
export function settlementsTurn(w) {
  if (w.settings?.demography === false) return;
  for (const s of w.settlements) {
    if (s.governance) continue; // Its population, order and opinion have one monthly authority.
    if (s.siege) continue;
    const growth =
      s.stock.grain > 50 && s.satisfaction >= 55
        ? Math.max(1, Math.floor(s.population * 0.003))
        : 0;
    const before = s.population;
    s.population += growth;
    s.manpower += Math.floor(s.population * 0.1) - Math.floor(before * 0.1);
    s.economy.scale = 1 + s.development.stage * 0.35;
    s.security = Math.max(0, Math.min(100, 80 - s.unrest));
    s.satisfaction = Math.max(0, Math.min(100, 70 - Math.floor(s.unrest / 2)));
  }
}
