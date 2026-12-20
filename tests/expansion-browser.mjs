import assert from "node:assert/strict";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { chromium, webkit } from "playwright";
const engine = process.env.BROWSER === "webkit" ? webkit : chromium;
const browser = await engine.launch({
  headless: true,
  ...(engine === chromium ? { args: ["--no-sandbox"] } : {}),
});
const base = process.env.TEST_URL || "http://127.0.0.1:3000";
await mkdir("artifacts", { recursive: true });
const results = [];
try {
  for (const [name, width, height] of [
    ["portrait", 390, 844],
    ["landscape", 844, 390],
    ["desktop", 1440, 1000],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      hasTouch: width < 1000,
      isMobile: width < 1000,
      deviceScaleFactor: 2,
    });
    const p = await context.newPage(),
      errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    await p.goto(base + "/?test=1&legacy=1");
    await p.locator("#rulerMode").selectOption("l");
    await p.locator('[data-action=start][data-faction="6"]').click();
    await p.waitForFunction(() => window.__game.world.player === "l6");
    const initial = await p.evaluate(() => {
      const w = window.__game.world;
      return {
        version: w.version,
        provinces: w.regions.length,
        cities: w.settlements.length,
        villages: w.villages.length,
        armies: w.armies.length,
        saved: localStorage.getItem("age-of-dynasties-v1")?.length,
        overflow: document.documentElement.scrollWidth > innerWidth,
      };
    });
    assert.deepEqual(
      [initial.provinces, initial.cities, initial.villages],
      [50, 200, 1000],
    );
    assert.equal(initial.version, 5);
    assert.equal(initial.armies, 0);
    assert.ok(initial.saved > 1000000);
    assert.equal(initial.overflow, false);
    await p.evaluate(() => window.__game.setPanel("estate"));
    const fundsBefore = await p.evaluate(() => {
      const w = window.__game.world,
        s = w.settlements.find((s) => s.owner === w.player);
      return {
        id: s.id,
        total:
          s.treasury + w.characters.find((c) => c.id === w.player).treasury,
      };
    });
    await p.locator('[data-action=fundEstate][data-amount="100"]').click();
    assert.equal(
      await p.evaluate(({ id }) => {
        const w = window.__game.world,
          s = w.settlements.find((s) => s.id === id);
        return (
          s.treasury + w.characters.find((c) => c.id === w.player).treasury
        );
      }, fundsBefore),
      fundsBefore.total,
    );
    await p.evaluate(() => window.__game.setPanel("diplomacy"));
    assert.equal(await p.locator("[data-action=alliance]:enabled").count(), 0);
    assert.equal(await p.locator("[data-action=war]:enabled").count(), 0);
    assert.ok((await p.locator("[data-action=gift]:enabled").count()) > 0);
    await p.evaluate(() => {
      window.__game.setPanel("map");
      window.__game.map.focus("site:yamato");
      window.__game.map.zoom(1.8);
    });
    await p.waitForTimeout(1000);
    await p.screenshot({
      path: `artifacts/${engine.name()}-expansion-${name}.png`,
    });
    const near = await p.evaluate(() => {
      const d = window.__game.map.debug;
      return {
        villages: d.objectOrder.filter((o) => o.type === "village").length,
        cache: d.terrainCache,
        visible: d.hex.visible,
      };
    });
    assert.ok(near.villages > 0);
    assert.ok(near.visible < 500);
    await p.evaluate(() => window.__game.map.reset());
    assert.equal(
      await p.evaluate(
        () =>
          window.__game.map.debug.objectOrder.filter(
            (o) => o.type === "village",
          ).length,
      ),
      0,
    );
    const sweep = await p.evaluate(async () => {
      const times = [],
        g = window.__game;
      for (const id of [
        "gungnae",
        "site:yamato",
        "site:kagoshima",
        "site:qiqihar",
        "hanseong",
        "site:izumo",
        "gimhae",
        "buyeo",
      ]) {
        const t = performance.now();
        g.map.focus(id);
        await new Promise(requestAnimationFrame);
        times.push(performance.now() - t);
      }
      return { times, cache: g.map.debug.terrainCache };
    });
    await p.reload();
    await p.locator("[data-action=continueCampaign]").click();
    await p.waitForFunction(() => window.__game.world.player === "l6");
    assert.equal(
      await p.evaluate(() => window.__game.world.villages.length),
      1000,
    );
    // Use the real main v4 fixture through the actual Continue -> save path.
    const raw = gunzipSync(
      await readFile(new URL("./fixtures/v04-world.json.gz", import.meta.url)),
    ).toString();
    await p.evaluate(
      (raw) => localStorage.setItem("age-of-dynasties-v1", raw),
      raw,
    );
    await p.reload();
    await p.locator("[data-action=continueCampaign]").click();
    await p.evaluate(async () => {
      const { save } = await import("./src/save.js?v=0.7.0");
      await save(window.__game.world);
    });
    const migration = await p.evaluate(async () => {
      const { readUpgradeBackup, load } = await import("./src/save.js?v=0.7.0");
      const backup = await readUpgradeBackup();
      return {
        backup: JSON.parse(backup).version,
        cities: load().settlements.length,
        edition: load().worldEdition,
      };
    });
    assert.deepEqual(migration, {
      backup: 4,
      cities: 132,
      edition: "legacy-preserved",
    });
    assert.deepEqual(errors, []);
    results.push({ name, initial, near, sweep, migration, errors });
    await context.close();
  }
  await writeFile(
    `artifacts/${engine.name()}-expansion-results.json`,
    JSON.stringify({ engine: engine.name(), results }, null, 2),
  );
  console.log(
    JSON.stringify({
      engine: engine.name(),
      passed: true,
      viewports: results.length,
    }),
  );
} finally {
  await browser.close();
}
