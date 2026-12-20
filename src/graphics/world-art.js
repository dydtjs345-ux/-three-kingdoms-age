import { texture, terrainBlend, bridge } from "./grounding-v2.js?v=0.7.0";
import { assets } from "../resources.js?v=0.7.0";
import { slots } from "./catalog.js?v=0.7.0";
import { worldFallback } from "./world-fallback.js?v=0.7.0";
// Every random-looking mark belongs to presentation. Never consume the campaign RNG.
export const artHash = (value) => {
  let n = 2166136261;
  for (const c of String(value)) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return (n ^ (n >>> 16)) >>> 0;
};
const noise = (key, n) => artHash(`${key}:${n}`) / 4294967296;
export const palette = Object.freeze({
  water: "#46585a",
  shore: "#899081",
  sand: "#aaa58a",
  earth: "#7b8166",
  forest: "#535f49",
  mountain: "#838578",
  farmland: "#8e8567",
  river: "#738784",
  road: "#91816a",
  roadEdge: "#615f4c",
  ink: "#292f29",
  parchment: "#cac4ad",
});
// Small bank meanders stay inside the existing logical river corridor. Endpoints
// and geography are unchanged; movement/water access continue using real tiles.
export function riverContour(points, seed = 0) {
  const out = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1],
      [ex, ey] = points[i],
      dx = ex - x,
      dy = ey - y,
      length = Math.hypot(dx, dy),
      steps = Math.max(1, Math.ceil(length / 38));
    if (length < 0.001) continue;
    for (let j = 1; j <= steps; j++) {
      const t = j / steps,
        bend =
          (Math.sin(j * 1.25 + seed) * 3 + Math.sin(j * 0.33 + seed) * 5) *
          Math.sin(Math.PI * t);
      out.push([
        x + dx * t - (dy / length) * bend,
        y + dy * t + (dx / length) * bend,
      ]);
    }
  }
  out[out.length - 1] = points[points.length - 1];
  return out;
}
export function visualSignature(w) {
  return (
    (w.tiles || []).map((t) => `${t.id}:${t.terrain}:${+!!t.road}`).join("|") +
    ";" +
    w.settlements
      .map(
        (s) =>
          `${s.id}:${s.x}:${s.y}:${s.stage}:${s.fortLevel}:${s.faction}:` +
          (s.facilities || [])
            .map((b) => `${b.type}:${b.level}:${b.tileId}`)
            .join(","),
      )
      .join("|")
  );
}
export function buildLandscape(w) {
  const cells = w.tiles || [],
    index = new Map(cells.map((t) => [t.id, t])),
    objects = [],
    connections = [],
    roads = [],
    seen = new Set();
  const nearTown = (x, y, d = 32) =>
    w.settlements.some((s) => Math.hypot(s.x - x, s.y - y) < d);
  for (const t of cells) {
    if (!t.land) continue;
    const neighbors = t.neighbors.map((id) => index.get(id)).filter(Boolean);
    for (const n of neighbors) {
      if (t.id > n.id || !n.land) continue;
      if (t.terrain === n.terrain && ["forest", "mountain"].includes(t.terrain))
        connections.push({ from: t, to: n, kind: t.terrain });
      if (t.road && n.road)
        roads.push({ from: t, to: n, weight: artHash(t.id + n.id) });
    }
    if (t.terrain === "forest") {
      const density = neighbors.filter((n) => n.terrain === "forest").length,
        count = density > 3 ? 9 : 6;
      for (let i = 0; i < count; i++) {
        const x = t.x + (noise(t.id, i * 4) - 0.5) * 74,
          y = t.y + (noise(t.id, i * 4 + 1) - 0.5) * 60;
        if (nearTown(x, y, 34) || (t.road && Math.hypot(x - t.x, y - t.y) < 18))
          continue;
        objects.push({
          id: `tree:${t.id}:${i}`,
          x,
          y,
          sprite: `terrain.tree.${artHash(t.id + i) % 6}`,
          size: 37 + noise(t.id, i * 4 + 2) * 27,
          minScale: i === 0 ? 0.28 : 0.62,
          kind: "tree",
        });
      }
    } else if (t.terrain === "mountain") {
      for (let i = 0; i < 2; i++) {
        const x = t.x + (i ? 24 : -13),
          y = t.y + (noise(t.id, i) - 0.5) * 25;
        if (!nearTown(x, y, 30))
          objects.push({
            id: `ridge:${t.id}:${i}`,
            x,
            y,
            sprite: `terrain.ridge.${artHash(t.id + i) % 3}`,
            size: i ? 78 : 110,
            minScale: i ? 0.55 : 0.18,
            kind: "ridge",
          });
      }
    } else if (t.terrain === "farmland" && !nearTown(t.x, t.y, 26)) {
      objects.push({
        id: `field:${t.id}`,
        x: t.x + (noise(t.id, 0) - 0.5) * 20,
        y: t.y + 16,
        sprite: `terrain.field.${t.natural.includes("fish") || neighbors.some((n) => n.terrain === "river") ? "wet" : "dry"}.${artHash(t.id) % 4}`,
        size: 65 + noise(t.id, 2) * 15,
        minScale: 0.42,
        kind: "field",
        flip: artHash(t.id) % 2 === 0,
      });
    } else if (t.terrain === "plain" && neighbors.some(n=>n.terrain==="forest") && artHash(t.id)%3===0 && !nearTown(t.x,t.y,44) && !t.road) {
      for (let i=0;i<2;i++) objects.push({
        id:`fringe:${t.id}:${i}`, x:t.x+(noise(t.id,i+15)-.5)*50,
        y:t.y+(noise(t.id,i+16)-.5)*38,
        sprite:`terrain.tree.${artHash(t.id+i)%6}`,size:27+noise(t.id,i+17)*13,
        minScale:.65,kind:"tree"
      });
    } else if (
      t.terrain === "plain" &&
      artHash(t.id) % 4 === 0 &&
      !nearTown(t.x, t.y, 40)
    ) {
      objects.push({
        id: `scrub:${t.id}`,
        x: t.x + 17,
        y: t.y + 13,
        sprite: [
          "terrain.scrub",
          "terrain.boulders",
          "terrain.saplings",
          "terrain.boundary",
        ][artHash(t.id + "scrub") % 4],
        size: 23 + noise(t.id, 9) * 15,
        minScale: 0.85,
        kind: "scrub",
        flip: artHash(t.id) % 2 === 0,
      });
    }
  }
  // A sparse spanning forest follows real road tiles. It avoids a triangular
  // mesh of every adjacent road cell, without changing travel costs or orders.
  const parent = new Map(),
    root = (id) => {
      let p = id;
      while (parent.has(p)) p = parent.get(p);
      return p;
    };
  const tracks = roads
    .sort((a, b) => a.weight - b.weight)
    .filter(({ from, to }) => {
      const a = root(from.id),
        b = root(to.id);
      if (a === b) return false;
      parent.set(a, b);
      return true;
    });
  const facilities = {
    mine: "world.mine",
    quarry: "world.quarry",
    lumber: "world.logging",
    port: "world.wharf",
    stable: "terrain.pasture",
    pasture: "terrain.pasture",
    smelter: "world.smithy",
    smithy: "world.smithy",
    irrigation: "terrain.field.wet",
    farm: "terrain.field.dry",
  };
  for (const s of w.settlements)
    for (const b of s.facilities || []) {
      const t = index.get(b.tileId),
        sprite = facilities[b.type];
      if (!t || !sprite || seen.has(`${s.id}:${b.type}:${t.id}`)) continue;
      seen.add(`${s.id}:${b.type}:${t.id}`);
      // At the town center the building is part of the settlement composition.
      if (t.id === s.centerTileId) continue;
      objects.push({
        id: `facility:${s.id}:${b.type}:${t.id}`,
        x: t.x + 14,
        y: t.y + 16,
        sprite,
        size: 66,
        minScale: 0.65,
        kind: "facility",
      });
    }
  return { cells, objects, connections, tracks };
}
export function landscapeCache() {
  let previous,
    signature,
    result,
    builds = 0;
  return {
    get(w) {
      if (w === previous) return result;
      previous = w;
      const next = visualSignature(w);
      if (next !== signature) {
        signature = next;
        result = buildLandscape(w);
        builds++;
      }
      return result;
    },
    stats: () => ({
      builds,
      objects: result?.objects.length || 0,
      tracks: result?.tracks.length || 0,
    }),
  };
}
export function drawWorldPiece(g, id, x, y, size, fallback) {
  const anchor = slots[id]?.anchor || [0.5, 0.9];
  return assets.draw(
    g,
    id,
    x - size * anchor[0],
    y - size * anchor[1],
    size,
    size,
    { fallback: fallback || (() => worldFallback(id)) },
  );
}
const patterns = new Map();
function material(g, kind) {
  if (!patterns.has(kind)) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const p = c.getContext("2d");
    if (kind !== "grit") {
      p.fillStyle = palette[kind];
      p.fillRect(0, 0, 128, 128);
    }
    const colors =
      kind === "water"
        ? ["#56686a", "#405356", "#667473"]
        : ["#72795f", "#96967a", "#656e55", "#86876e", "#a09b7d"];
    for (let i = 0; i < 850; i++) {
      const x = Math.floor(noise(kind, i * 3) * 128),
        y = Math.floor(noise(kind, i * 3 + 1) * 128);
      p.globalAlpha = 0.15 + noise(kind, i * 3 + 2) * 0.28;
      p.fillStyle = colors[i % colors.length];
      p.fillRect(x, y, kind === "water" ? 5 : 1 + (i % 3), 1);
      if (kind !== "water" && i % 7 === 0) p.fillRect(x + 1, y - 2, 1, 2);
    }
    patterns.set(kind, c);
  }
  return g.createPattern(patterns.get(kind), "repeat");
}
export function paintMaterial(g, bounds, kind = "earth") {
  g.fillStyle = texture(g, kind === "earth" ? "fertile-grassland" : kind === "water" ? "sea-water" : kind) || material(g, kind);
  g.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
}
export function paintLandscapeGround(g, landscape, bounds) {
  if (!landscape) return;
  const inBounds = (p) =>
    p.x > bounds.x - 100 &&
    p.y > bounds.y - 100 &&
    p.x < bounds.x + bounds.width + 100 &&
    p.y < bounds.y + bounds.height + 100;
  g.save();
  g.lineCap = "round";
  g.lineJoin = "round";
  for (const { from, to, kind } of landscape.connections) {
    if (!inBounds(from) && !inBounds(to)) continue;
    g.beginPath();
    g.moveTo(from.x, from.y);
    g.lineTo(to.x, to.y);
    g.strokeStyle = kind === "forest" ? "#59624950" : "#787b6b70";
    g.lineWidth = kind === "forest" ? 52 : 37;
    g.stroke();
  }
  for (const t of landscape.cells) {
    if (!t.land || !inBounds(t)) continue;
    const color = {
      forest: "#596249",
      mountain: "#787b6b",
      farmland: "#898164",
      plain: "#83896b",
      river: "#747d66",
      coast: "#92927a",
    }[t.terrain];
    if (!color) continue;
    if (terrainBlend(g,t)) continue;
    g.fillStyle = color;
    g.globalAlpha = 0.3;
    g.beginPath();
    g.ellipse(
      t.x,
      t.y,
      43 + noise(t.id, 91) * 7,
      32,
      noise(t.id, 92) * 0.5,
      0,
      Math.PI * 2,
    );
    g.fill();
    g.globalAlpha = 1;
    // Leaf litter, scree, low scrub and broken earth; no per-frame filters.
    for (let i = 0; i < 36; i++) {
      g.fillStyle = i % 2 ? "#b0a78b50" : "#3e4c3a40";
      g.fillRect(
        t.x + (noise(t.id, i * 2 + 100) - 0.5) * 75,
        t.y + (noise(t.id, i * 2 + 101) - 0.5) * 54,
        (i % 3) + 1,
        1,
      );
      if (t.terrain === "plain" && i % 2 === 0) {
        const x = t.x + (noise(t.id, i + 500) - 0.5) * 85,
          y = t.y + (noise(t.id, i + 600) - 0.5) * 64;
        g.fillStyle = "#5763448c";
        g.fillRect(x, y - 2, 1, 3);
        g.fillRect(x + 2, y - 1, 1, 2);
        g.fillStyle = "#a6a17a65";
        g.fillRect(x, y - 2, 1, 1);
      }
    }
  }
  g.fillStyle = material(g, "grit");
  g.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
  for (const { from, to } of landscape.tracks) {
    if (!inBounds(from) && !inBounds(to)) continue;
    const dx = to.x - from.x,
      dy = to.y - from.y,
      length = Math.hypot(dx, dy),
      nx = -dy / length,
      ny = dx / length,
      bend = (noise(from.id + to.id, 0) - 0.5) * 12;
    const path = (offset) => {
      g.beginPath();
      g.moveTo(from.x + nx * offset, from.y + ny * offset);
      g.quadraticCurveTo(
        (from.x + to.x) / 2 + nx * (bend + offset),
        (from.y + to.y) / 2 + ny * (bend + offset),
        to.x + nx * offset,
        to.y + ny * offset,
      );
    };
    path(0);
    g.strokeStyle = "#504a3550";
    g.lineWidth = 8;
    g.stroke();
    path(0);
    g.strokeStyle = texture(g,"dirt") || "#9a8b70";
    g.lineWidth = 5;
    g.stroke();
    for (const offset of [-1.5, 1.5]) {
      path(offset);
      g.strokeStyle = "#635e4c35";
      g.lineWidth = 0.8;
      g.stroke();
    }
  }
  g.restore();
}
