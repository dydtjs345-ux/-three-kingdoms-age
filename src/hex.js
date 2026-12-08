// Flat-top axial coordinates; the same geometry serves simulation and picking.
export const HEX_SIZE = 48;
export const HEX_HEIGHT = Math.sqrt(3) * HEX_SIZE;
export const HEX_DIRECTIONS = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
];
export const hexId = (q, r) => `hex:${q}:${r}`;
export const hexCenter = (q, r) => ({
  x: HEX_SIZE + 1.5 * HEX_SIZE * q,
  y: HEX_HEIGHT / 2 + HEX_HEIGHT * (r + q / 2),
});
export function hexAt(x, y) {
  const q = (x - HEX_SIZE) / (1.5 * HEX_SIZE),
    r = (y - HEX_HEIGHT / 2) / HEX_HEIGHT - q / 2;
  let a = Math.round(q),
    b = Math.round(r),
    c = Math.round(-q - r);
  const da = Math.abs(a - q),
    db = Math.abs(b - r),
    dc = Math.abs(c + q + r);
  if (da > db && da > dc) a = -b - c;
  else if (db > dc) b = -a - c;
  return hexId(a, b);
}
export const hexCorners = (t) =>
  Array.from({ length: 6 }, (_, i) => ({
    x: t.x + HEX_SIZE * Math.cos((i * Math.PI) / 3),
    y: t.y + HEX_SIZE * Math.sin((i * Math.PI) / 3),
  }));
export const hexDistance = (a, b) =>
  (Math.abs(a.q - b.q) +
    Math.abs(a.r - b.r) +
    Math.abs(a.q + a.r - b.q - b.r)) /
  2;
const indexes = new WeakMap();
export function tileIndex(w) {
  let value = indexes.get(w.tiles);
  if (!value) {
    value = new Map((w.tiles || []).map((t) => [t.id, t]));
    indexes.set(w.tiles, value);
  }
  return value;
}
export const tile = (w, id) => (w.tiles ? tileIndex(w).get(id) : null);
export const tileAt = (w, x, y) => tile(w, hexAt(x, y));
export function nearestLand(w, x, y, filter = () => true) {
  let best = null,
    cost = Infinity;
  for (const t of w.tiles || [])
    if (t.land && filter(t)) {
      const d = (t.x - x) ** 2 + (t.y - y) ** 2;
      if (d < cost) {
        best = t;
        cost = d;
      }
    }
  return best;
}
export class MinHeap {
  constructor() {
    this.items = [];
  }
  push(v) {
    const a = this.items;
    let i = a.length;
    a.push(v);
    while (i) {
      const p = (i - 1) >> 1;
      if (a[p].cost <= v.cost) break;
      a[i] = a[p];
      i = p;
    }
    a[i] = v;
  }
  pop() {
    const a = this.items,
      first = a[0],
      last = a.pop();
    if (a.length) {
      let i = 0;
      while (i * 2 + 1 < a.length) {
        let n = i * 2 + 1;
        if (n + 1 < a.length && a[n + 1].cost < a[n].cost) n++;
        if (a[n].cost >= last.cost) break;
        a[i] = a[n];
        i = n;
      }
      a[i] = last;
    }
    return first;
  }
  get length() {
    return this.items.length;
  }
}
