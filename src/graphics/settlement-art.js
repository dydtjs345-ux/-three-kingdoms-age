import { assets } from "../resources.js?v=0.4";
import { style } from "./catalog.js?v=0.4";
import { artHash, drawWorldPiece } from "./world-art.js?v=0.4";
import { drawTown } from "../atlas.js?v=0.4";
import { drawDefense } from "./defenses.js?v=0.4";
const cache = new Map(),
  limit = 12;
let bakes = 0;
const random = (key, n) => artHash(key + ":" + n) / 4294967296;
export function settlementPlan(s, capital = false) {
  const stage = Math.max(0, Math.min(4, s.stage || 0)),
    count = capital ? 22 : [5, 8, 12, 17, 23][stage],
    buildings = [];
  for (let i = 0; i < count; i++) {
    const ring = Math.floor(i / 7),
      angle = i * 2.39996 + random(s.id, 0),
      radius = 46 + ring * 31 + random(s.id, i + 30) * 13;
    buildings.push({
      sprite: stage > 1 && i % 3 !== 0 ? "world.house" : "world.cottage",
      x: 160 + Math.cos(angle) * radius,
      y: 170 + Math.sin(angle) * radius * 0.4,
      size: 60 + random(s.id, i + 50) * 20,
    });
  }
  buildings.push({
    sprite: capital || stage >= 2 ? "world.hall" : "world.house",
    x: 160,
    y: 162,
    size: capital ? 137 : stage >= 2 ? 111 : 85,
  });
  const local = new Set(
    (s.facilities || [])
      .filter((b) => !b.tileId || b.tileId === s.centerTileId)
      .map((b) => b.type),
  );
  if (["farm", "market"].some((id) => local.has(id)))
    buildings.push({ sprite: "world.granary", x: 218, y: 194, size: 75 });
  if (["smithy", "smelter"].some((id) => local.has(id)))
    buildings.push({ sprite: "world.smithy", x: 83, y: 190, size: 80 });
  return {
    buildings: buildings.sort((a, b) => a.y - b.y),
    fortified: s.fortLevel > 0,
    stage,
    count,
  };
}
function wall(g, points, seed) {
  const path = () => {
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  };
  path();
  g.strokeStyle = "#30352b65";
  g.lineWidth = 19;
  g.stroke();
  g.save();
  g.translate(0, -6);
  path();
  g.strokeStyle = "#696b5d";
  g.lineWidth = 13;
  g.stroke();
  g.translate(0, -3);
  path();
  g.strokeStyle = "#b0a994";
  g.lineWidth = 4;
  g.stroke();
  g.restore();
  for (let j = 1; j < points.length; j++) {
    const [x, y] = points[j - 1],
      [ex, ey] = points[j],
      length = Math.hypot(ex - x, ey - y);
    for (let i = 0; i < length; i += 7) {
      g.fillStyle = i % 3 ? "#3e463c80" : "#c2baa08a";
      g.fillRect(
        x + ((ex - x) * i) / length,
        y + ((ey - y) * i) / length - 9,
        3 + random(seed, i) * 3,
        2,
      );
    }
  }
}
function bake(s, capital) {
  const c = document.createElement("canvas");
  c.width = 320;
  c.height = 256;
  const g = c.getContext("2d"),
    plan = settlementPlan(s, capital),
    f = style(s.faction);
  g.imageSmoothingEnabled = false;
  g.fillStyle = "#333a2c25";
  g.beginPath();
  g.ellipse(162, 187, 146, 50, -0.025, 0, Math.PI * 2);
  g.fill();
  // Trampled courtyards, footpaths, worn soil and small domestic objects.
  g.fillStyle = "#8e806350";
  g.beginPath();
  g.ellipse(159, 181, 132, 42, 0.04, 0, Math.PI * 2);
  g.fill();
  g.lineCap = "round";
  g.strokeStyle = "#a6997b99";
  g.lineWidth = 7;
  for (const b of plan.buildings) {
    g.beginPath();
    g.moveTo(160, 207);
    g.lineTo(b.x, b.y);
    g.stroke();
  }
  for (let i = 0; i < 160; i++) {
    const x = 30 + random(s.id, i * 3 + 100) * 260,
      y = 148 + random(s.id, i * 3 + 101) * 68;
    g.fillStyle = i % 3 ? "#b2a18375" : "#53583e90";
    g.fillRect(x, y, (i % 3) + 1, 1);
  }
  if (plan.fortified)
    wall(
      g,
      [
        [29, 184],
        [56, 144],
        [158, 124],
        [262, 145],
        [291, 184],
      ],
      s.id,
    );
  for (const b of plan.buildings) drawWorldPiece(g, b.sprite, b.x, b.y, b.size);
  // Well, stacks of firewood, fences and inhabitants have real-world proportions.
  g.strokeStyle = "#7b6b50";
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(150, 195, 7, 4, 0, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = "#414a3b";
  g.fillRect(145, 192, 10, 3);
  for (let i = 0; i < 7; i++) {
    g.fillStyle = i % 2 ? "#4f4735" : "#8d7a58";
    g.fillRect(52 + i * 4, 208 - (i % 2) * 3, 12, 3);
  }
  for (let i = 0; i < 8; i++) {
    const x = 86 + random(s.id, i + 800) * 138,
      y = 184 + random(s.id, i + 900) * 28;
    g.fillStyle = ["#4f5142", "#857050", "#6e6e5c"][i % 3];
    g.fillRect(x, y - 4, 2, 4);
    g.fillStyle = "#b4a07a";
    g.fillRect(x, y - 5, 1, 1);
  }
  if (plan.fortified) {
    wall(
      g,
      [
        [29, 184],
        [63, 209],
        [135, 222],
      ],
      s.id,
    );
    wall(
      g,
      [
        [187, 222],
        [260, 209],
        [291, 184],
      ],
      s.id,
    );
    drawWorldPiece(g, "world.gate", 161, 228, 90);
  }
  const flagX = 174,
    flagY = capital ? 96 : 119;
  g.fillStyle = "#70624a";
  g.fillRect(flagX, flagY, 2, 45);
  g.fillStyle = f.color;
  g.beginPath();
  g.moveTo(flagX + 2, flagY);
  g.lineTo(flagX + 18, flagY + 2);
  g.lineTo(flagX + 15, flagY + 23);
  g.lineTo(flagX + 2, flagY + 21);
  g.fill();
  g.strokeStyle = f.light;
  g.lineWidth = 1;
  const motif = artHash(s.faction) % 4;
  g.beginPath();
  g.moveTo(flagX + 6, flagY + 7);
  g.lineTo(flagX + 13, flagY + 10 + motif);
  g.lineTo(flagX + 7, flagY + 17);
  g.stroke();
  // Fraying and faded folds rather than a glossy rectangle.
  g.fillStyle = "#d2c4a042";
  g.fillRect(flagX + 4, flagY + 2, 2, 17);
  g.clearRect(flagX + 12, flagY + 21, 2, 3);
  bakes++;
  return c;
}
export function clearSettlementArt() {
  for (const c of cache.values()) c.width = c.height = 0;
  cache.clear();
}
export function settlementArtStats() {
  return {
    entries: cache.size,
    maxEntries: limit,
    bytes: cache.size * 320 * 256 * 4,
    bakes,
  };
}
export function drawSettlement(g, s, size, scale, capital) {
  const kind = capital ? "capital" : s.stage >= 2 ? "city" : "village",
    whole = `settlement.${s.faction}.${kind}`;
  // A complete external town sprite can still replace the default composition.
  if (assets.resolve(whole) || !assets.ready("world.cottage") || scale < 0.4) {
    if (scale < 0.4 && assets.ready("world.house") && !assets.resolve(whole)) {
      drawWorldPiece(
        g,
        capital || s.stage >= 2 ? "world.hall" : "world.house",
        s.x,
        s.y,
        Math.max(size, 10 / scale),
      );
    } else
      drawTown(
        g,
        kind,
        style(s.faction),
        s.x - size / 2,
        s.y - size * 0.77,
        size,
        size * 0.84,
      );
    drawDefense(g, s.faction, s.site, s.fortLevel, s.x, s.y, size * 1.12);
    return;
  }
  const key =
    `${s.id}:${s.stage}:${s.fortLevel}:${s.faction}:${capital}:` +
    (s.facilities || [])
      .map((b) => `${b.type}:${b.level}:${b.tileId}`)
      .join("|");
  let c = cache.get(key);
  if (c) cache.delete(key);
  else c = bake(s, capital);
  cache.set(key, c);
  while (cache.size > limit) {
    const [key, old] = cache.entries().next().value;
    cache.delete(key);
    old.width = old.height = 0;
  }
  g.drawImage(
    c,
    s.x - size / 2,
    s.y - (size * 228) / 320,
    size,
    (size * 256) / 320,
  );
}
