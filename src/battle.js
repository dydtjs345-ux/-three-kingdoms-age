import {
  campaignCommanderProfile,
  effectiveStat,
} from "./people-rules.js?v=0.8.0";
import { syncTerritory } from "./territory.js?v=0.8.0";
import { tile } from "./hex.js?v=0.8.0";
import { UNITS, faction } from "./data.js?v=0.8.0";
import {
  random,
  commander,
  relation,
  stars,
  atWar,
} from "./characters.js?v=0.8.0";
import { settlement, army, ownerFaction, strength } from "./world.js?v=0.8.0";
import {
  initializeTacticalBattle,
  stepTacticalBattle,
  tacticalWaiting,
} from "./tactical-engine.js?v=0.8.0";
export const STEP = 0.1,
  MAX_BATTLE_TIME = 150;
export function createBattle(w, attackers, defenders, location) {
  const s = settlement(w, location),
    b = {
      id: `b${w.nextId++}`,
      rng: Math.floor(random(w) * 4294967295),
      time: 0,
      tick: 0,
      location,
      terrain: s.terrain,
      units: [],
      sides: [],
      events: [],
      finished: false,
      winner: null,
      decisions: [],
    };
  [attackers, defenders].forEach((list, side) => {
    const leader = commander(w, list[0].commander),
      f = faction(leader.faction);
    b.sides.push({
      armyIds: list.map((a) => a.id),
      commander: {
        ...structuredClone(leader),
        ...(w.people
          ? Object.fromEntries(
              ["command", "martial", "charisma", "logistics", "tactics"].map(
                (k) => [k, effectiveStat(w, leader, k)],
              ),
            )
          : {}),
      },
      commanderProfile: campaignCommanderProfile(w, leader),
      faction: f.id,
    });
    let rank = 0;
    for (const a of list)
      for (const u of a.units)
        if (u.strength > 0) {
          const d = UNITS[u.type],
            mounted = !!d.horses,
            bow = !!d.range;
          let x = side ? 112 : 48;
          if (bow) x = side ? 132 : 28;
          const y = mounted ? (rank % 2 ? 83 : 17) : 30 + (rank % 6) * 8;
          b.units.push({
            ...structuredClone(u),
            armyId: a.id,
            side,
            x,
            y,
            start: u.strength,
            dead: 0,
            battleWounded: 0,
            morale: 100 * (f.morale || 1),
            fatigue: 0,
            cohesion: 100 * (side ? f.cohesion || 1 : 1),
            ammo: d.ammo || 0,
            state: rank > 5 ? "reserve" : "advance",
            target: null,
            nextDecision: 0,
            nextAttack: 0,
            charge: mounted,
            rank: rank++,
            fort: side ? s.fort.level * (f.fort || 1) : 0,
            decisionCount: 0,
          });
        }
  });
  initializeTacticalBattle(w, b);
  return b;
}
function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
function choose(b, u, enemies) {
  const c = b.sides[u.side].commander,
    d = UNITS[u.type],
    skill = c.tactics + c.command + stars(c) * 5;
  const live = enemies.filter((e) => e.strength > 0 && e.state !== "rout");
  if (!live.length) return null;
  const profile = b.sides[u.side].commanderProfile;
  u.decisionCount++;
  b.decisions.push([
    b.tick,
    u.id,
    profile
      ? profile.preferredPosture
      : c.tactics + stars(c) * 2 > 70
        ? "adapt"
        : "nearest",
  ]);
  if (b.decisions.length > 400) b.decisions.shift();
  if (c.tactics + stars(c) * 2 > 70) {
    live.sort((a, z) => {
      const score = (e) =>
        distance(u, e) +
        (d.horses && UNITS[e.type].role === "spear" ? 25 : 0) +
        (d.range ? e.defense || 0 : 0) -
        (d.horses && UNITS[e.type].range ? 20 : 0) +
        (e.strength > u.strength ? 5 : 0);
      return score(a) - score(z);
    });
  } else live.sort((a, z) => distance(u, a) - distance(u, z));
  u.nextDecision =
    b.time +
    Math.max(0.5, 4 - skill / 70) +
    (c.personality === "신중" ? 0.3 : 0);
  if (profile)
    u.nextDecision =
      b.time +
      (u.nextDecision - b.time) * Math.max(0.5, 1.3 - profile.initiative / 140);
  return live[0];
}
export function stepBattle(b, dt = STEP) {
  if (b.finished) return b;
  if (b.tactical) return stepTacticalBattle(b, dt);
  b.time = Math.round((b.time + dt) * 10000) / 10000;
  b.tick++;
  for (const u of b.units) {
    if (u.strength <= 0) continue;
    const d = UNITS[u.type],
      side = b.sides[u.side],
      c = side.commander,
      f = faction(side.faction),
      profile = side.commanderProfile;
    if (u.state === "rout") {
      u.x += (u.side ? 1 : -1) * d.speed * dt * 2;
      continue;
    }
    if (
      u.morale < (profile ? Math.max(12, 28 - profile.discipline / 5) : 20) ||
      u.strength < u.start * 0.22
    ) {
      u.state = "rout";
      b.events.unshift(`${d.name} 패주`);
      for (const n of b.units)
        if (n.side === u.side && distance(n, u) < 24)
          n.morale -= 7 * (UNITS[n.type].moraleLoss ?? 1);
      continue;
    }
    const enemies = b.units.filter((e) => e.side !== u.side);
    let target = b.units.find((e) => e.id === u.target);
    if (
      b.time >= u.nextDecision ||
      !target ||
      target.state === "rout" ||
      target.strength <= 0
    ) {
      target = choose(b, u, enemies);
      u.target = target?.id;
    }
    if (!target) {
      const routed = enemies.find(
        (e) => e.state === "rout" && e.strength > 0 && e.x > 0 && e.x < 160,
      );
      if (!routed) continue;
      target = routed;
      u.state = "pursue";
    }
    if (
      u.state === "reserve" &&
      b.time < (c.command + stars(c) * 2 > 70 ? 9 : 18)
    )
      continue;
    const dist = distance(u, target),
      ranged = d.range && u.ammo > 0 && dist > 7,
      range = ranged ? d.range : 5;
    if (
      d.horses &&
      u.fatigue > (profile?.preferredPosture === "regroup" ? 55 : 75) &&
      c.command + stars(c) * 2 > 65
    ) {
      u.state = "reform";
      u.fatigue = Math.max(0, u.fatigue - dt * 6);
      u.cohesion = Math.min(100, u.cohesion + dt * 5);
      if (u.fatigue > 38) continue;
      u.charge = true;
    }
    if (
      profile?.preferredPosture === "hold" &&
      b.time < 7 &&
      !d.horses &&
      !ranged &&
      dist > 12
    ) {
      u.state = "hold";
      u.cohesion = Math.min(100, u.cohesion + dt * 2);
      continue;
    }
    if (dist > range) {
      u.state = d.horses ? "flank" : "advance";
      const flank =
        d.horses &&
        (profile?.preferredPosture === "maneuver" || c.tactics > 60) &&
        dist > 28
          ? u.y < 50
            ? 12
            : 88
          : target.y;
      const dy = flank - u.y,
        dx = target.x - u.x,
        len = Math.hypot(dx, dy) || 1;
      const speed =
        d.speed *
        dt *
        2 *
        (1 - u.fatigue / 220) *
        (b.terrain === "mountain" && d.horses ? 0.65 : 1);
      u.x += (dx / len) * speed;
      u.y += (dy / len) * speed;
      u.fatigue = Math.min(100, u.fatigue + dt * 0.35);
    } else if (b.time >= u.nextAttack) {
      u.state = ranged ? "fire" : u.charge ? "charge" : "melee";
      u.nextAttack = b.time + (ranged ? 2.3 : 1.2);
      if (ranged) u.ammo--;
      const td = UNITS[target.type],
        tf = faction(b.sides[target.side].faction);
      let power =
        d.attack *
        (u.strength / 100) *
        (ranged ? 1 : 0.95) *
        (1 + u.experience / 800) *
        (1 + c.martial / 250) *
        (u.cohesion / 100) *
        (1 - u.fatigue / 250);
      if (d.horses) power *= f.cavalry || 1;
      if (u.type === "lightCav") power *= f.lightCav || 1;
      if (b.terrain === "forest")
        power *= (f.forest || 1) * (d.forest || 1) * (d.horses ? 0.75 : 1);
      if ((d.role === "spear" || d.role === "heavySpear") && td.horses)
        power *= 1.8;
      if (u.charge && !ranged) {
        power *= 1.7;
        u.charge = false;
        u.fatigue += 10;
        u.cohesion = Math.max(45, u.cohesion - 10);
      }
      const defense =
        td.defense * (ranged ? 0.6 : 1) * (1 + target.fort * 0.08);
      const hit = Math.max(
        0.5,
        (power / (1 + defense / 25)) * (0.55 + random(b) * 0.8) * 0.55,
      );
      const loss = Math.min(target.strength, Math.max(1, Math.floor(hit)));
      target.strength -= loss;
      const wounds = Math.floor(loss * 0.45);
      target.battleWounded += wounds;
      target.dead += loss - wounds;
      target.morale -=
        ((loss / target.start) * 100 * 1.6 + 1) * (td.moraleLoss ?? 1);
      target.cohesion = Math.max(35, target.cohesion - loss * 0.3);
      u.fatigue = Math.min(100, u.fatigue + 1.6);
    }
  }
  const active = [0, 1].map((side) =>
    b.units
      .filter((u) => u.side === side && u.strength > 0 && u.state !== "rout")
      .reduce((n, u) => n + u.strength, 0),
  );
  if (!active[0] || !active[1] || b.time >= MAX_BATTLE_TIME) {
    b.finished = true;
    b.winner =
      active[0] === active[1]
        ? null
        : !active[0]
          ? 1
          : !active[1]
            ? 0
            : active[0] > active[1] * 1.3
              ? 0
              : active[1] > active[0] * 1.3
                ? 1
                : null;
  }
  return b;
}
export function finishBattle(b) {
  while (!b.finished && !tacticalWaiting(b)) stepBattle(b);
  return b;
}
export function applyBattle(w, b) {
  if (!b.finished || w.resolvedBattles.includes(b.id)) return false;
  w.resolvedBattles.push(b.id);
  for (const bu of b.units) {
    const units = bu.armyId.startsWith("garrison:")
      ? settlement(w, bu.armyId.slice(9)).forces.garrison
      : army(w, bu.armyId)?.units;
    const u = units?.find((u) => u.id === bu.id);
    if (!u) continue;
    u.strength = bu.strength;
    u.wounded += bu.battleWounded;
    u.experience += b.winner === bu.side ? 18 : 8;
    if (!u.merc) {
      const home = settlement(w, u.home);
      home.population = Math.max(
        0,
        home.population - (bu.dead - (bu.appliedDead || 0)),
      );
    }
  }
  for (let side = 0; side < 2; side++) {
    const c = commander(w, b.sides[side].commander.id),
      ours = b.units.filter((u) => u.side === side),
      enemy = b.units.filter((u) => u.side !== side);
    const initial = ours.reduce((n, u) => n + u.start, 0),
      loss = ours.reduce((n, u) => n + u.dead + u.battleWounded, 0),
      difficulty =
        enemy.reduce((n, u) => n + u.start, 0) / Math.max(1, initial);
    c.experience += Math.round(
      (b.winner === side ? 80 : 20) *
        Math.min(3, difficulty) *
        (1 - (loss / Math.max(1, initial)) * 0.6),
    );
    relation(
      w,
      c.id,
      b.sides[1 - side].commander.id,
      b.winner === side ? -5 : -10,
    );
    for (const id of b.sides[side].armyIds) {
      if (id.startsWith("garrison:")) {
        const s = settlement(w, id.slice(9));
        s.forces.garrison = s.forces.garrison.filter(
          (u) => u.strength + u.wounded > 0,
        );
        if (b.winner !== side)
          s.garrisonDefeatedUntil = w.turn + Math.max(3, s.fort.level * 2 + 2);
        continue;
      }
      const a = army(w, id);
      if (!a) continue; // Actual attrition or expired contracts can dissolve it between battle months.
      a.units = a.units.filter((u) => u.strength + u.wounded > 0);
      if (b.winner !== side) {
        const s = settlement(w, b.location);
        const retreat = s.neighbors.find(
          (n) =>
            ownerFaction(w, settlement(w, n).owner) ===
            ownerFaction(w, a.owner),
        );
        if (retreat) a.location = retreat;
        else {
          a.location = a.previousLocation || a.location;
          a.retreatUntil = w.turn + 1;
        }
      }
      if (w.territory && b.winner !== side) {
        const origin = tile(w, b.tileId || a.tileId),
          escape = origin.neighbors
            .map((id) => tile(w, id))
            .find((t) => t.land && t.nationId === ownerFaction(w, a.owner));
        a.tileId = escape?.id || a.previousTileId || a.tileId;
        const home = tile(w, a.tileId)?.estateId;
        if (home) a.location = home;
        if (!escape) a.retreatUntil = w.turn + 1;
      }
      a.order = null;
    }
  }
  const winner =
    b.winner === null
      ? "무승부"
      : commander(w, b.sides[b.winner].commander.id).name + " 승리";
  w.log.unshift(`${settlement(w, b.location).name} 전투: ${winner}`);
  w.lastBattle = structuredClone(b);
  w.pendingBattle = null;
  syncTerritory(w);
  return true;
}
