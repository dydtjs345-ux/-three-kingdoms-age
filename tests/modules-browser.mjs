import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
const name = process.env.BROWSER === "webkit" ? "webkit" : "chromium",
  engine = name === "webkit" ? webkit : chromium,
  base = process.env.TEST_URL || "http://127.0.0.1:3000";
const browser = await engine.launch({
  headless: true,
  ...(name === "chromium" ? { args: ["--no-sandbox"] } : {}),
});
const results = [];
await mkdir("artifacts", { recursive: true });
async function confirm(p) {
  await p.locator("#courtConfirmSubmit").click();
  await p.waitForFunction(() => !document.getElementById("courtConfirm").open);
}
async function month(p) {
  await p.evaluate(async () => {
    const { nextTurn } = await import("./src/campaign.js?v=0.7.0");
    const r = nextTurn(window.__game.world, { autoPlayer: true });
    if (!r.ok) throw Error(r.error);
    window.__game.select("gungnae");
  });
}
try {
  for (const [label, width, height] of [
    ["portrait", 390, 844],
    ["landscape", 844, 390],
    ["desktop", 1440, 1000],
  ]) {
    const context = await browser.newContext({
        viewport: { width, height },
        isMobile: width < 1000,
        hasTouch: width < 1000,
        deviceScaleFactor: 2,
      }),
      p = await context.newPage(),
      errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
    });
    await p.goto(base + "/?test=1&ui=council&governance=1&modules=1");
    await p.waitForSelector("#freeSeat");
    assert.equal(await p.locator("#freeSeat option").count(), 450);
    await p.locator("#freeSeat").selectOption("castellan:gungnae");
    await p.locator(".v07-creator").first().locator("summary").click();
    await p.locator("#useCustom").check();
    await p.locator("#customName").fill("검증 성주");
    await p.locator("[data-action=startFreeSeat]").click();
    await p.waitForFunction(
      () =>
        !!window.__game.world.courtLife &&
        window.__game.world.player.startsWith("custom:"),
    );
    const initial = await p.evaluate(() => {
      const w = window.__game.world,
        c = w.characters.find((c) => c.id === w.player),
        s = w.settlements.find((s) => s.id === "gungnae");
      return {
        id: c.id,
        family: [...c.parents, ...c.spouses, ...c.children],
        cash: c.treasury,
        face: c.portraitId,
        owner: s.owner,
        administrator: s.administrator,
        population: w.characters.length,
        version: w.version,
        mode: w.autonomy.mode,
      };
    });
    assert(initial.id.startsWith("custom:"));
    assert.deepEqual(initial.family, []);
    assert.equal(initial.cash, 100);
    assert.equal(initial.owner, "r0");
    assert.equal(initial.administrator, initial.id);
    assert.equal(initial.population, 3001);
    assert.equal(initial.version, 6);
    assert.equal(initial.mode, "active");
    await p.locator("#courtNav [data-court-screen=court]").click();
    await p.locator("[data-private-call]").click();
    await confirm(p);
    let guest;
    for (let i = 0; i < 8; i++) {
      const id = await p
        .locator("[data-private-invite]")
        .first()
        .getAttribute("data-private-invite");
      await p.locator(`[data-private-invite="${id}"]`).click();
      await confirm(p);
      const row = await p.evaluate(
        (id) => window.__game.world.courtLife.rows[id],
        id,
      );
      if (row?.status === "invited") {
        guest = id;
        break;
      }
    }
    assert(guest, "some real candidate must accept the seeded invitation");
    await month(p);
    await month(p);
    assert(await p.locator(`[data-private-recruit="${guest}"]`).count());
    let employed = false;
    for (let attempt = 0; attempt < 3; attempt++) {
      await p.locator(`[data-private-recruit="${guest}"]`).click();
      await p.locator("#privateFee").fill("10");
      await p.locator("#privateWage").fill("20");
      await p.locator("[data-private-review=recruit]").click();
      await confirm(p);
      employed = await p.evaluate(
        (id) => window.__game.world.courtLife.rows[id].status === "member",
        guest,
      );
      if (employed) break;
      await month(p);
    }
    assert(employed);
    await month(p);
    const pay = await p.evaluate(
      (id) => window.__game.world.courtLife.rows[id].lastPay,
      guest,
    );
    assert.equal(pay.paid, 20);
    await p.locator("[data-private-cheat]").click();
    await confirm(p);
    await p.locator(`[data-private-edit="${guest}"]`).click();
    for (const id of await p
      .locator("[data-private-trait]:checked")
      .evaluateAll((nodes) => nodes.map((n) => n.dataset.privateTrait)))
      await p.locator(`[data-private-trait="${id}"]`).uncheck();
    await p.locator("[data-private-trait=brave]").check();
    await p.locator("[data-private-skill=command]").fill("88");
    await p.locator("[data-private-review=edit]").click();
    await confirm(p);
    assert.equal(
      await p.evaluate(
        (id) => window.__game.world.characters.find((c) => c.id === id).command,
        guest,
      ),
      88,
    );
    await p.locator("[data-private-cheat]").click();
    await confirm(p);
    await p.evaluate(async () => {
      const { saveCampaign } = await import("./src/save.js?v=0.7.0");
      await saveCampaign(window.__game.world);
    });
    await p.reload();
    await p.locator("[data-action=continueCampaign]").click();
    await p.waitForFunction(
      () =>
        !!window.__game.world.courtLife &&
        window.__game.world.player.startsWith("custom:"),
    );
    assert.equal(
      await p.evaluate(
        () =>
          window.__game.world.characters.find(
            (c) => c.id === window.__game.world.player,
          ).portraitId,
      ),
      initial.face,
    );
    await p.locator("#courtNav [data-court-screen=person]").click();
    await p.screenshot({ path: `artifacts/${name}-modules-${label}.png` });
    // The actual existing reserves are explicitly mustered. No demo army constructor is used.
    const setup = await p.evaluate(async () => {
      const { createCampaign } = await import(
          "./src/campaign-factory.js?v=0.7.0"
        ),
        { muster } = await import("./src/forces.js?v=0.7.0"),
        { createBattle } = await import("./src/battle.js?v=0.7.0"),
        { tacticalSimulation } = await import("./src/tactical-engine.js");
      const w = createCampaign("r0", 400, {
          population: 3000,
          governance: true,
          modules: true,
        }),
        rows = [];
      for (const owner of ["r0", "r1"]) {
        const s = w.settlements.find(
            (s) =>
              s.owner === owner &&
              s.forces.reserve.some((u) => u.owner === owner),
          ),
          standing = {};
        for (const u of s.forces.reserve)
          if (u.owner === owner && u.type !== "militia")
            standing[u.type] =
              (standing[u.type] || 0) + Math.min(u.strength, 60);
        const r = muster(w, owner, { source: s.id, standing });
        if (!r.ok) throw Error(r.error);
        rows.push(w.armies.at(-1));
      }
      w.pendingBattle = createBattle(w, [rows[0]], [rows[1]], rows[0].location);
      tacticalSimulation(w.pendingBattle).turns.seconds = 5;
      window.__game.setWorld(w);
      window.__game.handleBattles();
      return {
        total: w.pendingBattle.units.reduce((n, u) => n + u.strength, 0),
        ids: w.pendingBattle.units.map((u) => u.id),
      };
    });
    assert.equal(setup.total, 360);
    await p.waitForFunction(() => window.__game.tacticalStatus.ready);
    await p.locator("#pauseBattle").click();
    await p.locator("[data-action=tacticalSound]").click();
    await p.waitForFunction(
      () => window.__game.tacticalStatus.audio.state === "running",
    );
    await p.evaluate(async () => {
      const { finishBattle } = await import("./src/battle.js?v=0.7.0");
      finishBattle(window.__game.world.pendingBattle);
    });
    await p.waitForSelector("[data-action=continueBattleMonth]");
    assert.equal(
      await p.evaluate(() => window.__game.world.pendingBattle.finished),
      false,
    );
    await p.locator("[data-action=continueBattleMonth]").click();
    await p.waitForFunction(() => window.__game.world.turn === 1);
    assert.equal(
      await p.evaluate(
        () => window.__game.world.pendingBattle.tactical.turn.index,
      ),
      2,
    );
    await p.evaluate(async () => {
      const { saveCampaign } = await import("./src/save.js?v=0.7.0");
      await saveCampaign(window.__game.world);
    });
    await p.reload();
    await p.locator("[data-action=continueCampaign]").click();
    await p.waitForSelector("#battleDialog[open]");
    assert.deepEqual(
      await p.evaluate(() =>
        window.__game.world.pendingBattle.units.map((u) => u.id),
      ),
      setup.ids,
    );
    const overflow = await p.evaluate(() => ({
      page: document.documentElement.scrollWidth > innerWidth + 2,
      battle:
        document.getElementById("battleDialog").scrollWidth >
        document.getElementById("battleDialog").clientWidth + 2,
    }));
    assert.deepEqual(overflow, { page: false, battle: false });
    await p.screenshot({
      path: `artifacts/${name}-modules-battle-${label}.png`,
    });
    assert.deepEqual(errors, []);
    results.push({
      label,
      seat: true,
      privateEmployment: true,
      cheat: true,
      portrait: true,
      checkpoint: true,
      realCampaignMonth: true,
    });
    await context.close();
  }
  // Upgrade an old real schema6 campaign only after a protected raw backup.
  const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      acceptDownloads: true,
    }),
    p = await ctx.newPage();
  await p.goto(base + "/?test=1&ui=council");
  await p.locator('[data-action=start][data-faction="0"]').click();
  await p.waitForFunction(
    () =>
      window.__game.world.version === 6 &&
      !!window.__game.world.people &&
      !window.__game.world.courtLife,
  );
  const old = await p.evaluate(() => JSON.stringify(window.__game.world));
  await p.locator("#courtNav [data-court-screen=court]").click();
  await p.locator("[data-enable-modules]").click();
  await confirm(p);
  const backup = await p.evaluate(async () => {
    const { readIntegratedBackup } = await import("./src/save.js?v=0.7.0");
    return readIntegratedBackup("before-modules");
  });
  assert.equal(
    backup === old,
    true,
    "protected raw backup must match the complete original campaign",
  );
  assert.equal(await p.evaluate(() => !!window.__game.world.courtLife), true);
  await ctx.close();
  await writeFile(
    `artifacts/${name}-modules-results.json`,
    JSON.stringify(results, null, 2),
  );
  console.log(name, "MODULE PACKS actual campaign PASS", results.length);
} finally {
  await browser.close();
}
