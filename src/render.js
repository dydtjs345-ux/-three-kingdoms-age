function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
import { faction, UNITS } from "./data.js?v=0.2";
import { drawTree as tree } from "./atlas.js?v=0.2";
export { createMapRenderer } from "./strategy-map.js?v=0.2";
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
  const d = UNITS[type],
    f = faction(factionId) || { color: "#858a80", light: "#e6d9bb" },
    canvas = document.createElement("canvas");
  canvas.width = 40;
  canvas.height = 40;
  const c = canvas.getContext("2d");
  const horse = !!d.horses,
    heavy = d.defense > 28;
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
export function createBattleRenderer(canvas) {
  const c = canvas.getContext("2d", { alpha: false });
  let width = 1,
    height = 1,
    dpr = 1;
  const bg = document.createElement("canvas");
  let bgKey = "",
    lastDrawKey = "";
  const r = seeded(51),
    decor = Array.from({ length: 160 }, () => ({ x: r(), y: r(), n: r() }));
  new ResizeObserver(() => {
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    lastDrawKey = "";
    bgKey = "";
  }).observe(canvas);
  let selected = null;
  function draw(b) {
    if (width <= 0 || height <= 0 || canvas.width === 0 || canvas.height === 0)
      return;
    const drawKey = `${b.id}:${b.time}:${selected}:${width}:${height}`;
    if (drawKey === lastDrawKey) return;
    lastDrawKey = drawKey;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const nextBgKey = `${b.terrain}:${width}:${height}:${dpr}`;
    if (bgKey !== nextBgKey) {
      bg.width = canvas.width;
      bg.height = canvas.height;
      const g = bg.getContext("2d");
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = b.terrain === "forest" ? "#b2c58f" : "#bdcb92";
      g.fillRect(0, 0, width, height);
      for (const p of decor) {
        g.fillStyle = p.n > 0.5 ? "#b0c184" : "#cad49c";
        g.fillRect(
          Math.floor((p.x * width) / 4) * 4,
          p.y * height,
          20 + p.n * 20,
          3,
        );
        if (p.x < 0.08 || p.x > 0.92)
          tree(g, p.x * width, p.y * height, 10 + p.n * 10, p.n);
      }
      g.fillStyle = "#c9c998";
      g.beginPath();
      g.moveTo(0, height * 0.4);
      g.lineTo(width, height * 0.62);
      g.lineTo(width, height * 0.7);
      g.lineTo(0, height * 0.49);
      g.fill();
      bgKey = nextBgKey;
    }
    c.drawImage(bg, 0, 0, width, height);
    let cosmeticBudget = 480;
    for (const u of [...b.units].sort((a, z) => a.y - z.y)) {
      if (u.strength <= 0 || u.x < -8 || u.x > 168) continue;
      const x = (u.x / 160) * width,
        y = (u.y / 100) * height;
      const sprite = soldierSprite(
          u.type,
          u.merc?.pool === "wa" ? "wa" : b.sides[u.side].faction,
        ),
        n = Math.min(cosmeticBudget, 6, Math.ceil(u.strength / 17));
      cosmeticBudget -= n;
      const size = Math.min(31, width / 27);
      c.globalAlpha = u.state === "rout" ? 0.55 : 1;
      for (let i = 0; i < n; i++) {
        const px = x + ((i % 3) - 1) * size * 0.48,
          py =
            y +
            Math.floor(i / 3) * size * 0.36 +
            Math.sin(b.time * 4 + i) * 0.5;
        c.save();
        c.translate(px, py);
        if (u.side === 1) c.scale(-1, 1);
        c.drawImage(sprite, -size / 2, -size * 0.8, size, size);
        c.restore();
      }
      c.globalAlpha = 1;
      c.fillStyle = "#58694f";
      c.fillRect(x - 12, y + size * 0.7, 24, 3);
      c.fillStyle =
        u.morale < 30 ? "#ad6545" : faction(b.sides[u.side].faction).color;
      c.fillRect(x - 12, y + size * 0.7, (24 * u.strength) / u.start, 3);
      if (u.state === "fire") {
        const t = b.units.find((e) => e.id === u.target);
        if (t) {
          const progress = (b.time % 1.2) / 1.2,
            tx = x + ((t.x / 160) * width - x) * progress,
            ty = y + ((t.y / 100) * height - y) * progress;
          c.strokeStyle = "#f8eed3";
          c.beginPath();
          c.moveTo(tx, ty);
          c.lineTo(tx + (u.side ? -5 : 5), ty - 1);
          c.stroke();
        }
      }
      if (u.id === selected) {
        c.strokeStyle = "#fff8dc";
        c.lineWidth = 2;
        c.beginPath();
        c.ellipse(x, y, 23, 15, 0, 0, Math.PI * 2);
        c.stroke();
      }
    }
  }
  return {
    draw,
    inspect(b, x, y) {
      const u = [...b.units]
        .filter((u) => u.strength > 0)
        .sort(
          (a, z) =>
            Math.hypot((a.x / 160) * width - x, (a.y / 100) * height - y) -
            Math.hypot((z.x / 160) * width - x, (z.y / 100) * height - y),
        )[0];
      if (u) {
        selected = u.id;
        return u;
      }
    },
    get spriteCount() {
      return spriteCache.size;
    },
  };
}
