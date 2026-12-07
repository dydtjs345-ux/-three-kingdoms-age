// Approximate settlement locations; political territories remain alternate-history gameplay.
export const MAP_W = 1235,
  MAP_H = 1029;
export const project = ([lon, lat]) => [(lon - 115.5) * 65, (47.5 - lat) * 70];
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
];
export function applyGeography(w) {
  for (const s of w.settlements) {
    const xy = LOCATIONS[s.id];
    if (!xy) continue;
    const [x, y] = project(xy),
      o = OFFSET[s.id] || [0, 0];
    s.x = x + o[0];
    s.y = y + o[1];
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
