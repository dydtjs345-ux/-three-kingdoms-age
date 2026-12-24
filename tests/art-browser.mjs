import { waitForAssets } from "./helpers/browser-assets.mjs";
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
const context = await browser.newContext({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 3,
  }),
  p = await context.newPage(),
  errors = [],
  checks = [];
p.on("pageerror", (e) => errors.push(String(e)));
async function settled() {
  await waitForAssets(p, { ready: ["terrain.tree.0"] });
  await p.evaluate(
    () =>
      new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  );
}
try {
  await p.goto(base + "/?test=1&legacy=1");
  await p.locator('[data-action=start][data-faction="0"]').click();
  await p.evaluate(() => window.__game.pauseWorld());
  await settled();
  const initial = await p.evaluate(async () => {
    const { assets } = await import("./src/resources.js?v=0.8.0"),
      { mapView } = await import("./src/presentation.js?v=0.8.0"),
      { buildLandscape } = await import("./src/graphics/world-art.js?v=0.8.0");
    const w = window.__game.world,
      before = JSON.stringify(w),
      v = mapView(w),
      landscape = buildLandscape(v);
    await assets.preload([
      "army.goguryeo",
      "army.baekje",
      "army.silla",
      "army.gaya",
      "army.yan",
      "army.tribes",
    ]);
    const c = document.createElement("canvas");
    c.width = c.height = 96;
    const g = c.getContext("2d"),
      sprites = [],
      transparent = [];
    for (const f of ["goguryeo", "baekje", "silla", "gaya", "yan", "tribes"]) {
      g.clearRect(0, 0, 96, 96);
      assets.draw(g, "army." + f, 0, 0, 96, 96);
      sprites.push(c.toDataURL());
      const pixels = g.getImageData(0, 0, 96, 96).data;
      let clear = 0,
        occupied = 0;
      for (let i = 3; i < pixels.length; i += 4) {
        if (pixels[i] < 16) clear++;
        if (pixels[i] > 128) occupied++;
      }
      transparent.push({ clear, occupied });
    }
    return {
      unchanged: JSON.stringify(w) === before,
      distinctSoldiers: new Set(sprites).size,
      transparent,
      treeVariants: new Set(
        landscape.objects.filter((o) => o.kind === "tree").map((o) => o.sprite),
      ).size,
      objects: landscape.objects.length,
      tracks: landscape.tracks.length,
      stats: assets.stats(),
      atlasSources: [...assets.images.keys()].filter((u) =>
        u.includes("world-atlas"),
      ).length,
      noPeacetimeMarkers: !window.__game.map.debug.markers.length,
      schema: w.version,
    };
  });
  assert.ok(initial.unchanged && initial.noPeacetimeMarkers);
  assert.equal(initial.schema, 5);
  assert.equal(initial.distinctSoldiers, 6);
  assert.equal(initial.treeVariants, 6);
  assert.equal(initial.atlasSources, 1);
  assert.ok(
    initial.transparent.every((v) => v.clear > 4000 && v.occupied > 900),
  );
  assert.ok(initial.stats.peakDecodedBytes <= initial.stats.budgetBytes);
  assert.deepEqual(initial.stats.failures, {});
  checks.push(
    "six 96px human-proportion faction sprites, transparency, shared source, state/RNG preserved, peacetime empty",
  );
  const overview = await p.evaluate(() => {
    const map = window.__game.map;
    map.reset();
    const sites = map.debug.objectOrder.filter(o => o.type === "settlement");
    return { total: sites.length, compact: sites.filter(o => o.compact).length,
      labeled: sites.filter(o => o.label).length,
      capital: sites.find(o => o.id === "gungnae") };
  });
  assert.equal(overview.total, 200);
  assert.ok(overview.compact >= 110 && overview.labeled <= 15);
  assert.ok(overview.capital && !overview.capital.compact && overview.capital.label);
  await p.screenshot({ scale: "css", path: `artifacts/${engine.name()}-village-overview.png` });
  checks.push("all villages remain visible as small roof clusters; only major sites have overview labels");
  await p.evaluate(() => {
    window.__game.map.focus("gungnae");
    window.__game.map.zoom(1.7);
  });
  await p.screenshot({
    scale: "css",
    path: `artifacts/${engine.name()}-art-landscape.png`,
  });
  const bounds = await p.evaluate(() => {
    const before = JSON.stringify(window.__game.world),
      map = window.__game.map;
    const started = performance.now();
    for (const s of window.__game.world.settlements) map.focus(s.id);
    map.focus("gungnae");
    return {
      unchanged: before === JSON.stringify(window.__game.world),
      cameraSweepMs: performance.now() - started,
      debug: map.debug,
    };
  });
  assert.ok(bounds.unchanged);
  assert.ok(
    bounds.debug.terrainCache.chunks <= 12 &&
      bounds.debug.art.settlements.entries <= 32,
  );
  assert.ok(bounds.debug.visibleObjects < initial.objects / 2);
  const frames = bounds.debug.frames;
  await p.waitForTimeout(200);
  assert.equal(await p.evaluate(() => window.__game.map.debug.frames), frames);
  checks.push(
    "200-settlement camera sweep, bounded caches, viewport/zoom culling and no idle redraw loop",
  );
  // Real muster command produces the representative; reserves never get sprites.
  const army = await p.evaluate(async () => {
    const { muster } = await import("./src/forces.js?v=0.8.0"),
      w = window.__game.world,
      s = w.settlements.find((s) => s.owner === w.player && s.manpower >= 50);
    const result = muster(w, w.player, {
      source: s.id,
      levies: 50,
      name: "근위 소집군",
    });
    if (!result.ok) throw Error(result.reason);
    window.__game.setWorld(w);
    window.__game.map.focus(s.id);
    window.__game.map.setArmy(result.armyId);
    return { id: result.armyId, source: s.id };
  });
  await settled();
  assert.ok(
    await p.evaluate(
      (id) =>
        window.__game.map.debug.markers.some(
          (m) => m.id === id && m.strength === 50,
        ),
      army.id,
    ),
  );
  await p.screenshot({
    scale: "css",
    path: `artifacts/${engine.name()}-art-muster.png`,
  });
  await p.locator("#saveBtn").click();
  const saved = await p.evaluate(() => JSON.stringify(window.__game.world));
  await p.locator("#loadBtn").click();
  assert.equal(
    await p.evaluate(() => JSON.stringify(window.__game.world)),
    saved,
  );
  checks.push(
    "actual muster marker, retained troop count and save/load schema4",
  );
  await p.locator("[data-nav=estate]").click();
  assert.ok(await p.locator("#sidebar").isVisible());
  await p.screenshot({
    scale: "css",
    path: `artifacts/${engine.name()}-art-panel.png`,
  });
  await p.locator("#panelClose").click();
  await p.setViewportSize({ width: 390, height: 844 });
  await p.evaluate(() => window.__game.map.focus("gungnae"));
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.screenshot({
    scale: "css",
    path: `artifacts/${engine.name()}-art-portrait.png`,
  });
  await p.setViewportSize({ width: 1440, height: 1000 });
  await p.evaluate(() => window.__game.map.reset());
  await p.screenshot({
    scale: "css",
    path: `artifacts/${engine.name()}-art-world.png`,
  });
  await p.evaluate(() => {
    window.__game.map.focus("gungnae");
    window.__game.map.zoom(1.4);
  });
  await p.screenshot({
    scale: "css",
    path: `artifacts/${engine.name()}-art-desktop.png`,
  });
  checks.push(
    "landscape/portrait/desktop layout, readable management panel and strategic/close LOD screenshots",
  );
  // Force the entire atlas to fail: usable coherent art, selection and turns survive.
  const fallback = await context.newPage();
  await fallback.addInitScript(() => localStorage.clear());
  let requests = 0;
  fallback.on("pageerror", (e) => errors.push(String(e)));
  await fallback.route("**/assets/terrain/*atlas-v05.png*", (r) => {
    requests++;
    return r.fulfill({ status: 404, body: "fixture: missing art" });
  });
  await fallback.goto(base + "/?test=1&legacy=1");
  await fallback.locator('[data-action=start][data-faction="0"]').click();
  await fallback.evaluate(() => window.__game.pauseWorld());
  await waitForAssets(fallback, { failuresAtLeast: 1 });
  await fallback.evaluate(() => {
    window.__game.map.focus("gungnae");
    window.__game.map.zoom(1.2);
  });
  await fallback.locator("#turnBtn").click();
  assert.equal(await fallback.evaluate(() => window.__game.world.turn), 1);
  const missing = await fallback.evaluate(async () => {
    const { worldFallbackStats } = await import(
      "./src/graphics/world-fallback.js?v=0.8.0"
    );
    return worldFallbackStats();
  });
  assert.ok(missing.entries > 0 && missing.entries <= 24);
  assert.ok(requests <= 2, "failed atlas was retried per frame");
  await fallback.screenshot({
    scale: "css",
    path: `artifacts/${engine.name()}-art-fallback.png`,
  });
  checks.push(
    "whole-atlas network failure uses bounded procedural art and keeps real turn progression working",
  );
  assert.deepEqual(errors, []);
  const report = {
    engine: engine.name(),
    passed: true,
    base,
    checks,
    initial,
    cache: bounds.debug.art,
    terrainCache: bounds.debug.terrainCache,
    cameraSweepMs: Math.round(bounds.cameraSweepMs),
    missing,
    errors,
    note: "Cloud headless mobile browser; physical iPhone FPS, OS memory and thermal behavior unmeasured.",
  };
  await writeFile(
    `artifacts/${engine.name()}-art-results.json`,
    JSON.stringify(report, null, 2),
  );
  console.log(report);
} finally {
  await browser.close();
}

// Verify the Silla campaign marker through the same browser matrix.
await import("./silla-world-browser.mjs");
