import { createWorld } from "./world.js?v=0.7.0";
import { initializePeople, person } from "./people-state.js?v=0.7.0";
import { customizeCampaignPerson } from "./people-runtime.js?v=0.7.0";
import { initializeGovernance } from "./governance-state.js?v=0.7.0";
import { initializeAutonomy } from "./autonomy.js?v=0.8.0";
import { initializeCourtLife } from "./court-life.js?v=0.8.0";
import { startAtCampaignSeat } from "./campaign-start.js?v=0.8.0";
export function createCampaign(
  player = "r0",
  seed = 400,
  {
    population = 3000,
    custom = null,
    governance = false,
    autonomy = false,
    seat = null,
    courtLife = false,
    tactical = false,
    modules = false,
  } = {},
) {
  const w = createWorld(
    player.startsWith("g") ? "r" + player.slice(1) : player,
    seed,
  );
  initializePeople(w, {
    population: custom && !seat ? population - 1 : population,
  });
  w.player = player;
  const ids = { r0: "gwanggaeto", r1: "ashin" };
  for (const [id, historicalId] of Object.entries(ids))
    if (person(w, id)) person(w, id).historicalId = historicalId;
  w.encounters.facts.gayaIronTrade = true;
  if (seat) {
    const result = startAtCampaignSeat(w, seat, { custom });
    if (!result.ok) throw Error(result.error);
  } else if (custom) {
    const original = person(w, player),
      id = `custom:${w.nextId++}`;
    const c = {
      ...structuredClone(original),
      id,
      historicalId: null,
      parents: [],
      parent: null,
      children: [],
      spouses: [],
      dynastyId: `house:${id}`,
      custom: true,
      treasury: 100,
      experience: 0,
      stress: 10,
      health: 70,
      martial: 40,
      command: 40,
      tactics: 40,
      logistics: 40,
      charisma: 40,
      intrigue: 40,
      stewardship: 40,
      learning: 40,
      pregnancy: null,
      guardianId: null,
      designatedHeir: null,
      lastDecision: null,
    };
    w.characters.push(c);
    w.player = id;
    w.people.stats.initial++;
    const result = customizeCampaignPerson(w, id, custom);
    if (!result.ok) throw Error(result.error);
    for (const s of w.settlements) {
      if (s.owner === player) s.owner = id;
      if (s.administrator === player) s.administrator = id;
      if (s.castellanId === player) s.castellanId = id;
      for (const units of Object.values(s.forces))
        if (Array.isArray(units))
          for (const u of units) if (u.owner === player) u.owner = id;
    }
    for (const p of w.regions) if (p.governor === player) p.governor = id;
    for (const o of w.offices) if (o.holder === player) o.holder = id;
    for (const t of w.titles) {
      if (t.holder === player) t.holder = id;
      if (t.administrator === player) t.administrator = id;
    }
    for (const v of w.characters)
      if (v.id !== id && v.liege === player) v.liege = id;
    original.officeType =
      original.officeType === "king" ? "formerKing" : "courtier";
    original.liege = id;
    w.dynasties.push({
      id: c.dynastyId,
      name: c.name + "의 가문",
      faction: c.faction,
      prestige: 10,
    });
  }
  if (governance)
    initializeGovernance(w, typeof governance === "object" ? governance : {});
  if (autonomy || modules)
    initializeAutonomy(
      w,
      typeof autonomy === "object" ? autonomy : { mode: "active" },
    );
  if (courtLife || modules) initializeCourtLife(w);
  if (tactical || modules) w.tacticalEngine = { version: 20, enabled: true };
  return w;
}
