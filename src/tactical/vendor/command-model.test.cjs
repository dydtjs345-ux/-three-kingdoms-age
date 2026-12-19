'use strict';
const assert=require('node:assert/strict');
const Orders=require('./orders.js');
const Commander=require('./commander.js');
const Morale=require('./morale.js');
const build=()=>{
 const preset=(id,side,x,y,extra={})=>({id,side,x,y,initial:50,alive:50,morale:.90,fatigue:0,routed:false,hold:false,...extra});
 const events=[];
 return {width:2400,height:1400,time:0,ended:false,
  formations:[preset(0,0,800,700),preset(1,0,850,740,{role:'lightcav',cavalry:true}),preset(2,0,530,680,{hold:true,role:'elite'}),preset(3,1,1450,680),preset(4,1,1730,730,{routed:true})],
  total:{routes:0,reserveReleases:0},events,event:(type,f,g)=>events.push([type,f?.id,g?.id])};
};
{
 const e=build(), f=e.formations[0];
 assert.equal(Orders.catalog.length,12);
 assert.deepEqual(Orders.issue(e,0,{type:'charge'}),{ok:false,reason:'cavalry-required'});
 assert.equal(Orders.issue(e,0,{type:'pursuit',target:3}).reason,'no-routed-target');
 assert.equal(Orders.issue(e,0,{type:'assault',target:1}).reason,'no-enemy-target');
 assert.equal(Orders.issue(e,0,{type:'advance',x:Infinity}).reason,'invalid-point');
 assert.equal(Orders.issue(e,0,{type:'attack',target:3}).order.type,'attack');
 assert.equal(Orders.issue(e,0,{type:'pursuit',target:4}).order.target,4);
 assert.equal(Orders.issue(e,0,{type:'advance',x:-999,y:9999}).order.x,315);
 assert.equal(Orders.issue(e,0,'defend').order.intent,'defend');
 assert.equal(Orders.issue(e,0,'defend').order.type,'hold');
 const l=Orders.issue(e,0,{type:'flank-left',target:3}).order;
 const r=Orders.issue(e,0,{type:'flank-right',target:3}).order;
 assert(l.y<e.formations[3].y&&e.formations[3].y<r.y);
 assert(Orders.issue(e,0,'withdraw').order.x<f.x);
 assert.equal(Orders.issue(e,0,'regroup').order.type,'rally');
 assert.equal(Orders.issue(e,1,'charge').order.type,'charge');
 assert.equal(Orders.issue(e,2,'assault').reason,'reserve-not-deployed');
 assert(Orders.issue(e,2,'deploy-reserve').ok);
 assert.equal(e.total.reserveReleases,1);
 assert.equal(Orders.issue(e,2,'deploy-reserve').reason,'reserve-required');
 assert.equal(e.total.reserveReleases,1);
 assert.equal(Orders.issue(e,4,'assault').reason,'formation-routed');
 assert(Orders.issue(e,4,'regroup').ok);
}
{
 const e=build();
 const commander=Commander.assign(e,0,{id:'ad-hero',name:'A',leadership:129,experience:-3,traits:['stubborn','stubborn','careful'],preferences:{aggression:70}});
 assert.equal(commander.leadership,100);assert.equal(commander.experience,0);assert.deepEqual(commander.traits,['stubborn','careful']);
 assert(Object.isFrozen(commander.preferences));
 const result=Commander.issue(e,0,{type:'encircle',ids:[0,1,3],target:3});
 assert(result.ok);assert(result.results[0].order.y<e.formations[3].y);
 assert(e.formations[3].y<result.results[1].order.y);
 assert.equal(result.results[2].reason,'not-owned-or-unavailable');
 assert.equal(Commander.issue(e,0,{type:'encircle',ids:[0,3],target:3}).reason,'encircle-needs-two-formations');
 e.formations[3].x=1100;
 for(let i=0;i<20;i++)Commander.tick(e,.1);
 assert.equal(e.formations[0].order.intent,'encircle');
 assert.equal(e.formations[1].order.intent,'encircle');
 assert.equal(e.formations[3].order.source,'auto');
 assert(!e.formations[2].order);
 const n=build();n.autoEnabled=[false,true];
 for(let i=0;i<20;i++)Commander.tick(n,.1);
 assert(!n.formations[0].order);
}
{
 const e=build(), f=e.formations[0], e2=build(), fresh=e2.formations[0];
 f.x=1390;f.y=681;f.pressure=.92;f.recentLoss=3;f.underRanged=.55;f.moving=true;
 for(let i=0;i<160;i++){Morale.update(e,.04);Morale.update(e2,.04);}
 assert(f.morale<fresh.morale-.25);assert(f.fatigue>fresh.fatigue+.15);
 assert(f.routed);assert.equal(e.total.routes,1);
 Orders.issue(e,0,'regroup');
 f.x=440;f.y=700;f.pressure=0;f.recentLoss=0;f.underRanged=0;f.moving=false;
 for(let i=0;i<320;i++)Morale.update(e,.04);
 assert(!f.routed);assert(f.fatigue<.02);assert(f.morale>.43);
 assert(e.events.some(row=>row[0]==='regroup'));
}
console.log('Command catalog, validation, ownership, exclusive manual control, morale, fatigue, rout and regroup passed.');
