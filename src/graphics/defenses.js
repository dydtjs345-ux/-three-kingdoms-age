import { assets } from "../resources.js?v=0.5.1";
const cache = new Map();
function placeholder(kind) {
  if (cache.has(kind)) return cache.get(kind);
  const c = document.createElement("canvas");
  c.width = 96;
  c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "#414b4299";
  g.beginPath();
  g.ellipse(48, 55, 43, 7, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#737c70";
  g.fillRect(7, 40, 82, 14);
  g.fillStyle = "#a5aa97";
  g.fillRect(7, 38, 82, 4);
  for (let i = 0; i < 11; i++) {
    g.fillStyle = "#9ca38f";
    g.fillRect(8 + i * 7, 33, 4, 8);
  }
  g.fillStyle = "#333e35";
  g.fillRect(42, 41, 12, 15);
  g.fillStyle = "#8c9680";
  for (const x of [9, 74]) {
    g.fillRect(x, 26, 13, 22);
    g.fillStyle = "#515f54";
    g.beginPath();
    g.moveTo(x - 3, 28);
    g.lineTo(x + 6, 19);
    g.lineTo(x + 16, 28);
    g.fill();
    g.fillStyle = "#8c9680";
  }
  if (kind === "mountainFort") {
    g.strokeStyle = "#9faaa0";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(6, 39);
    g.lineTo(22, 28);
    g.lineTo(40, 37);
    g.lineTo(64, 22);
    g.lineTo(90, 40);
    g.stroke();
  }
  cache.set(kind, c);
  return c;
}
export function drawDefense(g, faction, site, level, x, y, width) {
  if (!level) return;
  const kind = ["mountainFort", "fortress", "gate"].includes(site)
    ? site
    : "wall";
  assets.draw(
    g,
    `defense.${faction}.${kind}`,
    x - width / 2,
    y - width * 0.35,
    width,
    (width * 2) / 3,
    { fallback: () => placeholder(kind) },
  );
}
