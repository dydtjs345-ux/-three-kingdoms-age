import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { existsSync } from "node:fs";
import { mkdir, writeFile, readFile } from "node:fs/promises";
const engine = process.env.BROWSER === "webkit" ? webkit : chromium,
  browser = await engine.launch({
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
const errors = [],
  checks = [],
  reports = [];
async function open(role = "r", viewport = { width: 844, height: 390 }) {
  const ctx = await browser.newContext({
      viewport,
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 3,
    }),
    p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.goto(`${base}/?test=1&legacy=1`);
  await p.locator("#rulerMode").selectOption(role);
  await p.locator('[data-action=start][data-faction="0"]').click();
  await p.evaluate(() => window.__game.pauseWorld());
  return { ctx, p };
}
async function nav(p, name) {
  await p.locator(`[data-nav=${name}]`).click();
}
try {
  const { ctx, p } = await open();
  try {
    assert.equal(await p.evaluate(() => window.__game.world.armies.length), 0);
    assert.equal(
      await p.evaluate(() => window.__game.world.settlements.length),
      200,
    );
    assert.equal(await p.locator(".map-heading").count(), 0);
    assert.equal(
      await p.evaluate(() => window.__game.map.debug.markers.length),
      0,
    );
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
    );
    checks.push(
      "200 sites and no field armies at start",
      "map title removed and no page overflow",
    );
    await p.locator("#modeToggle").click();
    assert.equal(await p.locator("[data-mode=terrain]").isVisible(), false);
    await p.locator("#modeToggle").click();
    for (const mode of [
      "political",
      "holdings",
      "resources",
      "terrain",
      "military",
    ]) {
      await p.locator(`[data-mode=${mode}]`).click();
      assert.equal(await p.evaluate(() => window.__game.map.mode), mode);
    }
    checks.push("5 working collapsible map modes");
    const perf = await p.evaluate(() => {
      const start = performance.now(),
        samples = [];
      for (const id of [
        "hanseong",
        "wolseong",
        "gimhae",
        "longcheng",
        "buyeo",
        "gungnae",
      ]) {
        const t = performance.now();
        window.__game.map.focus(id);
        samples.push(performance.now() - t);
      }
      return {
        samplesMs: samples,
        totalMs: performance.now() - start,
        debug: window.__game.map.debug,
      };
    });
    assert.ok(perf.debug.terrainCache.bytes <= 17 * 1024 * 1024);
    assert.ok(perf.debug.terrainCache.chunks <= 12);
    assert.ok(perf.debug.visibleObjects < 400);
    assert.deepEqual(perf.debug.mapSize, [5808, 4550]);
    assert.deepEqual(perf.debug.tileSize, [96, 48]);
    checks.push("viewport chunks bounded and offscreen objects culled");
    await nav(p, "army");
    await p.locator("[data-tab=recruit]").click();
    await p.locator("#trainCount").fill("50");
    const before = await p.evaluate(() => ({
      gold: window.__game.world.characters[0].treasury,
      men: window.__game.world.settlements[0].manpower,
      reserve: window.__game.world.settlements[0].forces.reserve.reduce(
        (n, u) => n + u.strength,
        0,
      ),
    }));
    await p.locator("[data-action=recruit][data-type=light]").click();
    assert.equal(
      await p.evaluate(() => window.__game.world.characters[0].treasury),
      before.gold - 75,
    );
    assert.equal(
      await p.evaluate(() => window.__game.world.settlements[0].manpower),
      before.men - 50,
    );
    await p.locator("#panelClose").click();
    await p.locator("#turnBtn").click();
    assert.equal(await p.evaluate(() => window.__game.world.armies.length), 0);
    assert.equal(
      await p.evaluate(() =>
        window.__game.world.settlements[0].forces.reserve.reduce(
          (n, u) => n + u.strength,
          0,
        ),
      ),
      before.reserve + 50,
    );
    checks.push(
      "50 trained soldiers stay internal, real money/manpower deductions",
    );
    await nav(p, "army");
    await p.locator("[data-tab=army]").click();
    const g = await p.evaluate(() =>
      window.__game.world.settlements[0].forces.garrison.reduce(
        (n, u) => n + u.strength,
        0,
      ),
    );
    await p.locator("[data-action=garrison][data-type=spear]").click();
    assert.equal(
      await p.evaluate(() =>
        window.__game.world.settlements[0].forces.garrison.reduce(
          (n, u) => n + u.strength,
          0,
        ),
      ),
      g + 25,
    );
    assert.equal(await p.evaluate(() => window.__game.world.armies.length), 0);
    checks.push("garrison transfer has no map sprite");
    await p.locator("[data-action=openMuster]").click();
    await p.locator("[data-force-count=light]").fill("50");
    await p.locator("#musterLevies").fill("25");
    await p.locator("#musterCommander").selectOption("h0");
    await p.locator("#musterRally").selectOption("pyongyang");
    await p.locator("[data-action=confirmMuster]").click();
    const id = await p.evaluate(() => window.__game.world.armies[0].id);
    assert.equal(await p.evaluate(() => window.__game.world.armies.length), 1);
    assert.equal(
      await p.evaluate(() =>
        window.__game.world.armies[0].units.reduce((n, u) => n + u.strength, 0),
      ),
      75,
    );
    assert.equal(
      await p.evaluate(() => window.__game.world.armies[0].location),
      "gungnae",
    );
    assert.equal(
      await p.evaluate(() => window.__game.world.armies[0].commander),
      "h0",
    );
    assert.equal(
      await p.evaluate(() => window.__game.map.debug.markers.length),
      1,
    );
    checks.push(
      "partial mixed muster creates one real corps with chosen commander",
    );
    for (
      let i = 0;
      i < 50 &&
      (await p.evaluate(
        () =>
          window.__game.world.armies[0].tileId !==
          window.__game.world.settlements.find((s) => s.id === "pyongyang")
            .centerTileId,
      ));
      i++
    )
      await p.locator("#turnBtn").click();
    assert.equal(
      await p.evaluate(() => window.__game.world.armies[0].location),
      "pyongyang",
    );
    await nav(p, "army");
    await p.locator("#holdingSelect").selectOption("pyongyang");
    await p.locator("[data-tab=army]").click();
    await p.locator(`[data-action=standDown][data-army="${id}"]`).click();
    assert.equal(await p.evaluate(() => window.__game.world.armies.length), 1);
    assert.match(await p.locator("#toast").innerText(), /본거지/);
    await p.locator(`[data-action=returnHome][data-army="${id}"]`).click();
    await p.locator("#panelClose").click();
    for (
      let i = 0;
      i < 50 &&
      (await p.evaluate(
        () =>
          window.__game.world.armies[0].tileId !==
          window.__game.world.settlements[0].centerTileId,
      ));
      i++
    )
      await p.locator("#turnBtn").click();
    assert.equal(
      await p.evaluate(() => window.__game.world.armies[0].location),
      "gungnae",
    );
    checks.push("rally movement and remote demobilization prevention");
    await nav(p, "army");
    await p.locator("#holdingSelect").selectOption("gungnae");
    await p.locator("[data-tab=army]").click();
    const standing = await p.evaluate(() =>
      window.__game.world.settlements[0].forces.reserve
        .filter((u) => u.type === "light")
        .reduce((n, u) => n + u.strength, 0),
    );
    await p.locator(`[data-action=standDown][data-army="${id}"]`).click();
    assert.equal(await p.evaluate(() => window.__game.world.armies.length), 0);
    assert.equal(
      await p.evaluate(() =>
        window.__game.world.settlements[0].forces.reserve
          .filter((u) => u.type === "light")
          .reduce((n, u) => n + u.strength, 0),
      ),
      standing + 50,
    );
    assert.equal(
      await p.evaluate(() => window.__game.map.debug.markers.length),
      0,
    );
    checks.push(
      "safe home demobilization removes sprite and restores trained survivors",
    );
    await p.locator("#saveBtn").click();
    const saved = await p.evaluate(() => JSON.stringify(window.__game.world));
    await p.reload();
    await p.locator('[data-action="continueCampaign"]').click();
    assert.equal(
      await p.evaluate(() => JSON.stringify(window.__game.world)),
      saved,
    );
    checks.push("v4 save/load full roundtrip");
    await p.screenshot({
      path: `artifacts/${engine.name()}-foundation-forces.png`,
    });
    reports.push({ viewport: "844x390", performance: perf });
  } catch (e) {
    await p.screenshot({
      path: `artifacts/${engine.name()}-foundation-failure.png`,
    });
    throw e;
  } finally {
    await ctx.close();
  }
  const village = await open("m", { width: 390, height: 844 });
  try {
    const p = village.p;
    assert.equal(await p.evaluate(() => window.__game.world.player), "m0");
    const data = await p.evaluate(() => {
      const w = window.__game.world,
        s = w.settlements.find((s) => s.administrator === w.player);
      return {
        id: s.id,
        owner: s.owner,
        admin: s.administrator,
        pop: s.population,
        gold: w.characters.find((c) => c.id === w.player).treasury,
      };
    });
    assert.notEqual(data.owner, data.admin);
    await nav(p, "estate");
    await p.locator("[data-action=invest]").click();
    assert.equal(
      await p.evaluate(
        (id) =>
          window.__game.world.settlements.find((s) => s.id === id).population,
        data.id,
      ),
      data.pop + 75,
    );
    await p.locator("[data-action=promote]").click();
    assert.equal(
      await p.evaluate(
        (id) =>
          window.__game.world.settlements.find((s) => s.id === id).slots.length,
        data.id,
      ),
      4,
    );
    assert.equal(await p.evaluate(() => window.__game.world.armies.length), 0);
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
    );
    checks.push(
      "village administrator can invest/promote peacefully, ownership stays separate",
    );
    await p.screenshot({
      path: `artifacts/${engine.name()}-foundation-village.png`,
    });
  } finally {
    await village.ctx.close();
  }
  // Verify actual legacy file import preserves troops and visibly explains conversion.
  const imported = await open("r");
  try {
    const p = imported.p;
    await p.locator("#helpBtn").click();
    await p
      .locator("#importFile")
      .setInputFiles("tests/fixtures/v02-auto-armies.json");
    await p.waitForFunction(
      () => window.__game.world.migration?.returnedTroops === 7200,
    );
    assert.equal(await p.evaluate(() => window.__game.world.version), 5);
    assert.equal(await p.evaluate(() => window.__game.world.armies.length), 0);
    assert.equal(
      await p.evaluate(() => window.__game.world.migration.returnedTroops),
      7200,
    );
    await nav(p, "records");
    assert.match(await p.locator("#panel").innerText(), /7,?200|7200/);
    checks.push(
      "actual v2 file import converts 7200 troops with visible migration record",
    );
  } finally {
    await imported.ctx.close();
  }
  assert.deepEqual(errors, []);
  const report = {
    engine: engine.name(),
    passed: true,
    checks,
    reports,
    errors,
    note: "Cloud headless browser timing and managed canvas/cache estimates; not an iPhone FPS or OS memory measurement.",
  };
  await writeFile(
    `artifacts/${engine.name()}-foundation-results.json`,
    JSON.stringify(report, null, 2),
  );
  console.log(report);
} finally {
  await browser.close();
}
