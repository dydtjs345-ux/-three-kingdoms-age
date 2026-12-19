import { texture, groundContact, bridge } from "./graphics/grounding-v2.js?v=0.6.0";
import { tileAt, tile } from "./hex.js?v=0.6.0";
import { paintHexOverlay, drawHexBorders } from "./graphics/hex-map.js?v=0.6.0";
import {
  palette,
  landscapeCache,
  paintMaterial,
  paintLandscapeGround,
  drawWorldPiece,
  riverContour,
} from "./graphics/world-art.js?v=0.6.0";
import {
  drawSettlement,
  settlementArtStats,
  clearSettlementArt,
} from "./graphics/settlement-art.js?v=0.6.0";
import { settlementDisplay } from "./graphics/settlement-lod.js?v=0.6.0";
import { style as faction } from "./graphics/catalog.js?v=0.6.0";
import { assets } from "./resources.js?v=0.6.0";
import { COAST } from "./map-data.js?v=0.6.0";
import { LAND_POLYGONS, landContains } from "./geography.js?v=0.6.0";
import {
  MAP_W as W,
  MAP_H as H,
  project,
  RIVERS,
} from "./geography.js?v=0.6.0";
import { drawNature } from "./atlas.js?v=0.6.0";
import {
  groundTiles,
  riverTiles,
  terrainObjects,
  depthSort,
  insideLand,
} from "./graphics/terrain-layout.js?v=0.6.0";
import { armySprite } from "./graphics/army-placeholders.js?v=0.6.0";
import { terrainCache } from "./graphics/terrain-cache.js?v=0.6.0";
import {
  drawGroundTile,
  drawRiverTile,
} from "./graphics/terrain-painter.js?v=0.6.0";
const resourceGlyph = {
  grain: "穀",
  iron: "鉄",
  horses: "馬",
  timber: "木",
  stone: "石",
  salt: "塩",
  gold: "金",
  copper: "銅",
  fish: "漁",
  leather: "皮",
  textile: "布",
  charcoal: "炭",
};
const colorTerrain = {
  plain: "#c5c58b",
  forest: "#5f8d60",
  mountain: "#9ba98c",
};
const land = COAST.map(project);
const tiles = groundTiles(W, H),
  rivers = riverTiles(RIVERS.map((r) => r.points.map(project))),
  decor = terrainObjects(tiles, land);
