import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
const engine = process.env.BROWSER === "webkit" ? webkit : chromium,
  base = (process.env.TEST_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
const browser = await engine.launch({
  headless: true,
  ...(engine === chromium ? { args: ["--no-sandbox"] } : {}),
});
const results = [];
await mkdir("artifacts", { recursive: true });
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
    await p.goto(base + "/?test=1&ui=council");
    await p.locator('[data-action=start][data-faction="0"]').click();
    await p.locator("#courtNav [data-court-screen=estate]").click();
    const initial = await p.evaluate(() => {
      const w = window.__game.world;
      return {
        money: w.characters.find((c) => c.id === w.player).treasury,
        stock: JSON.stringify(w.settlements.map((s) => s.stock)),
        turn: w.turn,
      };
    });
    await p.locator("[data-gov-enable]").click();
    await p.locator("[data-court-cancel]").click();
    assert.equal(
      await p.evaluate(() => !!window.__game.world.governance),
      false,
    );
    await p.locator("[data-gov-enable]").click();
    await p.locator("#courtConfirmSubmit").click();
    await p.waitForFunction(() => !!window.__game.world.governance);
    const upgraded = await p.evaluate(async () => {
      const { readIntegratedBackup } = await import("./src/save.js?v=0.8.0");
      const raw = await readIntegratedBackup("before-governance"),
        w = window.__game.world;
      return {
        money: w.characters.find((c) => c.id === w.player).treasury,
        stock: JSON.stringify(w.settlements.map((s) => s.stock)),
        turn: w.turn,
        backupHasGovernment: !!JSON.parse(raw).governance,
        schema: w.version,
      };
    });
    assert.deepEqual(
      { money: upgraded.money, stock: upgraded.stock, turn: upgraded.turn },
      initial,
    );
    assert.equal(upgraded.backupHasGovernment, false);
    assert.equal(upgraded.schema, 6);
    await p.locator("#courtNav [data-court-screen=records]").click();
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      p.locator("[data-action=exportGovernmentBackup]").click(),
    ]);
    const originalBackup = JSON.parse(
      await readFile(await download.path(), "utf8"),
    );
    assert.equal(originalBackup.governance, undefined);
    assert.equal(
      JSON.stringify(originalBackup.settlements.map((s) => s.stock)),
      initial.stock,
    );
    await p.locator("#courtNav [data-court-screen=estate]").click();
    const office = () => p.locator("#courtContent [data-gov-office=treasurer]");
    await office().click();
    await p.locator("#govCandidateQuery").fill("g0");
    await p.locator("#govCandidateSearch button").click();
    await p.locator("#govAppointee").selectOption("g0");
    await p.locator("#govAppointReview").click();
    await p.locator("#courtConfirmSubmit").click();
    assert.equal(
      await p.evaluate(
        () => window.__game.world.governance.courts.r0.offices.treasurer.holder,
      ),
      "g0",
    );
    await p.locator("#courtNav [data-court-screen=court]").click();
    await p.locator("#courtQuery").fill("g0");
    await p.locator("#courtSearch button").click();
    await p.locator('#courtContent [data-court-person="g0"]').first().click();
    assert.match(await p.locator("#courtContent").innerText(), /재정관/);
    await p.locator("#courtNav [data-court-screen=estate]").click();
    await office().click();
    await p.locator("#govTask").selectOption("develop-land");
    await p.locator("#govTaskReview").click();
    await p.locator("#courtConfirmSubmit").click();
    await office().click();
    await p.locator("#govSalary").selectOption("150");
    await p.locator("#govSalaryReview").click();
    await p.locator("#courtConfirmSubmit").click();
    await p.locator('[data-gov-type="transfer-private"]').click();
    await p.locator("#courtConfirmSubmit").click();
    assert.equal(
      await p.evaluate(() => window.__game.world.governance.courts.r0.cash),
      200,
    );
    await p.locator("#turnBtn").click();
    await p.evaluate(async () => {
      const { resolveEncounter, visibleEncounter } = await import(
        "./src/campaign-encounters.js?v=0.8.0"
      );
      const w = window.__game.world;
      let n = 0;
      while (w.encounters.pending && n++ < 10) {
        const e = visibleEncounter(w);
        resolveEncounter(w, e.id, e.choices.find((c) => c.available).id);
      }
      document.querySelector("#encounterDialog").close();
      window.__game.setPanel("map");
    });
    const first = await p.evaluate(async () => {
      const { validateGovernmentLedger } = await import(
        "./src/governance-economy.js?v=0.8.0"
      );
      const { validateGovernmentState } = await import(
        "./src/governance-view.js?v=0.8.0"
      );
      const w = window.__game.world;
      validateGovernmentLedger(w);
      validateGovernmentState(w);
      return {
        turn: w.turn,
        cash: w.governance.courts.r0.cash,
        salary: w.governance.courts.r0.last.salaries.find(
          (s) => s.personId === "g0",
        ).paid,
        task: w.governance.courts.r0.offices.treasurer.task,
        armies: w.armies.length,
      };
    });
    assert.equal(first.turn, 1);
    assert.equal(first.salary, 24);
    assert.equal(first.task, "develop-land");
    assert.equal(first.armies, 0);
    await p.evaluate(async () => {
      const { saveCampaign } = await import("./src/save.js?v=0.8.0");
      await saveCampaign(window.__game.world);
    });
    await p.reload();
    await p.locator("[data-action=continueCampaign]").click();
    await p.waitForFunction(() => !!window.__game.world.governance);
    assert.equal(
      await p.evaluate(() => window.__game.world.governance.courts.r0.cash),
      first.cash,
    );
    const pending = await p.evaluate(async () => {
      const { governanceCommand } = await import(
          "./src/governance-commands.js?v=0.8.0"
        ),
        { pendingGovernment } = await import(
          "./src/governance-politics.js?v=0.8.0"
        ),
        { nextTurn } = await import("./src/campaign.js?v=0.8.0"),
        { resolveEncounter, visibleEncounter } = await import(
          "./src/campaign-encounters.js?v=0.8.0"
        );
      const w = window.__game.world;
      for (const s of w.settlements.filter((s) => s.owner === w.player)) {
        const r = governanceCommand(w, {
          id: "browser-tax:" + s.id,
          expectedRevision: w.governance.revision,
          actorId: w.player,
          type: "tax",
          estateId: s.id,
          rate: 35,
        });
        if (!r.ok) throw Error(r.error);
        const c = w.characters.find((c) => c.id === s.administrator);
        if (c.id !== w.player) {
          c.loyalty = 0;
          c.traits = ["just", "ambitious", "stubborn"];
          w.relations[`${c.id}>${w.player}`] = -100;
        }
      }
      const loyal = w.characters.find((c) => c.id === "g0");
      loyal.loyalty = 100;
      loyal.traits = ["loyal", "just", "calm"];
      w.relations[`g0>${w.player}`] = 100;
      for (let i = 0; i < 80 && !pendingGovernment(w); i++) {
        while (w.encounters.pending) {
          const e = visibleEncounter(w);
          resolveEncounter(w, e.id, e.choices.find((c) => c.available).id);
        }
        const r = nextTurn(w, { ai: false });
        if (!r.ok) throw Error(r.error);
      }
      const pending = pendingGovernment(w);
      if (!pending) throw Error("petition missing");
      window.__game.setPanel("map");
      return { id: pending.dispute.id, turn: w.turn };
    });
    await p
      .locator("#encounterDialog [data-action=resolveGovernment]")
      .first()
      .waitFor({ state: "visible" });
    await p.evaluate(() => window.__game.advance());
    assert.equal(
      await p.evaluate(() => window.__game.world.turn),
      pending.turn,
    );
    await p.evaluate(async () => {
      const { saveCampaign } = await import("./src/save.js?v=0.8.0");
      await saveCampaign(window.__game.world);
    });
    await p.reload();
    await p.locator("[data-action=continueCampaign]").click();
    await p
      .locator("[data-action=resolveGovernment][data-choice=concede]")
      .waitFor({ state: "visible" });
    const receipt = await p
      .locator("[data-action=resolveGovernment][data-choice=concede]")
      .evaluate((el) => ({ ...el.dataset }));
    await p
      .locator("[data-action=resolveGovernment][data-choice=concede]")
      .click();
    const replay = await p.evaluate(async (d) => {
      const { governanceCommand } = await import(
        "./src/governance-commands.js?v=0.8.0"
      );
      const w = window.__game.world,
        before = JSON.stringify(w);
      const r = governanceCommand(w, {
        id: d.commandId,
        expectedRevision: Number(d.governmentRevision),
        actorId: w.player,
        type: "political-choice",
        disputeId: d.dispute,
        choiceId: d.choice,
      });
      return {
        unchanged: r.unchanged,
        same: before === JSON.stringify(w),
        tax: w.settlements.find(
          (s) =>
            s.id ===
            w.governance.courts.r0.politics.disputes.find(
              (p) => p.id === d.dispute,
            ).estateId,
        ).governance.tax,
      };
    }, receipt);
    assert.deepEqual(replay, { unchanged: true, same: true, tax: 25 });
    await p.locator("#courtNav [data-court-screen=estate]").click();
    await p.locator(".government-panel").scrollIntoViewIfNeeded();
    await p.screenshot({
      path: `artifacts/${engine.name()}-government-${name}.png`,
    });
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
    );
    assert.equal(
      await p.evaluate(() => window.__game.world.characters.length >= 3000),
      true,
    );
    assert.deepEqual(errors, []);
    results.push({
      name,
      backup: true,
      ledger: true,
      appointment: true,
      salary: true,
      reload: true,
      petitionPause: true,
      pendingReload: true,
      idempotent: true,
      errors,
    });
    await ctx.close();
  }
  let century = null;
  if (existsSync("artifacts/governance-century-400-save.json")) {
    const raw = await readFile(
        "artifacts/governance-century-400-save.json",
        "utf8",
      ),
      ctx = await browser.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      }),
      p = await ctx.newPage();
    await p.goto(base + "/?test=1&ui=council");
    await p.locator('[data-action=start][data-faction="0"]').click();
    century = await p.evaluate(async (raw) => {
      const { deserializeCampaign, saveCampaign, loadCampaign } = await import(
          "./src/save.js?v=0.8.0"
        ),
        { validateGovernmentState } = await import(
          "./src/governance-view.js?v=0.8.0"
        );
      const w = deserializeCampaign(raw);
      await saveCampaign(w);
      const loaded = await loadCampaign();
      validateGovernmentState(loaded);
      window.__game.setWorld(loaded);
      return {
        turn: loaded.turn,
        people: loaded.characters.length,
        schema: loaded.version,
      };
    }, raw);
    assert.equal(century.turn, 1200);
    await p.locator("#courtNav [data-court-screen=estate]").click();
    await p.locator(".government-panel").waitFor({ state: "visible" });
    await ctx.close();
  }
  await writeFile(
    `artifacts/${engine.name()}-government-results.json`,
    JSON.stringify({ results, century }, null, 2),
  );
  console.log(engine.name(), "GOVERNANCE actual campaign PASS");
} finally {
  await browser.close();
}
