import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
let pw;
try {
  pw = await import("playwright");
} catch {
  pw = await import(
    "/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs"
  );
}
const { chromium, webkit } = pw;
const engine = process.env.BROWSER === "webkit" ? webkit : chromium;
const browser = await engine.launch({
  headless: true,
  ...(process.env.WEBKIT_EXECUTABLE
    ? { executablePath: process.env.WEBKIT_EXECUTABLE }
    : {}),
  ...(engine === chromium
    ? {
        ...(process.env.CHROMIUM_PATH || existsSync("/usr/bin/chromium")
          ? { executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium" }
          : {}),
        args: ["--no-sandbox"],
      }
    : {}),
});
const base = (process.env.TEST_URL || "http://127.0.0.1:3000").replace(
  /\/$/,
  "",
);
const results = [];
await mkdir("artifacts", { recursive: true });
try {
  for (const [name, width, height, touch] of [
    ["desktop", 1440, 1000, false],
    ["iphone-portrait", 390, 844, true],
    ["iphone-landscape", 844, 390, true],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      hasTouch: touch,
      isMobile: touch,
      deviceScaleFactor: touch ? 3 : 1,
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(String(e));
      console.error(name, String(e));
    });
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.goto(`${base}/?test=1`);
    await page.locator("#modal").waitFor({ state: "visible" });
    await page.locator('[data-action="start"][data-faction="0"]').click();
    await page.evaluate(() => window.__game.pauseWorld());
    assert.ok(
      await page
        .locator("#settlementHeader")
        .innerText()
        .then((x) => x.includes("국내성")),
    );
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
      "no horizontal overflow",
    );
    assert.ok(
      await page.evaluate(
        () =>
          document.getElementById("turnBtn").getBoundingClientRect().bottom <=
          document.querySelector(".game-hud").getBoundingClientRect().bottom +
            1,
      ),
      "HUD controls stay inside the compact bar",
    );
    if (name === "iphone-landscape")
      assert.ok(
        await page.evaluate(
          () =>
            document.querySelector("main").getBoundingClientRect().height <=
            300,
        ),
        "compact landscape layout",
      );
    await page.waitForFunction(
      () => !document.getElementById("toast").classList.contains("show"),
    );
    await page.screenshot({
      path: `artifacts/${engine.name()}-${name}.png`,
      fullPage: true,
    });
    await page.locator('[data-nav="army"]').click();
    await page.locator('[data-tab="recruit"]').click();
    await page.locator('[data-action="recruit"][data-type="light"]').click();
    assert.equal(
      await page.evaluate(
        () => window.__game.world.settlements[0].recruitQueue[0].type,
      ),
      "light",
    );
    await page.locator("#panelClose").click();
    await page.locator("#turnBtn").click();
    // AI may have initiated another battle. Resolve if needed before checking training.
    for (
      let k = 0;
      k < 12 && (await page.locator("#battleDialog").isVisible());
      k++
    ) {
      await page.locator('[data-action="resolveBattle"]').click();
    await page.locator('[data-action="acceptBattle"]').waitFor({state:"visible",timeout:60000});
      await page.locator('[data-action="acceptBattle"]').click();
    }
    assert.equal(
      await page.evaluate(
        () => window.__game.world.settlements[0].recruitQueue.length,
      ),
      0,
    );
    const date = await page.locator("#date").innerText();
    await page.locator("#saveBtn").click();
    await page.reload();
    await page.locator('[data-action="continueCampaign"]').click();
    assert.equal(await page.locator("#date").innerText(), date);
    // Start a deterministic fixture through actual campaign movement, with AI disabled for this test turn only.
    await page.evaluate(async () => {
      const { createWorld } = await import(
        "./tests/helpers/legacy-world.js?v=0.5.1"
      );
      const { move, nextTurn } = await import("./src/campaign.js");
      const w = createWorld();
      const a = w.armies.find(
        (a) => a.owner === "r0" && a.location === "gungnae",
      );
      move(w, "r0", a.id, "xuantu");
      nextTurn(w, { ai: false });
      if (!w.pendingBattle) nextTurn(w, { ai: false });
      window.__game.setWorld(w);
      window.__game.handleBattles();
    });
    await page.locator("#battleDialog").waitFor({ state: "visible" });
    await page.locator('[data-speed="4"]').click();
    await page.locator("#pauseBattle").click();
    await page.evaluate(() => {
      window.__testResolveButton = document.querySelector(
        '[data-action="resolveBattle"]',
      );
    });
    const frozen = await page.evaluate(
      () => window.__game.world.pendingBattle.time,
    );
    await page.waitForTimeout(300);
    assert.equal(
      await page.evaluate(() => window.__testResolveButton.isConnected),
      true,
      "HUD updates retain the actionable button",
    );
    assert.equal(
      await page.evaluate(() => window.__game.world.pendingBattle.time),
      frozen,
    );
    await page.locator("#pauseBattle").click();
    await page.waitForFunction(
      (time) => window.__game.world.pendingBattle.time > time,
      frozen,
      { timeout: 3000 },
    );
    assert.ok(
      (await page.evaluate(() => window.__game.world.pendingBattle.time)) >
        frozen,
    );
    const rect = await page.locator("#battleCanvas").boundingBox();
    await page
      .locator("#battleCanvas")
      .click({ position: { x: rect.width * 0.3, y: rect.height * 0.5 } });
    assert.match(await page.locator("#unitInspect").innerText(), /사기/);
    await page.screenshot({
      path: `artifacts/${engine.name()}-${name}-battle.png`,
      fullPage: true,
    });
    await page.locator('[data-action="resolveBattle"]').click();
    await page.locator('[data-action="acceptBattle"]').waitFor({state:"visible",timeout:60000});
    assert.match(await page.locator("#battleBottom").innerText(), /전사/);
    await page.locator('[data-action="acceptBattle"]').click();
    assert.equal(
      await page.evaluate(() => window.__game.world.resolvedBattles.length),
      1,
    );
    await page.reload();
    await page.locator('[data-action="continueCampaign"]').click();
    assert.equal(
      await page.evaluate(() => window.__game.world.resolvedBattles.length),
      1,
    );
    await page.locator('[data-nav="map"]').click();
    if (touch && engine === chromium) {
      await page.locator("#map").scrollIntoViewIfNeeded();
      const box = await page.locator("#map").boundingBox();
      const before = await page.evaluate(() =>
        window.__game.map.screenPoint("gungnae"),
      );
      const session = await context.newCDPSession(page);
      const x = box.x + box.width * 0.5,
        y = box.y + box.height * 0.5;
      await session.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y }],
      });
      await session.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: x + 25, y: y + 15 }],
      });
      await session.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      const panned = await page.evaluate(() =>
        window.__game.map.screenPoint("gungnae"),
      );
      assert.notDeepEqual(
        panned,
        before,
        "single finger pan changes projection",
      );
      await session.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [
          { x: x - 30, y },
          { x: x + 30, y },
        ],
      });
      await session.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [
          { x: x - 60, y },
          { x: x + 60, y },
        ],
      });
      await session.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      const after = await page.evaluate(() =>
        window.__game.map.screenPoint("gungnae"),
      );
      assert.notDeepEqual(after, before, "pinch changes map projection");
      await page.locator("#mapReset").click();
      const point = await page.evaluate(() =>
        window.__game.map.screenPoint("pyongyang"),
      );
      await page.touchscreen.tap(box.x + point.x, box.y + point.y);
      assert.match(await page.locator("#settlementHeader").innerText(), /평양/);
    }
    if (touch && engine === webkit) {
      await page.locator("#map").scrollIntoViewIfNeeded();
      await page.locator("#mapReset").click();
      const box = await page.locator("#map").boundingBox();
      const point = await page.evaluate(() =>
        window.__game.map.screenPoint("pyongyang"),
      );
      await page.touchscreen.tap(box.x + point.x, box.y + point.y);
      assert.match(await page.locator("#settlementHeader").innerText(), /평양/);
    }
    assert.deepEqual(errors, []);
    results.push({
      name,
      viewport: `${width}x${height}`,
      touch,
      passed: true,
      consoleErrors: errors.length,
    });
    await context.close();
  }
  // Verify original cached sprites differ for factions and unit roles.
  const page = await browser.newPage();
  await page.goto(`${base}/?test=1`);
  const visual = await page.evaluate(async () => {
    const { soldierSprite } = await import("./src/render.js");
    const { FACTIONS, UNITS } = await import("./src/data.js");
    const atlas = document.createElement("canvas");
    atlas.id = "atlas";
    atlas.width = 960;
    atlas.height = 800;
    const g = atlas.getContext("2d");
    g.fillStyle = "#f7f5eb";
    g.fillRect(0, 0, 960, 800);
    g.fillStyle = "#243e36";
    g.font = "600 20px system-ui";
    g.fillText("왕조의 시대 · 병종 / 세력 스프라이트", 24, 35);
    FACTIONS.forEach((f, i) => {
      g.fillStyle = f.color;
      g.font = "14px system-ui";
      g.fillText(f.name, 180 + i * 125, 70);
      Object.keys(UNITS).forEach((t, j) => {
        g.imageSmoothingEnabled = false;
        g.drawImage(soldierSprite(t, f.id), 180 + i * 125, 85 + j * 43, 40, 40);
        if (i === 0) {
          g.fillStyle = "#243e36";
          g.font = "12px system-ui";
          g.fillText(UNITS[t].name, 24, 112 + j * 43);
        }
      });
    });
    document.body.replaceChildren(atlas);
    return {
      factions: new Set(
        FACTIONS.map((f) => soldierSprite("spear", f.id).toDataURL()),
      ).size,
      roles: new Set(
        [
          "spear",
          "sword",
          "archer",
          "heavy",
          "lightCav",
          "gaema",
          "hwarang",
        ].map((t) => soldierSprite(t, "goguryeo").toDataURL()),
      ).size,
    };
  });
  assert.equal(visual.factions, 6);
  assert.equal(visual.roles, 7);
  await page
    .locator("#atlas")
    .screenshot({ path: "artifacts/troop-atlas.png" });
  results.push({ spriteDistinction: visual, passed: true });
  await writeFile(
    `artifacts/${engine.name()}-results.json`,
    JSON.stringify({ engine: engine.name(), results }, null, 2),
  );
  console.log(JSON.stringify({ engine: engine.name(), results }, null, 2));
} finally {
  await browser.close();
}
