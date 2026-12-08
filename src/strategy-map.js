import { style as faction } from "./graphics/catalog.js?v=0.2-assets-1";
import { assets } from "./resources.js?v=0.2-assets-1";
import { COAST } from "./map-data.js?v=0.2";
import {
  MAP_W as W,
  MAP_H as H,
  project,
  RIVERS,
  CAPITALS,
} from "./geography.js?v=0.2";
import { drawNature, drawTown } from "./atlas.js?v=0.2-assets-1";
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
  poly(g, land);
}
const rnd = (seed) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
function terrain() {
  const a = document.createElement("canvas");
  a.width = W;
  a.height = H;
  const g = a.getContext("2d"),
    r = rnd(4002);
  g.fillStyle = "#438b91";
  g.fillRect(0, 0, W, H);
  g.imageSmoothingEnabled = false;
  assets.tile(g, "terrain.water", 0, 0, W, H);
  for (let i = 0; i < 1300; i++) {
    const x = r() * W,
      y = r() * H;
    g.fillStyle = i % 2 ? "#5e9f9e" : "#357e88";
    g.fillRect(Math.floor(x / 3) * 3, Math.floor(y / 3) * 3, 3 + r() * 17, 1);
  }
  g.save();
  g.translate(0, 7);
  landPath(g);
  g.fillStyle = "#265d6d";
  g.fill();
  g.restore();
  landPath(g);
  g.lineJoin = "round";
  g.strokeStyle = "#75b2a1";
  g.lineWidth = 14;
  g.stroke();
  g.strokeStyle = "#c8c694";
  g.lineWidth = 5;
  g.stroke();
  g.fillStyle = "#b9c693";
  g.fill();
  g.save();
  landPath(g);
  g.clip();
  // Low-resolution texture layer, then cached quarter-view terrain atlas.
  assets.tile(g, "terrain.ground", 0, 0, W, H);
  for (let i = 0; i < 14500; i++) {
    const x = r() * W,
      y = r() * H;
    g.fillStyle = ["#aebf89", "#c8cf9e", "#b6c48c", "#a5b886"][i % 4];
    g.fillRect(Math.floor(x / 3) * 3, Math.floor(y / 3) * 3, 2 + r() * 5, 2);
  }
  for (let i = 0; i < 1400; i++) {
    const lon = 116 + r() * 18,
      lat = 33 + r() * 14,
      p = project([lon, lat]);
    if (
      (lon > 127 && lat > 37) ||
      (lat > 42.5 && lon > 121) ||
      (lon > 120 && lon < 123 && lat < 41)
    )
      drawNature(g, "tree", i % 3, p[0] - 12, p[1] - 25, 24, 23);
  }
  const ridges = [
    [
      [128.1, 42],
      [128.4, 41],
      [128.1, 40.2],
      [128.2, 39.2],
      [128.65, 38.2],
      [128.8, 37.4],
      [128.6, 36.6],
      [128.2, 36],
      [127.7, 35.6],
    ],
    [
      [127.7, 42.4],
      [127.4, 43],
      [127.2, 43.8],
      [126.8, 44.5],
    ],
    [
      [122.2, 41],
      [121.8, 40.6],
      [121.5, 40.1],
    ],
  ];
  for (const ridge of ridges)
    for (let k = 0; k < ridge.length - 1; k++) {
      const a = project(ridge[k]),
        b = project(ridge[k + 1]);
      for (let t = 0; t < 1; t += 0.5) {
        const x = a[0] + (b[0] - a[0]) * t + (r() - 0.5) * 16,
          y = a[1] + (b[1] - a[1]) * t;
        drawNature(g, "mountain", 0, x - 24, y - 40 + (r() - 0.5) * 8, 48, 40);
      }
    }
  for (const river of RIVERS) {
    const pts = river.points.map(project);
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.strokeStyle = "#7dafa0";
    g.lineWidth = 6;
    g.stroke();
    g.strokeStyle = "#80b5b0";
    g.lineWidth = 3;
    g.stroke();
  }
  g.restore();
  // Jeju and small offshore islands, geographical embellishments, not graph nodes.
  for (const [lon, lat, s] of [
    [126.55, 33.36, 20],
    [126.2, 34.4, 6],
    [126.1, 34.6, 5],
    [128.6, 34.8, 4],
  ]) {
    const [x, y] = project([lon, lat]);
    g.fillStyle = "#9cba86";
    g.beginPath();
    g.ellipse(x, y, s, s * 0.4, -0.2, 0, Math.PI * 2);
    g.fill();
  }
  for (const [name, geo] of [
    ["서 해", [122.8, 36.8]],
    ["동 해", [131.8, 38]],
    ["발 해", [119.6, 39]],
    ["만 주", [126, 46.6]],
    ["요 동", [121.5, 41]],
  ]) {
    const [x, y] = project(geo);
    g.font = "600 18px serif";
    g.fillStyle =
      name === "만 주" || name === "요 동" ? "#556e504d" : "#d1e4ce88";
    g.textAlign = "center";
    g.fillText(name, x, y);
  }
  return a;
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
) {
  const g = canvas.getContext("2d", { alpha: false }),
    overlay = document.createElement("canvas");
  let bg = terrain();
  overlay.width = W;
  overlay.height = H;
  let width = 1,
    height = 1,
    dpr = 1,
    zoom = 1,
    pan = { x: 0, y: 0 },
    selected = null,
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
            `${s.owner}:${mode === "military" ? w.armies.filter((a) => a.location === s.id).reduce((n, a) => n + a.strength, 0) : ""}`,
        )
        .join("|");
    if (key === overlayKey) return;
    overlayKey = key;
    const c = overlay.getContext("2d");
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
          s.owner === w.player
            ? "#e1ba51"
            : s.liege === w.player
              ? "#64b49b"
              : "#163b38";
        alpha = s.owner === w.player ? 0.4 : 0.25;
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
  function render() {
    if (!dirty || width <= 0 || height <= 0) return;
    dirty = false;
    const w = getScene();
    layer(w);
    const m = metrics(),
      scale = m.scale;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.imageSmoothingEnabled = false;
    g.fillStyle = "#438b91";
    g.fillRect(0, 0, width, height);
    g.translate(m.ox, m.oy);
    g.scale(scale, scale);
    g.drawImage(bg, 0, 0);
    g.drawImage(overlay, 0, 0);
    const active = w.armies.find((a) => a.id === activeArmy);
    armyHits = [];
    for (const s of w.settlements) {
      if (
        s.x * scale + m.ox < -100 ||
        s.x * scale + m.ox > width + 100 ||
        s.y * scale + m.oy < -100 ||
        s.y * scale + m.oy > height + 100
      )
        continue;
      const f = faction(s.faction),
        chosen = s.id === selected,
        capital = CAPITALS.includes(s.id),
        detail = scale > 0.65,
        iconSize = Math.max(capital ? 55 : 38, (capital ? 30 : 20) / scale);
      if (detail) {
        g.save();
        poly(g, land);
        g.clip();
        drawNature(g, "farm", 0, s.x - 43, s.y + 8, 45, 31);
        g.restore();
      }
      if (active && w.reachable.has(s.id)) {
        g.fillStyle = s.faction === active.faction ? "#b0d1a96b" : "#da9a5866";
        g.beginPath();
        g.ellipse(s.x, s.y, 22 / scale, 12 / scale, 0, 0, Math.PI * 2);
        g.fill();
      }
      if (chosen) {
        g.strokeStyle = "#f9e6a1";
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
      drawTown(
        g,
        s.mapKind || "village",
        f,
        s.x - iconSize / 2,
        s.y - iconSize * 0.77,
        iconSize,
        iconSize * 0.84,
      );
      if (capital || chosen || scale > 0.9) {
        const fs = Math.max(12, 10 / scale),
          label = s.name;
        g.font = `600 ${fs}px system-ui`;
        g.textAlign = "center";
        const tw = g.measureText(label).width + 14 / scale;
        g.fillStyle = chosen ? "#213a32ed" : "#edf0d6ed";
        g.fillRect(s.x - tw / 2, s.y + iconSize * 0.13, tw, fs + 7 / scale);
        g.fillStyle = chosen ? "#ffe6a1" : "#253c34";
        g.fillText(
          `${capital ? "♛ " : ""}${label}`,
          s.x,
          s.y + iconSize * 0.13 + fs + 1 / scale,
        );
      }
      if (mode === "resources") {
        g.font = `600 ${11 / scale}px system-ui`;
        g.fillStyle = "#fcf1c2";
        g.textAlign = "center";
        g.fillText(
          s.natural.map((r) => resourceGlyph[r]).join(" · "),
          s.x,
          s.y + iconSize * 0.13 + 27 / scale,
        );
      }
      if (mode === "terrain") {
        g.font = `${10 / scale}px system-ui`;
        g.fillStyle = "#f3efd0";
        g.textAlign = "center";
        g.fillText(
          { plain: "평야", forest: "삼림", mountain: "산악" }[s.terrain],
          s.x,
          s.y + 30 / scale,
        );
      }
      if (s.siege) {
        g.strokeStyle = "#f6a17b";
        g.lineWidth = 2 / scale;
        g.setLineDash([4 / scale, 3 / scale]);
        g.beginPath();
        g.ellipse(s.x, s.y, iconSize * 0.6, iconSize * 0.3, 0, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
      }
      const armies = w.armies.filter(
        (a) => a.location === s.id && a.strength > 0,
      );
      if (mode === "military" || chosen)
        armies.forEach((a, i) => {
          const x = s.x + iconSize * 0.5 + ((i % 2) * 20) / scale,
            y = s.y - iconSize * 0.35 + (Math.floor(i / 2) * 22) / scale;
          g.fillStyle =
            a.id === activeArmy ? "#efd48c" : faction(a.faction).color;
          g.beginPath();
          g.arc(x, y, 10 / scale, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = "#e5dab2";
          g.lineWidth = 1 / scale;
          g.stroke();
          g.fillStyle = a.id === activeArmy ? "#263b31" : "#fff3cc";
          g.font = `bold ${10 / scale}px system-ui`;
          g.textAlign = "center";
          if (
            !assets.draw(
              g,
              "ui.map.army",
              x - 8 / scale,
              y - 8 / scale,
              16 / scale,
              16 / scale,
            )
          )
            g.fillText("⚑", x, y + 3 / scale);
          if (a.owner === w.player)
            armyHits.push({
              id: a.id,
              x: x * scale + m.ox,
              y: y * scale + m.oy,
            });
          if (mode === "military") {
            g.font = `${9 / scale}px system-ui`;
            g.fillText(a.strength, x, y + 18 / scale);
          }
        });
    }
    for (const a of w.armies.filter((a) => a.order)) {
      let from = w.settlements.find((s) => s.id === a.location);
      g.beginPath();
      g.moveTo(from.x, from.y);
      for (const n of [a.order.to, ...(a.order.route || [])]) {
        const t = w.settlements.find((s) => s.id === n);
        g.lineTo(t.x, t.y);
      }
      g.strokeStyle =
        a.owner === w.player ? "#ffe59c" : faction(a.faction).light;
      g.lineWidth = 2 / scale;
      g.setLineDash([5 / scale, 4 / scale]);
      g.stroke();
      g.setLineDash([]);
    }
  }
  const terrainStamp = () =>
    Object.entries(assets.manifest.assets)
      .filter(([, e]) => e.group === "terrain")
      .map(([id, e]) => `${id}:${assets.url(e)}:${assets.ready(id)}`)
      .join("|");
  let assetFrame = 0,
    lastTerrainStamp = terrainStamp();
  assets.onChange(() => {
    if (assetFrame) return;
    assetFrame = requestAnimationFrame(() => {
      assetFrame = 0;
      const stamp = terrainStamp();
      if (stamp !== lastTerrainStamp) {
        lastTerrainStamp = stamp;
        bg = terrain();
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
    zoom = Math.max(0.7, Math.min(5, zoom * factor));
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
    canvas.setPointerCapture(e.pointerId);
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
      const hit = armyHits.find((a) => Math.hypot(a.x - p.x, a.y - p.y) < 15);
      if (hit) {
        onArmy(hit.id);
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
    update(id = selected) {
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
      const s = getScene().settlements.find((s) => s.id === id);
      if (!s) return;
      zoom = width < 1000 ? 2.5 : 1.6;
      const fit = Math.min(width / W, height / H);
      pan = { x: -(s.x - W / 2) * fit * zoom, y: -(s.y - H / 2) * fit * zoom };
      dirty = true;
      render();
    },
    screenPoint(id) {
      const s = getScene().settlements.find((s) => s.id === id),
        m = metrics();
      return { x: s.x * m.scale + m.ox, y: s.y * m.scale + m.oy };
    },
  };
}
