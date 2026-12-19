import test from "node:test";
import assert from "node:assert/strict";
import { UNITS } from "../src/data.js";
import { stepBattle } from "../src/battle.js";
import { createWorld } from "./helpers/legacy-world.js";
import { recruit } from "../src/recruitment.js";

test("silk Hwarang is a Silla specialist with one melee role and an armor trade-off", () => {
  const d = UNITS.hwarangSword;
  assert.equal(d.role, "sword");
  assert.equal(d.tradition, "silla");
  assert.ok(d.attack > UNITS.sword.attack);
  assert.ok(d.defense < UNITS.sword.defense);
  assert.ok(d.loyalty >= 85);
  assert.ok(!d.horses && !d.range && !d.ammo);
  assert.ok(UNITS.hwarang.horses && UNITS.hwarang.range);
  const w = createWorld();
  const attempt = recruit(w, "r0", "gungnae", "hwarangSword", 25);
  assert.equal(attempt.ok, false);
  assert.match(attempt.reason || attempt.error, /전통/);
});

test("Hwarang retains more morale per casualty than an ordinary sword unit", () => {
  function oneHit(type) {
    const unit = {experience: 0, fatigue: 0, cohesion: 100, morale: 100, strength: 100,
      start: 100, y: 40, battleWounded: 0, dead: 0, state: "melee", charge: false,
      nextDecision: 100, fort: 0, ammo: 0, rank: 0 };
    const battle = {tick: 0, time: 0, rng: 50, terrain: "plain", events: [], decisions: [],
      sides: ["goguryeo","silla"].map(faction=>({faction,commander:{tactics: 35, command: 35, martial: 35}})),
      units: [
        {...unit, id: "a", side: 0, x: 70, type: "sword", target: "b", nextAttack: 0},
        {...unit, id: "b", side: 1, x: 71, type, target: "a", nextAttack: 100},
      ]};
    stepBattle(battle, 0.1);
    const v = battle.units[1]; const losses = v.start - v.strength;
    assert.ok(losses > 0);
    return {losses, multiplier:(100-v.morale)/(losses/v.start*100*1.6+1)};
  }
  const ordinary = oneHit("sword"), elite = oneHit("hwarangSword");
  assert.ok(elite.losses >= ordinary.losses);
  assert.ok(elite.multiplier < ordinary.multiplier);
});
