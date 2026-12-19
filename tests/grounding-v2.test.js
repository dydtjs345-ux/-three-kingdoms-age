import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { validateManifest, animationFrame } from "../src/graphics/asset-schema.js?v=0.5.1";
test("v06 atlas sizes and new campaign animations match the validated manifest", async () => {
  const m=validateManifest(JSON.parse(await readFile("assets/manifest.json","utf8")));
  for (const [id,e] of Object.entries(m.assets)) {
    if(!e.src.includes("/v06/")) continue;
    const png=await readFile("assets/"+e.src);
    assert.ok(png.readUInt32BE(16)>=e.width,id);
    assert.ok(png.readUInt32BE(20)>=e.height,id);
  }
  for(const f of ["goguryeo","baekje","silla","gaya"]){
    const e=m.assets["army."+f];
    assert.equal(e.animations.advance.frames.length,8);
    assert.equal(e.animations.siege.frames.length,8);
    assert.equal(animationFrame(e,"advance",0).index,4);
    assert.equal(animationFrame(e,"siege",0).index,12);
    assert.ok(m.assets["army.camp."+f]);
    assert.ok(m.assets["unit."+f+".spear"]);
  }
  assert.equal(Object.keys(m.assets).filter(k=>k.startsWith("world.civil.")).length,24);
  assert.equal(Object.keys(m.assets).filter(k=>k.startsWith("world.stage.")).length,4);
});

test("Silla's Hwarang-inspired marker keeps the original atlas layout and does not replace battle art", async () => {
  const m = validateManifest(JSON.parse(await readFile("assets/manifest.json", "utf8")));
  const world = m.assets["army.silla"];
  assert.equal(world.src, "units/v06/silla-unified-siege.png");
  assert.deepEqual(world.anchor, [0.5, 0.95]);
  assert.equal(m.assets["unit.silla.sword"].src, "units/v06/silla.png");
  assert.equal(m.assets["unit.silla.spear"].src, "units/v06/silla-spear.png");
  assert.equal(m.assets["army.camp.silla"].src, "units/v06/silla-camp.png");
  const png = await readFile("assets/" + world.src);
  assert.equal(png.readUInt32BE(16), 384);
  assert.equal(png.readUInt32BE(20), 480);
  assert.equal(png[25], 6);
});

test("all four final campaign markers retain the 96px animation contract and separate tactical art", async () => {
  const m = validateManifest(JSON.parse(await readFile("assets/manifest.json", "utf8")));
  const names = { goguryeo: "goguryeo-unified-siege.png", baekje: "baekje-unified-siege.png", silla: "silla-unified-siege.png", gaya: "gaya-heavy-iron-final.png" };
  for (const [f,name] of Object.entries(names)) {
    const world = m.assets["army."+f];
    assert.equal(world.src, "units/v06/"+name);
    assert.deepEqual(world.anchor, [0.5, 0.95]);
    assert.deepEqual(world.animations.advance.frames, [4,5,6,7,8,9,10,11]);
    assert.deepEqual(world.animations.siege.frames, [12,13,14,15,16,17,18,19]);
    assert.equal(world.animations.siege.fps, 8);
    assert.equal(m.assets["unit."+f+".sword"].src, "units/v06/"+f+".png");
    const png = await readFile("assets/"+world.src);
    assert.equal(png.readUInt32BE(16), 384);
    assert.equal(png.readUInt32BE(20), 480);
    assert.equal(png[25], 6);
  }
});
