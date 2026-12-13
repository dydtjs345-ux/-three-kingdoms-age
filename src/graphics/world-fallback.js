// Original procedural emergency art, matching the muted material palette.
// It is also used during loading; no broken-image icons or simulation changes.
import { slots } from "./catalog.js?v=0.5.1";
const cache = new Map();
const hash = (s) => {
  let n = 7;
  for (const c of s) n = Math.imul(n ^ c.charCodeAt(0), 2654435761);
  return n >>> 0;
};
function poly(g, points, color) {
  g.fillStyle = color;
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
}
export function worldFallback(id) {
  if (cache.has(id)) return cache.get(id);
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d"),
    foot = Math.round((slots[id]?.anchor[1] || 0.9) * 128);
  let seed = hash(id);
  const r = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  g.fillStyle = "#252d2540";
  g.beginPath();
  g.ellipse(65, foot, 42, 9, 0, 0, Math.PI * 2);
  g.fill();
  if (/tree|scrub|saplings|orchard|reeds/.test(id)) {
    g.fillStyle = "#5c4d39";
    g.fillRect(61, foot - 58, 5, 58);
    g.strokeStyle = "#76654a";
    g.lineWidth = 2;
    for (let i = 0; i < 13; i++) {
      const x = 25 + r() * 76,
        y = foot - 79 + r() * 47;
      g.beginPath();
      g.moveTo(64, foot - 22);
      g.lineTo(x, y);
      g.stroke();
    }
    for (let i = 0; i < 540; i++) {
      const x = 18 + r() * 94,
        y = foot - 92 + r() * 72;
      if (((x - 63) / 47) ** 2 + ((y - foot + 57) / 38) ** 2 > 1 || r() < 0.18)
        continue;
      g.fillStyle = ["#394735", "#596046", "#6e7350", "#878560", "#4c563d"][
        i % 5
      ];
      g.fillRect(x, y, 2 + r() * 6, 2 + r() * 4);
    }
  } else if (/ridge|boulders|boundary/.test(id)) {
    poly(
      g,
      [
        [4, foot - 4],
        [15, foot - 28],
        [38, foot - 48],
        [51, foot - 63],
        [78, foot - 52],
        [93, foot - 35],
        [117, foot - 22],
        [125, foot + 1],
      ],
      "#6b6d60",
    );
    poly(
      g,
      [
        [5, foot - 4],
        [27, foot - 21],
        [38, foot - 48],
        [51, foot - 63],
        [59, foot - 45],
        [52, foot - 22],
        [75, foot - 2],
      ],
      "#a4a28d",
    );
    for (let i = 0; i < 110; i++) {
      const x = 16 + r() * 97,
        y = foot - 40 + r() * 37;
      g.fillStyle = i % 2 ? "#b3ae97" : "#4a5146";
      g.fillRect(x, y, 2 + r() * 6, 1 + r() * 3);
    }
  } else if (id.includes("field") || id.includes("pasture")) {
    poly(
      g,
      [
        [5, foot - 24],
        [67, foot - 48],
        [124, foot - 20],
        [61, foot + 1],
      ],
      "#82785b",
    );
    for (let i = 0; i < 12; i++) {
      g.strokeStyle = id.includes("wet")
        ? "#929c88"
        : i % 3
          ? "#aa9871"
          : "#5e6247";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(12 + i * 4, foot - 23 - i * 1.7);
      g.lineTo(63 + i * 4, foot - i * 1.7);
      g.stroke();
    }
  } else {
    const thatch = id.endsWith("cottage") || id.endsWith("logging"),
      industrial = /mine|quarry/.test(id);
    poly(
      g,
      [
        [18, foot - 32],
        [79, foot - 44],
        [111, foot - 23],
        [51, foot - 8],
      ],
      "#b0a18a",
    );
    poly(
      g,
      [
        [18, foot - 32],
        [51, foot - 8],
        [51, foot - 1],
        [18, foot - 20],
      ],
      "#8d816b",
    );
    poly(
      g,
      [
        [51, foot - 8],
        [111, foot - 23],
        [111, foot - 12],
        [51, foot - 1],
      ],
      "#5a5345",
    );
    if (!industrial) {
      poly(
        g,
        [
          [17, foot - 60],
          [78, foot - 73],
          [117, foot - 37],
          [51, foot - 21],
          [9, foot - 40],
        ],
        thatch ? "#8b7b55" : "#515957",
      );
      for (let i = 0; i < 17; i++) {
        g.strokeStyle = thatch
          ? i % 3
            ? "#b4a079"
            : "#64563e"
          : i % 3
            ? "#798078"
            : "#343e3b";
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(20 + i * 3.4, foot - 60 - i * 0.72);
        g.lineTo(53 + i * 3.4, foot - 24 - i * 0.72);
        g.stroke();
      }
      g.fillStyle = "#342d24";
      g.fillRect(61, foot - 20, 10, 16);
      g.strokeStyle = "#68533b";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(52, foot - 22);
      g.lineTo(52, foot - 2);
      g.moveTo(98, foot - 33);
      g.lineTo(98, foot - 13);
      g.stroke();
    }
    for (let i = 0; i < 60; i++) {
      g.fillStyle = i % 2 ? "#b5ac94" : "#635e4c";
      g.fillRect(18 + r() * 92, foot - 9 + r() * 12, 2 + r() * 3, 1);
    }
  }
  cache.set(id, c);
  if (cache.size > 24) {
    const [key, old] = cache.entries().next().value;
    cache.delete(key);
    old.width = old.height = 0;
  }
  return c;
}
export const worldFallbackStats = () => ({
  entries: cache.size,
  maxEntries: 24,
  bytes: cache.size * 128 * 128 * 4,
});
