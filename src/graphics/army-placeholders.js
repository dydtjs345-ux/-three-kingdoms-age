// Temporary original campaign art, independent of the retained 40px battle soldiers.
import { style, styles } from "./catalog.js?v=0.8.0";
const cache = new Map(),
  cloth = {
    goguryeo: "#725553",
    baekje: "#627b80",
    silla: "#8d825d",
    gaya: "#55685a",
    yan: "#746879",
    tribes: "#6f7058",
    wa: "#777a6d",
  };
export function armySprite(id) {
  if (cache.has(id)) return cache.get(id);
  const f = style(id),
    c = document.createElement("canvas");
  c.width = c.height = 96;
  const g = c.getContext("2d");
  g.imageSmoothingEnabled = false;
  const polygon = (p, color) => {
    g.fillStyle = color;
    g.beginPath();
    p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fill();
  };
  g.fillStyle = "#182a244a";
  g.beginPath();
  g.ellipse(47, 87, 28, 6, 0, 0, Math.PI * 2);
  g.fill();
  polygon(
    [
      [38, 51],
      [47, 52],
      [44, 77],
      [40, 88],
      [34, 88],
      [37, 74],
    ],
    "#353f38",
  );
  polygon(
    [
      [49, 52],
      [57, 50],
      [59, 75],
      [64, 87],
      [56, 89],
      [50, 76],
    ],
    "#424c42",
  );
  polygon(
    [
      [34, 27],
      [43, 22],
      [53, 23],
      [60, 29],
      [60, 51],
      [65, 67],
      [51, 70],
      [47, 57],
      [40, 69],
      [28, 66],
      [33, 48],
    ],
    cloth[f.id],
  );
  polygon(
    [
      [38, 26],
      [52, 25],
      [56, 48],
      [50, 59],
      [37, 56],
      [34, 42],
    ],
    ["goguryeo", "gaya"].includes(f.id) ? "#66716b" : "#777c6c",
  );
  for (let y = 32; y < 54; y += 5) {
    g.strokeStyle = "#a0a590";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(37, y);
    g.lineTo(53, y - 1);
    g.stroke();
  }
  polygon(
    [
      [32, 29],
      [37, 31],
      [34, 48],
      [28, 57],
      [23, 54],
      [29, 42],
    ],
    cloth[f.id],
  );
  polygon(
    [
      [57, 28],
      [61, 30],
      [65, 46],
      [62, 51],
      [57, 44],
    ],
    cloth[f.id],
  );
  g.fillStyle = "#b4a78b";
  g.fillRect(41, 14, 10, 12);
  g.fillStyle = "#4b5952";
  g.beginPath();
  g.ellipse(46, 13, 10, 7, 0, Math.PI, Math.PI * 2);
  g.fill();
  g.fillRect(36, 13, 20, 3);
  g.fillRect(37, 15, 3, 12);
  g.fillRect(52, 15, 3, 10);
  g.fillStyle = "#9ba08d";
  g.fillRect(45, 3, 2, 10);
  g.fillStyle = "#313d35";
  g.fillRect(48, 18, 2, 2);
  g.strokeStyle = "#827659";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(72, 9);
  g.lineTo(71, 87);
  g.stroke();
  polygon(
    [
      [73, 10],
      [92, 12],
      [89, 35],
      [73, 31],
    ],
    cloth[f.id],
  );
  g.strokeStyle = "#b8b79d";
  g.lineWidth = 2;
  const index = Object.keys(styles).indexOf(f.id);
  g.beginPath();
  if (index % 3 === 0) {
    g.moveTo(81, 14);
    g.lineTo(81, 28);
    g.moveTo(76, 20);
    g.lineTo(87, 21);
  } else if (index % 3 === 1) {
    g.rect(77, 15, 9, 11);
  } else {
    g.moveTo(81, 14);
    g.lineTo(87, 22);
    g.lineTo(81, 29);
    g.lineTo(76, 21);
    g.closePath();
  }
  g.stroke();
  if (["baekje", "yan"].includes(f.id)) {
    g.strokeStyle = "#ae9d75";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(23, 44, 17, -1.5, 1.3);
    g.stroke();
    g.strokeStyle = "#c0c1a8";
    g.beginPath();
    g.moveTo(25, 27);
    g.lineTo(25, 60);
    g.stroke();
  } else if (["goguryeo", "gaya"].includes(f.id)) {
    g.strokeStyle = "#8b7a58";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(20, 17);
    g.lineTo(21, 86);
    g.stroke();
    polygon(
      [
        [20, 5],
        [15, 19],
        [23, 17],
      ],
      "#a8b2a8",
    );
  } else {
    g.strokeStyle = "#b0b8ab";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(25, 38);
    g.lineTo(20, 68);
    g.stroke();
    g.strokeStyle = "#9c8b60";
    g.beginPath();
    g.moveTo(18, 59);
    g.lineTo(29, 61);
    g.stroke();
  }
  // Lamellar lacing, worn cloth folds and mud are deliberately small: retain
  // human proportions and the 96px foot anchor when external PNGs are missing.
  for (let y = 33; y < 54; y += 5)
    for (let x = 38; x < 53; x += 4) {
      g.fillStyle = "#313932";
      g.fillRect(x, y, 1, 3);
      g.fillStyle = "#b2aa8b";
      g.fillRect(x + 1, y, 1, 1);
    }
  g.fillStyle = "#30382e70";
  g.fillRect(33, 54, 2, 10);
  g.fillRect(58, 51, 2, 11);
  g.fillStyle = "#8e826450";
  g.fillRect(34, 84, 9, 3);
  g.fillRect(56, 84, 9, 3);
  g.fillStyle = "#574a37";
  g.fillRect(43, 23, 8, 2);
  if (["silla", "tribes"].includes(f.id)) {
    polygon(
      [
        [60, 39],
        [71, 43],
        [70, 64],
        [62, 69],
        [55, 60],
        [55, 44],
      ],
      f.id === "silla" ? "#6e6344" : "#61513a",
    );
    g.strokeStyle = "#a39b7e";
    g.lineWidth = 1;
    g.stroke();
    g.fillStyle = "#8d8a76";
    g.fillRect(62, 50, 3, 4);
  }
  cache.set(id, c);
  return c;
}
