import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { chromium, webkit } from "playwright";
const engine = process.env.BROWSER === "webkit" ? webkit : chromium;

const browser = await engine.launch({
  ...(engine === chromium && (process.env.CHROMIUM_EXECUTABLE || existsSync("/usr/bin/chromium"))
    ? { executablePath: process.env.CHROMIUM_EXECUTABLE || "/usr/bin/chromium", args: ["--no-sandbox"] }
    : {}),
});
const base = process.env.TEST_URL || "http://127.0.0.1:3000";
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true, hasTouch: true, deviceScaleFactor: 2,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base + "/?test=1");
  await page.locator('[data-action=start][data-faction="2"]').click();
  const result = await page.evaluate(async () => {
    const { assets, initializeAssets } = await import("./src/resources.js?v=0.5.1");
    const { muster } = await import("./src/forces.js?v=0.5.1");
    const { marchPlan } = await import("./src/orders.js?v=0.5.1");
    const { hexPosition } = await import("./src/hex-movement.js?v=0.5.1");
    await initializeAssets();
    const game = window.__game, w = game.world;
    if (w.armies.length || game.map.debug.markers.length) throw Error("Unexpected peacetime army");
    const s = w.settlements.find((s) => s.owner === w.player && s.manpower >= 50);
    const m = muster(w, w.player, { source: s.id, levies: 50, name: "신라 소집군" });
    if (!m.ok) throw Error(m.reason || m.error);
    const army = w.armies.find((a) => a.id === m.armyId);
    await assets.preload(["army.silla"]);
    const spy = window.sillaPaints = [];
    const draw = assets.draw;
    assets.draw = function (...args) {
      const shown = draw.apply(this, args);
      if (args[1] === "army.silla" && spy.length < 2000) {
        spy.push({ state: args[6]?.state, time: args[6]?.time });
      }
      return shown;
    };
    game.setWorld(w);
    game.map.focus(s.id);
    game.map.setArmy(army.id);
    window.sillaMarch = () => {
      while (army.readyTurn > w.turn) game.advance();
      const plan = w.tiles
        .filter((t) => t.land && t.nationId === "silla" && t.id !== army.tileId)
        .map((t) => marchPlan(w, w.player, army.id, t.id))
        .find((x) => x.ok && x.path.length >= 2);
      if (!plan) throw Error("No available destination");
      army.order = plan.order;
      const start = hexPosition(w, army);
      game.advance();
      const end = hexPosition(w, army);
      return { moved: start.x !== end.x || start.y !== end.y };
    };
    window.sillaShowSiege = () => {
      // Inject a campaign display fixture, not an actual change to siege rules.
      army.location = s.id;
      army.tileId = s.centerTileId;
      army.order = null;
      s.siege = { owner: army.owner, armyId: army.id, turns: 0 };
      game.setWorld(w);
      game.map.focus(s.id);
    };
    const entry = assets.manifest.assets["army.silla"];
    return { id: army.id, src: entry.src, states: Object.keys(entry.animations), ready: assets.ready("army.silla"),
      swordSrc: assets.manifest.assets["unit.silla.sword"].src };
  });
  assert.equal(result.src,"units/v06/silla-silk-hwarang-raised-siege.png");
  assert.equal(result.swordSrc,"units/v06/silla.png");
  assert.deepEqual(result.states,["idle","advance","siege"]);
  assert.ok(result.ready);
  await page.waitForFunction(() => window.sillaPaints.some((p) => p.state === "idle"));
  await mkdir("artifacts", { recursive: true });
  const clip = await page.evaluate((id) => {
    const {x,y} = window.__game.map.armyScreenPoint(id);
    return {x:Math.max(0,Math.round(x)-105), y:Math.max(0,Math.round(y)-87), width:210,height:150};
  }, result.id);
  await page.screenshot({path:`artifacts/${engine.name()}-silla-world-preview.png`,clip});
  assert.ok((await page.evaluate(() => window.sillaMarch())).moved);
  await page.waitForFunction(() => window.sillaPaints.some((p) => p.state === "advance"));
  await page.evaluate(() => window.sillaShowSiege());
  await page.waitForFunction(() => {
    const siege = window.sillaPaints.filter((p) => p.state === "siege");
    return siege.length >= 2 && siege.at(-1).time - siege[0].time > 0.125;
  });
  assert.deepEqual(errors,[]);
  console.log("Silla starts with no marker; mustering renders the new idle art; turn movement renders advance; a siege fixture renders the siege loop; tactical sword asset is unchanged.");
} finally {
  await browser.close();
}
