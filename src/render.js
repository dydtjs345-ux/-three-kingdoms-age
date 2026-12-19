function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
import { style as faction } from "./graphics/catalog.js?v=0.5.1";
import { assets } from "./resources.js?v=0.5.1";
import { palette, paintMaterial } from "./graphics/world-art.js?v=0.5.1";
import {
  soldierSprite,
  soldierSpriteCount,
} from "./graphics/unit-placeholders.js?v=0.5.1";
export { soldierSprite } from "./graphics/unit-placeholders.js?v=0.5.1";
import { drawTree as tree } from "./atlas.js?v=0.5.1";
export { createMapRenderer } from "./strategy-map.js?v=0.5.1";
function createLegacyBattleRenderer(canvas) {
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
    const drawKey = `${b.id}:${b.time}:${selected}:${width}:${height}:${assets.revision}`;
    if (drawKey === lastDrawKey) return;
    lastDrawKey = drawKey;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const terrainAssets = [
      "terrain.ground",
      "terrain.tree.0",
      "terrain.tree.1",
      "terrain.tree.2",
    ]
      .map((id) => {
        const e = assets.resolve(id);
        return e ? assets.url(e) + assets.ready(id) : "";
      })
      .join("|");
    const nextBgKey = `${b.terrain}:${width}:${height}:${dpr}:${terrainAssets}`;
    if (bgKey !== nextBgKey) {
      bg.width = canvas.width;
      bg.height = canvas.height;
      const g = bg.getContext("2d");
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = b.terrain === "forest" ? palette.forest : palette.earth;
      g.fillRect(0, 0, width, height);
      paintMaterial(
        g,
        { x: 0, y: 0, width, height },
        b.terrain === "forest" ? "forest" : "earth",
      );
      g.imageSmoothingEnabled = false;
      assets.tile(g, "terrain.ground", 0, 0, width, height);
      for (const p of decor) {
        g.fillStyle = p.n > 0.5 ? "#737b60" : "#919477";
        g.fillRect(
          Math.floor((p.x * width) / 4) * 4,
          p.y * height,
          20 + p.n * 20,
          3,
        );
        if (p.x < 0.08 || p.x > 0.92)
          tree(g, p.x * width, p.y * height, 10 + p.n * 10, p.n);
      }
      g.fillStyle = "#93896e";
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
        c.imageSmoothingEnabled = false;
        assets.draw(
          c,
          `unit.${u.merc?.pool === "wa" ? "wa" : b.sides[u.side].faction}.${u.type}`,
          -size / 2,
          -size * 0.8,
          size,
          size,
          { state: u.state, time: b.time, fallback: sprite },
        );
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
          if (
            !assets.draw(c, "effect.projectile", tx - 8, ty - 4, 16, 8, {
              time: b.time,
              state: "fire",
            })
          ) {
            c.strokeStyle = "#f8eed3";
            c.beginPath();
            c.moveTo(tx, ty);
            c.lineTo(tx + (u.side ? -5 : 5), ty - 1);
            c.stroke();
          }
        }
      }
      if (["charge", "rout"].includes(u.state))
        assets.draw(c, `effect.${u.state}`, x - 23, y - 15, 46, 30, {
          time: b.time,
          state: u.state,
        });
      if (
        u.id === selected &&
        !assets.draw(c, "effect.selection", x - 23, y - 15, 46, 30, {
          time: b.time,
        })
      ) {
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
      return soldierSpriteCount();
    },
  };
}

import { createTacticalRenderer } from "./graphics/tactical-renderer.js?v=0.5.1";
export function createBattleRenderer(canvas) {
  const legacy = createLegacyBattleRenderer(canvas),
    tactical = createTacticalRenderer(canvas);
  return {
    draw(b) {
      if (b.tactical) tactical.draw(b);
      else legacy.draw(b);
    },
    inspect(b, x, y) {
      return b.tactical ? tactical.inspect(b, x, y) : legacy.inspect(b, x, y);
    },
    zoom(amount) {
      tactical.zoom(amount);
    },
    fit() {
      tactical.fit();
    },
    focus() {
      tactical.focus();
    },
    release() {
      tactical.release();
    },
    dispose() {
      tactical.dispose();
    },
    get ready() {
      return tactical.ready;
    },
    get spriteCount() {
      return legacy.spriteCount;
    },
  };
}
