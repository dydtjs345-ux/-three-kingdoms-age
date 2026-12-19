import { UNITS, faction } from "../data.js?v=0.5.1";
import { stars } from "../characters.js?v=0.5.1";
import { TacticalEngine } from "./runtime.js?v=0.5.1";
import { commandBattle } from "./policy.js?v=0.5.1";

export const TACTICAL_ROLES = Object.freeze({
  militia: "spear",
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
  hwarangSword: "sword",
  eliteBow: "archer",
  ironSpear: "heavy",
  xianbei: "lightcav",
  forest: "light",
});
export const ART_FACTIONS = Object.freeze({
  goguryeo: "goguryeo",
  baekje: "baekje",
  silla: "silla",
  gaya: "gaya",
  yan: "xianbei",
  tribes: "xianbei",
});
const runtimes = new WeakMap();
export function terrainSampler(battle) {
  if (!battle.tacticalTerrain?.length) return null;
  return (x, y) => {
    const region = battle.tacticalTerrain?.find(
      (r) => x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height,
    );
    return region
      ? { passable: region.passable, speed: region.speed ?? 1 }
      : battle.terrain === "mountain"
        ? 0.65
        : battle.terrain === "forest"
          ? 0.84
          : 1;
  };
}
export function initializeTactical(battle, maxTime) {
  const layout = new Map();
  for (const side of [0, 1]) {
    const peers = battle.units.filter((u) => u.side === side);
    const front = peers.filter((u) => !UNITS[u.type].range);
    const rear = peers.filter((u) => UNITS[u.type].range);
    // Separate rear lanes instead of shifting archers into another cohort's slot.
    const columns =
      Math.max(1, Math.ceil(front.length / 7)) + Math.ceil(rear.length / 7);
    const base = Math.max(576, 120 + (columns - 1) * 230);
    for (const [list, offset] of [
      [front, 0],
      [rear, Math.max(1, Math.ceil(front.length / 7))],
    ]) {
      const rows = Math.min(7, list.length),
        slots = [
          0,
          rows - 1,
          ...Array.from({ length: Math.max(0, rows - 2) }, (_, i) => i + 1),
        ];
      const sorted = [...list].sort(
        (a, b) =>
          Number(!!UNITS[b.type].horses) - Number(!!UNITS[a.type].horses),
      );
      sorted.forEach((u, i) => {
        const column = offset + Math.floor(i / 7),
          row = slots[i % 7] ?? 0;
        layout.set(u.id, {
          x: side ? 2400 - base + column * 230 : base - column * 230,
          y: rows === 1 ? 700 : 240 + (row * 880) / (rows - 1),
        });
      });
    }
  }
  const roster = battle.units.map((u, id) => {
    const d = UNITS[u.type],
      side = battle.sides[u.side],
      f = faction(side.faction),
      c = side.commander;
    const peers = battle.units.filter((o) => o.side === u.side),
      index = peers.indexOf(u);
    const cavalry = !!d.horses,
      ranged = !!d.range;
    return {
      side: u.side,
      faction: u.type === "gaema" ? "goguryeo" : ART_FACTIONS[side.faction],
      role: TACTICAL_ROLES[u.type],
      count: u.strength,
      index,
      ...layout.get(u.id),
      campaignUnit: u.id,
      reserve: index > 5,
      ranged,
      rangedRange: (d.range || 0) * 12,
      ammo: d.ammo || 0,
      speed: d.speed * 25,
      morale: u.morale / 100,
      moraleScale: f.morale || 1,
      moraleLoss: d.moraleLoss ?? 1,
      fatigue: u.fatigue / 100,
      cohesion: u.cohesion / 100,
      attackMultiplier:
        (d.attack / 18) *
        (u.cohesion / 100) *
        (1 + u.experience / 800) *
        (1 + c.martial / 250) *
        (cavalry ? f.cavalry || 1 : 1) *
        (u.type === "lightCav" ? f.lightCav || 1 : 1) *
        (battle.terrain === "forest"
          ? (f.forest || 1) * (d.forest || 1) * (cavalry ? 0.75 : 1)
          : 1),
      defenseMultiplier: (1 + d.defense / 25) * (1 + u.fort * 0.08),
      antiCavalry: ["spear", "heavySpear"].includes(d.role) ? 1.8 : 1,
    };
  });
  const engine = new TacticalEngine({
    seed: battle.rng,
    left: ART_FACTIONS[battle.sides[0].faction],
    right: ART_FACTIONS[battle.sides[1].faction],
    roster,
    auto: false,
    maxTime,
    groundSpeed:
      battle.terrain === "mountain"
        ? 0.65
        : battle.terrain === "forest"
          ? 0.84
          : 1,
  });
  engine.terrainAt = terrainSampler(battle);
  runtimes.set(battle, engine);
  checkpoint(battle, engine);
}
function checkpoint(b, e) {
  b.tactical = { ...e.snapshot(), terrain: b.terrain };
}
function runtime(b) {
  // Hex engagement fills terrain after createBattle; initialize its modifiers before tick 1.
  if (b.tactical.fields.tick === 0 && b.tactical.terrain !== b.terrain)
    initializeTactical(b, b.tactical.options.maxTime);
  let e = runtimes.get(b);
  if (!e) {
    e = TacticalEngine.restore(b.tactical, terrainSampler(b));
    runtimes.set(b, e);
  }
  return e;
}
export function stepTactical(b, dt) {
  const e = runtime(b);
  // Campaign records remain the public unit API; support morale changes before a tick.
  for (const f of e.formations) {
    const u = b.units.find((u) => u.id === f.campaignUnit);
    if (Math.abs(u.morale / 100 - f.morale) > 1e-10) {
      f.morale = u.morale / 100;
      if (u.morale < 20) f.routed = true;
    }
  }
  e.beforeTick = () => commandBattle(e, b, stars);
  e.step(dt);
  b.time = Math.round(e.time * 10000) / 10000;
  b.tick = e.tick;
  b.rng = e.rng.state;
  for (const f of e.formations) {
    const u = b.units.find((u) => u.id === f.campaignUnit);
    const loss = u.start - f.alive;
    u.strength = f.alive;
    u.battleWounded = Math.floor(loss * 0.45);
    u.dead = loss - u.battleWounded;
    u.x = f.x / 15;
    u.y = f.y / 14;
    u.morale = f.morale * 100;
    u.fatigue = f.fatigue * 100;
    u.cohesion = f.cohesion * 100;
    u.ammo = f.ammo;
    u.decisionCount = f.decisionCount || 0;
    u.target = e.formations[f.order.target]?.campaignUnit ?? null;
    u.state = f.routed
      ? "rout"
      : f.reserve
        ? "reserve"
        : f.inContact
          ? "melee"
          : f.order.intent;
  }
  b.events = e.events
    .slice(-8)
    .reverse()
    .map(
      (v) =>
        ({
          route: "부대 패주",
          reserve: "장군이 예비대 투입",
          volley: "궁병 일제 사격",
          charge: "기병 돌격",
        })[v.type] || "장군이 전열을 조정합니다.",
    );
  if (e.ended) {
    b.finished = true;
    if (e.endReason === "time-limit") {
      // Preserve the campaign's existing bounded outcome rule; never invent casualties.
      const active = [0, 1].map((side) =>
        b.units
          .filter((u) => u.side === side && u.state !== "rout")
          .reduce((n, u) => n + u.strength, 0),
      );
      b.winner =
        active[0] > active[1] * 1.3
          ? 0
          : active[1] > active[0] * 1.3
            ? 1
            : null;
      b.events.unshift("전투 제한 시간 · 기존 전력 판정에 따라 철수");
    } else b.winner = e.winner === "draw" ? null : e.winner;
  }
  checkpoint(b, e);
  return b;
}
