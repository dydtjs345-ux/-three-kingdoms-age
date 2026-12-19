/* Age of Dynasties tactical sandbox lifecycle. No campaign, save, or economy dependencies. */
(function(host){
'use strict';
const FACTIONS=['goguryeo','baekje','silla','gaya','xianbei'];
const ROLES=['light','spear','sword','archer','heavy','lightcav','armored','elite'];
const WEIGHTS=[16,20,13,16,10,9,7,9];
function seeded(seed){
 let x=(Number(seed)>>>0)||227336;
 return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};
}
function load(name,file){
 if(host[name])return host[name];
 if(typeof module!=='undefined'&&module.exports)return require('./'+file+'.js');
 throw new Error('Missing tactical module '+name);
}
class BattleEngine{
 constructor(opts={}){
  this.width=2400;this.height=1400;this.time=0;this.tick=0;this.acc=0;
  this.count=[200,500,1000].includes(+opts.count)?+opts.count:200;
  this.factions=[FACTIONS.includes(opts.left)?opts.left:'goguryeo',FACTIONS.includes(opts.right)?opts.right:'baekje'];
  this.auto=opts.auto===undefined?true:opts.auto;
  this.seed=opts.seed??123;
  this.rng=seeded(this.seed);this.visualRng=seeded(this.seed^0xb64da298);
  this.formations=[];this.actors=[];this.effects=[];this.projectiles=[];this.events=[];
  this.phase='deploy';this.winner=null;this.ended=false;
  this.total={arrows:0,cavalryCharges:0,melees:0,routes:0,reserveReleases:0,casualties:0};
  this.terrainAt=typeof opts.terrainAt==='function'?opts.terrainAt:null;
  this.terrain=this.terrainAt;
  this.position=load('BattlePosition','position');
  this.formation=load('BattleFormation','formation');
  this.actor=load('BattleActor','actor');
  this.orders=load('BattleOrders','orders');
  this.commandLayer=load('BattleCommander','commander');
  this.moraleModel=load('BattleMorale','morale');
  this.resolution=load('BattleResolution','resolution');
  for(let side=0;side<2;side++){
   let distributed=0;
   for(let index=0;index<ROLES.length;index++){
    let role=ROLES[index];
    if(role==='armored'&&this.factions[side]==='goguryeo')role='cataphract';
    const count=index===ROLES.length-1?this.count-distributed:Math.floor(this.count*WEIGHTS[index]/100);
    distributed+=count;
    const id=side*ROLES.length+index;
    const f=this.formation.create(this,{id,side,faction:this.factions[side],role,index,count});
    f.order={intent:'hold',source:'initial',at:0,target:null,...f.order};
    f.reserve=index===7;f.hold=f.reserve;
    f.fatigue??=0;f.pressure??=0;f.underRanged??=0;f.recentLoss??=0;
    this.formations.push(f);
   }
  }
  // Optional initial layout only; reject whole-formation footprint overlap.
  for(const f of this.formations){
   const raw=opts.deployment?.[f.id];
   if(!raw)continue;
   const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
   const x=Number.isFinite(raw.x)?clamp(raw.x,180,this.width-180):f.x;
   const y=Number.isFinite(raw.y)?clamp(raw.y,150,this.height-150):f.y;
   const depth=g=>(g.rows-1)*g.spacingX/2+9;
   const width=g=>(g.cols-1)*g.spacingY/2+5;
   if(this.formations.some(g=>g!==f&&Math.abs(x-g.x)<depth(f)+depth(g)&&Math.abs(y-g.y)<width(f)+width(g)))continue;
   const dx=x-f.x,dy=y-f.y;
   f.x=x;f.y=y;f.order.x=x;f.order.y=y;
   for(const u of f.units){u.x+=dx;u.y+=dy;u.prevX=u.x;u.prevY=u.y;}
  }
 }
 issue(formationId,raw){return this.orders.issue(this,Number(formationId),raw);}
 commander(side,raw){return this.commandLayer.issue(this,Number(side),raw);}
 setCommander(side,profile){return this.commandLayer.assign(this,Number(side),profile);}
 emit(type,x,y,extra={}){
  if(this.effects.length<320)this.effects.push({type,x,y,age:0,life:1,tx:x,ty:y,...extra});
 }
 event(type,f,target){
  this.events.push({time:this.time,type,formation:f?.id,target:target?.id});
  if(this.events.length>100)this.events.shift();
 }
 step(dt){
  if(!Number.isFinite(dt)||dt<=0)return;
  this.acc+=Math.min(1,dt);
  const h=1/30;
  while(this.acc+1e-10>=h){
   this.acc-=h;this.tick++;
   this._fixed(h);
  }
 }
 _fixed(h){
  for(let i=this.effects.length-1;i>=0;i--){
   const e=this.effects[i];e.age+=h;
   if(e.age>=e.life){this.effects[i]=this.effects[this.effects.length-1];this.effects.pop();}
  }
  if(this.ended){
   // Finish already-triggered death animations without running a losing side through new moves.
   for(const u of this.actors){
    if(u.dead){u.age+=h;u.stateAge=u.age;}
    else if(u.dying){
     u.stateAge=(u.stateAge??0)+h;
     if(u.stateAge>=u.hitUntil){u.dying=false;u.dead=true;u.age=0;u.state='die';u.stateAge=0;}
    }
   }
   return;
  }
  this.time+=h;
  if(this.auto)this.commandLayer.tick(this,h);
  this.position.move(this,h);
  for(const f of this.formations){f.physicalSpeed=Math.hypot(f.vx||0,f.vy||0);f.moving=f.physicalSpeed>1;}
  this.actor.update(this,h);
  this.resolution.update(this,h);
  this.moraleModel.update(this,h);
  const sides=[0,0];
  for(const f of this.formations)if(f.alive>0&&!f.routed)sides[f.side]+=f.alive;
  if(!sides[0]||!sides[1]){
   this.winner=sides[0]?0:sides[1]?1:'draw';
   this.ended=true;this.phase='ended';this.projectiles.length=0;this.event('ended');return;
  }
  if(this.formations.some(f=>f.alive&&f.inContact))this.phase='clash';
  else if(this.formations.some(f=>f.alive&&f.routed))this.phase='pursuit';
  else if(this.formations.some(f=>f.order?.type!=='hold'&&f.alive)||this.total.arrows)this.phase='advance';
  else this.phase='deploy';
 }
 observe(side=null){
  // Detached, sparse data for a future commander. No actor, FX, DOM, or live mutable references.
  // This prototype is full-information; fog and communication rules belong in a later adapter.
  const state=this.summary();
  const formations=this.formations.map(f=>({
   id:f.id,side:f.side,faction:f.faction,role:f.role,x:f.x,y:f.y,
   initial:f.initial,alive:f.alive,morale:f.morale,fatigue:f.fatigue,
   cohesion:f.cohesion,reserve:!!f.reserve,routed:!!f.routed,engaged:!!f.inContact,
   order:f.order?.intent||f.order?.type||'hold',target:f.order?.target??null
  }));
  const controlled=side===0||side===1?side:null;
  return {version:1,controlled,time:this.time,phase:state.phase,ended:state.ended,summary:state,formations};
 }
 summary(){
  const alive=[0,0],morale=[0,0],routed=[0,0],fatigue=[0,0];
  for(const f of this.formations){
   alive[f.side]+=f.alive;morale[f.side]+=f.morale*f.alive;fatigue[f.side]+=f.fatigue*f.alive;
   if(f.routed)routed[f.side]+=f.alive;
  }
  for(const side of [0,1]){
   morale[side]=alive[side]?morale[side]/alive[side]:0;
   fatigue[side]=alive[side]?fatigue[side]/alive[side]:0;
  }
  return {time:this.time,alive,morale,fatigue,routed,loss:alive.map(n=>this.count-n),winner:this.winner,phase:this.phase,ended:this.ended,total:{...this.total}};
 }
}
host.BattleEngine=BattleEngine;
if(typeof module!=='undefined'&&module.exports)module.exports=BattleEngine;
})(typeof globalThis==='undefined'?window:globalThis);
