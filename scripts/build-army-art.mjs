// Technical sprite-sheet slicing only. Original generated artwork stays intact.
import { chromium } from "playwright";
import { readFile, writeFile } from "node:fs/promises";
const source = await readFile("assets/units/strategy/v05/source-sheet.png");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage();
  const sprites = await page.evaluate(
    async (data) => {
      const image = new Image();
      image.src = data;
      await image.decode();
      if (image.width !== 1536 || image.height !== 1024)
        throw Error("Expected 3 × 2 sheet of 512px cells");
      return Array.from({ length: 6 }, (_, index) => {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 96;
        const g = canvas.getContext("2d");
        g.imageSmoothingEnabled = false;
        g.drawImage(
          image,
          (index % 3) * 512,
          Math.floor(index / 3) * 512,
          512,
          512,
          0,
          0,
          96,
          96,
        );
        return canvas.toDataURL("image/png").split(",")[1];
      });
    },
    "data:image/png;base64," + source.toString("base64"),
  );
  for (const [index, faction] of [
    "goguryeo",
    "baekje",
    "silla",
    "gaya",
    "yan",
    "tribes",
  ].entries())
    await writeFile(
      `assets/units/strategy/v05/${faction}.png`,
      Buffer.from(sprites[index], "base64"),
    );
} finally {
  await browser.close();
}
