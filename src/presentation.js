import { reachableHexes } from "./hex-movement.js?v=0.7.0";
// Read-only boundary: rule-derived values are computed here, never by a renderer.
import { ownerFaction, strength } from "./world.js?v=0.7.0";
import { marchPlan } from "./orders.js?v=0.7.0";
import { marchPosition, remainingTurns } from "./movement.js?v=0.7.0";
export function mapView(
  w,
  activeArmyId,
  { destination = null, choosingDestination = false } = {},
) {
  const active = w.armies.find((a) => a.id === activeArmyId);
  const preview =
    active && destination
      ? marchPlan(w, w.player, active.id, destination)
      : null;
  return {
    turn: w.turn,
    territoryRevision: w.territory?.revision || 0,
    tiles: w.tiles?.map((t) => ({
      ...t,
      natural: [...t.natural],
      neighbors: [...t.neighbors],
      occupation: { ...t.occupation },
      managed: w.settlements.some(
        (s) =>
          s.id === t.estateId &&
          (s.owner === w.player || s.administrator === w.player),
      ),
    })),
    villages: (w.villages || []).map((v) => ({
      id: v.id,
      estateId: v.estateId,
      x: v.x,
      y: v.y,
    })),
    choosingDestination,
    preview: preview?.ok
      ? {
          armyId: active.id,
          path: [...preview.path],
          totalTurns: preview.totalTurns,
        }
      : null,
    player: w.player,
    settlements: w.settlements.map((s) => ({
      id: s.id,
      centerTileId: s.centerTileId,
      stage: s.development?.stage || 0,
      site: s.defenses?.site,
      fortLevel: s.fort.level,
      routes: [...(s.tradeRoutes || [])],
      managed: s.administrator === w.player,
      name: s.name,
      x: s.x,
      y: s.y,
      owner: s.owner,
      faction: ownerFaction(w, s.owner),
      liege: w.characters.find((c) => c.id === s.owner)?.liege,
      terrain: s.terrain,
      natural: [...s.natural],
      mapKind: s.mapKind,
      siege: !!s.siege,
      facilities: [...s.slots, ...(s.legacyBuildings || [])]
        .filter(Boolean)
        .map((b) => ({
          type: b.type,
          level: b.level,
          tileId: b.tileId || s.centerTileId,
        })),
    })),
    armies: w.armies.map((a) => ({
      id: a.id,
      tileId: a.tileId,
      name:
        a.name ||
        `${w.characters.find((c) => c.id === a.commander)?.name || "영주"} ${a.id.slice(1)}군`,
      position: marchPosition(w, a),
      eta: remainingTurns(w, a),
      owner: a.owner,
      faction: ownerFaction(w, a.owner),
      location: a.location,
      strength: strength(a),
      sieging: w.settlements.some(
        (s) =>
          s.id === a.location &&
          s.siege?.owner === a.owner &&
          (!w.territory || a.tileId === s.centerTileId),
      ),
      order: a.order
        ? {
            to: a.order.to,
            destination: a.order.destination,
            remaining: a.order.remaining,
            total: a.order.total,
            route: [...(a.order.route || [])],
          }
        : null,
    })),
    reachable: new Set(
      active && w.territory
        ? reachableHexes(w, active)
        : active
          ? w.settlements
              .filter((s) => marchPlan(w, active.owner, active.id, s.id).ok)
              .map((s) => s.id)
          : [],
    ),
  };
}
let previousBattle, previousTick, previousFinished, previousView;
export function battleView(b) {
  if (
    b === previousBattle &&
    b.tick === previousTick &&
    b.finished === previousFinished
  )
    return previousView;
  previousBattle = b;
  previousTick = b.tick;
  previousFinished = b.finished;
  return (previousView = {
    id: b.id,
    time: b.time,
    tacticalBattle: b.tactical ? b : null,
    terrain: b.terrain,
    sides: b.sides.map((s) => ({ faction: s.faction })),
    units: b.units.map((u) => ({ ...u, merc: u.merc ? { ...u.merc } : null })),
  });
}
