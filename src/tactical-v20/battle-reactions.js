/* Individual rout, rally and physical-contact reactions. Fictional game rules.
   A routed actor remains alive and targetable; no teleportation or artificial hit damage. */
(function(host){
'use strict';
const Sound=host.BattleSoundEvents||(typeof require==='function'&&require('./battle-sound-events.js'));
const Atmos=host.BattleAtmosphere||(typeof require==='function'&&require('./battle-atmosphere.js'));
const Move=host.BattleMovement||(typeof require==='function'&&require('./battle-movement.js'));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const live=u=>u&&!u.dead&&!u.dying;
function hash(n){let a=Math.imul(n+1,0x9e3779b1);a^=a>>>16;return(a>>>0)/4294967296;}
function init(sim){sim.reactionStats={breaks:0,rallies:0,collisions:0,chargeContacts:0};}
function stats(sim){if(!sim.reactionStats)init(sim);return sim.reactionStats;}
function active(u){return u?.panic?.phase==='flee'||u?.panic?.phase==='rally';}
function near(u,v,n){return live(v)&&Math.hypot(u.x-v.x,u.y-v.y)<n;}
function safe(sim,u,f){
 for(const g of sim.formations){
  if(g.side===f.side||!g.alive||g.routed)continue;
  const radius=125+(g.rows-1)*g.spacingX*.5;
  if((u.x-g.x)**2+(u.y-g.y)**2<radius**2)return false;
 }
 return !near(u,sim.actors[u.nearEnemy],48);
}
function hurt(sim,u,amount){
 if(!live(u))return;
 u.fear=clamp((u.fear||0)+amount,0,1);
 u.fearTouched=sim.time;
}
function collision(sim,a,b,force,charge=false){
 if(!live(a)||!live(b)||a.id===b.id||a.side===b.side||force<19)return false;
 if(sim.time<(a.collisionAt||0)+.52||sim.time<(b.collisionAt||0)+.52)return false;
 const d=Math.hypot(b.x-a.x,b.y-a.y)||1,dx=(b.x-a.x)/d,dy=(b.y-a.y)/d;
 const hard=charge||force>45;
 a.collisionAt=b.collisionAt=sim.time;
 a.bodyBump={tick:sim.tick,dx:-dx,dy:-dy,hard,other:b.id};
 b.bodyBump={tick:sim.tick,dx,dy,hard,other:a.id};
 // Slow actual movement rather than pushing a person through a neighbor.
 a.bumpUntil=sim.time+(hard?.24:.12);b.bumpUntil=sim.time+(hard?.34:.17);
 hurt(sim,a,hard?.022:.009);hurt(sim,b,hard?.10:.014);
 const k=stats(sim);k.collisions++;if(charge)k.chargeContacts++;
 sim.emit?.('dust',(a.x+b.x)*.5,(a.y+b.y)*.5,{life:hard?.76:.36});
 Atmos.record(sim,hard?'charge':'clash',(a.x+b.x)*.5,(a.y+b.y)*.5,a.id*59+sim.tick,dx,dy);
 Sound.record(sim,hard?'hit':'shield',(a.x+b.x)*.5,(a.y+b.y)*.5,hard?1:.56,a.id+sim.tick);
 if(hard)sim.emit?.('impact',(a.x+b.x)*.5,(a.y+b.y)*.5-9,{life:.23});
 return true;
}
function start(sim,u,f){
 const r=u.panic||{};
 const jitter=hash(u.id*271+sim.seed*17),spread=hash(u.id*183+683);
 // Different rear destinations, not one shared formation slot. Preserve broadly distinct units.
 const aimX=f.side===0?90+spread*155:sim.width-90-spread*155;
 const aimY=clamp(u.y+(jitter-.5)*(f.cavalry?260:205),35,sim.height-35);
 u.panic={phase:'flee',started:sim.time,aimX,aimY,safeSince:null,sequence:(r.sequence||0)+1};
 u.engaged=false;u.shotStart=null;u.shotUntil=null;
 stats(sim).breaks++;
 if(hash(u.id*47+sim.tick)>.55)Sound.record(sim,'cry',u.x,u.y,.7,u.id+sim.tick);
}
function goal(sim,u,f,base){
 if(!live(u))return null;
 const t=sim.time,enemy=sim.actors[u.nearEnemy],ally=sim.actors[u.nearAlly];
 const danger=near(u,enemy,38);
 if(!u.panic||u.panic.phase==='steady'){
  if((sim.tick+u.id)%6===0){
   const fear=u.fear||0,loss=1-f.alive/Math.max(1,f.initial);
   const nearbyPanic=near(u,ally,15)&&active(ally);
   const distress=Math.max(0,.66-(f.morale??.9))*.8+loss*.29+(f.fatigue||0)*.10+(1-(u.hp??1))*.24+fear*.52+(nearbyPanic?.075:0)+(danger?.022:0);
   const courage=.49+hash(u.id*563+(sim.seed||0)*3)*.25+(f.role==='elite'?.09:0);
   if(f.routed||(!f.hold&&distress>courage)){
    u.panic={phase:'breaking',until:t+.12+hash(u.id*101+sim.tick)*1.28,sequence:u.panic?.sequence||0};
   }else u.fear=Math.max(0,fear-.005);
  }
  if(f.routed&&!u.panic)u.panic={phase:'breaking',until:t+.08+hash(u.id*101+sim.tick)*1.28,sequence:0};
 }
 if(u.panic?.phase==='breaking'){
  if(!f.routed&&!danger&&(f.morale??0)>.74){u.panic={phase:'steady',sequence:u.panic.sequence};return null;}
  if(t>=u.panic.until)start(sim,u,f);else return null;
 }
 const r=u.panic;
 if(!active(u))return null;
 if(r.phase==='flee'){
  const ok=!f.routed&&safe(sim,u,f);
  if(ok){if(r.safeSince===null)r.safeSince=t;else if(t-r.safeSince>1.3+hash(u.id*91)*1.7){r.phase='rally';r.rallyAt=t;}}
  else r.safeSince=null;
  if(r.phase==='flee'){
   let tx=r.aimX,ty=r.aimY;
   if(danger){
    // Avoid the nearest pursuer without running forward into the opposing army.
    const yd=u.y-enemy.y;
    ty=clamp(u.y+(Math.abs(yd)>2?Math.sign(yd):(u.stagger<.5?-1:1))*44,35,sim.height-35);
   }
   const d=Math.hypot(tx-u.x,ty-u.y);
   if(d>6&&(sim.tick+u.id*7)%23===0)sim.emit?.('dust',u.x,u.y,{life:.49});
   return {tx,ty,dir:d>3?Move.direction(tx-u.x,ty-u.y):(f.side===0?'w':'e'),state:d>4?'run':'defend',mode:'flee'};
  }
 }
 if(r.phase==='rally'){
  if(f.routed||(danger&&(f.morale??0)<.40)){start(sim,u,f);return goal(sim,u,f,base);}
  // Rejoin one's own live rank, via the same contact-aware movement and collision path.
  const tx=clamp(f.x+u.offsetX*f.face,18,sim.width-18),ty=clamp(f.y+u.offsetY,16,sim.height-16),d=Math.hypot(tx-u.x,ty-u.y);
  if(d<9&&!danger){if(!r.settleAt)r.settleAt=t;if(t-r.settleAt>.28){
   u.panic={phase:'steady',sequence:r.sequence};u.fear=Math.min(u.fear||0,.20);stats(sim).rallies++;return null;
  }}else r.settleAt=null;
  // A rejoining soldier may defend if the route intersects enemies, not pass through them.
  if(danger&&Math.hypot(enemy.x-u.x,enemy.y-u.y)<11){
   u.panic={phase:'steady',sequence:r.sequence};u.fear=Math.min(u.fear||0,.25);stats(sim).rallies++;return null;
  }
  return {tx,ty,dir:d>3?Move.direction(tx-u.x,ty-u.y):base.dir,state:d>3?'march':'defend',mode:'reform'};
 }
 return null;
}
function reformFormation(sim,f,h){
 if(!f.routed||f.alive<3||f.alive/f.initial<.25||sim.phase==='pursuit'||sim.ended)return;
 if(!safe(sim,{x:f.x,y:f.y,nearEnemy:-1},f)){f.routRest=0;return;}
 // A cohesive survivor group only rallies in a safe rear area, and never during final defeat.
 const ready=f.units.filter(u=>live(u)&&active(u)&&Math.abs(u.x-f.x)<220&&Math.abs(u.y-f.y)<220).length;
 if(ready<Math.max(3,f.alive*.40)){f.routRest=0;return;}
 f.routRest=(f.routRest||0)+h;
 if(f.routRest>4){f.morale=Math.min(.53,(f.morale||0)+h*.05);}
 if(f.morale>.44&&f.routRest>6){f.routed=false;f.routRest=0;sim.event?.('regroup',f);}
}
function current(sim){let fleeing=0,rallying=0;for(const u of sim.actors){if(!live(u))continue;if(u.panic?.phase==='flee')fleeing++;else if(u.panic?.phase==='rally')rallying++;}return {...stats(sim),fleeing,rallying};}
const api={init,active,hurt,collision,goal,reformFormation,current};
host.BattleReactions=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
