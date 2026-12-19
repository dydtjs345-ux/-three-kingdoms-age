const assert=require('node:assert/strict');
const R=require('./resolution.js');
const fixture=(armed='dagger',distance=16)=>{
 const a={id:0,formation:0,side:0,hp:1,x:500,y:500,nearEnemy:1,engaged:distance<20,weapon:armed};
 const b={id:1,formation:1,side:1,hp:1,x:500+distance,y:500,nearEnemy:-1};
 const f={id:0,side:0,role:'archer',x:a.x,y:a.y,units:[a],alive:1,morale:1};
 const g={id:1,side:1,role:'heavy',x:b.x,y:b.y,units:[b],alive:1,morale:1};
 return {a,b,f,g,s:{formations:[f,g],actors:[a,b],projectiles:[],total:{melees:0,arrows:0,cavalryCharges:0,casualties:0},rng:()=>.5,event(){},emit(){}}};
};
{
 const {b,g,s}=fixture();
 for(let i=0;i<320;i++)R.update(s,1/30);
 assert.equal(s.total.arrows,0); assert.equal(s.total.casualties,1);
 assert.equal(g.alive,0);assert(b.dying);assert.deepEqual(b.deathPosition,[516,500]);
}
{
 const {b,s}=fixture('bow',180);
 R.update(s,1.05);assert.equal(s.total.arrows,1);assert.equal(b.hp,1);
 R.update(s,.5);assert.equal(b.hp,1,'projectile not landed yet');
 // A projectile may miss a moving soldier rather than subtracting a casualty by timer alone.
 b.y=570;R.update(s,1.05);assert.equal(b.hp,1);
}
{
 const {b,s}=fixture('bow',500);
 for(let i=0;i<320;i++)R.update(s,1/30);
 assert.equal(b.hp,1);assert.equal(s.total.arrows,0);
}
console.log('Bow travel, dodged projectile, out-of-range safety and direct dagger casualties passed.');
{
 const {b,g,s}=fixture();
 g.order={type:'hold',intent:'defend'};
 R.update(s,1/30);
 const braced=b.hp;
 const exposed=fixture();
 R.update(exposed.s,1/30);
 assert(braced>exposed.b.hp,'defend did not reduce incoming direct damage');
}
{
 const {a,b,f,s}=fixture('bow',50);
 f.role='lightcav';f.cavalry=true;f.physicalSpeed=80;f.fatigue=.2;
 f.order={type:'charge',intent:'charge'};
 b.hp=15;
 const tick=n=>{for(let i=0;i<n;i++)R.update(s,1/30)};
 tick(40);a.engaged=true;b.x=a.x+13;tick(8);
 assert.equal(s.total.cavalryCharges,1);
 a.engaged=false;b.x=a.x+50;f.order={type:'hold',intent:'hold'};tick(180);
 assert.equal(f.spentCharge,false,'continued regroup/hold did not restore readiness');
 f.order={type:'charge',intent:'charge'};tick(40);
 a.engaged=true;b.x=a.x+13;tick(8);
 assert.equal(s.total.cavalryCharges,2);
}
console.log('Defensive order reduces damage and rested cavalry can charge again.');
