const assert=require('node:assert/strict');
const Engine=require('./engine.js');
const run=(s,t,h=1/30)=>{for(let i=0;i<Math.round(t/h);i++)s.step(h);return s.summary();};
for(const n of [200,500,1000]){
 const s=new Engine({count:n,auto:false});
 assert.deepEqual(s.summary().alive,[n,n]);assert.equal(s.actors.length,n*2);
 assert(s.actors.every((u,i)=>u.id===i));
}
const seed=8817, opts={count:200,seed,auto:false};
const waiting=new Engine(opts);
assert.deepEqual(run(waiting,20).loss,[0,0]);assert.equal(waiting.winner,null);
const fighting=new Engine(opts);
for(let id=0;id<8;id++){
 if(fighting.formations[id].reserve)continue;
 assert.equal(fighting.issue(id,{type:'assault',target:id+8}).ok,true);
}
assert.equal(fighting.issue(999,{type:'assault'}).ok,false);
const replay=new Engine(opts);
for(let id=0;id<7;id++)replay.issue(id,{type:'assault',target:id+8});
const outcome=run(fighting,65);
assert.deepEqual(outcome,run(replay,65,1/60),'partitioned fixed step replay');
assert(outcome.total.casualties>0,'issued assault did not affect model outcome');
assert.equal(outcome.loss[0]+outcome.loss[1],outcome.total.casualties);
assert.equal(fighting.actors.filter(u=>u.dead||u.dying).length,outcome.total.casualties);
assert(fighting.actors.filter(u=>u.dead||u.dying).every(u=>u.x===u.deathPosition[0]&&u.y===u.deathPosition[1]));
console.log('Engine exact scale, no scripted idle result, order-sensitive casualties, timestep determinism, and strike anchors passed.',outcome.loss);
const archery=new Engine({count:200,auto:false,seed:8817,deployment:{3:{x:865,y:650},10:{x:1195,y:650}}});
const conflict=new Engine({count:200,auto:false,deployment:{0:{x:1824,y:285},1:{x:Infinity}}});
assert.notEqual(conflict.formations[0].x,1824);
assert(Number.isFinite(conflict.formations[1].x));
assert.equal(archery.formations[3].x,865);
assert(archery.issue(10,{type:'assault',target:3}).ok);
let firstBow=0,firstDagger=0;
for(let i=0;i<330;i++){
 archery.step(1/30);
 if(!firstBow&&archery.total.arrows)firstBow=archery.time;
 if(!firstDagger&&archery.actors.some(u=>u.weapon==='dagger'))firstDagger=archery.time;
}
assert(firstBow>0&&firstDagger>firstBow&&firstDagger<10);
console.log('Validated custom deployment, first bow',firstBow.toFixed(2),'s and contact dagger',firstDagger.toFixed(2),'s.');
