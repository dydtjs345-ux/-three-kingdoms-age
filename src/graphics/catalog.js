// Presentation-only catalog. Never derive sprite shape from recruitment/combat values.
export const styles = {
  goguryeo: { id: "goguryeo", color: "#9e3f36", light: "#e9ada0" },
  baekje: { id: "baekje", color: "#477da1", light: "#d7edf0" },
  silla: { id: "silla", color: "#b48a2d", light: "#f2d896" },
  gaya: { id: "gaya", color: "#447763", light: "#c0d8bd" },
  yan: { id: "yan", color: "#80618e", light: "#dbc9e7" },
  tribes: { id: "tribes", color: "#7a7251", light: "#d7d4a9" },
  wa: { id: "wa", color: "#858a80", light: "#e6d9bb" },
};
export const style = (id) => styles[id] || styles.tribes;
export const unitLooks = {
  militia: { role: "spear" },
  light: { role: "sword" },
  spear: { role: "spear" },
  sword: { role: "sword" },
  archer: { role: "bow", range: true },
  heavy: { role: "heavy", heavy: true },
  lightCav: { role: "cavalry", mounted: true },
  mediumCav: { role: "cavalry", mounted: true },
  armoredCav: { role: "cavalry", mounted: true, heavy: true },
  horseArcher: { role: "horsebow", mounted: true, range: true },
  gaema: { role: "cataphract", mounted: true, heavy: true },
  hwarang: { role: "horsebow", mounted: true, range: true },
  eliteBow: { role: "bow", range: true },
  ironSpear: { role: "heavySpear", heavy: true },
  xianbei: { role: "horsebow", mounted: true, range: true },
  forest: { role: "sword" },
};
export const buildingGlyphs = {
  farm: "▧",
  irrigation: "水",
  pasture: "♧",
  stable: "♞",
  mine: "◆",
  smelter: "♨",
  smithy: "⚒",
  lumber: "♠",
  quarry: "▨",
  saltworks: "◈",
  port: "⚓",
  market: "▥",
  barracks: "⚑",
  administration: "▤",
};
export const menuGlyphs = {
  map: "▦",
  estate: "⌂",
  army: "⚑",
  court: "♙",
  diplomacy: "盟",
  records: "史",
};
export const unitGlyph = (id) =>
  unitLooks[id]?.mounted
    ? "♞"
    : unitLooks[id]?.range
      ? "弓"
      : ["spear", "heavySpear"].includes(unitLooks[id]?.role)
        ? "矛"
        : "盾";
export const slots = {};
const add = (id, group, size, anchor = [0.5, 0.85]) => {
  slots[id] = { group, size, anchor };
};
for (const type of ["tree.0", "tree.1", "tree.2", "mountain", "farm"])
  add(`terrain.${type}`, "terrain", [96, 80]);
// Quarter-view world pieces share one atlas, independently replaceable by ID.
for (const type of [
  "tree.3",
  "tree.4",
  "tree.5",
  "ridge.0",
  "ridge.1",
  "ridge.2",
  "field.wet",
  "field.dry",
  "pasture",
])
  add(`terrain.${type}`, "terrain", [128, 128], [0.5, 0.9]);
for (const type of [
  "cottage",
  "house",
  "hall",
  "granary",
  "smithy",
  "gate",
  "mine",
  "quarry",
  "logging",
  "wharf",
  "wall",
  "mountainFort",
])
  add(`world.${type}`, "buildings", [128, 128], [0.5, 0.9]);
for (const type of ["ground", "water"])
  add(`terrain.${type}`, "terrain", [64, 32], [0, 0]);
for (let mask = 1; mask < 16; mask++)
  add(
    `terrain.river.${mask.toString(16).padStart(2, "0")}`,
    "terrain",
    [64, 32],
    [0.5, 0.5],
  );
add("terrain.grass", "terrain", [64, 32], [0.5, 0.5]);
for (const kind of ["dry", "wet"])
  for (let i = 0; i < 4; i++)
    add(`terrain.field.${kind}.${i}`, "terrain", [128, 128], [0.5, 0.9]);
for (const kind of [
  "scrub",
  "boulders",
  "reeds",
  "saplings",
  "orchard",
  "boundary",
  "cart",
])
  add(`terrain.${kind}`, "terrain", [128, 128], [0.5, 0.9]);
for (const f of Object.keys(styles)) {
  for (const kind of ["wall", "mountainFort", "fortress", "gate"])
    add(`defense.${f}.${kind}`, "buildings", [96, 64], [0.5, 0.85]);
  add(`army.${f}`, "units", [96, 96], [0.5, 0.9]);
  for (const piece of [
    "cottage",
    "house",
    "hall",
    "granary",
    "smithy",
    "gate",
    "wall",
    "mountainFort",
    "mine",
    "quarry",
    "logging",
    "wharf",
  ])
    add(`world.${f}.${piece}`, "buildings", [128, 128], [0.5, 0.9]);
  for (const k of ["capital", "city", "village", "fort"])
    add(`settlement.${f}.${k}`, "settlements", [96, 80]);
  for (const u of Object.keys(unitLooks))
    add(`unit.${f}.${u}`, "units", [40, 40], [0.5, 0.9]);
}
for (const u of Object.keys(unitLooks))
  add(`unit.shared.${u}`, "units", [40, 40], [0.5, 0.9]);
for (const k of Object.keys(buildingGlyphs))
  add(`building.${k}`, "buildings", [32, 32], [0.5, 0.5]);
for (const k of Object.keys(menuGlyphs))
  add(`ui.menu.${k}`, "ui", [32, 32], [0.5, 0.5]);
for (const k of ["gold", "grain", "manpower", "army"])
  add(`ui.resource.${k}`, "ui", [24, 24], [0.5, 0.5]);
add("ui.map.army", "ui", [24, 24], [0.5, 0.5]);
add("effect.projectile", "effects", [16, 8], [0.5, 0.5]);
for (const k of ["charge", "rout", "selection"])
  add(`effect.${k}`, "effects", [64, 32], [0.5, 0.5]);
export const aliases = (id) =>
  id.startsWith("unit.")
    ? [id, `unit.shared.${id.split(".")[2]}`]
    : id.startsWith("world.") && id.split(".").length === 3
      ? [id, `world.${id.split(".")[2]}`]
      : [id];
