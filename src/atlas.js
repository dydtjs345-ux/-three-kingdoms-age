// Compatibility exports for original procedural art, plus resource-aware drawing.
import { assets } from "./resources.js?v=0.2-terrain-1";
import {
  natureSprite,
  townSprite,
} from "./graphics/placeholders.js?v=0.2-terrain-1";
export {
  natureSprite,
  townSprite,
} from "./graphics/placeholders.js?v=0.2-terrain-1";
export function drawNature(g, kind, variant, x, y, w, h) {
  return assets.draw(
    g,
    `terrain.${kind}${kind === "tree" ? "." + variant : ""}`,
    x,
    y,
    w,
    h,
    { fallback: () => natureSprite(kind, variant) },
  );
}
export function drawTown(g, kind, f, x, y, w, h) {
  return assets.draw(g, `settlement.${f.id}.${kind}`, x, y, w, h, {
    fallback: () => townSprite(kind, f),
  });
}
export function drawTree(g, x, y, size = 10, variant = 0) {
  drawNature(
    g,
    "tree",
    Math.floor(variant * 3),
    x - size,
    y - size * 2,
    size * 2,
    size * 1.7,
  );
}
