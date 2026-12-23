import { FACTIONS } from "./data.js?v=0.7.0";
import { PROVINCE_COUNTS } from "./world-expansion.js?v=0.7.0";
import { syncTerritory } from "./territory.js?v=0.7.0";
import { tile } from "./hex.js?v=0.7.0";

const person = (w, id) => w.characters.find((c) => c.id === id);
function addOfficial(w, id, name, base, liege, type) {
  if (!person(w, id))
    w.characters.push({
      ...structuredClone(base),
      id,
      name,
      liege,
      officeType: type,
      treasury: 1200,
      children: [],
      parents: [],
      parent: null,
      spouses: [],
      experience: 0,
    });
  return person(w, id);
}
export function initializeHierarchy(w, { newCampaign = false } = {}) {
  if (w.hierarchyRevision) {
    w.version = 5;
    return w;
  }
  if (newCampaign) {
    w.regions = [];
    for (const [f, nation] of FACTIONS.entries()) {
      const sites = w.settlements.filter(
        (s) => person(w, s.owner)?.faction === nation.id,
      );
      if (!sites.length) continue;
      const seeds = [sites[0]];
      while (seeds.length < Math.min(PROVINCE_COUNTS[f], sites.length)) {
        seeds.push(
          sites
            .filter((s) => !seeds.includes(s))
            .sort(
              (a, b) =>
                Math.min(
                  ...seeds.map((s) => Math.hypot(b.x - s.x, b.y - s.y)),
                ) -
                Math.min(...seeds.map((s) => Math.hypot(a.x - s.x, a.y - s.y))),
            )[0],
        );
      }
      for (const [i, seed] of seeds.entries()) {
        w.regions.push({
          id: `region:${nation.id}:${i}`,
          name: `${seed.name} 지방`,
          faction: nation.id,
          governor: i === 0 ? `v${f}` : `governor:${nation.id}:${i}`,
          history: {
            kind: "fictional",
            note: "400년 실제 행정구역이 아닌 게임용 관할 경계",
          },
        });
      }
      for (const s of sites) {
        const i = seeds.reduce(
          (best, p, j) =>
            Math.hypot(p.x - s.x, p.y - s.y) <
            Math.hypot(seeds[best].x - s.x, seeds[best].y - s.y)
              ? j
              : best,
          0,
        );
        s.regionId = `region:${nation.id}:${i}`;
        s.holdingKind = "city";
        s.settlementType =
          s.mapKind === "capital"
            ? "capital"
            : s.fort.level
              ? "castle"
              : "town";
        s.history.territoryCertainty = "historical-estimate";
      }
    }
  }
  for (const p of w.regions) {
    const base = w.characters.find((c) => c.alive && c.faction === p.faction);
    if (!base) continue;
    const sovereign = w.characters.find(
      (c) => c.alive && c.faction === p.faction && !c.liege,
    );
    p.governor ??= `governor:${p.id}`;
    addOfficial(
      w,
      p.governor,
      `${p.name} 통치관`,
      base,
      sovereign?.id,
      "governor",
    );
  }
  const assignedCastellans = new Set();
  for (const [i, s] of w.settlements.entries()) {
    const p = w.regions.find((p) => p.id === s.regionId);
    const base = person(w, s.owner);
    // Legacy ownership, actual administrator and personal money are preserved.
    if (newCampaign) {
      const id = s.administrator?.startsWith("admin_")
        ? s.administrator
        : `castellan:${s.id}`;
      s.castellanId =
        s.owner.startsWith("l") && !assignedCastellans.has(s.owner)
          ? s.owner
          : id;
      assignedCastellans.add(s.castellanId);
      const lord = addOfficial(
        w,
        s.castellanId,
        `${s.name} 성주`,
        base,
        p?.governor || s.owner,
        "castellan",
      );
      lord.officeType = "castellan";
      lord.liege = p?.governor || s.owner;
      if (!s.administrator.startsWith("m")) s.administrator = lord.id;
    } else s.castellanId = s.administrator;
    s.treasury ??= 0;
    s.holdingKind ??= "city";
    s.specialties ??= s.natural.filter(
      (r) => !["grain", "timber", "stone"].includes(r),
    );
    s.villageIds = [];
  }
  w.villages = [];
  if (newCampaign)
    for (const s of w.settlements) {
      const own = s.tileIds
        .map((id) => tile(w, id))
        .sort((a, b) => a.y - b.y || a.x - b.x);
      for (let i = 0; i < 5; i++) {
        const t = own[(i + 1) % own.length];
        const angle = (i * Math.PI * 2) / 5;
        const v = {
          id: `village:${s.id}:${i + 1}`,
          name: `${s.name} ${["솔내", "돌샘", "들녘", "북곡", "동평"][i]} 마을`,
          estateId: s.id,
          tileId: t.id,
          x: t.x + Math.cos(angle) * 15,
          y: t.y + Math.sin(angle) * 15,
          populationWeight: 1,
          history: {
            kind: "fictional",
            periodVerified: false,
            note: "게임을 위한 가상 소속 마을",
          },
        };
        w.villages.push(v);
        s.villageIds.push(v.id);
      }
    }
  // Ownership lives only in settlement.owner. A title never grants executive authority.
  for (const title of w.titles) {
    title.kind ??= "landed-title";
    title.rank ??= "lord";
  }
  w.offices = [];
  for (const c of w.characters) {
    const isKing = c.officeType === "king" && !c.liege;
    const provinces = w.regions
      .filter((p) => p.governor === c.id)
      .map((p) => p.id);
    const cities = w.settlements
      .filter((s) => s.administrator === c.id || s.castellanId === c.id)
      .map((s) => s.id);
    if (!isKing && !provinces.length && !cities.length) continue;
    c.officeId = `office:${c.id}`;
    w.offices.push({
      id: c.officeId,
      holder: c.id,
      type: isKing
        ? "king"
        : provinces.length
          ? "governor"
          : c.officeType === "administrator"
            ? "administrator"
            : "castellan",
      nationId: c.faction,
      liege: c.liege,
      jurisdiction: isKing
        ? [c.faction]
        : provinces.length
          ? provinces
          : cities,
    });
  }
  w.version = 5;
  w.hierarchyRevision = 1;
  w.worldEdition ??= "legacy-preserved";
  syncTerritory(w);
  return w;
}
export const sovereign = (w, nation) =>
  w.offices?.find(
    (o) =>
      o.type === "king" && o.nationId === nation && person(w, o.holder)?.alive,
  )?.holder ||
  (!w.hierarchyRevision
    ? w.characters.find(
        (c) =>
          c.alive &&
          c.faction === nation &&
          !c.liege &&
          c.officeType === "king",
      )?.id
    : null);
