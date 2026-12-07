// Original composed pixel art. Sprites are cached canvases, never DOM per tile/soldier.
const cache = new Map();
const blob = (g, x, y, rx, ry, c) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
};
function sprite(key, paint) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement("canvas");
  c.width = 96;
  c.height = 80;
  paint(c.getContext("2d"));
  cache.set(key, c);
  return c;
}
export function natureSprite(kind, variant = 0) {
  return sprite(`${kind}:${variant}`, (g) => {
    if (kind === "tree") {
      blob(g, 49, 66, 26, 8, "#243d3040");
      g.fillStyle = "#755938";
      g.fillRect(45, 34, 6, 30);
      g.fillRect(49, 45, 9, 3);
      for (const [x, y, r] of [
        [37, 35, 17],
        [56, 34, 18],
        [47, 22, 18],
        [28, 44, 12],
        [64, 46, 13],
        [47, 42, 19],
      ]) {
        blob(
          g,
          x,
          y,
          r,
          r * 0.75,
          ["#385b3d", "#416d43", "#4f7b48"][variant % 3],
        );
        blob(g, x - 4, y - 5, r * 0.7, r * 0.48, "#719451");
        g.fillStyle = "#91a85f";
        g.fillRect(x - 7, y - 9, 8, 3);
      }
    } else if (kind === "mountain") {
      blob(g, 48, 68, 43, 9, "#35483a35");
      const slices = [
        [66, 40, 7],
        [59, 36, 9],
        [51, 30, 10],
        [43, 24, 10],
        [35, 18, 10],
        [27, 11, 11],
        [19, 5, 11],
      ];
      for (const [y, rx, h] of slices) {
        g.fillStyle = "#71816a";
        g.fillRect(48 - rx, y - h, rx * 2, h + 6);
        g.fillStyle = "#a1ad82";
        g.fillRect(48 - rx, y - h, rx, h);
        g.fillStyle = "#bdc499";
        g.fillRect(48 - rx + 2, y - h, rx - 2, 3);
        g.fillStyle = "#526e58";
        g.fillRect(48 + rx - 8, y - h + 3, 8, h + 3);
      }
      g.fillStyle = "#d5d4ac";
      g.fillRect(44, 8, 10, 5);
      g.fillRect(39, 14, 9, 3);
      g.fillStyle = "#89967a";
      g.fillRect(18, 56, 8, 4);
      g.fillRect(61, 43, 7, 3);
    } else if (kind === "farm") {
      g.fillStyle = "#7d8c50";
      g.beginPath();
      g.moveTo(6, 42);
      g.lineTo(48, 20);
      g.lineTo(91, 42);
      g.lineTo(49, 65);
      g.closePath();
      g.fill();
      for (let i = 0; i < 7; i++) {
        g.strokeStyle = i % 2 ? "#b4b96c" : "#d0c77d";
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(13 + i * 5, 43 - i * 2.7);
        g.lineTo(48 + i * 5, 62 - i * 2.8);
        g.stroke();
      }
      g.fillStyle = "#d9c487";
      g.fillRect(12, 40, 4, 3);
      g.fillRect(48, 57, 4, 3);
    }
  });
}
export function drawTree(g, x, y, size = 10, variant = 0) {
  g.drawImage(
    natureSprite("tree", Math.floor(variant * 3)),
    x - size,
    y - size * 2,
    size * 2,
    size * 1.7,
  );
}
export function townSprite(kind, f) {
  return sprite(`town:${kind}:${f.id}`, (g) => {
    blob(g, 48, 66, 43, 9, "#233c344a");
    const roof = {
      goguryeo: "#4e6060",
      baekje: "#567c86",
      silla: "#9d7a39",
      gaya: "#45685c",
      yan: "#745b76",
      tribes: "#73724c",
    }[f.id];
    const house = (x, y, n = 1) => {
      g.fillStyle = "#dccba0";
      g.fillRect(x, y, 18 * n, 15 * n);
      g.fillStyle = "#a28c67";
      g.fillRect(x + 12 * n, y + 3 * n, 6 * n, 12 * n);
      g.fillStyle = "#695b43";
      g.fillRect(x + 7 * n, y + 8 * n, 4 * n, 7 * n);
      g.fillStyle = roof;
      g.beginPath();
      g.moveTo(x - 5 * n, y + 2 * n);
      g.lineTo(x - 1 * n, y - 3 * n);
      g.lineTo(x + 3 * n, y - 9 * n);
      g.lineTo(x + 14 * n, y - 9 * n);
      g.lineTo(x + 20 * n, y - 3 * n);
      g.lineTo(x + 24 * n, y + 2 * n);
      g.closePath();
      g.fill();
      g.fillStyle = "#a4aa8d";
      g.fillRect(x + 2 * n, y - 7 * n, 14 * n, 2 * n);
      g.fillStyle = f.light;
      g.fillRect(x + 2 * n, y + 3 * n, 2 * n, 7 * n);
    };
    if (kind === "fort") {
      g.drawImage(natureSprite("mountain"), 0, 5, 96, 75);
      house(39, 28, 1.15);
      g.fillStyle = "#c3bea0";
      g.fillRect(21, 51, 55, 7);
      for (let i = 0; i < 8; i++) g.fillRect(21 + i * 7, 47, 4, 6);
    } else {
      house(13, 44, 0.8);
      house(65, 44, 0.7);
      house(38, 40, kind === "capital" ? 1.4 : 1);
      if (kind !== "village") {
        g.fillStyle = "#9b9f82";
        g.fillRect(6, 61, 83, 8);
        g.fillStyle = "#d6d1b0";
        for (let i = 0; i < 12; i++) g.fillRect(6 + i * 7, 57, 4, 7);
        g.fillStyle = "#4f5c4c";
        g.fillRect(43, 60, 10, 10);
        house(42, 53, 0.6);
      }
      if (kind === "capital") {
        house(28, 26, 1);
        house(53, 26, 1);
        house(36, 16, 1.3);
        g.fillStyle = "#dbb35f";
        g.fillRect(44, 1, 7, 3);
      }
    }
    g.fillStyle = "#706048";
    g.fillRect(77, 8, 2, 43);
    g.fillStyle = f.color;
    g.fillRect(79, 8, 15, 22);
    g.fillStyle = f.light;
    const patterns = {
        goguryeo: 0,
        baekje: 1,
        silla: 2,
        gaya: 3,
        yan: 4,
        tribes: 5,
      },
      v = patterns[f.id];
    if (v % 3 === 0) {
      g.fillRect(84, 13, 4, 12);
      g.fillRect(81, 17, 10, 3);
    } else if (v % 3 === 1) {
      g.strokeStyle = f.light;
      g.lineWidth = 2;
      g.strokeRect(82, 12, 8, 12);
    } else {
      g.beginPath();
      g.arc(86, 19, 4, 0, Math.PI * 2);
      g.fill();
    }
    if (v >= 3) g.fillRect(82, 26, 9, 2);
  });
}
