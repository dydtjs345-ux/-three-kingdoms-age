import { createWorld } from "../../src/world.js?v=0.5.1";
import { muster } from "../../src/forces.js?v=0.5.1";
import { createBattle } from "../../src/battle.js?v=0.5.1";
export function initialBattle() {
  const w = createWorld();
  for (const [owner, source] of [
    ["r0", "gungnae"],
    ["r1", "hanseong"],
  ]) {
    const s = w.settlements.find((s) => s.id === source),
      counts = {};
    for (const u of s.forces.reserve)
      counts[u.type] = (counts[u.type] || 0) + u.strength;
    const result = muster(w, owner, { source, standing: counts });
    if (!result.ok) throw Error(result.error);
  }
  w.pendingBattle = createBattle(w, [w.armies[0]], [w.armies[1]], "hanseong");
  return w;
}
