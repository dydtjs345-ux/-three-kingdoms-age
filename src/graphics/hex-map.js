import {
  HEX_SIZE,
  HEX_HEIGHT,
  hexId,
  hexCorners,
  tileIndex,
} from "../hex.js?v=0.6.0";
import { style } from "./catalog.js?v=0.6.0";
const colors = {
  plain: "#8a9270",
  farmland: "#9a9366",
  forest: "#52644e",
  mountain: "#808979",
  river: "#6a8986",
  coast: "#9b9e7d",
  water: "#46696d",
};
export const hexPath = (g, t) => {
  const p = hexCorners(t);
  g.beginPath();
  p.forEach((v, i) => (i ? g.lineTo(v.x, v.y) : g.moveTo(v.x, v.y)));
  g.closePath();
};
export function paintHexOverlay(g, w, mode) {
  for (const t of w.tiles) {
    let color = colors[t.terrain],
      alpha = t.land ? 0.16 : 0.08;
    if (mode === "political" || mode === "holdings") {
      color = t.nationId ? style(t.nationId).color : "#69735f";
      alpha = t.nationId ? 0.09 : 0.04;
      if (mode === "holdings") {
        alpha =
          0.18 +
          (String(t.estateId)
            .split("")
            .reduce((n, c) => n + c.charCodeAt(0), 0) %
            4) *
            0.035;
        if (t.managed) {
          color = "#bab184";
          alpha = 0.38;
        }
      }
    }
    if (mode === "terrain") {
      alpha = 0.28;
    }
    if (mode === "resources") {
      color = t.natural.includes("iron")
        ? "#8f9e9c"
        : t.natural.includes("horses")
          ? "#b49e6e"
          : t.natural.includes("timber")
            ? "#58755a"
            : t.natural.includes("stone")
              ? "#92978e"
              : colors[t.terrain];
      alpha = 0.38;
    }
    if (mode === "military") {
      color = w.armies.some((a) => a.tileId === t.id)
        ? "#9a604b"
        : colors[t.terrain];
      alpha = 0.24;
    }
    hexPath(g, t);
    g.globalAlpha = alpha;
    g.fillStyle = color;
    g.fill();
  }
  g.globalAlpha = 1;
}
const edges = [
  [1, 0],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [0, -1],
  [1, -1],
];
export function visibleHexes(w, m, width, height) {
  const out = [],
    index = tileIndex(w),
    left = -m.ox / m.scale - HEX_SIZE * 2,
    right = (width - m.ox) / m.scale + HEX_SIZE * 2,
    top = -m.oy / m.scale - HEX_HEIGHT,
    bottom = (height - m.oy) / m.scale + HEX_HEIGHT;
  for (
    let q = Math.floor((left - HEX_SIZE) / (1.5 * HEX_SIZE));
    q <= Math.ceil((right - HEX_SIZE) / (1.5 * HEX_SIZE));
    q++
  )
    for (
      let r = Math.floor(top / HEX_HEIGHT - q / 2) - 1;
      r <= Math.ceil(bottom / HEX_HEIGHT - q / 2) + 1;
      r++
    ) {
      const t = index.get(hexId(q, r));
      if (t) out.push(t);
    }
  return out;
}
export function drawHexBorders(g, w, m, width, height, selected, mode = "terrain") {
  const visible = visibleHexes(w, m, width, height),
    index = tileIndex(w),
    counts = { national: 0, province: 0, estate: 0, tile: 0 };
  for (const kind of ["tile", "estate", "province", "national"]) {
    if (kind === "tile" && (m.scale < 0.55 || !["terrain","holdings","resources"].includes(mode))) continue;
    if (kind === "estate" && (m.scale < 0.24 || mode === "political" || mode === "military")) continue;
    if (kind === "province" && (m.scale<0.22 || mode === "political" || mode === "military")) continue;
    g.beginPath();
    for (const t of visible) {
      const p = hexCorners(t);
      for (let i = 0; i < 6; i++) {
        const [dq, dr] = edges[i],
          n = index.get(hexId(t.q + dq, t.r + dr));
        if (n && t.id > n.id) continue;
        const category =
          (t.nationId || n?.nationId) && t.nationId !== n?.nationId
            ? "national"
            : t.land && n?.land && t.provinceId !== n.provinceId
              ? "province"
              : t.land && n?.land && t.estateId !== n.estateId
                ? "estate"
                : "tile";
        if (category !== kind) continue;
        g.moveTo(p[i].x, p[i].y);
        g.lineTo(p[(i + 1) % 6].x, p[(i + 1) % 6].y);
        counts[kind]++;
      }
    }
    g.strokeStyle = {
      tile: "#31433e40",
      estate: "#aca99765",
      province: "#c5b88a90",
      national: "#182e28",
    }[kind];
    g.lineWidth =
      { tile: 0.55, estate: 1.05, province: 1.5, national: 3.1 }[kind] /
      m.scale;
    g.stroke();
    if (kind === "national") {
      g.strokeStyle = "#c7c4a4b8";
      g.lineWidth = 0.85 / m.scale;
      g.stroke();
    }
  }
  const chosen = index.get(selected);
  if (chosen) {
    hexPath(g, chosen);
    g.fillStyle = "#ded0a21c";
    g.fill();
    g.strokeStyle = "#e2d29a";
    g.lineWidth = 2 / m.scale;
    g.stroke();
  }
  return { visible: visible.length, total: w.tiles.length, borders: counts };
}
const decorations = new WeakMap();
export function hexDecorations(w) {
  if (!decorations.has(w.tiles))
    decorations.set(
      w.tiles,
      w.tiles
        .filter((t) => ["forest", "mountain", "farmland"].includes(t.terrain))
        .map((t) => ({
          x: t.x,
          y: t.y,
          id: "land:" + t.id,
          kind:
            t.terrain === "forest"
              ? "tree"
              : t.terrain === "farmland"
                ? "farm"
                : "mountain",
          variant: Math.abs(t.q + t.r) % 3,
        })),
    );
  return decorations.get(w.tiles);
}
