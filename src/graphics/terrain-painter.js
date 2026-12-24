import { assets } from "../resources.js?v=0.8.0";
// WebKit's 1.5x alpha-edge rasterization needs a one-pixel underpaint at seams.
export function drawGroundTile(g, x, y, width = 96, height = 48) {
  const e = assets.resolve("terrain.grass");
  g.save();
  g.fillStyle = g.strokeStyle = e?.edgeColor || "#6c7045";
  g.lineWidth = 2;
  g.lineJoin = "miter";
  g.beginPath();
  g.moveTo(x, y - height / 2);
  g.lineTo(x + width / 2, y);
  g.lineTo(x, y + height / 2);
  g.lineTo(x - width / 2, y);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
  return assets.draw(
    g,
    "terrain.grass",
    x - width / 2,
    y - height / 2,
    width,
    height,
  );
}
export function drawRiverTile(g, mask, x, y, width = 96, height = 48) {
  const id = `terrain.river.${mask.toString(16).padStart(2, "0")}`,
    e = assets.resolve(id);
  g.save();
  g.strokeStyle = e?.edgeColor || "#6c8e97";
  g.lineWidth = width / 8;
  g.lineCap = "square";
  for (const [bit, dx, dy] of [
    [1, 1, -1],
    [2, 1, 1],
    [4, -1, 1],
    [8, -1, -1],
  ])
    if (mask & bit) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (dx * width) / 4, y + (dy * height) / 4);
      g.stroke();
    }
  g.restore();
  return assets.draw(g, id, x - width / 2, y - height / 2, width, height);
}
