import { person } from "./people-state.js?v=0.7.0";
import { customizeCampaignPerson } from "./people-runtime.js?v=0.7.0";
import { syncTerritory } from "./territory.js?v=0.7.0";
import { PORTRAIT_BANK, initializePortrait } from "./portraits.js?v=0.8.0";

export function campaignStartOptions(w) {
  const rows = [];
  for (const s of w.settlements) {
    const p = person(w, s.castellanId || s.administrator);
    if (p?.alive)
      rows.push({
        id: `castellan:${s.id}`,
        kind: "castellan",
        estateId: s.id,
        holderId: p.id,
        nationId: p.faction,
        name: s.name,
        authority: "office",
      });
    const owner = person(w, s.owner);
    if (owner?.alive)
      rows.push({
        id: `ownership:${s.id}`,
        kind: "ownership",
        estateId: s.id,
        holderId: owner.id,
        nationId: owner.faction,
        name: s.name,
        authority: "ownership",
      });
  }
  for (const r of w.regions) {
    const p = person(w, r.governor);
    if (p?.alive)
      rows.push({
        id: `governor:${r.id}`,
        kind: "governor",
        regionId: r.id,
        estateId: w.settlements.find((s) => s.regionId === r.id)?.id,
        holderId: p.id,
        nationId: p.faction,
        name: r.name,
        authority: "office",
      });
  }
  return rows;
}
export function startAtCampaignSeat(w, seat, { custom = null } = {}) {
  if (w.turn !== 0 || w.campaignStart)
    return {
      ok: false,
      error: "새 캠페인의 시작 전 자리만 선택할 수 있습니다.",
    };
  const row = campaignStartOptions(w).find(
    (r) =>
      r.id === seat?.id ||
      (r.kind === seat?.kind &&
        r.estateId === seat?.estateId &&
        (!seat.regionId || r.regionId === seat.regionId)),
  );
  if (!row)
    return { ok: false, error: "유효한 실제 영지·관직 자리가 필요합니다." };
  const old = person(w, row.holderId),
    estate = w.settlements.find((s) => s.id === row.estateId);
  let p = old;
  if (custom) {
    const id = `custom:${w.nextId}`,
      dynastyId = `house:${id}`;
    p = {
      id,
      name: "",
      faction: old.faction,
      alive: true,
      age: 25,
      sex: "m",
      birthTurn: -300,
      officeType: row.kind === "governor" ? "governor" : "castellan",
      liege: old.liege,
      homeEstateId: estate.id,
      treasury: 100,
      parents: [],
      parent: null,
      children: [],
      spouses: [],
      historicalId: null,
      dynastyId,
      traits: [],
      martial: 40,
      command: 40,
      tactics: 40,
      logistics: 40,
      charisma: 40,
      intrigue: 40,
      stewardship: 40,
      learning: 40,
      stress: 10,
      health: 70,
      prestige: 0,
      legitimacy: 50,
      loyalty: 60,
      influence: 20,
      experience: 0,
      arrears: 0,
      custom: true,
    };
    if (p.liege === old.id) p.liege = null;
    const preview = { ...w, characters: [...w.characters, p], player: id };
    const result = customizeCampaignPerson(preview, id, custom);
    if (!result.ok) return result;
    if (
      custom.portraitId &&
      (!PORTRAIT_BANK.includes(custom.portraitId) ||
        !custom.portraitId.split("-")[1].startsWith(p.sex))
    )
      return { ok: false, error: "초상화 ID와 성별을 확인하세요." };
    if (custom.portraitId) p.portraitId = custom.portraitId;
    initializePortrait(w, p);
    w.nextId++;
    w.characters.push(p);
    w.people.stats.initial++;
    w.dynasties.push({
      id: dynastyId,
      name: custom.houseName || p.name + "의 가문",
      faction: p.faction,
      prestige: 10,
    });
    if (row.kind === "ownership") {
      estate.owner = p.id;
      for (const t of w.titles)
        if (t.settlement === estate.id && t.holder === old.id) {
          t.previousHolder = old.id;
          t.holder = p.id;
        }
    } else {
      const jurisdiction = row.kind === "governor" ? row.regionId : estate.id;
      for (const o of w.offices)
        if (o.holder === old.id && o.jurisdiction?.includes(jurisdiction))
          o.jurisdiction = o.jurisdiction.filter((id) => id !== jurisdiction);
      const officeId = `office:${p.id}:${row.id}`;
      p.officeId = officeId;
      w.offices.push({
        id: officeId,
        holder: p.id,
        type: row.kind,
        nationId: p.faction,
        liege: p.liege,
        jurisdiction: [jurisdiction],
      });
      if (row.kind === "castellan") {
        estate.castellanId = p.id;
        if (estate.administrator === old.id) estate.administrator = p.id;
      } else {
        w.regions.find((r) => r.id === row.regionId).governor = p.id;
        for (const s of w.settlements.filter(
          (s) => s.regionId === row.regionId,
        )) {
          const v = person(w, s.castellanId);
          if (v?.liege === old.id) v.liege = p.id;
          for (const o of w.offices)
            if (o.liege === old.id && o.jurisdiction?.includes(s.id))
              o.liege = p.id;
        }
      }
    }
  }
  w.player = p.id;
  w.campaignStart = {
    seatId: row.id,
    estateId: estate.id,
    kind: row.kind,
    previousId: old.id,
    playerId: p.id,
    custom: !!custom,
  };
  syncTerritory(w);
  return { ok: true, playerId: p.id };
}