export function canGovernNation(w, actor, nation) {
  const c = person(w, actor);
  return !!c?.alive && c.faction === nation && sovereign(w, nation) === actor;
}
export function transferCrown(w, actor, nation, successor) {
  const target = person(w, successor),
    c = person(w, actor);
  if (
    !canGovernNation(w, actor, nation) ||
    !target?.alive ||
    target.faction !== nation ||
    successor === actor
  )
    return {
      ok: false,
      error:
        "해당 국가의 왕만 같은 국가의 생존 인물에게 왕위를 이양할 수 있습니다.",
    };
  const office = w.offices.find(
    (o) => o.type === "king" && o.holder === actor && o.nationId === nation,
  );
  office.holder = successor;
  c.officeType = "formerKing";
  target.officeType = "king";
  target.liege = null;
  c.liege = successor;
  for (const v of w.characters)
    if (v.id !== successor && v.id !== actor && v.liege === actor)
      v.liege = successor;
  // No land, title or money transfer is implied by an office transfer.
  w.log.unshift(
    `${c.name}: ${target.name}에게 왕위 이양 (영지·개인 재산은 유지)`,
  );
  return { ok: true };
}
export function validateHierarchy(w) {
  const unique = (list) => {
    if (new Set(list.map((x) => x.id)).size !== list.length)
      throw Error("계층 ID 중복");
  };
  for (const list of [
    w.characters,
    w.settlements,
    w.regions,
    w.villages || [],
    w.offices,
    w.titles,
  ])
    unique(list);
  for (const p of w.regions)
    if (!person(w, p.governor)) throw Error("지방 통치관 누락");
  for (const s of w.settlements) {
    if (
      !person(w, s.owner) ||
      !person(w, s.administrator) ||
      !w.regions.some((p) => p.id === s.regionId)
    )
      throw Error("영지 계층 참조 손상");
    for (const id of s.villageIds || [])
      if (!w.villages.some((v) => v.id === id && v.estateId === s.id))
        throw Error("마을 참조 손상");
  }
  for (const v of w.villages || [])
    if (
      !w.settlements.some(
        (s) => s.id === v.estateId && s.villageIds.includes(v.id),
      ) ||
      tile(w, v.tileId)?.estateId !== v.estateId
    )
      throw Error("마을 소속 손상");
}

export function canAppointAdministrator(w, actor, estateId) {
  const s = w.settlements.find((s) => s.id === estateId),
    c = person(w, actor);
  if (
    !s ||
    s.governance?.politicalHold ||
    !c?.alive ||
    person(w, s.owner)?.faction !== c.faction
  )
    return false;
  return (
    canGovernNation(w, actor, c.faction) ||
    w.offices.some(
      (o) =>
        o.type === "governor" &&
        o.holder === actor &&
        o.jurisdiction.includes(s.regionId),
    )
  );
}
export function appointAdministrator(w, actor, estateId, targetId) {
  const s = w.settlements.find((s) => s.id === estateId),
    target = person(w, targetId);
  if (
    !canAppointAdministrator(w, actor, estateId) ||
    !target?.alive ||
    target.age < 18 ||
    target.faction !== person(w, s.owner)?.faction
  )
    return {
      ok: false,
      error:
        "국왕 또는 해당 지방 통치관만 같은 국가의 생존 성인을 관리자로 임명할 수 있습니다.",
    };
  for (const o of w.offices)
    if (["castellan", "administrator"].includes(o.type))
      o.jurisdiction = o.jurisdiction.filter((id) => id !== estateId);
  s.administrator = targetId;
  w.offices.push({
    id: `appointment:${estateId}:${w.turn}:${w.nextId++}`,
    holder: targetId,
    type: "administrator",
    nationId: target.faction,
    liege: actor,
    jurisdiction: [estateId],
  });
  w.log.unshift(`${s.name}: ${target.name} 관리자 임명 (소유권·작위 유지)`);
  return { ok: true };
}
