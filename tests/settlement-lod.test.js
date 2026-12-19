import test from "node:test";
import assert from "node:assert/strict";
import { settlementDisplay } from "../src/graphics/settlement-lod.js";
const village = { id: "regional-0", mapKind: "village", stage: 2, fortLevel: 1, site: "fortress" };
test("regional villages stay small and unlabelled in the national overview", () => {
  for (const scale of [0.12, 0.4, 0.7]) {
    const v = settlementDisplay(village, scale);
    const c = settlementDisplay({ ...village, id: "wolseong" }, scale);
    assert.ok(v.compact);
    assert.equal(v.label, false);
    assert.ok(v.size < c.size);
    assert.ok(v.size * scale >= 8);
    assert.equal(c.label, true);
    assert.equal(c.compact, false);
  }
});
test("small fort walls do not clutter overview, important sites and active siege retain art", () => {
  assert.ok(settlementDisplay({ ...village, id: "hwando" }, .4).major);
  assert.ok(settlementDisplay({ ...village, mapKind: "city" }, .4).major);
  assert.ok(settlementDisplay({ ...village, fortLevel: 3 }, .4).major);
  assert.equal(settlementDisplay({ ...village, siege: true }, .4).compact, false);
});
test("selection and zoom reveal labels without modifying settlement or army management", () => {
  const original = JSON.stringify(village);
  assert.ok(settlementDisplay(village, .4, true).label);
  assert.ok(settlementDisplay(village, 1, true).compact === false);
  assert.ok(settlementDisplay(village, 1, false, "holdings").label);
  assert.ok(settlementDisplay(village, 1.5).label);
  assert.equal(JSON.stringify(village), original);
});
