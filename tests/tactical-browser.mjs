import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
const engine = process.env.BROWSER === "webkit" ? webkit : chromium;
const browser = await engine.launch({
  headless: true,
  ...(engine === chromium
    ? { executablePath: "/usr/bin/chromium", args: ["--no-sandbox"] }
    : {}),
});
const base = process.env.TEST_URL || "http://127.0.0.1:3000";
const results = [];
await mkdir("artifacts", { recursive: true });
try {
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 3,
    });
    const page = await context.newPage(),
      errors = [],
      requests = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("request", (r) => {
      if (r.url().includes("/assets/tactical/sasha/"))
        requests.push(new URL(r.url()).pathname);
    });
    await page.goto(`${base}/?test=1`);
    await page.locator('[data-action="start"][data-faction="0"]').click();
    await page.evaluate(async () => {
      window.__game.pauseWorld();
      const { initialBattle } = await import(
        "./tests/helpers/tactical-world.js?v=0.5.1"
      );
      window.__game.setWorld(initialBattle());
      window.__game.handleBattles();
    });
    await page.waitForFunction(
      () => window.__game.world.pendingBattle?.time > 1,
    );
    await page.waitForFunction(
      () => !document.querySelector("#battleCanvas").dataset.tacticalLoading,
    );
    await page.locator("#pauseBattle").click();
    assert.equal(await page.locator("#orderType,#issue,#orderUnit").count(), 0);
    assert(requests.some((p) => p.endsWith("units-goguryeo.png")));
    assert(requests.some((p) => p.endsWith("units-baekje.png")));
    const before = await page.evaluate(() =>
      JSON.stringify(window.__game.world),
    );
    await page.locator('[data-camera="focus"]').click();
    await page.locator('[data-camera="in"]').click();
    const canvas = page.locator("#battleCanvas"),
      box = await canvas.boundingBox();
    await page.touchscreen.tap(
      box.x + box.width * 0.5,
      box.y + box.height * 0.5,
    );
    assert.match(await page.locator("#unitInspect").innerText(), /사기/);
    assert.equal(
      await page.evaluate(() => JSON.stringify(window.__game.world)),
      before,
    );
    await page.screenshot({
      path: `artifacts/${engine.name()}-tactical-${width}.png`,
    });
    // Persist the paused, actual campaign battle, reload through production New/Continue.
    await page.evaluate(async () => {
      const { save } = await import("./src/save.js?v=0.5.1");
      save(window.__game.world);
    });
    const time = await page.evaluate(
      () => window.__game.world.pendingBattle.time,
    );
    await page.reload();
    await page.locator('[data-action="continueCampaign"]').click();
    await page.waitForFunction(
      (t) => window.__game.world.pendingBattle.time >= t,
      time,
    );
    await page.locator('[data-action="resolveBattle"]').click();
    await page
      .locator('[data-action="acceptBattle"]')
      .waitFor({ state: "visible", timeout: 60000 });
    assert.match(await page.locator("#battleBottom").innerText(), /전사/);
    await page.locator('[data-action="acceptBattle"]').click();
    const once = await page.evaluate(
      () => window.__game.world.resolvedBattles.length,
    );
    await page.reload();
    await page.locator('[data-action="continueCampaign"]').click();
    assert.equal(
      await page.evaluate(() => window.__game.world.resolvedBattles.length),
      once,
    );
    assert.deepEqual(errors, []);
    results.push({
      width,
      height,
      dpr: 3,
      passed: true,
      originalAssets: [...new Set(requests)],
      errors,
    });
    await context.close();
  }
  await writeFile(
    `artifacts/${engine.name()}-tactical-results.json`,
    JSON.stringify({ results }, null, 2),
  );
  console.log(JSON.stringify({ results }, null, 2));
} finally {
  await browser.close();
}
