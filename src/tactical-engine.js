// Only the supplied combat libraries are loaded. No demo app, forces or campaign clock.
import "./tactical-v20/engagement.js?v=0.8.0";
import "./tactical-v20/battle-sound-events.js?v=0.8.0";
import "./tactical-v20/battle-movement.js?v=0.8.0";
import "./tactical-v20/battle-atmosphere.js?v=0.8.0";
import "./tactical-v20/battle-reactions.js?v=0.8.0";
import "./tactical-v20/battle-tactics.js?v=0.8.0";
import "./tactical-v20/battle-tempo.js?v=0.8.0";
import "./tactical-v20/combat-visuals.js?v=0.8.0";
import "./tactical-v20/battle-duels.js?v=0.8.0";
import "./tactical-v20/cavalry.js?v=0.8.0";
import "./tactical-v20/sim.js?v=0.8.0";
import { UNITS, faction } from "./data.js?v=0.8.0";
import {
  campaignCommanderProfile,
  effectiveStat,
} from "./people-rules.js?v=0.8.0";
import { tacticalRuntime as runtime } from './tactical-runtime-store.js?v=0.8.0';
const roles = {
  militia: "light",
  light: "light",
  spear: "spear",
  sword: "sword",
  archer: "archer",
  heavy: "heavy",
  lightCav: "lightcav",
  mediumCav: "armored",
  armoredCav: "armored",
  horseArcher: "lightcav",
  gaema: "cataphract",
  hwarang: "lightcav",
  hwarangSword: "elite",
  eliteBow: "archer",
  ironSpear: "spear",
  xianbei: "lightcav",
  forest: "light",
};
const powerBase = {
  light: 12,
  spear: 17,
  sword: 22,
  archer: 18,
  heavy: 27,
  lightcav: 22,
  armored: 30,
  cataphract: 38,
  elite: 24,
};
const defenseBase = {
  light: 8,
  spear: 13,
  sword: 18,
  archer: 8,
  heavy: 28,
  lightcav: 13,
  armored: 23,
  cataphract: 36,
  elite: 18,
};
const sourceFaction = (f) =>
  ["goguryeo", "baekje", "silla", "gaya"].includes(f) ? f : "xianbei";
