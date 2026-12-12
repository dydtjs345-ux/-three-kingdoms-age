// Normalize the original square 4×4 atlas to exact 256px resource cells.
import { chromium } from "playwright";
import { readFile, writeFile } from "node:fs/promises";
const source = await readFile("assets/terrain/source-fields-v05.png");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage();
  const png = await page.evaluate(
    async (data) => {
      const image = new Image();
      image.src = data;
      await image.decode();
      if (image.width !== image.height || image.width > 2048)
        throw Error("Expected a square source atlas");
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1024;
      const g = canvas.getContext("2d");
      g.imageSmoothingEnabled = false;
      g.drawImage(image, 0, 0, 1024, 1024);
      return canvas.toDataURL("image/png").split(",")[1];
    },
    "data:image/png;base64," + source.toString("base64"),
  );
  await writeFile(
    "assets/terrain/field-atlas-v05.png",
    Buffer.from(png, "base64"),
  );
} finally {
  await browser.close();
}
