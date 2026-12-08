import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { existsSync } from "node:fs";
import { readFile, mkdir, writeFile } from "node:fs/promises";
const engine = process.env.BROWSER === "webkit" ? webkit : chromium;
const browser = await engine.launch({
  headless: true,
  ...(process.env.WEBKIT_EXECUTABLE
    ? { executablePath: process.env.WEBKIT_EXECUTABLE }
    : engine === chromium && existsSync("/usr/bin/chromium")
      ? { executablePath: "/usr/bin/chromium", args: ["--no-sandbox"] }
      : {}),
});
const base = (process.env.TEST_URL || "http://127.0.0.1:3000").replace(
  /\/$/,
  "",
);
await mkdir("artifacts", { recursive: true });
const ctx = await browser.newContext({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 3,
  }),
  page = await ctx.newPage(),
  errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
try {
  // Boot the actual app using the shipped optional six-group art pack.
  const pack = JSON.parse(
    await readFile("assets/manifest.example.json", "utf8"),
  );
  await page.route("**/assets/manifest.json", (r) => r.fulfill({ json: pack }));
  const oversized = Buffer.from(
    await readFile("tests/fixtures/assets/two-frames.png"),
  );
  oversized.writeUInt32BE(4096, 16);
  await page.route("**/assets/terrain/oversized-test.png*", (r) =>
    r.fulfill({ body: oversized, contentType: "image/png" }),
  );
  await page.goto(`${base}/?test=1`);
  await page.locator('[data-action=start][data-faction="0"]').click();
  await page.evaluate(() => window.__game.pauseWorld());
  await page.waitForFunction(async () => {
    const { assets } = await import("./src/resources.js?v=0.2-terrain-1");
    return (
      assets.ready("ui.menu.map") &&
      assets.ready("terrain.tree.0") &&
      assets.ready("building.farm")
    );
  });
  assert.equal(
    await page.locator('[data-asset="ui.menu.map"] canvas').count(),
    1,
  );
  await page.locator("[data-nav=estate]").click();
  assert.ok(await page.locator('[data-asset="building.farm"] canvas').count());
  const result = await page.evaluate(async () => {
    const { assets } = await import("./src/resources.js?v=0.2-terrain-1"),
      { AssetManager, browserImage } = await import(
        "./src/graphics/asset-manager.js?v=0.2-terrain-1"
      ),
      { createBattleRenderer } = await import(
        "./src/render.js?v=0.2-terrain-1"
      ),
      { battleView, mapView } = await import(
        "./src/presentation.js?v=0.2-terrain-1"
      ),
      { createBattle, stepBattle } = await import(
        "./src/battle.js?v=0.2-terrain-1"
      );
    const assert = (condition, message) => {
      if (!condition) throw Error(message);
    };
    const w = window.__game.world,
      b = createBattle(
        w,
        [w.armies[0]],
        [w.armies.find((a) => a.owner === "r4")],
        "xuantu",
      ),
      before = JSON.stringify(w);
    const canvas = document.createElement("canvas");
    canvas.style.cssText =
      "position:fixed;left:0;top:80px;width:320px;height:180px";
    document.body.append(canvas);
    const renderer = createBattleRenderer(canvas);
    await new Promise((r) => requestAnimationFrame(r));
    renderer.draw(battleView(b));
    await assets.preload(["unit.goguryeo.light", "effect.charge"]);
    stepBattle(b);
    renderer.draw(battleView(b));
    mapView(w, w.armies[0].id);
    assert(JSON.stringify(w) === before, "rendering changed campaign/RNG");
    canvas.remove();
    // Exact pixel tests exercise shared sheets and animation cropping via the native PNG loader.
    const manager = new AssetManager({
        baseURL: new URL("./assets/", location.href),
      }),
      fixture = new URL(
        "./tests/fixtures/assets/two-frames.png",
        location.href,
      );
    let requests = 0;
    manager.loader = async (u, t) => {
      requests++;
      return browserImage(fixture.href, t);
    };
    manager.configure({
      schemaVersion: 1,
      revision: "crop-test",
      assets: {
        "unit.shared.light": {
          src: "units/demo.png",
          frame: { width: 40, height: 40 },
          columns: 2,
          animations: {
            idle: { frames: [0], fps: 1 },
            advance: { frames: [0, 1], fps: 4 },
          },
        },
      },
    });
    await manager.preload(["unit.goguryeo.light", "unit.baekje.light"]);
    assert(requests === 1, "shared PNG decoded twice");
    const c = document.createElement("canvas");
    c.width = c.height = 40;
    const g = c.getContext("2d");
    manager.draw(g, "unit.goguryeo.light", 0, 0, 40, 40, {
      state: "advance",
      time: 0,
    });
    let pixel = Array.from(g.getImageData(20, 20, 1, 1).data);
    assert(pixel.join() === "239,32,48,255", "frame zero crop incorrect");
    manager.draw(g, "unit.baekje.light", 0, 0, 40, 40, {
      state: "advance",
      time: 0.25,
    });
    pixel = Array.from(g.getImageData(20, 20, 1, 1).data);
    assert(pixel.join() === "32,80,239,255", "frame one crop incorrect");
    const cropStats = manager.stats();
    manager.dispose();
    // PNG failure is isolated, recorded once and retains a usable procedural image.
    const invalid = new AssetManager({
      baseURL: new URL("./assets/", location.href),
    });
    invalid.configure({
      schemaVersion: 1,
      revision: "bad",
      assets: {
        "terrain.tree.0": {
          src: "terrain/missing-test.png",
          frame: { width: 96, height: 80 },
        },
      },
    });
    assert(
      (await invalid.request("terrain.tree.0")) === false,
      "missing image accepted",
    );
    let fallbackDrawn = false;
    invalid.draw(
      { drawImage: () => (fallbackDrawn = true) },
      "terrain.tree.0",
      0,
      0,
      96,
      80,
      { fallback: () => ({}) },
    );
    assert(fallbackDrawn, "fallback did not draw");
    const badStats = invalid.stats();
    invalid.dispose();
    let oversizedRejected = false;
    try {
      await browserImage(
        new URL("./assets/terrain/oversized-test.png", location.href),
        2000,
      );
    } catch (e) {
      oversizedRejected = e.message.includes("header exceeds");
    }
    assert(oversizedRejected, "oversized PNG was not rejected before decoding");
    return {
      cropStats,
      badStats,
      packStats: assets.stats(),
      canvasDPR:
        document.querySelector("#map").width /
        document.querySelector("#map").getBoundingClientRect().width,
    };
  });
  assert.ok(result.canvasDPR <= 1.51);
  assert.equal(result.cropStats.sources, 1);
  assert.equal(Object.keys(result.badStats.failures).length, 1);
  assert.equal(Object.keys(result.packStats.failures).length, 0);
  // Replacing terrain rebuilds the cached map, without a new turn or state mutation.
  await page.locator("#panelClose").click();
  const changed = await page.evaluate(async () => {
    const { assets } = await import("./src/resources.js?v=0.2-terrain-1");
    const before = JSON.stringify(window.__game.world),
      old = document.querySelector("#map").toDataURL();
    assets.configure({
      schemaVersion: 1,
      revision: "map-test",
      assets: {
        "terrain.tree.0": {
          src: "terrain/test.png",
          frame: { width: 40, height: 40 },
          columns: 2,
        },
      },
    });
    assets.loader = async () => {
      const image = new Image();
      image.src = new URL(
        "./tests/fixtures/assets/two-frames.png",
        location.href,
      );
      await image.decode();
      return image;
    };
    await assets.request("terrain.tree.0");
    await new Promise((r) =>
      requestAnimationFrame(() => requestAnimationFrame(r)),
    );
    return {
      pixels: old !== document.querySelector("#map").toDataURL(),
      sameState: before === JSON.stringify(window.__game.world),
      iconFallback: document.querySelector('[data-asset="ui.menu.map"]')
        .textContent,
    };
  });
  assert.ok(changed.pixels);
  assert.ok(changed.sameState);
  assert.equal(changed.iconFallback, "▦");
  await page.screenshot({ path: `artifacts/${engine.name()}-assets.png` });
  assert.deepEqual(errors, []);
  const report = {
    engine: engine.name(),
    passed: true,
    checks: [
      "six resource groups",
      "real PNG decode",
      "two-frame crop/animation pixels",
      "shared image reuse",
      "render leaves state/RNG unchanged",
      "missing PNG fallback",
      "cached map invalidation",
      "UI fallback restore",
      "DPR cap",
      "predecode oversized PNG rejection",
      "relative base path",
    ],
    ...result,
    errors,
  };
  await writeFile(
    `artifacts/${engine.name()}-assets-results.json`,
    JSON.stringify(report, null, 2),
  );
  console.log(report);
} finally {
  await browser.close();
}
