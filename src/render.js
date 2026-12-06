import { FACTIONS, faction, UNITS } from "./data.js";
import { ownerFaction, strength } from "./world.js";
const W = 1000,
  H = 900;
function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function polygon(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}
const LAND = [
  [30, -30],
  [1050, -30],
  [1050, 250],
  [910, 275],
  [850, 350],
  [828, 450],
  [850, 525],
  [820, 580],
  [830, 660],
  [790, 740],
  [710, 805],
  [665, 825],
  [620, 820],
  [565, 805],
  [525, 780],
  [465, 805],
  [430, 765],
  [430, 705],
  [465, 655],
  [455, 620],
  [490, 575],
  [477, 540],
  [500, 495],
  [465, 465],
  [480, 428],
  [440, 400],
  [430, 365],
  [370, 362],
  [350, 340],
  [285, 355],
  [250, 330],
  [195, 360],
  [160, 335],
  [135, 355],
  [95, 330],
  [60, 345],
  [30, 320],
];
function landPath(c) {
  c.beginPath();
  LAND.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
}
function tree(c, x, y, size, r) {
  const s = size;
  c.fillStyle = "#74855a30";
  c.fillRect(x - s / 2, y + 2, s + 3, 3);
  c.fillStyle = "#796f4c";
  c.fillRect(x - 1, y - s * 0.2, 2, s * 0.6);
  const green = r > 0.5 ? "#5c8c62" : "#6e995f";
  polygon(
    c,
    [
      [x, y - s],
      [x - s * 0.55, y],
      [x + s * 0.55, y],
    ],
    green,
  );
  polygon(
    c,
    [
      [x, y - s * 0.65],
      [x - s * 0.65, y + s * 0.2],
      [x + s * 0.65, y + s * 0.2],
    ],
    green,
  );
  c.fillStyle = "#8caa70";
  c.fillRect(x - 1, y - s * 0.65, 2, 3);
}
function mountain(c, x, y, s) {
  polygon(
    c,
    [
      [x - s, y + s * 0.3],
      [x - s * 0.65, y - s * 0.3],
      [x - s * 0.4, y - s * 0.35],
      [x - s * 0.2, y - s * 0.8],
      [x, y - s],
      [x + s * 0.3, y - s * 0.75],
      [x + s * 0.4, y - s * 0.25],
      [x + s, y + s * 0.3],
    ],
    "#a5af8a",
  );
  polygon(
    c,
    [
      [x, y - s],
      [x + s * 0.3, y - s * 0.75],
      [x + s * 0.4, y - s * 0.25],
      [x + s, y + s * 0.3],
      [x, y],
    ],
    "#8f9e7f",
  );
  polygon(
    c,
    [
      [x - s * 0.5, y - s * 0.3],
      [x - s * 0.2, y - s * 0.8],
      [x, y - s],
      [x + 0.1 * s, y - s * 0.35],
      [x - s * 0.1, y - s * 0.43],
      [x - s * 0.28, y - s * 0.2],
    ],
    "#d5d6b3",
  );
  c.fillStyle = "#788d7233";
  c.fillRect(x - s, y + s * 0.3, s * 2, 3);
}
function house(c, x, y, size = 1, roof = "#686e5b") {
  c.fillStyle = "#a1a77b60";
  c.fillRect(x - 8 * size, y + 7 * size, 21 * size, 4 * size);
  c.fillStyle = "#eee0b6";
  c.fillRect(x - 7 * size, y - 2 * size, 15 * size, 11 * size);
  c.fillStyle = "#b9ac86";
  c.fillRect(x + 5 * size, y - 2 * size, 4 * size, 11 * size);
  polygon(
    c,
    [
      [x - 11 * size, y],
      [x - 8 * size, y - 3 * size],
      [x - 6 * size, y - 8 * size],
      [x + 5 * size, y - 8 * size],
      [x + 8 * size, y - 3 * size],
      [x + 12 * size, y],
    ],
    roof,
  );
  c.fillStyle = "#948b6d";
  c.fillRect(x - 2 * size, y + 3 * size, 4 * size, 6 * size);
  c.fillStyle = "#8c9a7b";
  c.fillRect(x - 5 * size, y + 2 * size, 2 * size, 3 * size);
}
function terrain() {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d");
  const r = seeded(1204);
  c.fillStyle = "#a6c8c0";
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 650; i++) {
    let x = r() * W,
      y = r() * H;
    c.fillStyle = i % 2 ? "#b4d2c8" : "#96bab5";
    c.fillRect(Math.floor(x / 4) * 4, Math.floor(y / 4) * 4, 6 + r() * 15, 1);
  }
  c.save();
  c.translate(0, 8);
  landPath(c);
  c.fillStyle = "#749f9666";
  c.fill();
  c.restore();
  landPath(c);
  c.fillStyle = "#c1ce98";
  c.fill();
  c.strokeStyle = "#e2dbac";
  c.lineWidth = 7;
  c.stroke();
  c.save();
  landPath(c);
  c.clip();
  for (let y = 0; y < H; y += 10)
    for (let x = 0; x < W; x += 10) {
      const n = r();
      c.fillStyle =
        n > 0.8
          ? "#d1d8a5"
          : n > 0.5
            ? "#b9c68e"
            : n > 0.2
              ? "#c5d19b"
              : "#bac892";
      c.globalAlpha = 0.6;
      c.fillRect(x, y, 10, 10);
    }
  c.globalAlpha = 1;
  // River systems, stylized rather than surveyed geography.
  for (const pts of [
    [
      [800, 0],
      [735, 90],
      [705, 130],
      [630, 180],
      [600, 235],
      [565, 280],
      [505, 320],
      [430, 360],
    ],
    [
      [800, 0],
      [820, 90],
      [800, 180],
      [780, 260],
      [800, 340],
    ],
    [
      [690, 370],
      [640, 430],
      [590, 465],
      [540, 490],
      [480, 500],
    ],
    [
      [750, 500],
      [715, 570],
      [700, 640],
      [680, 715],
      [660, 765],
    ],
  ]) {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.strokeStyle = "#a0bcb0";
    c.lineWidth = 7;
    c.stroke();
    c.strokeStyle = "#afc9b9";
    c.lineWidth = 3;
    c.stroke();
  }
  for (let i = 0; i < 1100; i++) {
    const x = r() * W,
      y = r() * H;
    if (
      r() < 0.6 &&
      ((x > 700 && y > 300) || y < 260 || (x > 480 && x < 650 && y > 500))
    )
      tree(c, x, y, 6 + r() * 6, r());
  }
  for (let i = 0; i < 74; i++) {
    const y = 65 + i * 8.6,
      x = 770 + Math.sin(y / 87) * 32 - (y > 330 ? (y - 330) * 0.11 : 0);
    mountain(c, x + r() * 35, y, 12 + r() * 18);
  }
  for (let i = 0; i < 24; i++)
    mountain(c, 470 + r() * 250, 70 + r() * 230, 12 + r() * 23);
  c.restore();
  // Offshore islands.
  for (const [x, y, s] of [
    [450, 700, 7],
    [425, 750, 9],
    [470, 825, 8],
    [520, 840, 6],
    [590, 865, 22],
    [820, 610, 4],
  ]) {
    polygon(
      c,
      [
        [x - s, y],
        [x, y - s * 0.45],
        [x + s, y],
        [x + s * 0.6, y + s * 0.4],
        [x - s * 0.8, y + s * 0.35],
      ],
      "#bccb96",
    );
  }
  c.font = "italic 20px serif";
  c.textAlign = "center";
  c.fillStyle = "#6b9790";
  c.fillText("서 해", 260, 580);
  c.fillText("동 해", 914, 560);
  c.font = "11px serif";
  c.fillStyle = "#70968b";
  c.fillText("황해 교역로", 275, 606);
  c.fillText("왜 · 해상 교역", 780, 860);
  return canvas;
}
export function createMapRenderer(canvas, getWorld, onSelect) {
  const c = canvas.getContext("2d", { alpha: false }),
    bg = terrain();
  let width = 1,
    height = 1,
    dpr = 1,
    zoom = 1,
    pan = { x: 0, y: 0 },
    selected = null,
    dirty = true,
    pointers = new Map(),
    gesture = null;
  function metrics() {
    const fit = Math.min(width / W, height / H) * 1.02;
    return {
      scale: fit * zoom,
      ox: (width - W * fit * zoom) / 2 + pan.x,
      oy: (height - H * fit * zoom) / 2 + pan.y,
    };
  }
  function render() {
    if (!dirty) return;
    dirty = false;
    const w = getWorld();
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = "#a6c8c0";
    c.fillRect(0, 0, width, height);
    const { scale, ox, oy } = metrics();
    c.translate(ox, oy);
    c.scale(scale, scale);
    c.drawImage(bg, 0, 0);
    // Soft influence lines make the network readable without polygon churn.
    for (const s of w.settlements)
      for (const id of s.neighbors) {
        const t = w.settlements.find((s) => s.id === id);
        if (t.id < s.id) continue;
        c.beginPath();
        c.moveTo(s.x, s.y);
        c.lineTo(t.x, t.y);
        c.strokeStyle =
          ownerFaction(w, s.owner) === ownerFaction(w, t.owner)
            ? "#7d98734d"
            : "#7d98732d";
        c.lineWidth = 1.5;
        c.setLineDash([3, 5]);
        c.stroke();
      }
    c.setLineDash([]);
    for (const s of w.settlements) {
      const f = faction(ownerFaction(w, s.owner)),
        isSelected = s.id === selected;
      const visible =
        s.x * scale + ox > -100 &&
        s.x * scale + ox < width + 100 &&
        s.y * scale + oy > -100 &&
        s.y * scale + oy < height + 100;
      if (!visible) continue;
      c.fillStyle = "#d5cc8d";
      c.fillRect(s.x - 31, s.y + 8, 18, 12);
      c.fillStyle = "#aab77e";
      for (let i = 0; i < 4; i++) c.fillRect(s.x - 30, s.y + 9 + i * 3, 16, 1);
      if (isSelected) {
        c.strokeStyle = "#fff9dc";
        c.lineWidth = 4;
        c.beginPath();
        c.ellipse(s.x, s.y, 36, 22, 0, 0, Math.PI * 2);
        c.stroke();
        c.strokeStyle = f.color;
        c.lineWidth = 1.8;
        c.stroke();
      }
      if (s.fort.level) {
        c.fillStyle = "#9a9d80";
        c.fillRect(s.x - 17, s.y - 4, 34, 17);
        c.fillStyle = "#c7c7a6";
        c.fillRect(s.x - 19, s.y + 6, 38, 7);
        for (let n = 0; n < 6; n++) c.fillRect(s.x - 19 + n * 7, s.y + 3, 4, 5);
        c.fillStyle = "#6c7864";
        c.fillRect(s.x - 3, s.y + 7, 6, 6);
      }
      house(
        c,
        s.x - 3,
        s.y - 4,
        s.fort.level > 1 ? 1.1 : 0.8,
        s.fort.level > 1 ? "#596e60" : "#7f8064",
      );
      if (s.fort.level > 1) house(c, s.x + 12, s.y + 2, 0.55);
      c.fillStyle = "#76684e";
      c.fillRect(s.x + 20, s.y - 28, 2, 31);
      polygon(
        c,
        [
          [s.x + 22, s.y - 28],
          [s.x + 37, s.y - 25],
          [s.x + 33, s.y - 17],
          [s.x + 22, s.y - 19],
        ],
        f.color,
      );
      c.fillStyle = f.light;
      c.fillRect(s.x + 25, s.y - 24, 4, 3);
      const labelSize = Math.max(12, 9 / scale);
      c.font = `600 ${labelSize}px system-ui`;
      c.textAlign = "center";
      const tw = c.measureText(s.name).width + 18;
      c.fillStyle = isSelected ? f.color : "#faf8e9ee";
      c.fillRect(s.x - tw / 2, s.y + 18, tw, labelSize + 9);
      c.strokeStyle = isSelected ? f.color : "#a2ac8c";
      c.lineWidth = 0.6;
      c.strokeRect(s.x - tw / 2, s.y + 18, tw, labelSize + 9);
      c.fillStyle = isSelected ? "#fff5dc" : "#354d3c";
      c.fillText(s.name, s.x, s.y + 24 + labelSize);
      const armies = w.armies.filter(
        (a) => a.location === s.id && strength(a) > 0,
      );
      const friendly = armies
          .filter((a) => a.owner === s.owner)
          .reduce((n, a) => n + strength(a), 0),
        hostile = armies
          .filter((a) => a.owner !== s.owner)
          .reduce((n, a) => n + strength(a), 0);
      c.font = "9px system-ui";
      c.fillStyle = "#3f5b46";
      if (friendly) c.fillText(`${friendly} ▪`, s.x, s.y + 50);
      if (hostile) {
        c.fillStyle = "#9e3f36";
        c.fillText(`⚔ ${hostile}`, s.x + 27, s.y - 6);
      }
      if (s.siege) {
        c.strokeStyle = "#a24a3b";
        c.setLineDash([4, 3]);
        c.lineWidth = 2;
        c.beginPath();
        c.ellipse(s.x, s.y, 43, 29, 0, 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([]);
      }
    }
    for (const a of w.armies.filter((a) => a.order)) {
      const s = w.settlements.find((s) => s.id === a.location),
        t = w.settlements.find((s) => s.id === a.order.to);
      c.beginPath();
      c.moveTo(s.x, s.y);
      c.lineTo(t.x, t.y);
      c.strokeStyle = faction(ownerFaction(w, a.owner)).color;
      c.lineWidth = 3;
      c.setLineDash([7, 5]);
      c.stroke();
      c.setLineDash([]);
      c.fillStyle = c.strokeStyle;
      c.beginPath();
      c.arc((s.x + t.x) / 2, (s.y + t.y) / 2, 4, 0, Math.PI * 2);
      c.fill();
    }
  }
  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    dirty = true;
    render();
  }
  new ResizeObserver(resize).observe(canvas);
  function zoomAt(factor, x = width / 2, y = height / 2) {
    const m = metrics(),
      old = zoom;
    zoom = Math.max(0.65, Math.min(3, zoom * factor));
    const ratio = zoom / old;
    pan.x = (x - width / 2) * (1 - ratio) + pan.x * ratio;
    pan.y = (y - height / 2) * (1 - ratio) + pan.y * ratio;
    dirty = true;
    render();
  }
  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    gesture = {
      x: e.offsetX,
      y: e.offsetY,
      moved: false,
      lastX: e.offsetX,
      lastY: e.offsetY,
      dist: pointers.size === 2 ? pairDistance() : null,
    };
  });
  function pairDistance() {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  canvas.addEventListener("pointermove", (e) => {
    if (!pointers.has(e.pointerId) || !gesture) return;
    pointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    if (pointers.size === 2) {
      const dist = pairDistance();
      if (gesture.dist) zoomAt(dist / gesture.dist, e.offsetX, e.offsetY);
      gesture.dist = dist;
      gesture.moved = true;
    } else {
      const dx = e.offsetX - gesture.lastX,
        dy = e.offsetY - gesture.lastY;
      if (Math.hypot(e.offsetX - gesture.x, e.offsetY - gesture.y) > 5)
        gesture.moved = true;
      if (gesture.moved) {
        pan.x += dx;
        pan.y += dy;
      }
      gesture.lastX = e.offsetX;
      gesture.lastY = e.offsetY;
    }
    dirty = true;
    render();
  });
  canvas.addEventListener("pointerup", (e) => {
    if (gesture && !gesture.moved && pointers.size === 1) {
      const m = metrics(),
        x = (e.offsetX - m.ox) / m.scale,
        y = (e.offsetY - m.oy) / m.scale;
      let best = null,
        dist = Math.max(48, 22 / m.scale);
      for (const s of getWorld().settlements) {
        const d = Math.hypot(x - s.x, y - s.y);
        if (d < dist) {
          best = s;
          dist = d;
        }
      }
      if (best) onSelect(best.id);
    }
    pointers.delete(e.pointerId);
    gesture = null;
  });
  canvas.addEventListener("pointercancel", (e) => {
    pointers.delete(e.pointerId);
    gesture = null;
  });
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      zoomAt(e.deltaY < 0 ? 1.12 : 0.9, e.offsetX, e.offsetY);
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
    reset() {
      zoom = 1;
      pan = { x: 0, y: 0 };
      dirty = true;
      render();
    },
    focus(id) {
      if (width >= 750) return;
      const s = getWorld().settlements.find((s) => s.id === id);
      if (!s) return;
      zoom = 1.7;
      const fit = Math.min(width / W, height / H) * 1.02;
      pan.x = -(s.x - W / 2) * fit * zoom;
      pan.y = -(s.y - H / 2) * fit * zoom;
      dirty = true;
      render();
    },
    screenPoint(id) {
      const s = getWorld().settlements.find((s) => s.id === id),
        m = metrics();
      return { x: s.x * m.scale + m.ox, y: s.y * m.scale + m.oy };
    },
  };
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
