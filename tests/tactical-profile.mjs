import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox"],
});
const result = {
  browser: await browser.version(),
  note: "Cloud Chromium mobile emulation, no iPhone/Safari hardware or thermal certification",
  cases: [],
};
await mkdir("artifacts", { recursive: true });
try {
  for (const [width, height, size] of [
    [844, 390, 300],
    [390, 844, 1000],
    [844, 390, 1000],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 3,
    });
    const page = await context.newPage(),
      errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(
      `${process.env.TEST_URL || "http://127.0.0.1:3000"}/?test=1`,
    );
    await page.locator('[data-action="start"][data-faction="0"]').click();
    await page.evaluate(async (size) => {
      const { initialBattle } = await import(
        "./tests/helpers/tactical-world.js?v=0.5.1"
      );
      const { makeUnit } = await import("./src/world.js?v=0.5.1");
      const { createBattle, stepBattle } = await import(
        "./src/battle.js?v=0.5.1"
      );
      const w = initialBattle();
      if (size !== 300) {
        const types = [
          "spear",
          "archer",
          "lightCav",
          "heavy",
          "sword",
          "horseArcher",
          "ironSpear",
          "eliteBow",
          "gaema",
          "hwarang",
        ];
        for (const a of w.armies) {
          a.units = [];
          for (let i = 0; i < size / 100; i++)
            a.units.push(
              makeUnit(w, types[i % types.length], a.location, {
                owner: a.owner,
              }),
            );
        }
        w.pendingBattle = createBattle(
          w,
          [w.armies[0]],
          [w.armies[1]],
          "hanseong",
        );
      }
      while (w.pendingBattle.time < 15 && !w.pendingBattle.finished)
        stepBattle(w.pendingBattle);
      window.__game.setWorld(w);
      window.__game.pauseWorld();
      window.__game.handleBattles();
    }, size);
    await page.waitForFunction(
      () => !document.querySelector("#battleCanvas").dataset.tacticalLoading,
    );
    const quota = await page.evaluate(async () => {
      const { save, deserialize, serialize } = await import(
        "./src/save.js?v=0.5.1"
      );
      const { finishBattle } = await import("./src/battle.js?v=0.5.1");
      const w = window.__game.world,
        copy = deserialize(serialize(w));
      finishBattle(copy.pendingBattle);
      w.lastBattle = copy.pendingBattle;
      // Peak realistic case: retained last battle plus a new large pending battle.
      save(w);
      const raw = localStorage.getItem("age-of-dynasties-v1");
      return {
        characters: raw.length,
        utf16Bytes: raw.length * 2,
        roundtrip: serialize(deserialize(raw)) === raw,
      };
    });
    assert(quota.roundtrip);
    await page.evaluate(() => {
      window.__tacticalCosts = { fixed: [], draw: [], restore: [] };
      const wrap = (object, key, bucket) => {
        const fn = object[key];
        object[key] = function (...args) {
          const start = performance.now();
          try {
            return fn.apply(this, args);
          } finally {
            window.__tacticalCosts[bucket].push(performance.now() - start);
          }
        };
      };
      wrap(BattleEngine.prototype, "_fixed", "fixed");
      wrap(BattleRenderer.prototype, "draw", "draw");
      wrap(BattleEngine, "restore", "restore");
    });
    const timing = await page.evaluate(async () => {
      const intervals = [];
      let prior = 0;
      for (let i = 0; i < 110; i++) {
        const t = await new Promise((r) => requestAnimationFrame(r));
        if (i >= 20) intervals.push(t - prior);
        prior = t;
      }
      intervals.sort((a, b) => a - b);
      const costs = {};
      for (const [k, v] of Object.entries(window.__tacticalCosts)) {
        v.sort((a, b) => a - b);
        costs[k] = {
          samples: v.length,
          p95: v[Math.floor(v.length * 0.95)] ?? 0,
        };
      }
      return {
        costs,
        samples: intervals.length,
        avgFps: 1000 / (intervals.reduce((a, b) => a + b) / intervals.length),
        frameMsMedian: intervals[45],
        frameMsP95: intervals[85],
        time: window.__game.world.pendingBattle.time,
      };
    });
    await page.locator("#pauseBattle").click();
    await page.locator('[data-camera="focus"]').click();
    await page.screenshot({
      path: `artifacts/tactical-profile-${width}-${size}.png`,
    });
    const layout = await page.evaluate(() => ({
      canvas: [battleCanvas.clientWidth, battleCanvas.clientHeight],
      backing: [battleCanvas.width, battleCanvas.height],
      bottom: battleBottom.getBoundingClientRect().bottom,
      viewport: innerHeight,
    }));
    assert(layout.bottom <= height + 1);
    assert.deepEqual(errors, []);
    result.cases.push({
      width,
      height,
      sizePerSide: size,
      dpr: 3,
      quota,
      timing,
      layout,
      errors,
    });
    await context.close();
  }
  await writeFile(
    "artifacts/tactical-profile.json",
    JSON.stringify(result, null, 2),
  );
  console.log(JSON.stringify(result, null, 2));
} finally {
  await browser.close();
}
