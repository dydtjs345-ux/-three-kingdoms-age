import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { defenseTier, perimeterBounds } from "../src/graphics/defenses.js?v=0.7.0";
import { validateManifest } from "../src/graphics/asset-schema.js?v=0.7.0";
test("layered fortification geometry encloses the 256x160 town footprint", () => {
  const a=perimeterBounds(160,104,256,160);
  assert.equal(a.x,0); assert.ok(Math.abs(a.y+9.6)<1e-6); assert.equal(a.width,320); assert.equal(a.height,208);
  assert.equal(defenseTier(1,"wall"),"palisade");
  assert.equal(defenseTier(1,"mountainFort"),"stone");
  assert.equal(defenseTier(4,"wall"),"high");
});
test("fortification atlas contains back and front layers for every tier", async () => {
  const m=validateManifest(JSON.parse(await readFile("assets/manifest.json","utf8")));
  const png=await readFile("assets/buildings/v06/fortification-perimeter.png");
  assert.equal(png.readUInt32BE(16),960);assert.equal(png.readUInt32BE(20),416);
  for(const [i,tier] of ["palisade","stone","high"].entries())
    for(const [j,part] of ["back","front"].entries()){
      const e=m.assets[`world.perimeter.${tier}.${part}`];
      assert.equal(e.animations.idle.frames[0],j*3+i);
      assert.equal(e.frame.width,320);assert.equal(e.frame.height,208);
    }
});
