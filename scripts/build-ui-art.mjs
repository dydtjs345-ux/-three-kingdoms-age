// Original engraved-style interface glyphs. No system emoji/font dependency.
import { chromium } from "playwright";
import { writeFile } from "node:fs/promises";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage();
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 160;
    c.height = 64;
    const g = c.getContext("2d");
    const line = (p) => {
      g.beginPath();
      p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
    };
    const ellipse = (x, y, rx, ry) => {
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      g.stroke();
    };
    const head = (x, y) => {
      ellipse(x, y, 3, 4);
      line([
        [x - 6, y + 12],
        [x - 5, y + 7],
        [x, y + 5],
        [x + 5, y + 7],
        [x + 6, y + 12],
      ]);
    };
    for (let i = 0; i < 10; i++) {
      g.save();
      g.translate((i % 5) * 32 + 0.5, Math.floor(i / 5) * 32 + 0.5);
      g.strokeStyle = "#c5bd9c";
      g.fillStyle = "#777960";
      g.lineWidth = 1.3;
      g.lineJoin = "round";
      if (i === 0) {
        line([
          [3, 8],
          [11, 5],
          [21, 8],
          [28, 5],
          [28, 25],
          [21, 28],
          [11, 25],
          [3, 28],
          [3, 8],
        ]);
        line([
          [11, 5],
          [11, 25],
        ]);
        line([
          [21, 8],
          [21, 28],
        ]);
        line([
          [5, 20],
          [8, 16],
          [13, 20],
          [17, 13],
          [25, 18],
        ]);
      }
      if (i === 1) {
        line([
          [3, 16],
          [16, 5],
          [29, 16],
          [25, 16],
          [25, 27],
          [7, 27],
          [7, 16],
          [3, 16],
        ]);
        line([
          [13, 27],
          [13, 19],
          [19, 19],
          [19, 27],
        ]);
        line([
          [9, 14],
          [16, 9],
          [23, 14],
        ]);
      }
      if (i === 2) {
        line([
          [5, 28],
          [23, 5],
          [22, 9],
          [27, 3],
          [22, 5],
          [23, 5],
        ]);
        line([
          [27, 28],
          [8, 4],
          [9, 9],
          [4, 2],
          [9, 4],
        ]);
        line([
          [10, 13],
          [21, 13],
          [21, 22],
          [16, 28],
          [10, 22],
          [10, 13],
        ]);
        line([
          [16, 15],
          [16, 23],
        ]);
      }
      if (i === 3) {
        head(16, 10);
        line([
          [10, 7],
          [12, 3],
          [20, 3],
          [22, 7],
        ]);
        line([
          [11, 27],
          [21, 27],
        ]);
      }
      if (i === 4) {
        line([
          [4, 8],
          [12, 6],
          [20, 10],
          [28, 7],
          [28, 24],
          [20, 27],
          [12, 23],
          [4, 25],
          [4, 8],
        ]);
        ellipse(15, 17, 4, 4);
        line([
          [12, 21],
          [10, 28],
          [15, 25],
          [18, 29],
          [19, 21],
        ]);
      }
      if (i === 5) {
        line([
          [4, 7],
          [12, 5],
          [17, 8],
          [26, 5],
          [27, 26],
          [18, 29],
          [13, 26],
          [5, 28],
          [4, 7],
        ]);
        line([
          [13, 8],
          [13, 25],
        ]);
        for (let y = 12; y < 24; y += 4) {
          line([
            [7, y],
            [10, y - 1],
          ]);
          line([
            [17, y],
            [23, y - 2],
          ]);
        }
      }
      if (i === 6) {
        for (const [x, y] of [
          [11, 23],
          [21, 19],
          [13, 13],
        ]) {
          ellipse(x, y, 7, 3);
          line([
            [x - 7, y],
            [x - 7, y + 4],
          ]);
          line([
            [x + 7, y],
            [x + 7, y + 4],
          ]);
          g.beginPath();
          g.ellipse(x, y + 4, 7, 3, 0, 0, Math.PI);
          g.stroke();
        }
      }
      if (i === 7) {
        for (const x of [10, 17, 23]) {
          line([
            [x - 3, 28],
            [x, 8],
            [x - 1, 4],
          ]);
          for (let y = 10; y < 24; y += 4) {
            line([
              [x - (y - 8) * 0.12, y + 4],
              [x - 4, y],
              [x - 1, y + 1],
            ]);
            line([
              [x - (y - 8) * 0.12, y + 4],
              [x + 4, y - 2],
              [x + 2, y + 2],
            ]);
          }
        }
      }
      if (i === 8) {
        head(16, 11);
        g.globalAlpha = 0.7;
        head(6, 9);
        head(26, 9);
      }
      if (i === 9) {
        line([
          [8, 29],
          [8, 3],
          [25, 6],
          [23, 20],
          [9, 17],
        ]);
        line([
          [10, 7],
          [22, 9],
        ]);
        line([
          [14, 8],
          [14, 15],
          [19, 13],
        ]);
        line([
          [5, 29],
          [12, 29],
        ]);
      }
      g.restore();
    }
    return c.toDataURL("image/png").split(",")[1];
  });
  await writeFile("assets/ui/engraved-v05.png", Buffer.from(png, "base64"));
} finally {
  await browser.close();
}
