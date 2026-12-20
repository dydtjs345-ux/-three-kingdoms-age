import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { existsSync } from "node:fs";
const engine = process.env.BROWSER === "webkit" ? webkit : chromium,
  base = (process.env.TEST_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
const browser = await engine.launch({
  headless: true,
  ...(engine === chromium ? { args: ["--no-sandbox"] } : {}),
});
await mkdir("artifacts", { recursive: true });
const results = [];
try {
  for (const [name, width, height] of [
    ["portrait", 390, 844],
    ["landscape", 844, 390],
    ["desktop", 1440, 1000],
  ]) {
    const ctx = await browser.newContext({
        viewport: { width, height },
        isMobile: width < 1000,
        hasTouch: width < 1000,
        deviceScaleFactor: 2,
      }),
      p = await ctx.newPage(),
      errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    await p.goto(base + "/?test=1");
    await p.locator('[data-action=start][data-faction="0"]').click();
    await p.waitForFunction(() => window.__game.world.version === 6);
    assert.equal(
      await p.evaluate(() => window.__game.world.characters.length),
      3000,
    );
    assert.equal(await p.evaluate(() => window.__game.world.armies.length), 0);
    await p.locator("#turnBtn").click();
    await p.locator("#encounterDialog").waitFor({ state: "visible" });
    const pending = await p.evaluate(() => ({
      turn: window.__game.world.turn,
      id: window.__game.world.encounters.pending.id,
    }));
    assert.equal(await p.evaluate(() => window.__game.advance()), undefined);
    assert.equal(
      await p.evaluate(() => window.__game.world.turn),
      pending.turn,
    );
    await p.screenshot({
      path: `artifacts/${engine.name()}-v07-${name}-event.png`,
    });
    // Save the unresolved choice, reload, and confirm the same campaign decision is shown.
    await p.evaluate(async () => {
      const { saveCampaign } = await import("./src/save.js?v=0.7.0");
      await saveCampaign(window.__game.world);
    });
    await p.reload();
    await p.locator("[data-action=continueCampaign]").click();
    await p.locator("#encounterDialog").waitFor({ state: "visible" });
    assert.equal(
      await p.evaluate(() => window.__game.world.encounters.pending.id),
      pending.id,
    );
    const choice = p
      .locator("#encounterDialog [data-action=resolveEncounter]:enabled")
      .first();
    await choice.click();
    await p.locator("#encounterDialog").waitFor({ state: "hidden" });
    if (await p.locator("#modal").isVisible())
      await p.locator("[data-action=close]").click();
    const duplicate = await p.evaluate(async ({ id }) => {
      const { resolveEncounter } = await import(
        "./src/campaign-encounters.js?v=0.7.0"
      );
      return resolveEncounter(window.__game.world, id, "@decline").ok;
    }, pending);
    assert.equal(duplicate, false);
    await p.evaluate(() => window.__game.setPanel("court"));
    assert.match(await p.locator("#panel").innerText(), /실제 적용/);
    await p.screenshot({
      path: `artifacts/${engine.name()}-v07-${name}-family.png`,
    });
    // Real succession pauses the same authoritative world and returns via the selected heir.
    const heir = await p.evaluate(async () => {
      const { deathCharacter } = await import("./src/people-life.js?v=0.7.0");
      const w = window.__game.world;
      const r = deathCharacter(w, w.player, "검증");
      window.__game.setPanel("court");
      return r.heirId;
    });
    await p.locator("#encounterDialog").waitFor({ state: "visible" });
    await p.locator(`[data-action=chooseHeir][data-person="${heir}"]`).click();
    assert.equal(await p.evaluate(() => window.__game.world.player), heir);
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
    );
    // The actual v0.6 import path preserves raw source and migrates into the sole live campaign.
    const raw = gunzipSync(
      await readFile(new URL("./fixtures/v04-world.json.gz", import.meta.url)),
    ).toString();
    await p.evaluate(async (raw) => {
      const { deserializeCampaign, saveCampaign, loadCampaign } = await import(
        "./src/save.js?v=0.7.0"
      );
      localStorage.setItem("age-of-dynasties-v1", raw);
      const w = deserializeCampaign(raw);
      await saveCampaign(w);
      const r = await loadCampaign();
      window.__game.setWorld(r);
    }, raw);
    assert.equal(
      await p.evaluate(() => window.__game.world.settlements.length),
      132,
    );
    assert.deepEqual(errors, []);
    results.push({
      name,
      people: 3000,
      eventPause: true,
      pendingReload: true,
      idempotent: true,
      heir: true,
      legacy: true,
      errors,
    });
    await ctx.close();
  }
  // All required starting roles and custom cheat controls through the actual start UI.
  const ctx = await browser.newContext({
      viewport: { width: 844, height: 390 },
      isMobile: true,
      hasTouch: true,
    }),
    p = await ctx.newPage();
  for (const role of ["r", "v", "l", "g"]) {
    await p.goto(base + "/?test=1");
    await p.locator("#rulerMode").selectOption(role);
    await p.locator('[data-action=start][data-faction="0"]').click();
    await p.waitForFunction(
      (role) => window.__game.world.player === role + "0",
      role,
    );
    await p.evaluate(() => window.__game.setPanel("diplomacy"));
    if (role !== "r")
      assert.equal(
        await p.locator("[data-action=alliance]:enabled").count(),
        0,
      );
    await p.evaluate(() => window.__game.setPanel("map"));
    await p.locator("#helpBtn").click();
    await p.locator("[data-action=newCampaign]").click();
  }
  await p.locator(".v07-creator summary").click();
  await p.locator("#useCustom").check();
  await p.locator("#customCheat").check();
  await p.evaluate(() => {
    for (const e of document.querySelectorAll("[data-custom-trait]")) {
      e.checked = true;
      e.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });
  await p.locator("#customName").fill("통합 테스트");
  await p.locator('[data-action=start][data-faction="0"]').click();
  await p.waitForFunction(() =>
    window.__game.world.player.startsWith("custom:"),
  );
  assert.equal(
    await p.evaluate(
      () =>
        window.__game.world.characters.find(
          (c) => c.id === window.__game.world.player,
        ).traits.length,
    ),
    171,
  );
  if (existsSync("artifacts/v07-century-400-save.json")) {
    const raw = await readFile("artifacts/v07-century-400-save.json", "utf8");
    const large = await p.evaluate(async (raw) => {
      const { deserializeCampaign, saveCampaign, loadCampaign } = await import(
        "./src/save.js?v=0.7.0"
      );
      const w = deserializeCampaign(raw);
      await saveCampaign(w);
      const r = await loadCampaign();
      return {
        year: r.year,
        total: r.characters.length,
        turn: r.turn,
        bytes: raw.length,
      };
    }, raw);
    assert.equal(large.year, 500);
    assert.equal(large.turn, 1200);
    assert.ok(large.total >= 3000);
    results.push({ centuryBrowserSave: large });
  }
  await ctx.close();
  await writeFile(
    `artifacts/${engine.name()}-v07-results.json`,
    JSON.stringify(
      {
        engine: engine.name(),
        results,
        roles: ["king", "lord", "castellan", "commander"],
        customTraits: 171,
      },
      null,
      2,
    ),
  );
  console.log("V07 BROWSER PASS", engine.name(), results.length);
} finally {
  await browser.close();
}
