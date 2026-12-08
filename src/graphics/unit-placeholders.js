import { style, unitLooks } from "./catalog.js?v=0.2-terrain-1";
function polygon(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}
// All cosmetic soldier sprites are composed once per faction + role and reused.
const spriteCache = new Map();
export function soldierSprite(type, factionId) {
  const key = type + factionId;
  if (spriteCache.has(key)) return spriteCache.get(key);
  const d = unitLooks[type],
    f = style(factionId),
    canvas = document.createElement("canvas");
  canvas.width = 40;
  canvas.height = 40;
  const c = canvas.getContext("2d");
  const horse = !!d.mounted,
    heavy = !!d.heavy;
  let x = 19,
    y = horse ? 10 : 17;
  c.fillStyle = "#304d3c33";
  c.fillRect(7, 34, 27, 3);
  if (horse) {
    c.fillStyle = type === "gaema" ? "#626e69" : "#8c6b4d";
    c.fillRect(8, 21, 24, 9);
    c.fillRect(28, 16, 6, 12);
    c.fillRect(29, 13, 3, 5);
    c.fillStyle = "#494e42";
    for (const leg of [10, 14, 26, 30]) c.fillRect(leg, 29, 3, 7);
    c.fillStyle = "#4b4539";
    c.fillRect(5, 22, 5, 4);
    if (type === "gaema") {
      c.fillStyle = "#8c9890";
      for (let i = 0; i < 5; i++) c.fillRect(9 + i * 4, 23, 2, 7);
    }
    c.fillStyle = f.color;
    c.fillRect(15, 21, 11, 8);
  }
  c.fillStyle = "#424e40";
  c.fillRect(x - 5, y + 9, 4, horse ? 9 : 10);
  c.fillRect(x + 2, y + 9, 4, horse ? 9 : 10);
  c.fillStyle = heavy ? "#697a70" : f.color;
  c.fillRect(x - (heavy ? 7 : 5), y - 1, heavy ? 14 : 11, 13);
  c.fillStyle = f.color;
  c.fillRect(x - 4, y, 8, 7);
  c.fillStyle = f.light;
  c.fillRect(x - 3, y + 1, 2, 8);
  c.fillStyle = "#deb98b";
  c.fillRect(x - 3, y - 7, 7, 6);
  c.fillStyle = heavy ? "#61746d" : f.color;
  c.fillRect(x - 4, y - 10, 8, 4);
  c.fillRect(x - 5, y - 7, 2, 5);
  c.fillStyle = f.light;
  c.fillRect(x - 1, y - 12, 2, 4);
  c.fillStyle = "#293e33";
  c.fillRect(x + 2, y - 5, 1, 1);
  if (d.role.includes("Spear") || d.role === "spear" || type === "gaema") {
    c.fillStyle = "#826745";
    c.fillRect(32, 3, 1, 28);
    polygon(
      c,
      [
        [32, 0],
        [29, 7],
        [34, 7],
      ],
      "#ccd5c4",
    );
  } else if (d.range) {
    c.strokeStyle = "#bda273";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x + 10, y + 2, 8, -1.3, 1.3);
    c.stroke();
    c.strokeStyle = "#ece0ac";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x + 12, y - 6);
    c.lineTo(x + 12, y + 10);
    c.stroke();
  } else {
    c.fillStyle = "#c7d4c6";
    c.fillRect(x + 9, y - 4, 2, 13);
    c.fillStyle = "#c8ad67";
    c.fillRect(x + 7, y + 6, 6, 2);
    c.fillStyle = f.color;
    c.fillRect(x - 10, y + 2, 7, 10);
    c.fillStyle = f.light;
    c.fillRect(x - 8, y + 5, 3, 4);
  }
  if (type === "hwarang") {
    c.fillStyle = "#f0da90";
    c.fillRect(11, 14, 3, 15);
    c.fillStyle = "#c3d0c0";
    c.fillRect(8, 18, 2, 12);
  }
  if (type === "forest") {
    c.fillStyle = "#8c7953";
    c.fillRect(10, 15, 4, 10);
    c.fillRect(24, 16, 3, 9);
  }
  if (type === "eliteBow") {
    c.fillStyle = "#d2c28f";
    c.fillRect(11, 11, 3, 6);
  }
  if (type === "sword") {
    c.fillStyle = "#e2d5a5";
    c.fillRect(9, 24, 3, 4);
  }
  spriteCache.set(key, canvas);
  return canvas;
}

export const soldierSpriteCount = () => spriteCache.size;