function nativeRole(type) {
  const d = UNITS[type];
  return (
    roles[type] ||
    (d.horses
      ? d.range
        ? "lightcav"
        : "armored"
      : d.range
        ? "archer"
        : d.role === "spear" || d.role === "heavySpear"
          ? "spear"
          : "light")
  );
}
function commanders(b) {
  return b.sides.map((s) => ({
    profile: s.commanderProfile,
    preferences: { aggression: s.commanderProfile?.aggression ?? 50 },
  }));
}
function attach(b, sim) {
  sim.commanders = commanders(b);
  runtime.set(b, sim);
  // Both JSON.stringify and structuredClone read this enumerable accessor. The
  // checkpoint is a plain DTO from the one live combat model, never a stale save.
  Object.defineProperty(b.tactical, "checkpoint", {
    enumerable: true,
    configurable: true,
    get: () => sim.exportCheckpoint(),
  });
  return sim;
}
export function tacticalSimulation(b) {
  if (!b?.tactical) return null;
  let sim = runtime.get(b);
  if (!sim)
    sim = attach(b, globalThis.BattleSim.fromCheckpoint(b.tactical.checkpoint));
  return sim;
}
export function initializeTacticalBattle(w, b) {
  if (!w.tacticalEngine?.enabled) return false;
  const total = b.units.reduce((n, u) => n + u.strength, 0);
  if (total > 2000) {
    b.tacticalFallback =
      "V20 검증 범위(양측 합계2,000명)를 넘어 기존 전투 엔진으로 진행합니다.";
    return false;
  }
  if (
    !b.sides.every((_, side) =>
      b.units.some((u) => u.side === side && u.strength > 0),
    )
  )
    return false;
  const rosters = [0, 1].map((side) =>
    b.units
      .filter((u) => u.side === side && u.strength > 0)
      .map((u) => {
        const d = UNITS[u.type],
          s = b.sides[side],
          f = faction(s.faction),
          role = nativeRole(u.type),
          profile = s.commanderProfile;
        const terrainPower =
          b.terrain === "forest"
            ? (f.forest || 1) * (d.forest || 1) * (d.horses ? 0.75 : 1)
            : 1;
        return {
          unitId: u.id,
          count: u.strength,
          role,
          hold: u.state === "reserve",
          power: Math.max(
            0.25,
            (d.attack / (powerBase[role] || 20)) *
              (1 + (u.experience || 0) / 800) *
              (d.horses ? f.cavalry || 1 : 1) *
              terrainPower,
          ),
          defense: Math.max(
            0.3,
            (d.defense / (defenseBase[role] || 15)) *
              (1 + (u.fort || 0) * 0.08),
          ),
          ranged: !!d.range,
          range: d.range ? d.range * 9 : 0,
          ammo: d.ammo || 0,
          morale: Math.min(1, (u.morale || 100) / 110),
          cadence: Math.max(0.65, 1.15 - (profile?.initiative ?? 50) / 250),
          reserveDelay: Math.max(12, 40 - s.commander.command * 0.25),
          commanderProfile: profile,
        };
      }),
  );
  b.tactical = { version: 20, campaignTurn: w.turn, initialTotal: total };
  const sim = attach(
    b,
    new globalThis.BattleSim({
      rosters,
      seed: b.rng,
      left: sourceFaction(b.sides[0].faction),
      right: sourceFaction(b.sides[1].faction),
    }),
  );
  updateTacticalProjection(b, sim);
  return true;
}
function updateTacticalProjection(b, sim) {
  b.time = sim.time;
  b.tick = sim.tick;
  b.finished = sim.ended;
  b.winner =
    sim.ended && (sim.winner === 0 || sim.winner === 1) ? sim.winner : null;
  b.tactical.turn = sim.turnStatus();
  b.tactical.summary = sim.summary();
  for (const f of sim.formations) {
    f.nativeAmmoEmpty =
      f.nativeRanged &&
      !f.units.some((a) => !a.dead && !a.dying && a.nativeAmmo > 0);
    const u = b.units.find((u) => u.id === f.campaignUnitId);
    if (!u) throw Error("전술 부대의 실제 ID가 없습니다.");
    const wounded = sim.ended
      ? f.units.filter((a) => !a.dead && !a.dying && a.hp < 0.35).length
      : 0;
    Object.assign(u, {
      strength: f.alive - wounded,
      dead: f.initial - f.alive - (f.withdrawn || 0),
      withdrawn: f.withdrawn || 0,
      battleWounded: wounded,
      x: f.x / 15,
      y: f.y / 14,
      morale: f.morale * 100,
      fatigue: f.fatigue * 100,
      cohesion: (f.tactic?.cohesion ?? 1) * 100,
      state: f.routed
        ? "rout"
        : f.hold
          ? "reserve"
          : {
              march: "advance",
              run: "advance",
              attack: "melee",
              defend: "hold",
              retreat: "rout",
            }[f.state] || "advance",
      ammo: Math.max(
        0,
        Math.floor(
          f.units
            .filter((a) => !a.dead && !a.dying)
            .reduce((n, a) => n + (a.nativeAmmo || 0), 0) /
            Math.max(1, f.alive),
        ),
      ),
      decisionCount: f.tactic?.changes || 0,
    });
  }
  b.events = sim.events
    .slice(-8)
    .reverse()
    .map((e) => `${e.time.toFixed(1)}초 · ${e.type}`);
  b.decisions = sim.tacticLog
    .slice(-400)
    .map((e) => [
      Math.round(e.time * 30),
      e.formation,
      e.id || e.tactic || e.why,
    ]);
}
export function stepTacticalBattle(b, dt) {
  const sim = tacticalSimulation(b);
  sim.step(dt);
  updateTacticalProjection(b, sim);
  return b;
}
export function tacticalWaiting(b) {
  return (
    !!b?.tactical && !b.finished && tacticalSimulation(b).turnStatus().waiting
  );
}
export function continueTacticalBattle(b, completedCampaignTurn, world = null) {
  if (!tacticalWaiting(b) || completedCampaignTurn <= b.tactical.campaignTurn)
    return false;
  const sim = tacticalSimulation(b);
  if (world) {
    for (let side = 0; side < 2; side++) {
      const current = b.sides[side],
        ids = current.armyIds.map((id) =>
          id.startsWith("garrison:")
            ? world.settlements.find((s) => s.id === id.slice(9))?.administrator
            : world.armies.find((a) => a.id === id)?.commander,
        );
      const p = ids
        .map((id) => world.characters.find((p) => p.id === id))
        .find((p) => p?.alive);
      if (!p) continue;
      current.commander = {
        ...structuredClone(p),
        ...Object.fromEntries(
          ["command", "martial", "charisma", "logistics", "tactics"].map(
            (k) => [k, effectiveStat(world, p, k)],
          ),
        ),
      };
      current.commanderProfile = campaignCommanderProfile(world, p);
      const cadence = Math.max(
        0.65,
        1.15 - (current.commanderProfile?.initiative ?? 50) / 250,
      );
      for (const f of sim.formations.filter((f) => f.side === side)) {
        const spec = sim.nativeRosters[side].find(
          (s) => s.unitId === f.campaignUnitId,
        );
        f.tempo.period = (f.tempo.period / spec.cadence) * cadence;
        spec.cadence = cadence;
        spec.commanderProfile = current.commanderProfile;
        f.commanderProfile = current.commanderProfile;
      }
    }
    sim.commanders = commanders(b);
  }
  if (!sim.advanceCampaignTurn()) return false;
  b.tactical.campaignTurn = completedCampaignTurn;
  updateTacticalProjection(b, sim);
  return true;
}
export function applyInterimTacticalLosses(w, b) {
  if (!b.tactical) return;
  for (const bu of b.units) {
    const units = bu.armyId.startsWith("garrison:")
      ? w.settlements.find((s) => s.id === bu.armyId.slice(9))?.forces.garrison
      : w.armies.find((a) => a.id === bu.armyId)?.units;
    const u = units?.find((u) => u.id === bu.id);
    if (!u) continue;
    const dead = bu.dead - (bu.appliedDead || 0);
    if (dead < 0) throw Error("중복·역행 전투 사망 장부");
    if (!u.merc) {
      const home = w.settlements.find((s) => s.id === u.home);
      home.population = Math.max(0, home.population - dead);
    }
    u.strength = bu.strength;
    bu.appliedDead = bu.dead;
  }
  const engaged = new Set(b.sides.flatMap((s) => s.armyIds));
  for (const a of w.armies)
    if (engaged.has(a.id)) {
      a.order = null;
      a.rallyPoint = null;
    }
}
// After the single campaign economy/recruitment tick, remove actual noncombat
// losses/expired contracts from the same soldiers. Do not charge population twice
// and do not render a departed mercenary as a killed soldier.
export function reconcileTacticalTroops(w, b) {
  if (!b.tactical) return;
  const sim = tacticalSimulation(b);
  for (const f of sim.formations) {
    const bu = b.units.find((u) => u.id === f.campaignUnitId),
      units = bu.armyId.startsWith("garrison:")
        ? w.settlements.find((s) => s.id === bu.armyId.slice(9))?.forces
            .garrison
        : w.armies.find((a) => a.id === bu.armyId)?.units,
      u = units?.find((u) => u.id === bu.id);
    const lost = Math.max(0, f.alive - (u?.strength || 0));
    if (!lost) continue;
    const leaving = !!bu.merc && !u;
    const actors = f.units.filter((a) => !a.dead && !a.dying).slice(-lost);
    if (actors.length !== lost)
      throw Error("실제 캠페인과 전술 병력 장부 불일치");
    for (const a of actors) {
      a.dead = true;
      a.dying = false;
      a.hp = 0;
      a.engaged = false;
      a.duel = null;
      a.shotStart = null;
      a.shotUntil = null;
      a.state = leaving ? "retreat" : "die";
      a.age = 2;
      a.deathPosition = leaving ? null : [a.x, a.y];
      a.withdrawn = leaving;
    }
    f.alive -= lost;
    if (leaving) f.withdrawn = (f.withdrawn || 0) + lost;
    else bu.appliedDead = (bu.appliedDead || 0) + lost;
  }
  updateTacticalProjection(b, sim);
}
