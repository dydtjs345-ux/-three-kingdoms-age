const assert=require("node:assert/strict");
const BattleEngine=require("./engine.js");
const s=new BattleEngine({auto:false,count:200,seed:8817,deployment:{3:{x:865,y:650},10:{x:1195,y:650}}});
const p=s.setCommander(0,{id:"archer-demo",traits:["cautious"],personality:"careful",leadership:70,experience:42,preferences:{preferredOrders:["defend"]}});
assert.equal(p.preferences.preferredOrders[0],"defend");
const snap=s.observe(0), og=s.formations[0].x;
snap.formations[0].x=0;snap.summary.alive[0]=0;
assert.equal(s.formations[0].x,og);assert.equal(s.summary().alive[0],200);
assert(!s.commander(0,{id:10,type:"charge"}).ok);
assert(s.issue(10,{type:"assault",target:3}).ok);
let blades=0, arrows=0, hits=0;
for(let i=0;i<30*9;i++){
 s.step(1/30);
 const arch=s.formations[3];
 blades=Math.max(blades,arch.units.filter(u=>u.weapon==="dagger"&&u.engaged&&!u.dead&&!u.dying).length);
 arrows=Math.max(arrows,s.total.arrows);
 hits=Math.max(hits,s.total.casualties);
}
assert(blades>=2&&arrows>=1&&hits>=1,"live demonstration must show both ranged and dagger combat");
console.log({blades,arrows,hits});
