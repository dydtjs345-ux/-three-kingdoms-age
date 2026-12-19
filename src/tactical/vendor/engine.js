/* Age of Dynasties tactical sandbox lifecycle. No campaign, save, or economy dependencies. */
(function(host){
'use strict';
const FACTIONS=['goguryeo','baekje','silla','gaya','xianbei'];
const ROLES=['light','spear','sword','archer','heavy','lightcav','armored','elite'];
const WEIGHTS=[16,20,13,16,10,9,7,9];
// Static rig/slots are rebuilt from seed+roster. Store only authoritative dynamic state.
const ACTOR_STATE=['x','y','dir','state','stateAge','age','dead','dying','weapon','hp','hitUntil','attackClock'];
function seeded(seed){
 let x=(Number(seed)>>>0)||227336;
 const next=()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};
 Object.defineProperty(next,'state',{get:()=>x>>>0,set:v=>{x=v>>>0;}});return next;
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
  this.groundSpeed=Number.isFinite(opts.groundSpeed)?Math.max(0,Math.min(1.1,opts.groundSpeed)):1;
  this.maxTime=Number.isFinite(opts.maxTime)&&opts.maxTime>0?opts.maxTime:null;
  this.roster=opts.roster?structuredClone(opts.roster):null;
  this.position=load('BattlePosition','position');
  this.formation=load('BattleFormation','formation');
  this.actor=load('BattleActor','actor');
  this.orders=load('BattleOrders','orders');
  this.commandLayer=load('BattleCommander','commander');
  this.moraleModel=load('BattleMorale','morale');
  this.resolution=load('BattleResolution','resolution');
  const entries=[];
  if(this.roster){
   if(!Array.isArray(this.roster))throw Error('Invalid tactical roster');
   for(const raw of this.roster){
    if(![0,1].includes(raw.side)||!FACTIONS.includes(raw.faction)||!Object.hasOwn({light:1,spear:1,sword:1,archer:1,heavy:1,lightcav:1,armored:1,cataphract:1,elite:1},raw.role)||!Number.isInteger(raw.count)||raw.count<=0)throw Error('Invalid tactical formation');
    entries.push(raw);
   }
  }else for(let side=0;side<2;side++){
   let distributed=0;
   for(let index=0;index<ROLES.length;index++){
    let role=ROLES[index];if(role==='armored'&&this.factions[side]==='goguryeo')role='cataphract';
    const count=index===ROLES.length-1?this.count-distributed:Math.floor(this.count*WEIGHTS[index]/100);distributed+=count;
    entries.push({side,faction:this.factions[side],role,count,index,reserve:index===7});
   }
  }
  for(const raw of entries){
   const id=this.formations.length;
   const f=this.formation.create(this,{...raw,id});
   for(const key of ['campaignUnit','ranged','rangedRange','ammo','attackMultiplier','defenseMultiplier','antiCavalry','moraleScale','moraleLoss'])if(raw[key]!==undefined)f[key]=raw[key];
   if(Number.isFinite(raw.speed)&&raw.speed>0)f.speed=raw.speed;
   f.ranged??=f.role==='archer';f.ammo??=Number.MAX_SAFE_INTEGER;
   f.order={intent:'hold',source:'initial',at:0,target:null,...f.order};
   f.reserve=!!raw.reserve;f.hold=f.reserve;
   f.morale=raw.morale??1;f.fatigue=raw.fatigue??0;f.cohesion=raw.cohesion??1;
   f.pressure=0;f.underRanged=0;f.recentLoss=0;
   for(const u of f.units)u.weapon=f.ranged?'bow':null;
   this.formations.push(f);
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
 // Zero/negative speed and passable:false block both group and individual bodies.
 groundAt(x,y){
  const raw=this.terrainAt?this.terrainAt(x,y):this.groundSpeed;
  if(raw&&typeof raw==='object')return raw.passable===false?0:(Number.isFinite(raw.speed)?Math.max(0,Math.min(1.1,raw.speed)):1);
  return Number.isFinite(raw)?Math.max(0,Math.min(1.1,raw)):1;
 }
 traversable(x0,y0,x1,y1,rx=0,ry=0){
  if(!this.terrainAt)return this.groundSpeed>0;
  const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)/2));
  for(let i=0;i<=n;i++){
   const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*i/n;
   for(const [dx,dy] of [[0,0],[rx,0],[-rx,0],[0,ry],[0,-ry]])if(this.groundAt(x+dx,y+dy)<=0)return false;
  }
  return true;
 }
 setAutomatic(side,enabled=true){
  if(![0,1].includes(side))return {ok:false,reason:'invalid-side'};
  if(!Array.isArray(this.autoEnabled))this.autoEnabled=[this.auto!==false&&this.autoEnabled!==false,this.auto!==false&&this.autoEnabled!==false];
  this.autoEnabled[side]=!!enabled;
  if(enabled){this.auto=true;for(const f of this.formations)if(f.side===side)f.manualOrder=false;}
  return {ok:true};
 }
 snapshot(){
  const fields={};
  for(const k of ['time','tick','acc','phase','winner','ended','total','effects','projectiles','events','commandAutoClock','autoEnabled','commanders','_actorAdmission','endReason'])if(this[k]!==undefined)fields[k]=this[k];
  return {version:1,actorFormat:1,options:{count:this.count,left:this.factions[0],right:this.factions[1],seed:this.seed,auto:this.auto,maxTime:this.maxTime,groundSpeed:this.groundSpeed,roster:this.roster},rng:this.rng.state,fields,
   formations:this.formations.map(f=>{const out={};for(const k of Object.keys(f))if(!['units','_moveOrder'].includes(k))out[k]=f[k];return out;}),actors:this.actors.map(u=>ACTOR_STATE.map(k=>u[k]??null))};
 }
 static displayActor(template,row,format){
  const u={...template};
  if(format===1){for(let j=0;j<ACTOR_STATE.length;j++){const k=ACTOR_STATE[j];if(row[j]!==null)u[k]=row[j];else delete u[k];}}
  else Object.assign(u,row);
  u.prevX=u.x;u.prevY=u.y;
  if(u.dead||u.dying)u.deathPosition=[u.x,u.y];
  return u;
 }
 static restore(snapshot,terrainAt){
  if(snapshot?.version!==1)throw Error('Unsupported tactical snapshot');
  const e=new BattleEngine({...snapshot.options,terrainAt});
  if(e.actors.length!==snapshot.actors.length||e.formations.length!==snapshot.formations.length)throw Error('Invalid tactical snapshot size');
  Object.assign(e,structuredClone(snapshot.fields));e.rng.state=snapshot.rng;
  for(let i=0;i<e.actors.length;i++){
   const u=e.actors[i],row=snapshot.actors[i];
   if(snapshot.actorFormat===1){for(let j=0;j<ACTOR_STATE.length;j++)if(row[j]!==null)u[ACTOR_STATE[j]]=row[j];}
   else Object.assign(u,row);
   u.prevX=u.x;u.prevY=u.y;
   if(u.dead||u.dying)u.deathPosition=[u.x,u.y];
  }
  for(let i=0;i<e.formations.length;i++){const f=e.formations[i];Object.assign(f,structuredClone(snapshot.formations[i]));if(f._movePath)f._moveOrder=f.order;}
  return e;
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
   const wasEnded=this.ended;this._fixed(h);
   if(!wasEnded&&this.ended){this.acc=0;break;}
  }
  if(Math.abs(this.acc)<1e-9)this.acc=0;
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
  if(this.beforeTick)this.beforeTick(this,h);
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
  if(this.maxTime&&this.time+1e-8>=this.maxTime){this.ended=true;this.winner='draw';this.phase='ended';this.endReason='time-limit';this.projectiles.length=0;this.event('ended');return;}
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
  return {time:this.time,alive,morale,fatigue,routed,loss:alive.map((n,side)=>this.formations.filter(f=>f.side===side).reduce((sum,f)=>sum+f.initial,0)-n),winner:this.winner,phase:this.phase,ended:this.ended,total:{...this.total}};
 }
}
host.BattleEngine=BattleEngine;
if(typeof module!=='undefined'&&module.exports)module.exports=BattleEngine;
})(typeof globalThis==='undefined'?window:globalThis);
