import { waitForAssets } from "./helpers/browser-assets.mjs";
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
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
const ctx = await browser.newContext({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 3,
  }),
  p = await ctx.newPage(),
  errors = [],
  checks = [];
p.on("pageerror", (e) => errors.push(String(e)));
await mkdir("artifacts", { recursive: true });
async function tap(id) {
  const point = await p.evaluate(
      (id) => window.__game.map.tileScreenPoint(id),
      id,
    ),
    box = await p.locator("#map").boundingBox();
  await p.touchscreen.tap(box.x + point.x, box.y + point.y);
}
async function focus(id) {
  await p.evaluate((id) => window.__game.map.focus(id), id);
  await p.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
}
async function close() {
  await p.locator("#panelClose").click();
}
try {
  await p.goto(base + "/?test=1&legacy=1");
  await p.locator('[data-action=start][data-faction="0"]').click();
  await waitForAssets(p, { ready: ["terrain.grass"] });
  const stats = await p.evaluate(() => ({
    version: window.__game.world.version,
    tiles: window.__game.world.tiles.length,
    army: window.__game.world.armies.length,
    visible: window.__game.map.debug.hex.visible,
    borders: window.__game.map.debug.hex.borders,
  }));
  assert.equal(stats.version, 5);
  assert.equal(stats.tiles, 4592);
  assert.equal(stats.army, 0);
  assert.ok(stats.visible < 400);
  assert.ok(
    !stats.borders.tile &&
      !stats.borders.estate &&
      !stats.borders.province &&
      stats.borders.national,
  );
  await p.locator("[data-mode=terrain]").click();
  assert.ok(
    await p.evaluate(() => window.__game.map.debug.hex.borders.tile > 0),
  );
  await p.locator("[data-mode=political]").click();
  checks.push(
    "real 4592-hex world, independent hierarchy, no peacetime armies, viewport culling and boundary levels",
  );
  await p.evaluate(() => window.__game.map.reset());
  await p.screenshot({ path: `artifacts/${engine.name()}-hex-world.png` });
  const source = await p.evaluate(() => {
    const w = window.__game.world,
      s = w.settlements.find(
        (s) =>
          s.owner === w.player &&
          s.slots.some((b) => !b) &&
          s.tileIds.some(
            (id) => w.tiles.find((t) => t.id === id).terrain === "farmland",
          ),
      ),
      id = s.tileIds.find(
        (id) => w.tiles.find((t) => t.id === id).terrain === "farmland",
      );
    return {
      estate: s.id,
      tile: id,
      slot: s.slots.findIndex((b) => !b),
      gold: w.characters[0].treasury,
      wood: s.stock.timber,
    };
  });
  await focus(source.tile);
  await tap(source.tile);
  assert.equal(
    await p.evaluate(() => window.__game.map.debug.selectedTile),
    source.tile,
  );
  assert.match(await p.locator("#panel").innerText(), new RegExp(source.tile));
  await p.locator("[data-action=buildHere]").click();
  assert.equal(await p.locator("#buildSiteSelect").inputValue(), source.tile);
  assert.equal(await p.locator(".slots").first().locator(".slot").count(), 4);
  await p.locator(`[data-action=slot][data-index="${source.slot}"]`).click();
  await p.locator("[data-action=build][data-type=farm]").click();
  assert.equal(
    await p.evaluate(() => window.__game.world.characters[0].treasury),
    source.gold - 160,
  );
  assert.equal(
    await p.evaluate(
      (id) =>
        window.__game.world.settlements.find((s) => s.id === id).stock.timber,
      source.estate,
    ),
    source.wood - 15,
  );
  assert.equal(
    await p.evaluate(
      (id) =>
        window.__game.world.settlements.find((s) => s.id === id).queue.tileId,
      source.estate,
    ),
    source.tile,
  );
  await close();
  await p.locator("#turnBtn").click();
  await p.locator("#turnBtn").click();
  assert.equal(
    await p.evaluate(
      (s) =>
        window.__game.world.settlements.find((e) => e.id === s.estate).slots[
          s.slot
        ].tileId,
      source,
    ),
    source.tile,
  );
  assert.equal(await p.evaluate(() => window.__game.world.armies.length), 0);
  checks.push(
    "real tile placement, four ordinary slots, gold/material deductions and construction completion",
  );
  const modes = new Set();
  for (const mode of [
    "political",
    "holdings",
    "terrain",
    "resources",
    "military",
  ]) {
    await p.locator(`[data-mode=${mode}]`).click();
    await p.evaluate(() => new Promise(requestAnimationFrame));
    modes.add(await p.locator("#map").evaluate((c) => c.toDataURL()));
  }
  assert.equal(modes.size, 5);
  checks.push("five distinct working map modes");
  await focus(source.tile);
  const z = await p.evaluate(() => window.__game.map.zoomLevel);
  await p.evaluate(() => {
    const c = document.querySelector("#map"),
      b = c.getBoundingClientRect(),
      send = (type, id, x) =>
        c.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            pointerType: "touch",
            pointerId: id,
            clientX: b.x + x,
            clientY: b.y + b.height / 2,
          }),
        );
    send("pointerdown", 41, 280);
    send("pointerdown", 42, 540);
    send("pointermove", 41, 230);
    send("pointermove", 42, 590);
    send("pointerup", 41, 230);
    send("pointerup", 42, 590);
  });
  assert.ok(await p.evaluate((z) => window.__game.map.zoomLevel > z * 1.3, z));
  const before = await p.evaluate(
      (id) => window.__game.map.tileScreenPoint(id),
      source.tile,
    ),
    box = await p.locator("#map").boundingBox();
  await p.mouse.move(box.x + 420, box.y + 120);
  await p.mouse.down();
  await p.mouse.move(box.x + 460, box.y + 155, { steps: 6 });
  await p.mouse.up();
  const after = await p.evaluate(
    (id) => window.__game.map.tileScreenPoint(id),
    source.tile,
  );
  assert.ok(after.x - before.x > 30 && after.y - before.y > 25);
  for (const zoom of [0.6, 1.8]) {
    await focus(source.tile);
    await p.evaluate((f) => window.__game.map.zoom(f), zoom);
    const pt = await p.evaluate(
      (id) => window.__game.map.tileScreenPoint(id),
      source.tile,
    );
    assert.equal(
      await p.evaluate((pt) => window.__game.map.tileAtScreen(pt.x, pt.y), pt),
      source.tile,
    );
    await tap(source.tile);
    assert.equal(
      await p.evaluate(() => window.__game.map.debug.selectedTile),
      source.tile,
    );
    await close();
  }
  checks.push(
    "actual touch selection, pointer drag, two-pointer pinch and identical picking at different zoom levels",
  );
  for (const kind of ["water", "unclaimed"]) {
    const id = await p.evaluate(
      (kind) =>
        window.__game.world.tiles.find(
          (t) =>
            t.x > 100 &&
            t.y > 100 &&
            t.x < 4700 &&
            t.y < 3900 &&
            (kind === "water" ? !t.land : t.land && !t.estateId),
        ).id,
      kind,
    );
    await focus(id);
    await tap(id);
    assert.match(await p.locator("#panel").innerText(), new RegExp(id));
    assert.equal(await p.locator("[data-action=buildHere]").count(), 0);
    await p.screenshot({ path: `artifacts/${engine.name()}-hex-${kind}.png` });
    await close();
  }
  checks.push("water and unclaimed land are selectable with real tile data");
  await p.locator("[data-nav=army]").click();
  await p.locator("#holdingSelect").selectOption("gungnae");
  await p.locator("[data-tab=army]").click();
  await p.locator("[data-action=openMuster]").click();
  await p.locator("[data-force-count=light]").fill("25");
  await p.locator("[data-action=confirmMuster]").click();
  const corps = await p.evaluate(() => window.__game.world.armies[0].id),
    dest = await p.evaluate(async () => {
      const { hexRoute } = await import("./src/hex-movement.js?v=0.8.0");
      const w = window.__game.world,
        a = w.armies[0];
      return w.tiles.find(
        (t) =>
          t.land &&
          (!t.nationId || t.nationId === "goguryeo") &&
          (hexRoute(w, a, a.tileId, t.id)?.length || 0) >= 7,
      ).id;
    });
  await p
    .locator(`#armyCommand [data-action=march][data-army="${corps}"]`)
    .click();
  await focus(dest);
  await tap(dest);
  assert.match(await p.locator("#modalContent").innerText(), /예상 \d+턴/);
  await p.screenshot({ path: `artifacts/${engine.name()}-hex-march.png` });
  await p.locator("[data-action=confirmMarch]").click();
  const initial = await p.evaluate(() => ({
    tile: window.__game.world.armies[0].tileId,
    kind: window.__game.world.armies[0].order.kind,
  }));
  assert.equal(initial.kind, "hex");
  await p.locator("#turnBtn").click();
  assert.notEqual(
    await p.evaluate(() => window.__game.world.armies[0].tileId),
    initial.tile,
  );
  await p.locator("#saveBtn").click();
  const saved = await p.evaluate(() => JSON.stringify(window.__game.world));
  await p.reload();
  await p.locator('[data-action="continueCampaign"]').click();
  const restored = await p.evaluate(() => JSON.stringify(window.__game.world));
  if (restored !== saved) {
    await writeFile("artifacts/hex-save-expected.json", saved);
    await writeFile("artifacts/hex-save-actual.json", restored);
    const diff = (a, b, path = "") => {
      if (JSON.stringify(a) === JSON.stringify(b)) return null;
      if (!a || !b || typeof a !== "object" || typeof b !== "object")
        return { path, expected: a, actual: b };
      for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
        const d = diff(a[k], b[k], path + "." + k);
        if (d) return d;
      }
    };
    throw Error(
      "Save mismatch: " +
        JSON.stringify(diff(JSON.parse(saved), JSON.parse(restored))),
    );
  }
  checks.push(
    "explicit 25-soldier muster, real hex destination/ETA, turn movement and saved remaining route",
  );
  await p.locator("[data-nav=army]").click();
  await p.locator(`[data-action=selectArmy][data-army="${corps}"]`).click();
  await p
    .locator(`#armyCommand [data-action=march][data-army="${corps}"]`)
    .click();
  const home = await p.evaluate(
    () => window.__game.world.settlements[0].centerTileId,
  );
  await focus(home);
  await tap(home);
  await p.locator("[data-action=confirmMarch]").click();
  await p.locator("#armyCommand [data-action=cancelMarch]").click();
  if (await p.evaluate(() => !!window.__game.world.armies[0].order))
    await p.locator("#turnBtn").click();
  assert.equal(
    await p.evaluate(() => window.__game.world.armies[0].order),
    null,
  );
  checks.push("hex destination changes and cancellation work through touch UI");
  await p.setViewportSize({ width: 390, height: 844 });
  await p.evaluate(() => new Promise(requestAnimationFrame));
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth > innerWidth),
    false,
  );
  await p.setViewportSize({ width: 844, height: 390 });
  await p.evaluate(() => new Promise(requestAnimationFrame));
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollHeight > innerHeight),
    false,
  );
  await p.locator("#helpBtn").click();
  await p
    .locator("#importFile")
    .setInputFiles("tests/fixtures/v03-extra-facilities.json");
  await p.waitForFunction(
    () => window.__game.world.hexMigration?.fromVersion === 3,
  );
  assert.equal(await p.evaluate(() => window.__game.world.version), 5);
  await p.locator("[data-nav=estate]").click();
  await p.locator("#holdingSelect").selectOption("gungnae");
  assert.match(await p.locator("#panel").innerText(), /보존 시설/);
  assert.equal(await p.locator(".slots").first().locator(".slot").count(), 4);
  checks.push(
    "portrait/landscape fit and real v3 import keeps extra facilities outside the four slots",
  );
  await p.screenshot({ path: `artifacts/${engine.name()}-hex-preserved.png` });
  assert.deepEqual(errors, []);
  const result = {
    engine: engine.name(),
    url: base,
    passed: true,
    checks,
    stats,
    errors,
    note: "Cloud headless mobile browser; physical iPhone FPS and OS memory unmeasured.",
  };
  await writeFile(
    `artifacts/${engine.name()}-hex-results.json`,
    JSON.stringify(result, null, 2),
  );
  console.log(result);
} catch (e) {
  await p.screenshot({ path: `artifacts/${engine.name()}-hex-failure.png` });
  throw e;
} finally {
  await browser.close();
}
