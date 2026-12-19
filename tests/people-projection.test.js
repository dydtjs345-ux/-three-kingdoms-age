import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld} from '../src/world.js';
import {deserialize} from '../src/save.js';
import {campaignPersonProfile,campaignPeoplePanel} from '../src/people-projection.js';
import {TRAITS} from '../src/people/traits.mjs';

test('v0.6 campaign IDs, existing legal family and property survive a read-only trait projection',()=>{
 const w=createWorld();const before=JSON.stringify(w);const p=campaignPersonProfile(w,'r0');
 assert.equal(TRAITS.length,171);assert.equal(p.id,'r0');assert.equal(p.nationId,w.characters.find(x=>x.id==='r0').faction);
 assert.ok(p.family.children.some(x=>x.id==='h0'));assert.ok(campaignPersonProfile(w,'h0').family.parents.some(x=>x.id==='r0'));
 assert.equal(p.traits[0].id,'brave');assert.equal(p.traits[0].source,'legacy-personality');assert.equal(p.effectiveSkills.intrigue,null);
 assert.equal(p.commander,null);assert.ok(p.directEstateIds.length);assert.equal(JSON.stringify(w),before);
 assert.equal(campaignPersonProfile(w,'not-an-id'),null);
});
test('recognized traits adjust projected stats, unknown traits remain saved and NPC cap is read-only',()=>{
 const w=createWorld(),c=w.characters.find(x=>x.id==='v0');c.traits=['diplomatic','brave','loyal','generous','old-unknown'];const before=JSON.stringify(w);
 const p=campaignPersonProfile(w,c.id);assert.equal(p.traits.filter(t=>t.category==='성격').length,3);assert.equal(p.effectiveSkills.diplomacy,c.charisma+7);
 assert.deepEqual(p.unknownTraitIds,['old-unknown']);assert.equal(JSON.stringify(w),before);
});
test('custom metadata is preserved by existing v5 save path and creates no synthetic relatives',()=>{
 const w=createWorld(),c=w.characters.find(x=>x.id==='r0');c.traits=['brave','custom-id'];const snapshot=JSON.stringify(w);
 const r=deserialize(snapshot),p=campaignPersonProfile(r,'r0');
 assert.deepEqual(r.characters.find(x=>x.id==='r0').traits,c.traits);assert.equal(p.family.spouses.length,0);assert.equal(p.family.children.length,1);
});
test('panel escapes family names and never fabricates unknown abilities',()=>{
 const w=createWorld();w.characters.find(x=>x.id==='h0').name='<img src=x onerror=alert(1)>';
 const html=campaignPeoplePanel(w,'r0');assert.ok(html.includes('&lt;img'));assert.ok(!html.includes('<img'));assert.ok(html.includes('미기록'));
});
