import { unproject } from "../geography.js?v=0.7.0";
// Pure visual grid. No connection to campaign adjacency, cost, or RNG.
export const ISO = { width: 96, height: 48, halfWidth: 48, halfHeight: 24 };
export const DIRECTIONS = [
  { di: 0, dj: -1, bit: 1, opposite: 4 },
  { di: 1, dj: 0, bit: 2, opposite: 8 },
  { di: 0, dj: 1, bit: 4, opposite: 1 },
  { di: -1, dj: 0, bit: 8, opposite: 2 },
];
export const cellKey = (i, j) => `${i},${j}`;
export const cellCenter = (i, j) => ({ x: (i - j) * 48, y: (i + j) * 24 });
export const cellAt = (x, y) => ({
  i: Math.round((x / 48 + y / 24) / 2),
  j: Math.round((y / 24 - x / 48) / 2),
});
export function groundTiles(width, height) {
  const out = [];
  const reach = Math.ceil(width / 96 + height / 48) + 4;
  for (let i = -reach; i <= reach; i++)
    for (let j = -reach; j <= reach; j++) {
      const p = cellCenter(i, j);
      if (p.x >= -96 && p.x <= width + 96 && p.y >= -48 && p.y <= height + 48)
        out.push({ i, j, ...p });
    }
  return out.sort((a, b) => a.y - b.y || a.x - b.x);
}
export function riverTiles(polylines) {
  const cells = new Map();
  const get = (i, j) => {
    const key = cellKey(i, j);
    if (!cells.has(key)) cells.set(key, { i, j, mask: 0, ...cellCenter(i, j) });
    return cells.get(key);
  };
  for (const points of polylines)
    for (let k = 0; k < points.length - 1; k++) {
      let a = cellAt(...points[k]);
      const end = cellAt(...points[k + 1]);
      while (a.i !== end.i || a.j !== end.j) {
        const di = end.i - a.i,
          dj = end.j - a.j,
          d =
            Math.abs(di) >= Math.abs(dj)
              ? DIRECTIONS[di > 0 ? 1 : 3]
              : DIRECTIONS[dj > 0 ? 2 : 0];
        const next = { i: a.i + d.di, j: a.j + d.dj };
        get(a.i, a.j).mask |= d.bit;
        get(next.i, next.j).mask |= d.opposite;
        a = next;
      }
    }
  return [...cells.values()].sort((a, b) => a.y - b.y || a.x - b.x);
}
export const depthSort = (objects) =>
  [...objects].sort(
    (a, b) =>
      a.y - b.y || a.x - b.x || String(a.id).localeCompare(String(b.id)),
  );
export function insideLand(x, y, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i],
      [xj, yj] = polygon[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
}
export function terrainObjects(tiles, polygon) {
  return tiles
    .filter((p) => insideLand(p.x, p.y, polygon))
    .flatMap((p) => {
      const [lon, lat] = unproject([p.x, p.y]),
        n =
          ((Math.imul(p.i + 100, 7919) ^ Math.imul(p.j + 100, 104729)) >>> 0) %
          100;
      const ridge =
        (Math.abs(lon - (128.5 - (lat - 38) * 0.06)) < 0.32 &&
          lat > 35.8 &&
          lat < 43.5) ||
        (Math.abs(lat - (35.3 + (lon - 127.4) * 0.7)) < 0.2 &&
          lon > 127.2 &&
          lon < 128.9) ||
        (Math.abs(lat - (42.5 + (lon - 125) * 0.2)) < 0.2 &&
          lon > 123 &&
          lon < 130);
      if (ridge && n < 80)
        return [
          { ...p, id: `mountain:${p.i}:${p.j}`, kind: "mountain", variant: 0 },
        ];
      if (
        n < 31 &&
        ((lon > 127 && lat > 37) ||
          (lat > 42.5 && lon > 121) ||
          (lon > 120 && lon < 123 && lat < 41))
      )
        return [
          { ...p, id: `forest:${p.i}:${p.j}`, kind: "tree", variant: n % 3 },
        ];
      return [];
    });
}
