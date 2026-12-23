/* Sound events are a bounded, deterministic observation channel, not combat input. */
(function(host){
'use strict';
const CAP=256;
function record(sim,type,x,y,strength=1,seed=0){
 if(!Number.isFinite(x)||!Number.isFinite(y))return;
 const q=sim.soundEvents||(sim.soundEvents=[]),id=(sim.soundSeq||0)+1;
 sim.soundSeq=id;
 const e={id,tick:sim.tick,type,x,y,strength:Math.max(0,Math.min(1.5,strength)),seed:seed|0};
 if(q.length<CAP)q.push(e);else q[(id-1)%CAP]=e;
}
function hash(n){let a=Math.imul(n+1,0x9e3779b1);a^=a>>>16;return(a>>>0)/4294967296;}
function movement(sim){
 if(sim.ended||sim.tick%6!==0)return;
 // Sample actual moving actors in each formation; no audio from standing soldiers.
 for(const f of sim.formations){
  if(!f.alive||!f.units?.length)continue;
  const n=f.units.length,offset=((sim.tick/6|0)*7+f.id*19)%n;
  for(let i=0;i<Math.min(n,f.cavalry?2:1);i++){
   const u=f.units[(offset+i*11)%n];
   if(u.dead||u.dying||!['march','run','charge','retreat'].includes(u.state))continue;
   const speed=Math.hypot(u.moveVX||0,u.moveVY||0);
   if(speed<(f.cavalry?14:7))continue;
   if(hash(u.id*13+sim.tick)> (f.cavalry?.8:.55))continue;
   record(sim,f.cavalry?'hoof':'step',u.x,u.y,(f.cavalry?.62:.35)*Math.min(1.3,speed/(f.cavalry?45:24)),u.id*7+sim.tick);
  }
 }
}
function formation(sim,type,f){
 if(!f)return;
 if(type==='charge'){
  record(sim,'drum',f.x,f.y,.85,sim.tick+f.id);record(sim,'cry',f.x,f.y,1,sim.tick+f.id*17);
 }else if(type==='melee')record(sim,'cry',f.x,f.y,.65,sim.tick+f.id);
 else if(type==='route')record(sim,'cry',f.x,f.y,.77,sim.tick+f.id*31);
}
const api={record,movement,formation,CAP};host.BattleSoundEvents=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
