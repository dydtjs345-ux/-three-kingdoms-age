/* Fictional game movement: bounded acceleration and staged, contact-aware reform.
   Positions remain live, no snapping into a new formation and no forced release of fighters. */
(function(host){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const alive=u=>u&&!u.dead&&!u.dying;
const hash=n=>{let a=Math.imul(n+1,0x9e3779b1);a^=a>>>16;return(a>>>0)/4294967296;};
const dirs=['e','se','s','sw','w','nw','n','ne'];
const direction=(dx,dy)=>dirs[(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8];
const meleeDist=f=>f.cavalry?33:f.role==='spear'?23:19;
function contact(sim,u,f){
 const v=sim.actors[u.nearEnemy];
 if(!alive(v)||v.side===u.side)return null;
 const dx=v.x-u.x,dy=v.y-u.y,d=Math.hypot(dx,dy*1.12);
 return d<meleeDist(f)+3?{v,dx,dy,d}:null;
}
function begin(sim,f,previous){
 if(!f.tactic)return;
 const t=sim.time;
 f.tactic.transitionActive=true;f.tactic.transitionStarted=t;
 f.tactic.transitionFrom=previous||'line';f.tactic.transitionProgress=0;
 f.tactic.transitionPhase='release';
 const maxRank=Math.max(1,f.rows-1), angle=Math.max(0,dirs.indexOf(f.dir||'e'))*Math.PI/4;
 const fx=Math.cos(angle),fy=Math.sin(angle);
 let min=Infinity,max=-Infinity;
 for(const u of f.units||[])if(alive(u)){
  const p=(u.x-f.x)*fx+(u.y-f.y)*fy;min=Math.min(min,p);max=Math.max(max,p);
 }
 for(const u of f.units||[]){
  if(!alive(u))continue;
  const projection=(u.x-f.x)*fx+(u.y-f.y)*fy;
  const rear=max-min>5?clamp((max-projection)/(max-min),0,1):clamp((u.tacticalRank??u.visualRank??u.rank??0)/maxRank,0,1);
  const c=contact(sim,u,f),engaged=!!(u.engaged&&c);
  const delay=.25+(1-rear)*2.65+hash((sim.seed|0)*7+u.id*113+(sim.tick||0)*17)*1.25;
  u.reform={generation:t,phase:'wait',releaseAt:t+delay+(engaged?1.7:0),
   contactId:engaged?c.v.id:null,held:engaged,originX:u.x,originY:u.y,settledAt:null,
   retreatX:null,retreatY:null,releaseTime:null,finishTime:null};
 }
}
function refresh(sim,f){
 const t=f.tactic;if(!t?.transitionActive)return;
 let n=0,waiting=0,detaching=0,gathering=0,done=0;
 for(const u of f.units||[]){
  if(!alive(u))continue;n++;
  const r=u.reform;
  if(!r||r.generation!==t.transitionStarted||r.phase==='done')done++;
  else if(r.phase==='wait')waiting++;
  else if(r.phase==='detach')detaching++;
  else gathering++;
 }
 t.transitionProgress=n?done/n:1;
 // Keep the formation in transit while fighting stragglers remain.
 t.waitingCount=waiting;t.detachingCount=detaching;t.gatheringCount=gathering;
 t.transitionPhase=waiting>0?'release':detaching>0?'disengage':gathering>0?'gather':'complete';
 if(done===n){t.transitionActive=false;t.transitionPhase='complete';}
}
function toward(u,tx,ty){const dx=tx-u.x,dy=ty-u.y;return {dx,dy,d:Math.hypot(dx,dy)};}
function reform(sim,u,f,goal){
 const r=u.reform,t=f.tactic,now=sim.time;
 if(!r||!t?.transitionActive||r.generation!==t.transitionStarted||r.phase==='done'||!alive(u)||f.routed)return null;
 const local=contact(sim,u,f);
 // Saved opponent is allowed to move; check actual current position before choosing whether to hold.
 const original=sim.actors[r.contactId];
 let c=local;
 if(alive(original)&&original.side!==u.side){
  const q=toward(u,original.x,original.y);
  if(q.d<meleeDist(f)+4)c={v:original,dx:q.dx,dy:q.dy,d:q.d};
 }
 if(r.phase==='wait'){
  // Front-line soldiers finish the current exchange rather than disappearing from the melee.
  const swinging=u.state==='attack'&&(u.stateAge||0)<.42;
  const hit=u.state==='hit'&&(u.stateAge||0)<.25;
  if(now<r.releaseAt||c&&(swinging||hit)&&now<r.releaseAt+1.15){
   if(c&&(r.held||c.d<meleeDist(f))){
    r.held=true;r.contactId=c.v.id;
    return {tx:u.x,ty:u.y,state:'defend',dir:direction(c.dx,c.dy),engaged:true,contactId:c.v.id,speedMode:'hold',phase:'cover'};
   }
   return {tx:r.originX,ty:r.originY,state:'defend',dir:u.dir,engaged:false,speedMode:'hold',phase:'wait'};
  }
  r.releaseTime=now;
  if(c){
   r.phase='detach';r.contactId=c.v.id;
   const d=Math.hypot(c.dx,c.dy)||1;
   const distance=f.cavalry?33:19;
   r.retreatX=clamp(u.x-c.dx/d*distance,20,sim.width-20);
   r.retreatY=clamp(u.y-c.dy/d*distance,20,sim.height-20);
  }else r.phase='gather';
 }
 if(r.phase==='detach'){
  const q=toward(u,r.retreatX,r.retreatY);
  if(q.d<4||now-r.releaseTime>(f.cavalry?3.2:2.6)){
   r.phase='gather';
  }else return {tx:r.retreatX,ty:r.retreatY,state:'retreat',dir:c?direction(c.dx,c.dy):direction(-q.dx,-q.dy),engaged:false,speedMode:'disengage',phase:'detach'};
 }
 if(r.phase==='gather'){
  const q=toward(u,goal.tx,goal.ty);
  // A new contact during reassembly is still a real obstruction, not a teleport across opponents.
  // Never finish the process merely because a timer elapsed: the person reaches the new location.
  if(q.d<8){
   if(r.settledAt===null)r.settledAt=now;
   if(now-r.settledAt>=.35){r.phase='done';r.finishTime=now;return null;}
  }else r.settledAt=null;
  return {tx:goal.tx,ty:goal.ty,state:q.d>3?'march':'defend',dir:q.d>2?direction(q.dx,q.dy):goal.dir,
    engaged:false,speedMode:'reform',phase:'gather'};
 }
 return null;
}
function centerScale(f){
 const t=f.tactic;
 return t?.transitionActive?(.42+.21*clamp(t.transitionProgress||0,0,1)):.80;
}
function maxSpeed(f,mode,state,base){
 const cavalry=!!f.cavalry,normal=base||f.speed||(cavalry?94:51);
 if(mode==='hold')return 0;
 if(mode==='flee')return normal*(cavalry?1.13:1.32);
 if(mode==='disengage')return normal*(cavalry?.42:.42);
 if(mode==='reform')return normal*(cavalry?.65:.65);
 if(state==='charge'&&cavalry)return normal*1.06;
 if(state==='run'||state==='retreat')return normal*(cavalry?.84:.88);
 if(state==='attack'||state==='defend')return normal*.42;
 return normal*(cavalry?.80:.78);
}
function velocity(u,dx,dy,max,h,cavalry){
 const distance=Math.hypot(dx,dy);
 const desired=Math.min(max,distance*3.1);
 const tx=distance>.08?dx/distance*desired:0,ty=distance>.08?dy/distance*desired:0;
 const vx=Number.isFinite(u.moveVX)?u.moveVX:0,vy=Number.isFinite(u.moveVY)?u.moveVY:0;
 const ax=tx-vx,ay=ty-vy,n=Math.hypot(ax,ay);
 const acceleration=(cavalry?95:58)*h;
 const k=n>acceleration?acceleration/n:1;
 let vX=vx+ax*k,vY=vy+ay*k;
 const mag=Math.hypot(vX,vY);
 if(mag>max&&mag>0){vX*=max/mag;vY*=max/mag;}
 let x=vX*h,y=vY*h;
 const step=Math.hypot(x,y);
 if(step>distance&&step>0){const k=distance/step;x*=k;y*=k;}
 if(distance<.08){x=0;y=0;}
 return {x,y};
}
function moved(u,x,y,h){u.moveVX=x/h;u.moveVY=y/h;u.gaitDistance=((u.gaitDistance||0)+Math.hypot(x,y))%100000;}
function turn(u,wanted,time,cavalry){
 const a=dirs.indexOf(u.dir),b=dirs.indexOf(wanted);
 if(a<0||b<0||a===b)return wanted||u.dir;
 if(time<(u.turnAt||0))return u.dir;
 u.turnAt=time+(cavalry?.15:.10);
 const delta=(b-a+8)%8;return dirs[(a+(delta<=4?1:7))%8];
}
const api={begin,refresh,reform,centerScale,maxSpeed,velocity,moved,direction,turn};
host.BattleMovement=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
