import { assets } from "../resources.js?v=0.5.1";
export const defenseTier = (level, site) =>
  level >= 4 ? "high" : level >= 2 || site === "mountainFort" || site === "fortress" ? "stone" : "palisade";
export function externalDefenseId(faction, site) {
  return `defense.${faction}.${["mountainFort", "fortress", "gate"].includes(site) ? site : "wall"}`;
}
// Town art uses 256 x 160. Both perimeter layers share a 320 x 208 canvas,
// centered on the same town footprint; the rear wall must never cover roofs.
export function perimeterBounds(x, y, width, height) {
  const pw = width * 320 / 256, ph = width * 208 / 256;
  return { x: x - pw / 2, y: y - height * .06 - ph / 2, width: pw, height: ph };
}
export function drawDefenseLayer(g, site, level, x, y, width, height, part) {
  if (!level) return false;
  const id = `world.perimeter.${defenseTier(level, site)}.${part}`;
  const b = perimeterBounds(x,y,width,height);
  return assets.draw(g, id, b.x, b.y, b.width, b.height);
}
export function drawDefense(g, faction, site, level, x, y, width) {
  if (!level) return false;
  const id = externalDefenseId(faction, site);
  if (!assets.resolve(id)) return false;
  // Only draw supplied, genuine external assets. Missing images must not
  // obscure the settlement with the old schematic castle icon.
  return assets.draw(g, id, x-width/2, y-width*.35, width, width*2/3);
}
