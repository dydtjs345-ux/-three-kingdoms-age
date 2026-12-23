/* Fictional tactical cadence and in-session campaign-turn hand-off. */
(function(host){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function hash(i){let a=Math.imul((i|0)+1,0x9e3779b1);a^=a>>>16;return(a>>>0)/4294967296;}
const base={light:1.75,sword:2.05,spear:2.25,archer:4.7,heavy:2.75,elite:1.88,lightcav:2.05,armored:2.6,cataphract:2.85};
function unitSeed(sim,u,cycle=0){return hash((sim.seed|0)*19+u.id*131+cycle*1277);}
function profile(seed,id,role){
 const p=hash((seed|0)*31+id*173);
 const q=hash((seed|0)*29+id*113+7);
 return {period:(base[role]||2.2)*(.91+p*.42),initial:.45+q*2.15,rest:.55+q*.45,motion:.85+p*.14};
}
function initFormation(sim,f){
 f.tempo=profile(sim.seed,f.id,f.role);
 f.clock=f.tempo.initial;
 f.fatigue=Number.isFinite(f.fatigue)?f.fatigue:0;
 f.exchangeCount=0;f.firstContactAt=null;
}
function interval(sim,f,ranged=false){
 const tempo=f.tempo||profile(sim.seed,f.id,f.role);
 const n=f.exchangeCount=(f.exchangeCount||0)+1;
 const jitter=.78+hash((sim.seed|0)*17+f.id*241+n*199)*.52;
 return (ranged?Math.max(3.9,tempo.period):tempo.period)*jitter*(1+(f.fatigue||0)*.48);
}
function sizeFactor(count){return count<=200?1.22:count<=500?1:.76;}
function individualInterval(sim,u,f,cycle=0){
 const tempo=f.tempo||profile(sim.seed,f.id,f.role);
 return Math.max(.95,tempo.period*(.72+unitSeed(sim,u,cycle)*.75)*(1+(f.fatigue||0)*.65));
}
function individualDelay(sim,u,f){return .30+unitSeed(sim,u,17)*Math.min(1.65,(f.tempo?.period||2.1)*.62);}
function meleeState(sim,u,f){
 const t=sim.time;
 // New encounters start with a distributed readiness delay, not a simultaneous first swing.
 if(!Number.isFinite(u.meleeNext)||t-(u.meleeLast||0)>.55){
  u.meleeCycle=(u.meleeCycle||0)+1;
  u.meleeStart=t+individualDelay(sim,u,f);
  u.meleeDuration=.52+unitSeed(sim,u,u.meleeCycle+11)*.38;
  u.meleeNext=u.meleeStart+individualInterval(sim,u,f,u.meleeCycle);
 }
 u.meleeLast=t;
 if(t>=u.meleeNext){
  u.meleeCycle=(u.meleeCycle||0)+1;
  u.meleeStart=t;
  u.meleeDuration=.52+unitSeed(sim,u,u.meleeCycle+11)*.38;
  u.meleeNext=t+individualInterval(sim,u,f,u.meleeCycle);
 }
 return t>=u.meleeStart&&t<u.meleeStart+u.meleeDuration?'attack':'defend';
}
// Spread formation-level damage into small individual-time packets, without increasing its sum.
function scheduleDamage(sim,formation,power,kind,attacker=null){
 if(!formation.alive||power<=0)return;
 const pieces=Math.max(1,Math.min(18,Math.ceil(power/.83)));
 const spread=kind==='ranged'?1.5:1.35;
 const start=kind==='ranged'?.63:.22;
 for(let i=0;i<pieces;i++){
  const jitter=hash(sim.tick*19+formation.id*157+i*41+(attacker?.id||0)*43);
  const due=sim.tick+Math.round((start+(i+jitter)*spread/pieces)*30);
  sim.pendingDamage.push({due,id:formation.id,power:power/pieces,kind});
 }
}
function resolveDamage(sim){
 const q=sim.pendingDamage;
 for(let i=q.length-1;i>=0;i--){
  const p=q[i];if(p.due>sim.tick)continue;
  sim._damage(sim.formations[p.id],p.power,p.kind);
  q[i]=q[q.length-1];q.pop();
 }
}
class TurnWindow{
 constructor(count,seconds){
  this.seconds=Number.isFinite(seconds)&&seconds>=5?seconds:count>=500?90:120;
  this.index=1;this.start=0;this.waiting=false;
 }
 update(sim){
  if(sim.ended){this.waiting=false;return;}
  if(!this.waiting&&sim.time+1e-7>=this.start+this.seconds){
   this.waiting=true;
   sim.event?.('turn-boundary');
  }
 }
 advance(sim){
  if(!this.waiting||sim.ended)return false;
  this.start=sim.time;this.index++;this.waiting=false;
  sim.event?.('turn-continued');return true;
 }
 view(sim){return {index:this.index,seconds:this.seconds,elapsed:Math.min(this.seconds,Math.max(0,sim.time-this.start)),waiting:this.waiting,finished:!!sim.ended};}
}
// Full JSON checkpoint at a strategic boundary: living/dead actors, formation state,
// queued impacts, RNG, blood and active route choreography. No game save schema is touched.
const copy=value=>JSON.parse(JSON.stringify(value));
function checkpoint(sim,kind){
 const keys=['time','tick','acc','phase','ended','winner','pursuitAt','total','effects','events','pendingDamage','projectiles','bloodMarks','bloodCursor','auto','autoEnabled','commanders','commandAutoClock','_actorAdmission','tacticLog','duelStats','duelShots','duelLog','duelEnabled','reactionStats','atmosphere','atmosphereCursor','soundEvents','soundSeq'];
 const state={};
 for(const k of keys)if(sim[k]!==undefined)state[k]=copy(sim[k]);
 const formations=sim.formations.map(f=>{
  const {units,visualColumns,_moveOrder,...rest}=f;
  return {...copy(rest),unitIds:units.map(u=>u.id),visualColumns:visualColumns?Array.from(visualColumns):null,moveOrderIsCurrent:_moveOrder===f.order};
 });
 return {version:1,kind,count:sim.count,nativeRosters:sim.nativeRosters||null,seed:sim.seed,factions:[...sim.factions],showContact:sim.showContact,
  turns:copy(sim.turns),rng:sim.rng.state(),visualRng:sim.visualRng.state(),state,
  actors:copy(sim.actors),formations,
  mounted:sim.mounted?{plans:copy(Array.from(sim.mounted.plans.entries())),totals:copy(sim.mounted.totals)}:null};
}
function restore(Type,raw,kind,options={}){
 const native=raw?.nativeRosters;
 const nativeValid=Array.isArray(native)&&native.length===2&&native.every(rows=>Array.isArray(rows)&&rows.length>0&&rows.every(r=>Number.isSafeInteger(r.count)&&r.count>0&&typeof r.unitId==='string'))&&native.flat().reduce((n,r)=>n+r.count,0)<=2000;
 const actorCount=nativeValid?native.flat().reduce((n,r)=>n+r.count,0):raw?.count*2;
 const formationCount=nativeValid?native.flat().length:16;
 if(!raw||raw.version!==1||raw.kind!==kind||(!nativeValid&&(![200,500,1000].includes(raw.count)||native))||raw.actors?.length!==actorCount||raw.formations?.length!==formationCount||raw.actors.some((u,i)=>u.id!==i))
  throw new Error('Unsupported battle checkpoint');
 const d=copy(raw);
 const sim=new Type({...options,rosters:d.nativeRosters,count:d.count,seed:d.seed,left:d.factions[0],right:d.factions[1],turnSeconds:d.turns.seconds,auto:d.state.auto,visualContact:d.showContact});
 Object.assign(sim,d.state);
 sim.actors=d.actors;
 sim.formations=d.formations.map(row=>{
  const {unitIds,visualColumns,moveOrderIsCurrent,...f}=row;
  const out={...f,units:unitIds.map(id=>sim.actors[id])};
  if(visualColumns)out.visualColumns=Int16Array.from(visualColumns);
  if(moveOrderIsCurrent)out._moveOrder=out.order;
  return out;
 });
 Object.assign(sim.turns,d.turns);
 sim.rng.restore(d.rng);sim.visualRng.restore(d.visualRng);
 if(sim.mounted&&d.mounted){sim.mounted.plans=new Map(d.mounted.plans);sim.mounted.totals=d.mounted.totals;}
 return sim;
}
const api={checkpoint,restore,hash,profile,initFormation,interval,sizeFactor,individualInterval,individualDelay,meleeState,scheduleDamage,resolveDamage,TurnWindow};
host.BattleTempo=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
