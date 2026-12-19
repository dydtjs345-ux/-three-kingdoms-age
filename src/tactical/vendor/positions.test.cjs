const assert=require("node:assert/strict");
const F=require("./formation"),P=require("./position"),A=require("./actor");
function e(){return {formations:[],actors:[],width:2400,height:1400,seed:51,time:0};}
function add(s,p){const f=F.create(s,p);s.formations.push(f);return f;}
function tick(s,n=1){while(n--){s.time+=1/30;P.move(s,1/30);A.update(s,1/30);}}
const s=e();
const l=add(s,{side:0,faction:"silla",role:"sword",count:40,x:1030,y:660});
const r=add(s,{side:1,faction:"xianbei",role:"archer",count:40,x:1240,y:660});
l.order={type:"attack",target:r.id};
const start=l.x;
tick(s,270);
assert(l.x>start+100);
assert(l.units.some(u=>u.engaged&&u.nearEnemy>=0));
assert(r.units.some(u=>u.engaged&&u.weapon==="dagger"));
assert(r.units.some(u=>!u.engaged&&u.weapon==="bow"));
const dying=r.units.find(u=>u.engaged);
dying.dying=true;dying.hitUntil=.23;const at=[dying.x,dying.y];
tick(s,13);assert(dying.dead&&dying.age>0);assert.deepEqual([dying.x,dying.y],at);
const large=e();
for(let side=0;side<2;side++)for(let index=0;index<8;index++){
 const f=add(large,{side,faction:side?"xianbei":"silla",role:index>4?"armored":"spear",index,count:125});
 f.order={type:index>4?"charge":"advance",x:side===0?1480:970,y:f.y};
}
function overlaps(s){
 const k=s._actorGrid;
 let n=0;
 for(const u of s.actors)if(!u.dead&&!u.dying&&k.occupied(u.x,u.y,u))n++;
 return n;
}
let worst=0;
for(let i=0;i<32;i++){tick(large,8);worst=Math.max(worst,overlaps(large));}
assert.equal(large.actors.length,2000);
assert(worst===0,"No occupied anatomical overlap in 2,000-actor scenario");
console.log("Pass: movement, grid occupancy, melee, bow-to-dagger switch, stable deaths; zero overlap across 2,000 actors at 32 samples.");
const wing=e(), w1=add(wing,{side:0,faction:"silla",role:"spear",count:35,x:830,y:680}),w2=add(wing,{side:1,faction:"gaya",role:"heavy",count:35,x:1130,y:680});
w1.order={type:"flank",x:1085,y:535,target:w2.id};const route=new Set();
for(let i=0;i<460;i++){tick(wing);route.add(w1.flankPhase);}
assert(route.has("waypoint")&&route.has("close"));
assert(w1.y>600);
assert(w1.units.some(u=>u.engaged),"Flank reclosed after leaving its waypoint");
w2.alive=0;tick(wing);assert.equal(w1.moveIntent,"hold");
function ride(order){
 const a=e(), f=add(a,{side:0,faction:"goguryeo",role:"lightcav",count:35,x:795,y:650}), g=add(a,{side:1,faction:"gaya",role:"heavy",count:35,x:1175,y:650});
 f.order={type:order,target:g.id};
 const phases=new Set(), center=[];
 for(let i=0;i<320;i++){tick(a);phases.add(f.chargePhase);center.push([f.x,f.y]);}
 return {phases,deepest:Math.max(...center.map(p=>p[0])),f};
}
const charge=ride("charge"), assault=ride("attack");
assert.deepEqual([...charge.phases],["runup","contact","disengage","rally"]);
assert.equal(charge.f.spentCharge,true);
assert(charge.deepest-assault.deepest>30,"Charge has a distinct position carry after crossing contact line");
assert(Math.abs(charge.f.y-650)>50,"Cavalry peels away after one charge");
assert(assault.phases.size===1&&assault.phases.has(null));
console.log("Pass: flank closes on target after its waypoint; charge carries, peels and rallies instead of looping.");
