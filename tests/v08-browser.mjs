import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
const engine = process.env.BROWSER === "webkit" ? webkit : chromium;
const base = (process.env.TEST_URL || "http://127.0.0.1:3000").replace(
  /\/$/,
  "",
);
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
      hasTouch: width < 1000,
      isMobile: width < 1000,
      deviceScaleFactor: 2,
    });
    const p = await ctx.newPage(),
      errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    await p.goto(base + "/?test=1&ui=council");
    await p.locator('[data-action=start][data-faction="0"]').click();
    await p.locator("#courtShell").waitFor({ state: "visible" });
    const nav = (s) =>
      p.locator(`#courtNav [data-court-screen="${s}"]`).click();
    const initial = await p.evaluate(() => {
      const w = window.__game.world;
      return {
        people: w.characters.length,
        player: w.player,
        cities: w.settlements.length,
        villages: w.villages.length,
        provinces: w.regions.length,
        armies: w.armies.length,
      };
    });
    assert.deepEqual(initial, {
      people: 3000,
      player: "r0",
      cities: 200,
      villages: 1000,
      provinces: 50,
      armies: 0,
    });
    await p.screenshot({
      path: `artifacts/${engine.name()}-v08-${name}-map.png`,
    });
    await nav("person");
    assert.match(await p.locator("#courtContent").innerText(), /담덕/);
    assert.match(await p.locator("#courtContent").innerText(), /6,500금/);
    await p.screenshot({
      path: `artifacts/${engine.name()}-v08-${name}-person.png`,
    });
    await nav("family");
    const child = await p.evaluate(() => {
      const w = window.__game.world;
      return w.characters.find((c) => c.id === w.player).children[0];
    });
    assert.ok(
      await p.locator(`#courtContent [data-court-person="${child}"]`).count(),
    );
    await p
      .locator(`#courtContent [data-court-person="${child}"]`)
      .first()
      .click();
    assert.match(await p.locator("#courtContent").innerText(), /담덕의 후계/);
    await p.locator("#realmBadge").click();
    await nav("relations");
    assert.match(await p.locator("#courtContent").innerText(), /직속 봉신/);
    await nav("court");
    assert.equal(await p.locator(".court-directory .peo-view").count(), 30);
    await p.locator("#courtQuery").fill("g0");
    await p.locator("#courtSearch button").click();
    assert.ok(
      await p.locator('#courtContent [data-court-person="g0"]').count(),
    );
    await nav("estate");
    const money = () =>
      p.evaluate(() => {
        const w = window.__game.world,
          s = w.settlements[0];
        return {
          personal: w.characters.find((c) => c.id === w.player).treasury,
          budget: s.treasury,
          administrator: s.administrator,
          owner: s.owner,
        };
      });
    const before = await money();
    await p.locator('[data-court-intent="deposit"]').click();
    await p.locator("[data-court-cancel]").click();
    assert.deepEqual(await money(), before);
    await p.locator('[data-court-intent="deposit"]').click();
    await p.locator("#courtConfirmSubmit").click();
    const after = await money();
    assert.equal(after.personal, before.personal - 100);
    assert.equal(after.budget, before.budget + 100);
    await p.locator('[data-court-intent="deposit"]').click();
    await p.evaluate(() =>
      window.__game.select(window.__game.world.settlements[0].id),
    );
    await p.locator("#courtConfirmSubmit").click();
    assert.match(
      await p.locator("#courtCommandResult").innerText(),
      /화면 정보가 변경/,
    );
    assert.deepEqual(await money(), after);
    await p.locator("[data-court-cancel]").click();
    await p.locator("#courtContent [data-court-appoint]").click();
    await p.locator("#courtCandidateQuery").fill("g0");
    await p.locator("#courtCandidateSearch button").click();
    await p.locator("#courtAppointee").selectOption("g0");
    await p.locator("#courtAppointReview").click();
    await p.locator("#courtConfirmSubmit").click();
    assert.equal((await money()).administrator, "g0");
    assert.equal((await money()).owner, before.owner);
    await p.evaluate(async () => {
      const { saveCampaign } = await import("./src/save.js?v=0.8.0");
      await saveCampaign(window.__game.world);
    });
    await p.reload();
    await p.locator('[data-action="continueCampaign"]').click();
    await p.waitForFunction(
      () =>
        !!window.__game.world.people && !document.querySelector("#modal").open,
    );
    assert.equal((await money()).administrator, "g0");
    await nav("event");
    assert.match(
      await p.locator("#courtContent").innerText(),
      /기록된 사건이 없습니다/,
    );
    await nav("map");
    await p.locator("#turnBtn").click();
    await p.locator("#encounterDialog").waitFor({ state: "visible" });
    const eventTurn = await p.evaluate(() => window.__game.world.turn);
    await p.evaluate(() => window.__game.advance());
    assert.equal(await p.evaluate(() => window.__game.world.turn), eventTurn);
    await p
      .locator('#encounterDialog [data-action="resolveEncounter"]:enabled')
      .first()
      .click();
    await p.locator("#encounterDialog").waitFor({ state: "hidden" });
    if (await p.locator("#modal").isVisible())
      await p.locator('[data-action="close"]').click();
    await nav("event");
    assert.ok(await p.locator(".court-journal").count());
    await p.screenshot({
      path: `artifacts/${engine.name()}-v08-${name}-letters.png`,
    });
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
    );
    assert.equal(
      await p.evaluate(
        () =>
          document.querySelector("#courtWindow").getBoundingClientRect().right >
          innerWidth,
      ),
      false,
    );
    assert.equal(
      await p.evaluate(() => localStorage.getItem("aod-ui-council-v2")),
      null,
    );
    await nav("army");
    assert.equal(
      await p.locator("#sidebar").getAttribute("aria-hidden"),
      "false",
    );
    await nav("diplomacy");
    assert.ok(await p.locator('[data-action="alliance"]:enabled').count());
    assert.deepEqual(errors, []);
    results.push({
      name,
      initial,
      cancel: true,
      stale: true,
      appointment: true,
      reload: true,
      eventPause: true,
      errors,
    });
    await ctx.close();
  }
  const ctx = await browser.newContext({
      viewport: { width: 844, height: 390 },
      isMobile: true,
      hasTouch: true,
    }),
    p = await ctx.newPage();
  for (const role of ["v", "l", "g"]) {
    await p.goto(base + "/?test=1&ui=council");
    await p.locator("#rulerMode").selectOption(role);
    await p.locator('[data-action=start][data-faction="0"]').click();
    await p.locator('#courtNav [data-court-screen="estate"]').click();
    if (role !== "v")
      assert.equal(
        await p.locator("#courtContent [data-court-appoint]").count(),
        0,
      );
    await p.locator('#courtNav [data-court-screen="diplomacy"]').click();
    assert.equal(
      await p.locator('[data-action="alliance"]:enabled').count(),
      0,
    );
    assert.equal(await p.locator('[data-action="war"]:enabled').count(), 0);
  }
  let centurySave = null;
  if (existsSync("artifacts/v08-century-400-save.json")) {
    const raw = await readFile("artifacts/v08-century-400-save.json", "utf8");
    centurySave = await p.evaluate(async (raw) => {
      const { deserializeCampaign, saveCampaign, loadCampaign } = await import(
        "./src/save.js?v=0.8.0"
      );
      const w = deserializeCampaign(raw);
      await saveCampaign(w);
      const loaded = await loadCampaign();
      window.__game.setWorld(loaded);
      return {
        turn: loaded.turn,
        people: loaded.characters.length,
        sequence: loaded.courtCommands.sequence,
      };
    }, raw);
    assert.equal(centurySave.turn, 1200);
    assert.ok(centurySave.people > 3000 && centurySave.sequence > 0);
    await p.locator('#courtNav [data-court-screen="person"]').click();
    assert.ok((await p.locator("#courtContent").innerText()).length > 100);
  }
  await ctx.close();
  await writeFile(
    `artifacts/${engine.name()}-v08-results.json`,
    JSON.stringify(
      {
        results,
        roles: ["king", "governor", "castellan", "commander"],
        centurySave,
      },
      null,
      2,
    ),
  );
  console.log(engine.name(), "v08 actual-campaign UI PASS");
} finally {
  await browser.close();
}
