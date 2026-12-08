import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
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
async function tapPoint(point) {
  const box = await page.locator("#map").boundingBox();
  await page.touchscreen.tap(box.x + point.x, box.y + point.y);
}
try {
  await page.goto(`${base}/?test=1`);
  await page.locator('[data-action=start][data-faction="0"]').click();
  await page.evaluate(() => window.__game.pauseWorld());
  await page.waitForFunction(async () => {
    const { assets } = await import("./src/resources.js?v=0.2-terrain-1");
    return (
      assets.ready("terrain.grass") &&
      assets.ready("terrain.tree.0") &&
      assets.ready("army.goguryeo") &&
      !assets.stats().loading &&
      !assets.stats().queued
    );
  });
  const terrain = await page.evaluate(async () => {
    const { assets } = await import("./src/resources.js?v=0.2-terrain-1"),
      { groundTiles, riverTiles, DIRECTIONS } = await import(
        "./src/graphics/terrain-layout.js?v=0.2-terrain-1"
      ),
      { RIVERS, project } = await import("./src/geography.js?v=0.2-terrain-1"),
      { soldierSprite } = await import("./src/render.js?v=0.2-terrain-1");
    await assets.preload(Object.keys(assets.manifest.assets));
    const c = document.createElement("canvas");
    c.width = 320;
    c.height = 192;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    for (const t of groundTiles(320, 192))
      assets.draw(g, "terrain.grass", t.x - 32, t.y - 16, 64, 32);
    const pixels = g.getImageData(32, 32, 256, 128).data;
    let holes = 0;
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] !== 255) holes++;
    // Registered river PNGs meet exactly at opposite screen-diamond edges.
    const rivers = riverTiles(RIVERS.map((r) => r.points.map(project))),
      map = new Map(rivers.map((t) => [`${t.i},${t.j}`, t]));
    let connections = 0;
    for (const t of rivers)
      for (const d of DIRECTIONS)
        if (t.mask & d.bit) {
          const n = map.get(`${t.i + d.di},${t.j + d.dj}`);
          if (!(n?.mask & d.opposite)) throw Error("river reciprocal mismatch");
          connections++;
        }
    const steps = [
      { bit: 1, dx: 32, dy: -16, other: 4 },
      { bit: 2, dx: 32, dy: 16, other: 8 },
      { bit: 4, dx: -32, dy: 16, other: 1 },
      { bit: 8, dx: -32, dy: -16, other: 2 },
    ];
    let waterEdges = 0;
    for (let mask = 1; mask < 16; mask++)
      for (const d of steps)
        if (mask & d.bit) {
          g.clearRect(0, 0, 320, 192);
          assets.draw(
            g,
            "terrain.river." + mask.toString(16).padStart(2, "0"),
            32,
            24,
            64,
            32,
          );
          assets.draw(
            g,
            "terrain.river." + d.other.toString(16).padStart(2, "0"),
            32 + d.dx,
            24 + d.dy,
            64,
            32,
          );
          const image = g.getImageData(0, 0, 128, 80).data,
            seen = new Uint8Array(128 * 80),
            queue = [40 * 128 + 64];
          seen[queue[0]] = 1;
          for (let at = 0; at < queue.length; at++) {
            const n = queue[at],
              x = n % 128,
              y = Math.floor(n / 128);
            for (const [dx, dy] of [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ]) {
              const xx = x + dx,
                yy = y + dy,
                id = yy * 128 + xx;
              if (xx < 0 || xx >= 128 || yy < 0 || yy >= 80 || seen[id])
                continue;
              const pixel = id * 4;
              if (image[pixel + 2] > image[pixel] && image[pixel + 3] > 200) {
                seen[id] = 1;
                queue.push(id);
              }
            }
          }
          if (!seen[(40 + d.dy) * 128 + 64 + d.dx])
            throw Error("PNG river seam disconnect " + mask + "/" + d.bit);
          waterEdges++;
        }
    const tactical = soldierSprite("gaema", "goguryeo"),
      factions = ["goguryeo", "baekje", "silla", "gaya", "yan", "tribes"],
      sprites = new Set();
    for (const id of factions) {
      g.clearRect(0, 0, 320, 192);
      assets.draw(g, "army." + id, 0, 0, 96, 96);
      sprites.add(c.toDataURL());
    }
    const debug = window.__game.map.debug;
    return {
      holes,
      connections,
      waterEdges,
      riverCells: rivers.length,
      stats: assets.stats(),
      distinctFactions: sprites.size,
      tactical: [tactical.width, tactical.height],
      depthOrdered: debug.objectOrder.every(
        (o, i, all) => !i || all[i - 1].y <= o.y,
      ),
      markers: debug.markers.length,
      sourceFrames: factions.map((id) => assets.resolve("army." + id).frame),
    };
  });
  assert.equal(terrain.holes, 0);
  assert.equal(terrain.distinctFactions, 6);
  assert.deepEqual(terrain.tactical, [40, 40]);
  assert.ok(terrain.depthOrdered);
  assert.ok(terrain.connections > 0);
  assert.equal(terrain.waterEdges, 32);
  for (const frame of terrain.sourceFrames)
    assert.deepEqual(frame, { width: 96, height: 96 });
  assert.equal(Object.keys(terrain.stats.failures).length, 0);
  const zoomViews = [];
  for (const factor of [0.45, 2, 2]) {
    await page.evaluate((f) => window.__game.map.zoom(f), factor);
    zoomViews.push(await page.locator("#map").evaluate((c) => c.toDataURL()));
  }
  assert.equal(new Set(zoomViews).size, 3);
  await page.screenshot({ path: `artifacts/${engine.name()}-terrain-map.png` });
  // A controlled slow friendly leg exercises fractional movement, actual touches and saved retargeting.
  await page.evaluate(async () => {
    const { createWorld } = await import("./src/world.js?v=0.2-terrain-1");
    const w = createWorld();
    w.wars = {};
    w.characters.forEach((c) => (c.treasury = 0));
    w.characters[0].treasury = 1e6;
    w.movementRules = { baseSpeed: 40 };
    window.__game.setWorld(w);
    window.__game.map.focus("gungnae");
  });
  const id = await page.evaluate(() => window.__game.world.armies[0].id),
    selectArmy = async () => {
      const p = await page.evaluate(
        (id) => window.__game.map.armyScreenPoint(id),
        id,
      );
      assert.ok(p);
      await tapPoint(p);
    };
  await selectArmy();
  assert.equal(
    await page.evaluate(() => window.__game.map.debug.activeArmy),
    id,
  );
  await page.evaluate(() => window.__game.map.focus("pyongyang"));
  assert.equal(await page.locator("#armyCommand").isVisible(), true);
  await tapPoint(
    await page.evaluate(() => window.__game.map.screenPoint("pyongyang")),
  );
  assert.match(await page.locator("#modalContent").innerText(), /예상 \d+턴/);
  const preview = await page.evaluate(
    () => window.__game.world.armies[0].order,
  );
  assert.equal(preview, null);
  await page.locator("[data-action=confirmMarch]").click();
  const initial = await page.evaluate(
    () => window.__game.world.armies[0].order,
  );
  assert.ok(initial.total > 2);
  assert.equal(initial.destination, "pyongyang");
  await page.locator("#turnBtn").click();
  await page.waitForFunction(() => window.__game.map.debug.animations > 0);
  const during = await page.evaluate(() => window.__game.map.debug.frames);
  await page.waitForTimeout(550);
  const after = await page.evaluate(() => ({
    debug: window.__game.map.debug,
    order: window.__game.world.armies[0].order,
    location: window.__game.world.armies[0].location,
  }));
  assert.equal(after.debug.animations, 0);
  assert.ok(after.debug.frames > during);
  assert.equal(after.order.remaining, initial.remaining - 1);
  assert.equal(after.location, "gungnae");
  const frozen = after.debug.frames;
  await page.waitForTimeout(150);
  assert.equal(
    await page.evaluate(() => window.__game.map.debug.frames),
    frozen,
    "map redraws after animation stopped",
  );
  await page.locator("[data-action=march]").click();
  await page.evaluate(() => window.__game.map.focus("hwando"));
  await tapPoint(
    await page.evaluate(() => window.__game.map.screenPoint("hwando")),
  );
  await page.locator("#modal").waitFor({ state: "visible" });
  assert.match(
    await page.locator("#modalContent").innerText(),
    /진행 중인 구간/,
  );
  await page.locator("[data-action=confirmMarch]").click();
  const redirected = await page.evaluate(
    () => window.__game.world.armies[0].order,
  );
  assert.equal(redirected.remaining, after.order.remaining);
  assert.equal(redirected.to, "pyongyang");
  assert.equal(redirected.destination, "hwando");
  assert.ok(redirected.route.includes("hwando"));
  await page.locator("#saveBtn").click();
  await page.reload();
  await page.waitForFunction(
    () => window.__game?.world.armies[0].order?.destination === "hwando",
  );
  assert.deepEqual(
    await page.evaluate(() => window.__game.world.armies[0].order),
    redirected,
  );
  assert.equal(
    await page.evaluate(() => window.__game.map.debug.animations),
    0,
    "loading must not replay turn animation",
  );
  await selectArmy();
  await page.locator("[data-action=cancelMarch]").click();
  const canceled = await page.evaluate(
    () => window.__game.world.armies[0].order,
  );
  assert.equal(canceled.stopAfterLeg, true);
  assert.equal(canceled.route.length, 0);
  for (let i = 0; i < canceled.remaining; i++)
    await page.locator("#turnBtn").click();
  assert.equal(
    await page.evaluate(() => window.__game.world.armies[0].order),
    null,
  );
  assert.equal(
    await page.evaluate(() => window.__game.world.armies[0].location),
    "pyongyang",
  );
  await page.waitForTimeout(550);
  await page.screenshot({ path: `artifacts/${engine.name()}-army-march.png` });
  assert.deepEqual(errors, []);
  const report = {
    engine: engine.name(),
    passed: true,
    checks: [
      "diamond alpha seams",
      "all 15 river PNG edge masks",
      "reciprocal geographic rivers",
      "foot-depth sort",
      "6 distinct 96px representatives",
      "40px tactical sprites preserved",
      "zoom",
      "real army touch/ETA preview",
      "turn interpolation stops",
      "saved remaining path and budget",
      "retarget retains progress",
      "cancel finishes current leg",
    ],
    terrain,
    errors,
  };
  await writeFile(
    `artifacts/${engine.name()}-terrain-results.json`,
    JSON.stringify(report, null, 2),
  );
  console.log(report);
} catch (error) {
  await page.screenshot({
    path: `artifacts/${engine.name()}-terrain-failure.png`,
  });
  throw error;
} finally {
  await browser.close();
}
