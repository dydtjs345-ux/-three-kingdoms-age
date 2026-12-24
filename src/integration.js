import { campaignCommanderProfile } from "./people-rules.js?v=0.8.0";
// Versioned, JSON-only boundary for traits, encounters and tactical engines.
// IDs are persistent strings. Callers must never infer identity from array order.
export const INTERFACE_VERSION = 1;
export function estateSnapshot(w, id) {
  const s = w.settlements.find((s) => s.id === id);
  if (!s) return null;
  return {
    id: s.id,
    nationId: w.characters.find((c) => c.id === s.owner)?.faction,
    provinceId: s.regionId,
    ownerId: s.owner,
    administratorId: s.administrator,
    castellanId: s.castellanId,
    villageIds: [...(s.villageIds || [])],
    population: s.population,
    manpower: s.manpower,
    stock: { ...s.stock },
    specialties: [...(s.specialties || [])],
    satisfaction: s.satisfaction,
    development: s.development.stage,
    managerTreasury:
      w.characters.find((c) => c.id === s.administrator)?.treasury || 0,
    treasury: s.treasury || 0,
    ownerTreasury: w.characters.find((c) => c.id === s.owner)?.treasury || 0,
    monthlyTax: s.economy.tax,
    monthlyProduction: { ...s.production },
  };
}
export function villageSnapshot(w, id) {
  const v = w.villages?.find((v) => v.id === id);
  if (!v) return null;
  const s = estateSnapshot(w, v.estateId),
    den = s.villageIds.length + 1;
  return {
    ...structuredClone(v),
    nationId: s.nationId,
    provinceId: s.provinceId,
    ownerId: s.ownerId,
    administratorId: s.administratorId,
    population: Math.floor(s.population / den),
    manpower: Math.floor(s.manpower / den),
    stock: Object.fromEntries(
      Object.entries(s.stock).map(([k, n]) => [k, Math.floor(n / den)]),
    ),
    specialties: s.specialties,
    satisfaction: s.satisfaction,
    development: s.development,
    treasury: Math.floor(s.treasury / den),
    accounting: "parent-share",
    note: "부모 영지 총계에 포함된 배분값. 별도 자원·병력으로 합산하지 않음.",
  };
}
export function integrationSnapshot(w) {
  return {
    interfaceVersion: INTERFACE_VERSION,
    saveVersion: w.version,
    worldEdition: w.worldEdition,
    date: { year: w.year, month: w.month, turn: w.turn },
    countries: structuredClone(w.countries),
    provinces: structuredClone(w.regions),
    characters: w.characters.map((c) => ({
      id: c.id,
      nationId: c.faction,
      liegeId: c.liege,
      alive: c.alive,
      treasury: c.treasury,
      traits: structuredClone(c.traits || []),
    })),
    estates: w.settlements.map((s) => estateSnapshot(w, s.id)),
    villages: w.villages.map((v) => villageSnapshot(w, v.id)),
  };
}
export function encounterContext(
  w,
  { characterId, estateId, villageId = null },
) {
  const c = w.characters.find((c) => c.id === characterId),
    s = estateSnapshot(w, estateId);
  if (!c || !s || (villageId && !s.villageIds.includes(villageId)))
    throw Error("인카운터 ID 참조 오류");
  return {
    interfaceVersion: INTERFACE_VERSION,
    characterId,
    estate: s,
    village: villageId ? villageSnapshot(w, villageId) : null,
    turn: w.turn,
  };
}
export function tacticalContext(w, armyIds) {
  if (!armyIds.length || new Set(armyIds).size !== armyIds.length)
    throw Error("전투 군단 ID 오류");
  const armies = armyIds.map((id) => w.armies.find((a) => a.id === id));
  if (armies.some((a) => !a || !a.units?.some((u) => u.strength > 0)))
    throw Error("동원된 군단만 전술 엔진에 전달할 수 있습니다.");
  return {
    interfaceVersion: INTERFACE_VERSION,
    turn: w.turn,
    armies: structuredClone(armies),
    commanders: armies.map((a) =>
      campaignCommanderProfile(
        w,
        w.characters.find((c) => c.id === a.commander),
      ),
    ),
  };
}
