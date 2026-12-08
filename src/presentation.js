// Read-only boundary: rule-derived values are computed here, never by a renderer.
import { ownerFaction, strength } from "./world.js?v=0.2";
import { routeTo } from "./orders.js?v=0.2";
export function mapView(w, activeArmyId) {
  const active = w.armies.find((a) => a.id === activeArmyId);
  return {
    player: w.player,
    settlements: w.settlements.map((s) => ({
      id: s.id,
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
    })),
    armies: w.armies.map((a) => ({
      id: a.id,
      owner: a.owner,
      faction: ownerFaction(w, a.owner),
      location: a.location,
      strength: strength(a),
      order: a.order
        ? { to: a.order.to, route: [...(a.order.route || [])] }
        : null,
    })),
    reachable: new Set(
      active
        ? w.settlements
            .filter((s) => routeTo(w, active.owner, active.location, s.id))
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
    terrain: b.terrain,
    sides: b.sides.map((s) => ({ faction: s.faction })),
    units: b.units.map((u) => ({ ...u, merc: u.merc ? { ...u.merc } : null })),
  });
}