function poly(g, p, fill) {
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
}
function landPath(g) {
  g.beginPath();
  for(const p of LAND_POLYGONS) {
    p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();
  }
}
const rnd = (seed) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
function paintTerrain(g, bounds, landscape) {
  const r = rnd(4002),
    inBounds = (t) =>
      t.x >= bounds.x - 96 &&
      t.x <= bounds.x + bounds.width + 96 &&
      t.y >= bounds.y - 48 &&
      t.y <= bounds.y + bounds.height + 48;
  g.imageSmoothingEnabled = false;
  paintMaterial(g, bounds, "water");
  landPath(g);
  g.lineJoin = "round";
  g.strokeStyle = texture(g,"wet-rock") || palette.shore;
  g.lineWidth = 20;
  g.stroke();
  g.strokeStyle = texture(g,"sand") || palette.sand;
  g.lineWidth = 8;
  g.stroke();
  g.fillStyle = palette.earth;
  g.fill();
  g.save();
  landPath(g);
  g.clip();
  paintMaterial(g, bounds);
  assets.tile(
    g,
    "terrain.ground",
    bounds.x,
    bounds.y,
    bounds.width,
    bounds.height,
    { tileWidth: 96, tileHeight: 48 },
  );
  if (assets.ready("terrain.grass") && !assets.resolve("terrain.ridge.0")) {
    // Retain the original Terrain Pack and replacement contract as a subtle
    // material layer; the old bright diamond no longer defines the landscape.
    g.globalAlpha = 0.12;
    for (const t of tiles) {
      if (inBounds(t)) drawGroundTile(g, t.x, t.y);
    }
    g.globalAlpha = 1;
  } else {
    for (let i = 0; i < 14500; i++) {
      g.fillStyle = ["#7b8766", "#8c9576", "#87936f", "#7d8b6a"][i % 4];
      g.fillRect(r() * W, r() * H, 4 + r() * 6, 3);
    }
  }
  paintLandscapeGround(g, landscape, bounds);
  const connected = rivers.every((t) =>
    assets.ready(`terrain.river.${t.mask.toString(16).padStart(2, "0")}`),
  );
  if (connected && !assets.resolve("terrain.ridge.0")) {
    for (const t of rivers) {
      if (inBounds(t)) drawRiverTile(g, t.mask, t.x, t.y);
    }
  } else {
    for (const river of RIVERS) {
      const points = riverContour(
        river.points.map(project),
        RIVERS.indexOf(river) * 2.7,
      );
      const course = () => {
        g.beginPath();
        g.moveTo(...points[0]);
        for (let i = 1; i < points.length - 1; i++)
          g.quadraticCurveTo(
            ...points[i],
            (points[i][0] + points[i + 1][0]) / 2,
            (points[i][1] + points[i + 1][1]) / 2,
          );
        g.lineTo(...points[points.length - 1]);
      };
      g.lineCap = "round";
      g.lineJoin = "round";
      for (const [width, color] of [
        [15, "#4e594430"],
        [11, "#80796088"],
        [8.5, "#526d70"],
      ]) {
        course();
        g.strokeStyle = width === 8.5 ? texture(g,"river-water") || color : color;
        g.lineWidth = width;
        g.stroke();
      }
    }
  }
  if (landscape?.cells) {
    const byId = new Map(landscape.cells.map(t=>[t.id,t]));
    for (const t of landscape.cells) if (inBounds(t)) bridge(g,t,t.neighbors.map(id=>byId.get(id)).filter(Boolean));
  }
  g.restore();
  for (const [name, geo] of [
    ["서 해", [122.8, 36.8]],
    ["동 해", [131.8, 38]],
    ["발 해", [119.6, 39]],
    ["만 주", [126, 46.6]],
    ["요 동", [121.5, 41]],
  ]) {
    const [x, y] = project(geo);
    g.font = "600 32px serif";
    g.fillStyle = "#bdcab177";
    g.textAlign = "center";
    g.fillText(name, x, y);
  }
}
// Convex Voronoi influence areas; clipped by real land in render. These are gameplay provinces.
export function provinceCells(nodes) {
  return nodes.map((s) => {
    let p = [
      [0, 0],
      [W, 0],
      [W, H],
      [0, H],
    ];
    for (const t of nodes) {
      if (t.id === s.id) continue;
      const nx = t.x - s.x,
        ny = t.y - s.y,
        k = (t.x * t.x + t.y * t.y - s.x * s.x - s.y * s.y) / 2,
        out = [];
      for (let i = 0; i < p.length; i++) {
        const a = p[i],
          b = p[(i + 1) % p.length],
          da = a[0] * nx + a[1] * ny - k,
          db = b[0] * nx + b[1] * ny - k;
        if (da <= 0.001) out.push(a);
        if (da < 0 !== db < 0) {
          const f = da / (da - db);
          out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
        }
      }
      p = out;
      if (!p.length) break;
    }
    return { id: s.id, points: p };
  });
}
export function createMapRenderer(
  canvas,
  getScene,
  onSelect,
  onArmy = () => {},
  onTile = () => {},
) {
  const g = canvas.getContext("2d", { alpha: false });
  let overlay = document.createElement("canvas");
  const landscape = landscapeCache();
  const bg = terrainCache(W, H, (g, bounds) =>
    paintTerrain(g, bounds, landscape.get(getScene())),
  );
  let backgroundBuild = landscape.stats().builds;
  const overlayScale = 1024 / W;
  overlay.width = 1024;
  overlay.height = Math.ceil(H * overlayScale);
  let width = 1,
    height = 1,
    dpr = 1,
    zoom = 1,
    pan = { x: 0, y: 0 },
    selected = null,
    selectedTile = null,
    hexStats = null,
    mode = "political",
    activeArmy = null,
    dirty = true,
    overlayKey = "",
    cells = [],
    geometryKey = "",
    pointers = new Map(),
    gesture = null,
    armyHits = [];
  const metrics = () => {
    const fit = Math.min(width / W, height / H);
    return {
      scale: fit * zoom,
      ox: (width - W * fit * zoom) / 2 + pan.x,
      oy: (height - H * fit * zoom) / 2 + pan.y,
    };
  };
  function layer(w) {
    if (w.tiles) {
      const key = [
        mode,
        w.player,
        w.territoryRevision,
        w.armies.map((a) => a.tileId + ":" + a.strength).join("|"),
      ].join(":");
      if (key === overlayKey) return;
      overlayKey = key;
      overlay.width = overlay.height = 0;
      overlay = document.createElement("canvas");
      overlay.width = 1024;
      overlay.height = Math.ceil(H * overlayScale);
      const c = overlay.getContext("2d");
      c.scale(overlayScale, overlayScale);
      paintHexOverlay(c, w, mode);
      return;
    }

    const geom = w.settlements.map((s) => `${s.x},${s.y}`).join("|");
    if (geom !== geometryKey) {
      cells = provinceCells(w.settlements);
      geometryKey = geom;
      overlayKey = "";
    }
    const key =
      mode +
      w.player +
      w.settlements
        .map(
          (s) =>
            `${s.owner}:${s.managed}:${mode === "military" ? w.armies.filter((a) => a.location === s.id).reduce((n, a) => n + a.strength, 0) : ""}`,
        )
        .join("|");
    if (key === overlayKey) return;
    overlayKey = key;
    // WebKit can reuse a stale drawImage snapshot of a repainted offscreen
    // canvas. A fresh source identity also releases the previous backing store.
    overlay.width = overlay.height = 0;
    overlay = document.createElement("canvas");
    overlay.width = 1024;
    overlay.height = Math.ceil(H * overlayScale);
    const c = overlay.getContext("2d");
    c.setTransform(overlayScale, 0, 0, overlayScale, 0, 0);
    c.clearRect(0, 0, W, H);
    c.save();
    landPath(c);
    c.clip();
    cells.forEach(({ id, points }) => {
      const s = w.settlements.find((s) => s.id === id),
        f = faction(s.faction);
      let col = f.color,
        alpha = 0.27;
      if (mode === "terrain") {
        col = colorTerrain[s.terrain];
        alpha = 0.18;
      }
      if (mode === "holdings") {
        col =
          s.owner === w.player || s.managed
            ? "#e1ba51"
            : s.liege === w.player
              ? "#64b49b"
              : "#163b38";
        alpha = s.owner === w.player || s.managed ? 0.4 : 0.25;
      }
      if (mode === "resources") {
        col = s.natural.includes("iron")
          ? "#8a9eae"
          : s.natural.includes("horses")
            ? "#cfaf6e"
            : s.natural.includes("salt")
              ? "#b7d5c7"
              : "#648e60";
        alpha = 0.25;
      }
      if (mode === "military") {
        const n = w.armies
          .filter((a) => a.location === s.id)
          .reduce((n, a) => n + a.strength, 0);
        col = n > 400 ? "#a95339" : "#6d8d6a";
        alpha = 0.22;
      }
      c.globalAlpha = alpha;
      poly(c, points, col);
    });
    c.globalAlpha = 1;
    for (const cell of cells) {
      const s = w.settlements.find((s) => s.id === cell.id);
      for (let i = 0; i < cell.points.length; i++) {
        const a = cell.points[i],
          b = cell.points[(i + 1) % cell.points.length],
          m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
          ds = (m[0] - s.x) ** 2 + (m[1] - s.y) ** 2;
        const other = w.settlements.find(
          (t) =>
            t.id !== s.id &&
            Math.abs((m[0] - t.x) ** 2 + (m[1] - t.y) ** 2 - ds) < 0.1,
        );
        if (!other || s.id > other.id) continue;
        const national = s.faction !== other.faction;
        c.beginPath();
        c.moveTo(...a);
        c.lineTo(...b);
        c.strokeStyle = national ? "#293e38b0" : "#576b5144";
        c.lineWidth = national ? 3 : 1;
        c.stroke();
        if (national) {
          c.strokeStyle = "#e2d4a3c0";
          c.lineWidth = 1;
          c.stroke();
        }
      }
    }
    c.restore();
  }
  let lastTurn = null,
    lastPositions = new Map(),
    animations = new Map(),
    motionFrame = 0,
    lastMotionDraw = 0,
    frames = 0,
    markers = [],
    objectOrder = [];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function animatedPosition(a, now) {
    const motion = animations.get(a.id);
    if (!motion) return a.position;
    const t = Math.min(1, Math.max(0, (now - motion.start) / 440)),
      ease = t * t * (3 - 2 * t);
    if (t === 1) {
      animations.delete(a.id);
      return a.position;
    }
    return {
      x: motion.from.x + (a.position.x - motion.from.x) * ease,
      y: motion.from.y + (a.position.y - motion.from.y) * ease,
    };
  }
  function syncMotion(w) {
    const now = performance.now();
    if (
      lastTurn !== null &&
      w.turn === lastTurn + 1 &&
      !reduceMotion &&
      !document.hidden
    ) {
      for (const a of w.armies) {
        const old = lastPositions.get(a.id);
        if (
          old &&
          Math.hypot(old.x - a.position.x, old.y - a.position.y) > 0.01
        ) {
          const prior = animations.get(a.id);
          let from = old;
          if (prior) {
            const t = Math.min(1, (now - prior.start) / 440);
            from = {
              x: prior.from.x + (old.x - prior.from.x) * t,
              y: prior.from.y + (old.y - prior.from.y) * t,
            };
          }
          animations.set(a.id, { from, start: now });
        }
      }
    } else if (lastTurn !== w.turn) animations.clear();
    lastTurn = w.turn;
    lastPositions = new Map(w.armies.map((a) => [a.id, { ...a.position }]));
  }
  function animate() {
    if (motionFrame || document.hidden || (!animations.size && !getScene().armies.some(a=>a.sieging) )) return;
    motionFrame = requestAnimationFrame((now) => {
      motionFrame = 0;
      if (now - lastMotionDraw >= 1000 / 30) {
        lastMotionDraw = now;
        dirty = true;
        render(now);
      } else animate();
    });
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(motionFrame);
      motionFrame = 0;
      animations.clear();
    } else {
      dirty = true;
      render();
    }
  });
  const markerOffsets = new Map();
  const landLookup = new Map();
  const landAt = (x, y) => {
    const key = `${Math.round(x / 8)},${Math.round(y / 8)}`;
    if (!landLookup.has(key)) {
      if (landLookup.size > 8192) landLookup.clear();
      landLookup.set(key, landContains(x, y));
    }
    return landLookup.get(key);
  };
  function layoutArmies(w, m, now) {
    const occupied = [],
      out = [],
      size = Math.max(48, Math.min(76, m.scale * 83));
    const armies = w.armies
      .filter((a) => a.strength > 0)
      .sort(
        (a, b) =>
          (b.id === activeArmy) - (a.id === activeArmy) ||
          a.id.localeCompare(b.id),
      );
    for (const a of armies) {
      const lockedOffset = animations.has(a.id) && markerOffsets.get(a.id);
      const p = animatedPosition(a, now),
        origin = { x: p.x * m.scale + m.ox, y: p.y * m.scale + m.oy };
      if (
        origin.x < -110 ||
        origin.x > width + 110 ||
        origin.y < -110 ||
        origin.y > height + 110
      )
        continue;
      let best = null;
      for (let n = 0; n < (lockedOffset ? 1 : 30); n++) {
        const ring = Math.ceil(n / 8),
          angle = (n * Math.PI) / 4,
          dx = lockedOffset
            ? lockedOffset.x - 40
            : n
              ? Math.cos(angle) * ring * 28
              : 0,
          dy = lockedOffset
            ? lockedOffset.y - 14
            : n
              ? Math.sin(angle) * ring * 25
              : 0,
          x = origin.x + 40 + dx,
          y = origin.y + 14 + dy,
          rect = { x: x - 38, y: y - size * 0.9, w: 76, h: size * 0.9 + 25 };
        let score = (dx * dx + dy * dy) * 0.03;
        if (!landAt((x - m.ox) / m.scale, (y - m.oy) / m.scale)) score += 20000;
        for (const r of occupied)
          score +=
            Math.max(
              0,
              Math.min(rect.x + rect.w, r.x + r.w) - Math.max(rect.x, r.x),
            ) *
            Math.max(
              0,
              Math.min(rect.y + rect.h, r.y + r.h) - Math.max(rect.y, r.y),
            ) *
            3;
        const overflow =
          Math.max(0, 8 - rect.x) +
          Math.max(0, rect.x + rect.w - width + 8) +
          Math.max(0, 10 - rect.y) +
          Math.max(0, rect.y + rect.h - height + 28);
        // Keep the whole person and its tap center inside the map. Otherwise
        // mobile browsers can retarget a near-edge touch to a HUD button.
        if (overflow) score += 40000 + overflow * 200;
        for (const ui of [
          { x: 8, y: 4, w: 270, h: 44 },
          { x: width - 55, y: 46, w: 55, h: 174 },
        ])
          score +=
            Math.max(
              0,
              Math.min(rect.x + rect.w, ui.x + ui.w) - Math.max(rect.x, ui.x),
            ) *
            Math.max(
              0,
              Math.min(rect.y + rect.h, ui.y + ui.h) - Math.max(rect.y, ui.y),
            ) *
            20;
        if (!best || score < best.score) best = { x, y, rect, score };
      }
      markerOffsets.set(a.id, { x: best.x - origin.x, y: best.y - origin.y });
      occupied.push(best.rect);
      out.push({
        a,
        p,
        origin,
        x: (best.x - m.ox) / m.scale,
        y: (best.y - m.oy) / m.scale,
        sx: best.x,
        sy: best.y,
        size,
      });
    }
    return out;
  }
  function routeLine(w, a, path, preview = false) {
    let from = a.position;
    g.beginPath();
    g.moveTo(from.x, from.y);
    for (const id of path) {
      const t =
        w.settlements.find((s) => s.id === id) || (w.tiles && tile(w, id));
      if (t) g.lineTo(t.x, t.y);
    }
    const scale = metrics().scale;
    g.strokeStyle = preview
      ? "#fff5b4"
      : a.owner === w.player
        ? "#ffe59c"
        : faction(a.faction).light;
    g.lineWidth = (preview ? 3 : 2) / scale;
    g.setLineDash([6 / scale, 4 / scale]);
    g.stroke();
    g.setLineDash([]);
  }
  function render(now = performance.now()) {
    if (!dirty || width <= 0 || height <= 0) return;
    dirty = false;
    frames++;
    const w = getScene();
    const worldArt = landscape.get(w);
    if (backgroundBuild !== landscape.stats().builds) {
      backgroundBuild = landscape.stats().builds;
      bg.invalidate();
    }
    layer(w);
    const m = metrics(),
      scale = m.scale,
      active = w.armies.find((a) => a.id === activeArmy);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.imageSmoothingEnabled = false;
    g.fillStyle = palette.water;
    g.fillRect(0, 0, width, height);
    g.translate(m.ox, m.oy);
    g.scale(scale, scale);
    bg.draw(g, m, width, height);
    g.drawImage(overlay, 0, 0, W, H);
    if (w.tiles)
      hexStats = drawHexBorders(g, w, m, width, height, selectedTile, mode);
    for (const a of w.armies.filter((a) => a.order))
      routeLine(w, a, [a.order.to, ...a.order.route]);
    if (w.preview && active) routeLine(w, active, w.preview.path, true);
    markers = layoutArmies(w, m, now);
    armyHits = [];
    const visible = (x, y) =>
      x * scale + m.ox >= -110 &&
      x * scale + m.ox <= width + 110 &&
      y * scale + m.oy >= -110 &&
      y * scale + m.oy <= height + 110;
    if (scale > 0.5 && !w.tiles) {
      g.strokeStyle = "#9c998061";
      g.lineWidth = 1.3 / scale;
      g.setLineDash([3 / scale, 4 / scale]);
      const seen = new Set();
      for (const s of w.settlements)
        if (visible(s.x, s.y))
          for (const id of s.routes || []) {
            const key = [s.id, id].sort().join(":");
            if (seen.has(key)) continue;
            seen.add(key);
            const t =
              w.settlements.find((s) => s.id === id) ||
              (w.tiles && tile(w, id));
            if (!t) continue;
            g.beginPath();
            g.moveTo(s.x, s.y);
            g.lineTo(t.x, t.y);
            g.stroke();
          }
      g.setLineDash([]);
    }
    const objects = [
      ...(w.tiles ? worldArt.objects : decor)
        .filter(
          (d) =>
            visible(d.x, d.y) &&
            (scale >= (d.minScale ?? 0.3) || (!w.tiles && d.variant === 0)) &&
            !w.settlements.some((s) => Math.hypot(s.x - d.x, s.y - d.y) < 34),
        )
        .map((d) => ({ ...d, type: "decor" })),
      ...w.settlements
        .filter((s) => visible(s.x, s.y))
        .map((s) => ({ ...s, type: "settlement",
          display: settlementDisplay(s, scale, s.id === selected, mode) })),
      ...(scale>=0.85 ? (w.villages||[]).filter(v=>visible(v.x,v.y)).map(v=>({...v,type:"village"})) : []),
      ...markers.map((marker) => ({
        id: marker.a.id,
        x: marker.x,
        y: marker.y,
        type: "army",
        marker,
      })),
    ];
    objectOrder = depthSort(objects);
    for (const o of objectOrder) {
      if(o.type === "decor" && o.sprite) groundContact(g,o.x,o.y,o.size,o.kind);
      if(o.type === "settlement") groundContact(g,o.x,o.y,o.display.size,o.display.compact ? "village" : "settlement");
    }
    for (const o of objectOrder) {
      if(o.type === "village") {
        groundContact(g,o.x,o.y,18,"village");
        drawWorldPiece(g,"world.cottage",o.x-4,o.y,15);
        drawWorldPiece(g,"world.house",o.x+5,o.y+3,13);
        continue;
      }
      if (o.type === "decor") {
        if (o.sprite) {
          g.save();
          g.translate(o.x, o.y);
          g.scale(o.flip ? -1 : 1, 1);
          drawWorldPiece(g, o.sprite, 0, 0, o.size);
          g.restore();
          continue;
        }
        const height = 80;
        drawNature(
          g,
          o.kind,
          o.variant,
          o.x - 48,
          o.y + 24 - height * 0.85,
          96,
          height,
        );
        continue;
      }
      if (o.type === "army") {
        const { a, p, x, y, sx, sy, size, origin } = o.marker,
          sz = size / scale;
        if (Math.hypot(sx - origin.x, sy - origin.y) > 35) {
          g.strokeStyle = faction(a.faction).light;
          g.lineWidth = 1 / scale;
          g.beginPath();
          g.moveTo(p.x, p.y);
          g.lineTo(x, y);
          g.stroke();
        }
        if (a.id === activeArmy) {
          g.strokeStyle = "#d5bb8c";
          g.lineWidth = 2 / scale;
          g.beginPath();
          g.ellipse(x, y, sz * 0.43, sz * 0.15, 0, 0, Math.PI * 2);
          g.stroke();
        }
        g.fillStyle = "#292f2540";
        g.beginPath();
        g.ellipse(x, y, sz * 0.27, sz * 0.075, -0.12, 0, Math.PI * 2);
        g.fill();
        if (a.sieging) {
          const campSize=sz*.75;
          assets.draw(g,`army.camp.${a.faction}`,x-campSize*.75,y-campSize*.92,campSize,campSize);
        }
        g.save();
        if (animations.has(a.id) && a.position.x < animations.get(a.id).from.x) {g.translate(2*x,0);g.scale(-1,1);}
        assets.draw(g, `army.${a.faction}`, x - sz / 2, y - sz * 0.9, sz, sz, {
          fallback: () => armySprite(a.faction),
          state: a.sieging ? "siege" : animations.has(a.id) ? "advance" : "idle",
          time: now / 1000,
        });
        g.restore();
        armyHits.push({
          id: a.id,
          owner: a.owner,
          location: a.location,
          x: sx,
          y: sy - size * 0.45,
          w: size,
          h: size,
        });
        continue;
      }
      const s = o,
        chosen = s.id === selected,
        { capital, compact, size: iconSize } = s.display;
      if (
        active &&
        (w.reachable.has(s.id) || w.reachable.has(s.centerTileId))
      ) {
        g.fillStyle = s.faction === active.faction ? "#b0d1a96b" : "#da9a5866";
        g.beginPath();
        g.ellipse(s.x, s.y, 22 / scale, 12 / scale, 0, 0, Math.PI * 2);
        g.fill();
      }
      if (chosen || s.siege) {
        g.strokeStyle = chosen ? "#c5b380" : "#c78c6c";
        g.lineWidth = 2 / scale;
        g.beginPath();
        g.ellipse(
          s.x,
          s.y,
          iconSize * 0.55,
          iconSize * 0.24,
          0,
          0,
          Math.PI * 2,
        );
        g.stroke();
      }
      if (compact) {
        // A tiny roof cluster instead of another walled town at overview zoom.
        const count = scale < 0.3 ? 1 : 2;
        if (count === 1) drawWorldPiece(g, "world.cottage", s.x, s.y, iconSize);
        else {
          drawWorldPiece(g, "world.cottage", s.x - iconSize * 0.2, s.y - iconSize * 0.10, iconSize * 0.77);
          drawWorldPiece(g, "world.house", s.x + iconSize * 0.2, s.y + iconSize * 0.06, iconSize * 0.75);
        }
      } else drawSettlement(g, s, iconSize, scale, capital);
    }
    const labelRects = [];
    // Labels are a separate HUD pass so an object cannot paint over text.
    for (const s of objects.filter((o) => o.type === "settlement")
      .sort((a,b) => a.display.priority - b.display.priority)) {
      const { capital, label: showLabel, size: visualSize, compact, major } = s.display,
        chosen = s.id === selected;
      if (showLabel) {
        const fs = 11 / scale;
        g.font = `600 ${fs}px system-ui`;
        g.textAlign = "center";
        const label = `${capital ? "· " : ""}${s.name}`,
          tw = g.measureText(label).width + 8 / scale,
          y = s.y + Math.max(14 / scale, visualSize*(s.fortLevel && !compact ? .40 : .29));
        const rect = {
          x: (s.x - tw / 2) * scale + m.ox,
          y: y * scale + m.oy,
          w: tw * scale,
          h: 15,
        };
        if (
          !chosen &&
          labelRects.some(
            (r) =>
              rect.x < r.x + r.w &&
              rect.x + rect.w > r.x &&
              rect.y < r.y + r.h &&
              rect.y + rect.h > r.y,
          )
        )
          continue;
        labelRects.push(rect);
        g.fillStyle = chosen ? "#30352deb" : major ? "#cbc5b0df" : "#343b2ab5";
        g.fillRect(s.x - tw / 2, y, tw, 15 / scale);
        g.fillStyle = chosen || !major ? "#e4d6af" : "#30352d";
        g.fillText(label, s.x, y + 11 / scale);
      }
      if ((mode === "resources" || mode === "terrain") && (major || chosen || scale >= 0.75)) {
        g.font = `600 ${10 / scale}px system-ui`;
        g.fillStyle = "#fcf1c2";
        g.textAlign = "center";
        g.fillText(
          mode === "resources"
            ? s.natural.map((r) => resourceGlyph[r]).join(" · ")
            : { plain: "평야", forest: "삼림", mountain: "산악" }[s.terrain],
          s.x,
          s.y + 40 / scale,
        );
      }
    }
    for (const { a, x, y } of markers) {
      g.font = `600 ${11 / scale}px system-ui`;
      g.textAlign = "center";
      g.lineWidth = 3 / scale;
      g.strokeStyle = "#1b2b26";
      g.strokeText(`${a.strength}`, x, y + 12 / scale);
      g.fillStyle = a.id === activeArmy ? "#ddd1a4" : "#c6cbb8";
      g.fillText(`${a.strength}`, x, y + 12 / scale);
    }
    if (scale < 0.3) {
      g.font = `600 ${14 / scale}px serif`;
      g.textAlign = "center";
      for (const fid of [
        "goguryeo",
        "baekje",
        "silla",
        "gaya",
        "yan",
        "tribes",
        "wa",
      ]) {
        const group = w.settlements.filter((s) => s.faction === fid);
        if (!group.length) continue;
        const x = group.reduce((n, s) => n + s.x, 0) / group.length,
          y = group.reduce((n, s) => n + s.y, 0) / group.length;
        g.fillStyle = "#d5d4bd";
        g.strokeStyle = "#24342b";
        g.lineWidth = 2 / scale;
        const name = {
          goguryeo: "고구려",
          baekje: "백제",
          silla: "신라",
          gaya: "가야",
          yan: "후연",
          tribes: "북방 부족",
        }[fid];
        g.strokeText(name, x, y);
        g.fillText(name, x, y);
      }
    }
    animate();
  }
  const terrainStamp = () =>
    Object.entries(assets.manifest.assets)
      .filter(([, e]) => e.group === "terrain")
      .map(([id, e]) => `${id}:${assets.url(e)}:${assets.ready(id)}`)
      .join("|");
  let assetFrame = 0,
    lastTerrainStamp = terrainStamp();
  assets.onChange(() => {
    clearSettlementArt();
    if (assetFrame) return;
    assetFrame = requestAnimationFrame(() => {
      assetFrame = 0;
      const stamp = terrainStamp();
      const settled = Object.entries(assets.manifest.assets)
        .filter(([, e]) => e.group === "terrain")
        .every(
          ([id, e]) => assets.ready(id) || assets.failures.has(assets.url(e)),
        );
      if (stamp !== lastTerrainStamp && settled) {
        lastTerrainStamp = stamp;
        bg.invalidate();
      }
      dirty = true;
      render();
    });
  });
  function resize() {
    const r = canvas.getBoundingClientRect();
    width = r.width;
    height = r.height;
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    dirty = true;
    render();
  }
  new ResizeObserver(resize).observe(canvas);
  function zoomAt(factor, x = width / 2, y = height / 2) {
    const m = metrics(),
      old = zoom;
    zoom = Math.max(0.7, Math.min(30, zoom * factor));
    const r = zoom / old;
    pan.x = (x - width / 2) * (1 - r) + pan.x * r;
    pan.y = (y - height / 2) * (1 - r) + pan.y * r;
    dirty = true;
    render();
  }
  const point = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  canvas.addEventListener("pointerdown", (e) => {
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {}
    const p = point(e);
    pointers.set(e.pointerId, p);
    if (pointers.size === 1)
      gesture = { start: p, last: p, moved: false, multi: false };
    else {
      gesture.multi = true;
      gesture.moved = true;
      const [a, b] = [...pointers.values()];
      gesture.dist = Math.hypot(a.x - b.x, a.y - b.y);
      gesture.center = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!pointers.has(e.pointerId) || !gesture) return;
    const p = point(e);
    pointers.set(e.pointerId, p);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()],
        center = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        dist = Math.hypot(a.x - b.x, a.y - b.y);
      pan.x += center.x - gesture.center.x;
      pan.y += center.y - gesture.center.y;
      if (gesture.dist > 0) zoomAt(dist / gesture.dist, center.x, center.y);
      gesture.center = center;
      gesture.dist = dist;
    } else if (!gesture.multi) {
      if (Math.hypot(p.x - gesture.start.x, p.y - gesture.start.y) > 5)
        gesture.moved = true;
      if (gesture.moved) {
        pan.x += p.x - gesture.last.x;
        pan.y += p.y - gesture.last.y;
      }
      gesture.last = p;
    }
    dirty = true;
    render();
  });
  canvas.addEventListener("pointerup", (e) => {
    const p = point(e);
    if (gesture && !gesture.moved && !gesture.multi) {
      const scene = getScene(),
        metric = metrics(),
        near = scene.settlements.find(
          (s) =>
            Math.hypot(
              s.x * metric.scale + metric.ox - p.x,
              s.y * metric.scale + metric.oy - p.y,
            ) < (scene.choosingDestination ? 14 : 7),
        );
      const hit = [...armyHits]
        .reverse()
        .find(
          (a) => Math.abs(a.x - p.x) < a.w / 2 && Math.abs(a.y - p.y) < a.h / 2,
        );
      const village = metric.scale>=0.85 && !scene.choosingDestination && (scene.villages||[]).find(v=>Math.hypot(v.x*metric.scale+metric.ox-p.x,v.y*metric.scale+metric.oy-p.y)<9);
      if (village) onSelect(village.estateId);
      else if (scene.tiles) {
        if (hit && !scene.choosingDestination && hit.owner === scene.player)
          onArmy(hit.id);
        else {
          const chosen = tileAt(
            scene,
            (p.x - metric.ox) / metric.scale,
            (p.y - metric.oy) / metric.scale,
          );
          if (chosen) {
            selectedTile = chosen.id;
            onTile(chosen.id);
          }
        }
      } else if (
        hit &&
        !scene.choosingDestination &&
        hit.owner === scene.player
      ) {
        // A larger representative can overlap a town's center. A tap on the
        // friendly soldier must select the army in legacy scenes as in hex scenes.
        onArmy(hit.id);
      } else if (near) {
        onSelect(near.id);
      } else if (hit) {
        if (scene.choosingDestination || hit.owner !== scene.player)
          onSelect(hit.location);
        else onArmy(hit.id);
      } else {
        const m = metrics();
        const s = [...getScene().settlements].sort(
          (a, b) =>
            Math.hypot(a.x * m.scale + m.ox - p.x, a.y * m.scale + m.oy - p.y) -
            Math.hypot(b.x * m.scale + m.ox - p.x, b.y * m.scale + m.oy - p.y),
        )[0];
        if (
          s &&
          Math.hypot(s.x * m.scale + m.ox - p.x, s.y * m.scale + m.oy - p.y) <
            26
        )
          onSelect(s.id);
      }
    }
    pointers.delete(e.pointerId);
    if (!pointers.size) gesture = null;
  });
  canvas.addEventListener("pointercancel", (e) => {
    pointers.delete(e.pointerId);
    if (!pointers.size) gesture = null;
  });
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const p = point(e);
      zoomAt(e.deltaY < 0 ? 1.12 : 0.9, p.x, p.y);
    },
    { passive: false },
  );
  return {
    setTile(id) {
      selectedTile = id;
      dirty = true;
      render();
    },
    tileScreenPoint(id) {
      const t = tile(getScene(), id);
      if (!t) return null;
      const m = metrics();
      return { x: t.x * m.scale + m.ox, y: t.y * m.scale + m.oy };
    },
    tileAtScreen(x, y) {
      const m = metrics();
      return (
        tileAt(getScene(), (x - m.ox) / m.scale, (y - m.oy) / m.scale)?.id ||
        null
      );
    },
    clearMotion() {
      cancelAnimationFrame(motionFrame);
      motionFrame = 0;
      animations.clear();
      lastPositions.clear();
      markerOffsets.clear();
      lastTurn = null;
    },
    update(id = selected) {
      syncMotion(getScene());
      selected = id;
      dirty = true;
      render();
    },
    zoom: zoomAt,
    setMode(m) {
      if (
        !["political", "holdings", "resources", "terrain", "military"].includes(
          m,
        )
      )
        return;
      mode = m;
      dirty = true;
      render();
    },
    setArmy(id) {
      activeArmy = id;
      dirty = true;
      render();
    },
    get mode() {
      return mode;
    },
    get zoomLevel() {
      return zoom;
    },
    reset() {
      zoom = 1;
      pan = { x: 0, y: 0 };
      dirty = true;
      render();
    },
    focus(id) {
      const s =
        getScene().settlements.find((s) => s.id === id) ||
        (getScene().tiles && tile(getScene(), id));
      if (!s) return;
      zoom = width < 1000 ? 12 : 7.5;
      const fit = Math.min(width / W, height / H);
      pan = { x: -(s.x - W / 2) * fit * zoom, y: -(s.y - H / 2) * fit * zoom };
      dirty = true;
      render();
    },
    armyScreenPoint(id) {
      const hit = armyHits.find((a) => a.id === id);
      return hit ? { x: hit.x, y: hit.y } : null;
    },
    get debug() {
      return {
        hex: hexStats,
        selectedTile,
        frames,
        activeArmy,
        animations: animations.size,
        markers: markers.map((m) => ({
          id: m.a.id,
          name: m.a.name,
          strength: m.a.strength,
          size: m.size,
        })),
        objectOrder: objectOrder.map((o) => ({
          id: o.id,
          type: o.type,
          x: o.x,
          y: o.y,
          ...(o.display ? { compact: o.display.compact, label: o.display.label, size: o.display.size } : {}),
        })),
        riverCells: rivers.length,
        tileCount: tiles.length,
        tileSize: [96, 48],
        mapSize: [W, H],
        terrainCache: bg.stats(),
        art: {
          landscape: landscape.stats(),
          settlements: settlementArtStats(),
        },
        visibleObjects: objectOrder.length,
      };
    },
    screenPoint(id) {
      const s = getScene().settlements.find((s) => s.id === id),
        m = metrics();
      return { x: s.x * m.scale + m.ox, y: s.y * m.scale + m.oy };
    },
  };
}
