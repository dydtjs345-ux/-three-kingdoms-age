import { hexPosition, hexRemaining } from "./hex-movement.js?v=0.8.0";
// Campaign-only movement rules. Legacy saves keep neutral terrain/composition
// modifiers; new worlds explicitly configure provisional terrain/road speeds.
import { faction, UNITS } from "./data.js?v=0.8.0";
import { settlement, ownerFaction } from "./world.js?v=0.8.0";
const positive = (v, fallback = 1) =>
  Number.isFinite(v) && v > 0 ? Math.max(0.1, Math.min(v, 10)) : fallback;
export const roadKey = (from, to) => [from, to].sort().join(":");
export function movementProfile(w, a, from, to) {
  const s = settlement(w, from),
    t = settlement(w, to),
    rules = w.movementRules || {};
  const troops = a.units.filter((u) => u.strength > 0),
    men = troops.reduce((n, u) => n + u.strength, 0);
  const composition = men
    ? men /
      troops.reduce(
        (n, u) =>
          n +
          u.strength /
            positive(
              rules.unitSpeed?.[u.type] ??
                rules.unitSpeed?.[UNITS[u.type]?.horses ? "mounted" : "foot"],
            ),
        0,
      )
    : 1;
  const terrain = positive(rules.terrainCost?.[t.terrain]);
  const road = !!w.roads?.[roadKey(from, to)],
    roadCost = road ? positive(rules.roadCost) : 1;
  const speed =
    (Number.isFinite(rules.baseSpeed) && rules.baseSpeed > 0
      ? rules.baseSpeed
      : 450) *
    (faction(ownerFaction(w, a.owner)).movement || 1) *
    composition;
  const distance = Math.hypot(s.x - t.x, s.y - t.y),
    cost = distance * terrain * roadCost;
  return {
    distance,
    cost,
    speed,
    terrain,
    road,
    composition,
    distanceKm: s.geo && t.geo ? haversine(s.geo, t.geo) : null,
    turns: Math.max(1, Math.ceil(cost / speed)),
  };
}
export function makeMarchLeg(w, a, to, route, destination) {
  const p = movementProfile(w, a, a.location, to);
  return {
    from: a.location,
    to,
    destination,
    route: [...route],
    remaining: p.turns,
    total: p.turns,
    elapsed: 0,
    movementBudget: p.speed,
    distance: p.distance,
    distanceRemaining: p.distance,
    cost: p.cost,
  };
}
export function normalizeMarch(w, a) {
  const o = a.order;
  if (!o) return null;
  const profile = movementProfile(w, a, a.location, o.to),
    remaining = Math.max(1, Math.ceil(o.remaining || 1)),
    total = Math.max(remaining, o.total || profile.turns);
  return {
    ...o,
    from: a.location,
    destination: o.destination || o.route?.at(-1) || o.to,
    route: [...(o.route || [])],
    remaining,
    total,
    elapsed: total - remaining,
    movementBudget: o.movementBudget || profile.speed,
    distance: o.distance ?? profile.distance,
    cost: o.cost ?? profile.cost,
    distanceRemaining:
      o.distanceRemaining ??
      ((o.distance ?? profile.distance) * remaining) / total,
  };
}
export function marchPosition(w, a) {
  if (w.territory) return hexPosition(w, a);
  if (!a.order)
    return { x: settlement(w, a.location).x, y: settlement(w, a.location).y };
  const o = normalizeMarch(w, a),
    s = settlement(w, o.from),
    t = settlement(w, o.to),
    progress = 1 - o.remaining / o.total;
  return { x: s.x + (t.x - s.x) * progress, y: s.y + (t.y - s.y) * progress };
}
export function remainingTurns(w, a, order = a.order) {
  if (w.territory) return hexRemaining(w, a, order);
  if (!order) return 0;
  let turns = order.remaining,
    from = order.to;
  for (const to of order.route || []) {
    turns += movementProfile(w, a, from, to).turns;
    from = to;
  }
  return turns;
}

function haversine(a, b) {
  const r = Math.PI / 180,
    dy = (b[1] - a[1]) * r,
    dx = (b[0] - a[0]) * r,
    q =
      Math.sin(dy / 2) ** 2 +
      Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dx / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(q), Math.sqrt(1 - q));
}
