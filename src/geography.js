import { COAST, ISLAND_COASTS } from "./map-data.js?v=0.8.0";
// Approximate settlement locations; political territories remain alternate-history gameplay.
export const MAP_W = 5808,
  MAP_H = 4550;
export const GEO_SCALE_X = 4800 / 19,
  GEO_SCALE_Y = 4032 / 14.7;
export const unproject = ([x, y]) => [
  115.5 + x / GEO_SCALE_X,
  47.5 - y / GEO_SCALE_Y,
];
export const project = ([lon, lat]) => [
  (lon - 115.5) * GEO_SCALE_X,
  (47.5 - lat) * GEO_SCALE_Y,
];
export const LAND_POLYGONS = [COAST, ...ISLAND_COASTS].map((p) =>
  p.map(project),
);
export const LOCATIONS = {
  gungnae: [126.18, 41.13],
  hwando: [126.14, 41.19],
  pyongyang: [125.75, 39.03],
  jolbon: [125.4, 41.33],
  hanseong: [127.05, 37.54],
  wirye: [127.18, 37.38],
  ungjin: [127.12, 36.46],
  muhan: [126.47, 34.99],
  wolseong: [129.22, 35.84],
  sabeol: [128.16, 36.42],
  gyeongsan: [128.74, 35.83],
  siljik: [129.16, 37.45],
  gimhae: [128.88, 35.23],
  goryeong: [128.26, 35.73],
  ara: [128.41, 35.28],
  gosung: [128.32, 34.97],
  longcheng: [120.45, 41.58],
  liaodong: [123.18, 41.27],
  liaoxi: [119.75, 40.5],
  xuantu: [123.9, 41.8],
  buyeo: [125.3, 44.1],
  sushen: [130.3, 45.1],
  dongokjeo: [129.7, 41.2],
  yemaek: [128.0, 39.6],
};
// Close neighboring archaeological sites receive small cartographic offsets for touch selection.
const OFFSET = {
  hwando: [-22, -20],
  wirye: [12, 20],
  gyeongsan: [-2, -12],
  goryeong: [-8, -10],
  ara: [-4, 9],
  gosung: [-12, 6],
};
export const CAPITALS = [
  "gungnae",
  "hanseong",
  "wolseong",
  "gimhae",
  "longcheng",
  "buyeo",
  "site:yamato",
];
export function landContains(x, y) {
  return LAND_POLYGONS.some((p) => {
    let inside = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [a, b] = p[i],
        [c, d] = p[j];
      if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a)
        inside = !inside;
    }
    return inside;
  });
}
export function applyGeography(w) {
  for (const s of w.settlements) {
    const xy = s.geo || LOCATIONS[s.id];
    if (!xy) continue;
    const [x, y] = project(xy),
      o = OFFSET[s.id] || [0, 0];
    s.geo = [...xy];
    s.x = x + o[0] * (4800 / 1235);
    s.y = y + o[1] * (4032 / 1029);
    delete s.cartographicOffset;
    if (!landContains(s.x, s.y)) {
      const origin = { x: s.x, y: s.y };
      outer: for (let radius = 8; radius <= 192; radius += 8)
        for (let angle = 0; angle < 16; angle++) {
          const x = origin.x + Math.cos((angle * Math.PI) / 8) * radius,
            y = origin.y + Math.sin((angle * Math.PI) / 8) * radius;
          if (landContains(x, y)) {
            s.x = x;
            s.y = y;
            s.cartographicOffset = { x: x - origin.x, y: y - origin.y };
            break outer;
          }
        }
    }
  }
  // Preserve historical cores and geographic source coordinates. New sites use
  // deterministic cartographic spacing, rather than stacking fictional hamlets
  // on top of nearby reference towns. No campaign RNG is consumed.
  const placed = w.settlements.filter(
    (s) => !s.history || s.history.kind === "historical-core",
  );
  for (const kind of ["geographic-reference", "fictional"])
    for (const s of w.settlements.filter((s) => s.history?.kind === kind)) {
      const origin = { x: s.x, y: s.y },
        gap = kind === "fictional" ? 70 : 58;
      const clear = (x, y) =>
        placed.every((t) => Math.hypot(t.x - x, t.y - y) >= gap);
      if (!clear(s.x, s.y)) {
        search: for (let radius = 12; radius <= 360; radius += 12)
          for (let angle = 0; angle < 32; angle++) {
            const x = origin.x + Math.cos((angle * Math.PI) / 16) * radius,
              y = origin.y + Math.sin((angle * Math.PI) / 16) * radius;
            if (
              x < 24 ||
              x > MAP_W - 24 ||
              y < 24 ||
              y > MAP_H - 24 ||
              !clear(x, y) ||
              !landContains(x, y)
            )
              continue;
            s.x = x;
            s.y = y;
            break search;
          }
      }
      const raw = project(s.geo);
      if (Math.hypot(s.x - raw[0], s.y - raw[1]) > 0.01)
        s.cartographicOffset = { x: s.x - raw[0], y: s.y - raw[1] };
      placed.push(s);
    }
  for (const s of w.settlements) {
    s.waterAccess =
      s.coast ||
      RIVERS.some((r) =>
        r.points.map(project).some((p, i, all) => {
          if (!i) return false;
          const a = all[i - 1],
            dx = p[0] - a[0],
            dy = p[1] - a[1],
            t = Math.max(
              0,
              Math.min(
                1,
                ((s.x - a[0]) * dx + (s.y - a[1]) * dy) / (dx * dx + dy * dy),
              ),
            );
          return Math.hypot(s.x - a[0] - t * dx, s.y - a[1] - t * dy) < 64;
        }),
      );
    s.mapKind = CAPITALS.includes(s.id)
      ? "capital"
      : s.fort.type === "mountain" && s.fort.level > 0
        ? "fort"
        : ["pyongyang", "liaodong", "ungjin"].includes(s.id)
          ? "city"
          : "village";
  }
  return w;
}
export const RIVERS = [
  {
    name: "압록강",
    points: [
      [128.1, 41.9],
      [127.3, 41.5],
      [126.8, 41.4],
      [126.2, 41],
      [125.5, 40.7],
      [124.4, 40.1],
    ],
  },
  {
    name: "두만강",
    points: [
      [128.1, 42],
      [128.8, 42.4],
      [129.6, 42.8],
      [130.1, 42.9],
      [130.6, 42.4],
    ],
  },
  {
    name: "한강",
    points: [
      [128.7, 37.3],
      [128, 37.1],
      [127.5, 37.4],
      [127, 37.55],
      [126.65, 37.8],
    ],
  },
  {
    name: "낙동강",
    points: [
      [128.9, 37],
      [128.5, 36.6],
      [128.3, 36.1],
      [128.5, 35.5],
      [128.9, 35.1],
    ],
  },
  {
    name: "요하",
    points: [
      [123.7, 44],
      [123.9, 43.2],
      [123.4, 42.2],
      [123, 41.4],
      [122.2, 40.8],
    ],
  },
  {
    name: "대동강",
    points: [
      [127.2, 39.8],
      [126.2, 39.4],
      [125.75, 39.05],
      [125.1, 38.8],
    ],
  },
];

RIVERS.push(
  {
    name: "금강",
    points: [
      [127.6, 36.1],
      [127.2, 36.4],
      [126.9, 36.1],
      [126.7, 36],
    ],
  },
  {
    name: "섬진강",
    points: [
      [127.4, 35.6],
      [127.2, 35.3],
      [127.7, 35.05],
    ],
  },
  {
    name: "영산강",
    points: [
      [126.95, 35.4],
      [126.75, 35.1],
      [126.5, 34.8],
    ],
  },
  {
    name: "송화강",
    points: [
      [128.1, 42.4],
      [127.2, 43.2],
      [126.5, 43.8],
      [125.4, 45.1],
      [126.6, 45.7],
      [129, 46.6],
    ],
  },
  {
    name: "혼하",
    points: [
      [125, 42.1],
      [123.9, 41.9],
      [123.4, 41.7],
      [122.5, 41],
    ],
  },
  {
    name: "청천강",
    points: [
      [126.9, 40.5],
      [126.3, 40.1],
      [125.6, 39.6],
      [125.2, 39.5],
    ],
  },
);
