import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { existsSync } from "node:fs";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { createWorld } from "../src/world.js";
import { muster } from "../src/forces.js";
import { move } from "../src/campaign.js";
import { FACTIONS } from "../src/data.js";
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
const old = createWorld();
for (let i = 0; i < 6; i++)
  for (let j = i + 1; j < 6; j++)
    old.wars[[FACTIONS[i].id, FACTIONS[j].id].sort().join(":")] = true;
for (const owner of [
  "v0",
  "r1",
  "v1",
  "r2",
  "v2",
  "r3",
  "v3",
  "r4",
  "v4",
  "r5",
  "v5",
]) {
  const s = old.settlements.find(
      (s) => s.owner === owner && s.forces.reserve.length >= 3,
    ),
    standing = {};
  for (const u of s.forces.reserve)
    standing[u.type] = (standing[u.type] || 0) + u.strength;
  const result = muster(old, owner, { source: s.id, standing });
  assert.ok(result.ok);
  assert.ok(move(old, owner, result.armyId, "gungnae").ok);
}
old.turn = 7;
old.month = 10;
old.settings.aiMilitary = true;
const oldRaw = JSON.stringify(old),
  errors = [],
  checks = [],
  months = [];
const ctx = await browser.newContext({
  viewport: { width: 844, height: 390 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 3,
});
let p = await ctx.newPage();
await mkdir("artifacts", { recursive: true });
p.on("pageerror", (e) => errors.push(String(e)));
await ctx.addInitScript((raw) => {
  if (!localStorage.getItem("peace-regression-seeded")) {
    localStorage.setItem("age-of-dynasties-v1", raw);
    localStorage.setItem("peace-regression-seeded", "1");
  }
}, oldRaw);
const snapshot = () =>
  p.evaluate(() => {
    const w = window.__game.world;
    return {
      turn: w.turn,
      armies: w.armies.length,
      orders: w.armies.filter((a) => a.order || a.rallyPoint || a.continueRoute)
        .length,
      markers: window.__game.map.debug.markers.length,
      battle: !!w.pendingBattle,
      sieges: w.settlements.filter((s) => s.siege).length,
      wars: Object.values(w.wars).filter(Boolean).length,
      countries: ["goguryeo", "baekje", "silla", "gaya", "yan", "tribes"].map(
        (f) => ({
          id: f,
          active: w.armies.filter(
            (a) => w.characters.find((c) => c.id === a.owner).faction === f,
          ).length,
          marching: w.armies.filter(
            (a) =>
              a.order &&
              w.characters.find((c) => c.id === a.owner).faction === f,
          ).length,
        }),
      ),
      internal: {
        reserve: w.settlements.reduce(
          (n, s) => n + s.forces.reserve.reduce((n, u) => n + u.strength, 0),
          0,
        ),
        garrison: w.settlements.reduce(
          (n, s) => n + s.forces.garrison.reduce((n, u) => n + u.strength, 0),
          0,
        ),
        eligible: w.settlements.reduce((n, s) => n + s.manpower, 0),
      },
    };
  });
function zero(s) {
  assert.equal(s.armies, 0);
  assert.equal(s.markers, 0);
  assert.equal(s.orders, 0);
  assert.equal(s.wars, 0);
  assert.equal(s.battle, false);
  assert.equal(s.sieges, 0);
  assert.ok(s.countries.every((c) => c.active === 0 && c.marching === 0));
}
async function settled() {
  // Finish real asset requests before WebKit navigation/teardown. Keep all
  // page errors observable instead of discarding canceled-fetch messages.
  await p.waitForFunction(async () => {
    const { assets } = await import("./src/resources.js?v=0.5.1");
    return (
      assets.ready("terrain.grass") &&
      !assets.stats().loading &&
      !assets.stats().queued
    );
  });
  await p.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
}
async function reloadContinue() {
  await settled();
  await p.reload();
  await p.locator('[data-action="continueCampaign"]').click();
  await settled();
}
try {
  await p.goto(base + "/?test=1");
  await p.locator('[data-action="continueCampaign"]').waitFor();
  assert.equal(await p.evaluate(() => window.__game.world.armies.length), 0);
  assert.equal(
    await p.evaluate(() => localStorage.getItem("age-of-dynasties-v1")),
    oldRaw,
  );
  await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  assert.equal(
    await p.evaluate(() => localStorage.getItem("age-of-dynasties-v1")),
    oldRaw,
    "opening a menu must not overwrite a saved war",
  );
  await settled();
  await p.reload();
  await p.locator('[data-action="continueCampaign"]').waitFor();
  assert.equal(await p.evaluate(() => window.__game.world.armies.length), 0);
  await p.evaluate((raw) => (window.__expectedBackup = raw), oldRaw);
  await p.locator('[data-action="start"][data-faction="0"]').click();
  await p.locator("#modal").waitFor({ state: "hidden" });
  assert.equal(
    await p.evaluate(async () => {
      const { readCampaignBackup } = await import("./src/save.js?v=0.5.1");
      return (await readCampaignBackup()) === window.__expectedBackup;
    }),
    true,
  );
  const initial = await snapshot();
  zero(initial);
  assert.ok(
    initial.internal.reserve > 0 &&
      initial.internal.garrison > 0 &&
      initial.internal.eligible > 0,
  );
  await p.locator("#helpBtn").click();
  const downloadPromise = p.waitForEvent("download");
  await p.locator('[data-action="exportPrevious"]').click();
  const download = await downloadPromise;
  assert.equal(
    download.suggestedFilename(),
    "dynasties-before-new-campaign.json",
  );
  assert.ok(
    (await readFile(await download.path(), "utf8")) === oldRaw,
    "the large saved war remains recoverable through the backup export button",
  );
  await p.locator('[data-action="close"]').click();
  checks.push(
    "old 11-corps war save never auto-activates; opening/reloading the chooser preserves raw save; explicit new game backs it up and starts all six countries at zero",
  );
  for (let n = 0; n < 12; n++) {
    await p.locator("#turnBtn").click();
    const s = await snapshot();
    zero(s);
    months.push(s);
  }
  assert.equal(months.at(-1).turn, 12);
  await p.screenshot({
    path: `artifacts/${engine.name()}-peace-12-months.png`,
    scale: "css",
  });
  checks.push(
    "12 actual UI months without muster: every country has zero active/marching corps, no orders, wars, invasions, sieges or battles",
  );
  await p.locator('[data-nav="army"]').click();
  await p.locator('[data-tab="recruit"]').click();
  await p.locator("#trainCount").fill("50");
  const before = await p.evaluate(() => ({
    gold: window.__game.world.characters[0].treasury,
    reserve: window.__game.world.settlements[0].forces.reserve.reduce(
      (n, u) => n + u.strength,
      0,
    ),
  }));
  await p.locator('[data-action="recruit"][data-type="light"]').click();
  assert.equal(
    await p.evaluate(() => window.__game.world.characters[0].treasury),
    before.gold - 75,
  );
  await p.locator("#panelClose").click();
  await p.locator("#turnBtn").click();
  zero(await snapshot());
  assert.equal(
    await p.evaluate(() =>
      window.__game.world.settlements[0].forces.reserve.reduce(
        (n, u) => n + u.strength,
        0,
      ),
    ),
    before.reserve + 50,
  );
  await p.locator("#saveBtn").click();
  await reloadContinue();
  zero(await snapshot());
  assert.equal((await snapshot()).turn, 13);
  checks.push(
    "50 recruits cost 75 gold and complete into real estate reserve; save/reload retains zero field armies",
  );
  await p.locator('[data-nav="army"]').click();
  await p.locator('[data-tab="army"]').click();
  await p.locator('[data-action="openMuster"]').click();
  await p.locator('[data-force-count="light"]').fill("50");
  await p.locator("#musterLevies").fill("25");
  await p.locator('[data-action="confirmMuster"]').click();
  const raised = await p.evaluate(() => {
    const w = window.__game.world,
      a = w.armies[0];
    return {
      id: a.id,
      owner: a.owner,
      men: a.units.reduce((n, u) => n + u.strength, 0),
      ready: a.readyTurn,
      turn: w.turn,
    };
  });
  assert.equal(raised.men, 75);
  assert.equal((await snapshot()).armies, 1);
  assert.equal((await snapshot()).markers, 1);
  assert.ok((await snapshot()).countries.slice(1).every((c) => c.active === 0));
  while ((await snapshot()).turn < raised.ready)
    await p.locator("#turnBtn").click();
  await p.locator("#saveBtn").click();
  await reloadContinue();
  assert.equal((await snapshot()).armies, 1);
  assert.equal((await snapshot()).markers, 1);
  assert.equal(
    await p.evaluate(() =>
      window.__game.world.armies[0].units.reduce((n, u) => n + u.strength, 0),
    ),
    75,
  );
  await p.screenshot({
    path: `artifacts/${engine.name()}-peace-explicit-muster.png`,
    scale: "css",
  });
  checks.push(
    "explicit partial mixed muster creates exactly one real 75-man corps and map marker, with gathering and an active-corps save/reload",
  );
  const beforeDown = await p.evaluate(() => {
    const s = window.__game.world.settlements[0];
    return {
      reserve: s.forces.reserve.reduce((n, u) => n + u.strength, 0),
      eligible: s.manpower,
      population: s.population,
    };
  });
  await p.locator('[data-nav="army"]').click();
  await p.locator('[data-tab="army"]').click();
  await p
    .locator(`[data-action="standDown"][data-army="${raised.id}"]`)
    .click();
  zero(await snapshot());
  const afterDown = await p.evaluate(() => {
    const s = window.__game.world.settlements[0];
    return {
      reserve: s.forces.reserve.reduce((n, u) => n + u.strength, 0),
      eligible: s.manpower,
      population: s.population,
    };
  });
  assert.equal(afterDown.reserve, beforeDown.reserve + 50);
  assert.equal(afterDown.eligible, beforeDown.eligible + 25);
  assert.equal(afterDown.population, beforeDown.population);
  await p.locator("#saveBtn").click();
  await reloadContinue();
  zero(await snapshot());
  checks.push(
    "real demobilization removes the corps and sprite, returns exactly 50 trained men and 25 levy capacity without adding population; empty-corps save/reload remains empty",
  );
  // Continue the saved historical war deliberately: preserve records, stop AI orders.
  await settled();
  await ctx.close();
  const legacyContext = await browser.newContext({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 3,
  });
  await legacyContext.addInitScript((raw) => {
    if (!localStorage.getItem("seeded-old-war")) {
      localStorage.setItem("age-of-dynasties-v1", raw);
      localStorage.setItem("seeded-old-war", "1");
    }
  }, oldRaw);
  p = await legacyContext.newPage();
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.goto(base + "/?test=1");
  await p.locator('[data-action="continueCampaign"]').click();
  const restored = await snapshot();
  assert.equal(restored.armies, 11);
  assert.equal(restored.orders, 0);
  assert.equal(restored.battle, false);
  const positions = await p.evaluate(() =>
    Object.fromEntries(window.__game.world.armies.map((a) => [a.id, a.tileId])),
  );
  for (let n = 0; n < 12; n++) {
    await p.locator("#turnBtn").click();
    const s = await snapshot();
    assert.ok(s.armies <= 11);
    assert.equal(s.orders, 0);
    assert.equal(s.battle, false);
    assert.equal(s.sieges, 0);
    assert.ok(
      await p.evaluate(
        (positions) =>
          window.__game.world.armies.every((a) => a.tileId === positions[a.id]),
        positions,
      ),
    );
  }
  checks.push(
    "explicit Continue preserves historical deployed troops while canceling old AI marches; 12 further wartime months have no AI movement, invasion, new corps or battle",
  );
  await settled();
  assert.deepEqual(errors, []);
  const report = {
    engine: engine.name(),
    base,
    passed: true,
    initial,
    months,
    raised,
    restored,
    checks,
    errors,
    note: "Cloud mobile browser, not a physical iPhone measurement. Art/hex/estate systems preserved.",
  };
  await writeFile(
    `artifacts/${engine.name()}-peace-results.json`,
    JSON.stringify(report, null, 2),
  );
  console.log(report);
} finally {
  await browser.close();
}
