import { styles, style } from "./catalog.js?v=0.2-terrain-1";
import { soldierSprite } from "./unit-placeholders.js?v=0.2-terrain-1";
const cache = new Map();
const representatives = {
  goguryeo: "gaema",
  baekje: "eliteBow",
  silla: "hwarang",
  gaya: "ironSpear",
  yan: "xianbei",
  tribes: "forest",
  wa: "sword",
};
export function armySprite(faction) {
  if (cache.has(faction)) return cache.get(faction);
  const f = style(faction),
    c = document.createElement("canvas");
  c.width = c.height = 96;
  const g = c.getContext("2d");
  g.imageSmoothingEnabled = false;
  g.fillStyle = "#132e3144";
  g.beginPath();
  g.ellipse(48, 85, 30, 7, 0, 0, Math.PI * 2);
  g.fill();
  g.drawImage(soldierSprite(representatives[f.id], f.id), 5, 7, 84, 84);
  g.fillStyle = "#5e4d32";
  g.fillRect(73, 5, 3, 78);
  g.fillStyle = f.color;
  g.fillRect(76, 6, 19, 32);
  g.fillStyle = f.light;
  const index = Object.keys(styles).indexOf(f.id);
  g.fillRect(78, 9, 15, 2);
  if (index % 3 === 0) {
    g.fillRect(83, 12, 4, 20);
    g.fillRect(79, 20, 13, 4);
  } else if (index % 3 === 1) {
    g.strokeStyle = f.light;
    g.lineWidth = 2;
    g.strokeRect(80, 14, 10, 14);
  } else {
    g.beginPath();
    g.moveTo(85, 12);
    g.lineTo(92, 23);
    g.lineTo(85, 33);
    g.lineTo(78, 23);
    g.fill();
  }
  if (index >= 3) g.fillRect(78, 34, 14, 2);
  cache.set(faction, c);
  return c;
}
