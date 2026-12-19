import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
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
});
const page = await ctx.newPage(),
  errors = [];
page.on("pageerror", (e) => {
  errors.push(String(e));
  console.error(e);
});
const appModules = [];
page.on("request", (request) => {
  const u = new URL(request.url());
  if (u.pathname.includes("/src/") && u.pathname.endsWith(".js"))
    appModules.push(u);
});
const state = (fn) => page.evaluate(fn);
const nav = async (name) => {
  await page.locator(`[data-nav="${name}"]`).click();
};
async function close() {
  await page.locator("#panelClose").click();
}
async function monthly() {
  await page.locator("#turnBtn").click();
  for (
    let i = 0;
    i < 30 && (await page.locator("#battleDialog").isVisible());
    i++
  ) {
    const done = await page.locator('[data-action="acceptBattle"]').count();
    if (!done) await page.locator('[data-action="resolveBattle"]').click();
    await page.locator('[data-action="acceptBattle"]').waitFor({state:"visible",timeout:60000});
    await page.locator('[data-action="acceptBattle"]').click();
  }
}
try {
  await page.goto(`${base}/?test=1`);
  await page.locator('[data-action="start"][data-faction="0"]').click();
  await state(() => window.__game.pauseWorld());
  assert.ok(
    appModules.length >= 10 &&
      appModules.every((u) => ["0.5.1"].includes(u.searchParams.get("v"))),
    "all app modules are versioned against stale v0.1 caches",
  );
  await state(async () => {
    const { createWorld } = await import(
      "./tests/helpers/legacy-world.js?v=0.5.1"
    );
    const w = createWorld();
    w.wars = {};
    w.characters.find((c) => c.id === "r4").treasury = 0;
    window.__game.setWorld(w);
  });
  assert.ok(
    await state(
      () =>
        document.querySelector("#map").getBoundingClientRect().height /
          innerHeight >
        0.7,
    ),
  );
  assert.equal(
    await state(() => document.documentElement.scrollHeight > innerHeight),
    false,
  );
  const images = new Set();
  for (const mode of [
    "political",
    "holdings",
    "resources",
    "terrain",
    "military",
  ]) {
    await page.locator(`[data-mode=${mode}]`).click();
    await page.evaluate(() => new Promise(requestAnimationFrame));
    assert.equal(await state(() => window.__game.map.mode), mode);
    images.add(await page.locator("#map").evaluate((c) => c.toDataURL()));
  }
  assert.equal(images.size, 5);
  await page.locator("[data-mode=political]").click();
  await page.locator("#mapReset").click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `artifacts/${engine.name()}-v02-world.png` });
  await nav("estate");
  await page.locator("#holdingSelect").selectOption("hwando");
  const gold = await state(() => window.__game.world.characters[0].treasury),
    wood = await state(() => window.__game.world.settlements[1].stock.timber);
  await page.locator('[data-action=slot][data-index="2"]').click();
  await page.locator("[data-action=build][data-type=farm]").click();
  assert.equal(
    await state(() => window.__game.world.characters[0].treasury),
    gold - 160,
  );
  assert.equal(
    await state(() => window.__game.world.settlements[1].stock.timber),
    wood - 15,
  );
  await close();
  await monthly();
  await monthly();
  assert.equal(
    await state(() => window.__game.world.settlements[1].slots[2].type),
    "farm",
  );
  await nav("diplomacy");
  const money = await state(() => window.__game.world.characters[0].treasury);
  await page.locator("[data-action=gift][data-to=r1]").click();
  await page.locator("[data-action=alliance][data-to=r1]").click();
  assert.equal(
    await state(() => window.__game.world.characters[0].treasury),
    money - 400,
  );
  assert.equal(
    await state(() => window.__game.world.treaties["baekje:goguryeo"].kind),
    "alliance",
  );
  await page.locator("[data-action=war][data-to=r4]").click();
  assert.equal(
    await state(() => window.__game.world.wars["goguryeo:yan"]),
    true,
  );
  await nav("army");
  await page.locator("#holdingSelect").selectOption("pyongyang");
  await page.locator("[data-tab=recruit]").click();
  const men = await state(() => window.__game.world.settlements[2].manpower),
    m = await state(() => window.__game.world.characters[0].treasury);
  await page.locator("[data-action=recruit][data-type=light]").click();
  assert.equal(
    await state(() => window.__game.world.characters[0].treasury),
    m - 150,
  );
  assert.equal(
    await state(() => window.__game.world.settlements[2].manpower),
    men - 100,
  );
  await page.locator("[data-tab=army]").click();
  await page.locator("[data-action=openMuster]").click();
  await page.locator("#musterLevies").fill("100");
  await page.locator("[data-action=confirmMuster]").click();
  assert.equal(
    await state(() => window.__game.world.settlements[2].manpower),
    men - 200,
  );
  assert.equal(
    await state(() => window.__game.world.settlements[2].recruitQueue.length),
    1,
  );
  await nav("army");
  await page.locator("[data-tab=army]").click();
  await page.locator("#holdingSelect").selectOption("gungnae");
  const id = await state(
      () =>
        window.__game.world.armies.find(
          (a) => a.owner === "r0" && a.location === "gungnae",
        ).id,
    ),
    u = await state(() => window.__game.world.armies[0].units[0].id),
    before = await state(
      () => window.__game.world.armies.flatMap((a) => a.units).length,
    );
  await page.locator(`[data-select-unit="${u}"]`).check();
  await page.locator(`[data-action=splitArmy][data-army="${id}"]`).click();
  assert.equal(
    await state(
      () => window.__game.world.armies.flatMap((a) => a.units).length,
    ),
    before,
  );
  const child = await state(() => window.__game.world.armies.at(-1).id);
  await page.locator(`[data-action=mergeArmy][data-army="${child}"]`).click();
  await page.locator(`[data-action=confirmMerge][data-to="${id}"]`).click();
  assert.equal(
    await state(() => window.__game.world.armies[0].units.length),
    3,
  );
  await page.locator(`[data-commander="${id}"]`).selectOption("h0");
  assert.equal(
    await state(() => window.__game.world.armies[0].commander),
    "h0",
  );
  await page.locator(`[data-action=march][data-army="${id}"]`).click();
  await page.waitForTimeout(250);
  await state(() => window.__game.map.focus("xuantu"));
  const box = await page.locator("#map").boundingBox(),
    point = await state(() => window.__game.map.screenPoint("xuantu"));
  await page.touchscreen.tap(box.x + point.x, box.y + point.y);
  await page.locator("[data-action=confirmMarch]").click();
  assert.equal(
    await state(() => window.__game.world.armies[0].order.destination),
    "xuantu",
  );
  // The disabled AI no longer counter-marches into this force after one turn.
  // Advance the player's actual ETA to the stationary enemy instead.
  const eta = await state(async () => {
    const { remainingTurns } = await import("./src/movement.js?v=0.5.1");
    return remainingTurns(window.__game.world, window.__game.world.armies[0]);
  });
  for (let n = 0; n < eta && !(await page.locator("#battleDialog").isVisible()); n++)
    await page.locator("#turnBtn").click();
  await page.locator("#battleDialog").waitFor({ state: "visible" });
  assert.match(await page.locator("#battleScore").innerText(), /후계/);
  await page.locator("[data-action=resolveBattle]").click();
  await page.locator("[data-action=acceptBattle]").waitFor({state:"visible",timeout:60000});
  await page.locator("[data-action=acceptBattle]").click();
  assert.equal(
    await state(() => window.__game.world.resolvedBattles.length),
    1,
  );
  await nav("court");
  assert.match(await page.locator("#panel").innerText(), /후계/);
  await nav("records");
  assert.match(await page.locator("#panel").innerText(), /전투/);
  await page.locator("[data-action=storeNow]").click();
  const turn = await state(() => window.__game.world.turn);
  await page.reload();
  await page.locator('[data-action="continueCampaign"]').click();
  assert.equal(await state(() => window.__game.world.turn), turn);
  assert.equal(
    await state(() => window.__game.world.resolvedBattles.length),
    1,
  );
  // No further commands are issued while the running world advances a full month.
  const beforeAI = await state(
    () => window.__game.world.characters.find((c) => c.id === "r1").treasury,
  );
  await page.locator("#spectateBtn").click();
  await page.waitForFunction((t) => window.__game.world.turn > t, turn, {
    timeout: 9000,
  });
  // The wartime regression world can open another battle on this exact turn.
  // Stop the scheduler regardless of that modal; automatic result acceptance
  // is exercised separately below.
  await state(() => window.__game.pauseWorld());
  assert.notEqual(
    await state(
      () => window.__game.world.characters.find((c) => c.id === "r1").treasury,
    ),
    beforeAI,
  );
  await page.waitForTimeout(200);
  await page.screenshot({
    path: `artifacts/${engine.name()}-v02-commands.png`,
  });
  // A running world also accepts a finished battle without another player input.
  await state(async () => {
    const { createWorld } = await import(
      "./tests/helpers/legacy-world.js?v=0.5.1"
    );
    window.__game.setWorld(createWorld());
  });
  await page.locator("#spectateBtn").click();
  await state(async () => {
    const { move, nextTurn } = await import("./src/campaign.js");
    const w = window.__game.world,
      a = w.armies[0];
    move(w, "r0", a.id, "xuantu");
    nextTurn(w, { ai: false });
    if (!w.pendingBattle) nextTurn(w, { ai: false });
    window.__game.handleBattles();
  });
  const battleId = await state(() => window.__game.world.pendingBattle.id);
  await page.locator("[data-action=resolveBattle]").click();
  await page.locator("[data-action=acceptBattle]").waitFor({state:"visible",timeout:60000});
  await page.waitForFunction(
    (id) => window.__game.world.resolvedBattles.includes(id),
    battleId,
    { timeout: 7000 },
  );
  await state(() => window.__game.pauseWorld());
  assert.equal(
    await page.evaluate(
      (id) =>
        window.__game.world.resolvedBattles.filter((x) => x === id).length,
      battleId,
    ),
    1,
  );
  assert.deepEqual(errors, []);
  const result = {
    engine: engine.name(),
    passed: true,
    checks: [
      "fullscreen map",
      "5 map modes",
      "real construction deductions/completion",
      "real recruitment deductions/queue",
      "militia mobilization",
      "alliance/war",
      "split/merge conservation",
      "commander appointment",
      "touch destination and march",
      "campaign auto battle/result",
      "all six menus",
      "save/load",
      "unattended world and AI",
      "unattended battle result",
    ],
    errors,
  };
  await writeFile(
    `artifacts/${engine.name()}-v02-results.json`,
    JSON.stringify(result, null, 2),
  );
  console.log(result);
} finally {
  await browser.close();
}
