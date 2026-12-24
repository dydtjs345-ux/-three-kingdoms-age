/* Presentation only. Never uses combat RNG or alters collision/health. */
(function(host){
'use strict';
const Atmos=host.BattleAtmosphere||(typeof require==='function'&&require('./battle-atmosphere.js'));
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const DIR={e:[1,0],se:[.707,.707],s:[0,1],sw:[-.707,.707],w:[-1,0],nw:[-.707,-.707],n:[0,-1],ne:[.707,-.707]};
function hash(i){let a=Math.imul((i|0)+1,0x9e3779b1);a^=a>>>16;return(a>>>0)/4294967296;}
const swordMotions=['slash','chop','thrust','backhand','rise','lunge','diagonal'];
const spearMotions=['thrust','low','slash','overhead','hook','brace','lunge'];
const hitMotions=['recoil','knee','twist','stagger','duck'];
const fallMotions=['fall-back','fall-forward','fall-knee'];
const bowMotions=['draw','aim','quick'];
const shielded=f=>['sword','heavy','armored'].includes(f?.role)||f?.role==='elite'&&['gaya','xianbei'].includes(f?.faction);
function attackVariant(u,f,sequence){
 const role=f?.role||u.role;
 if(role==='archer'&&u.weapon!=='dagger'||role==='lightcav'&&f?.faction==='xianbei')return null;
 const spear=['spear','armored','cataphract','lightcav'].includes(role);
 const list=spear?spearMotions:swordMotions;
 return list[(Math.floor(hash(u.id+17)*list.length)+Math.max(0,sequence|0))%list.length];
}
function blockVariant(u,f,sequence){
 const options=shielded(f)?['shieldhigh','shieldlow','brace']:['parry','brace','evade'];
 return options[(Math.floor(hash(u.id*83)*options.length)+Math.max(0,sequence|0))%options.length];
}
function shotVariant(u,seq){return bowMotions[(Math.floor(hash(u.id*71)*3)+Math.max(0,seq|0))%3];}
function strike(sim,source,target,kind='melee',fatal=false){
 if(!target)return;
 const horse=/cav|armored|cataphract/.test(sim.formations[target.formation]?.role||'');
 const dx=source?target.x-source.x:-(DIR[target.dir]?.[0]??1);
 const dy=source?target.y-source.y:-(DIR[target.dir]?.[1]??0);
 const d=Math.hypot(dx,dy)||1;
 let motion=kind==='ranged'?'arrow':null;
 if(source&&kind!=='ranged'&&!source.dead&&!source.dying){
  const f=sim.formations[source.formation], previous=source.visualStrike;
  const sequence=previous?.tick===sim.tick?previous.sequence:(previous?.sequence??-1)+1;
  motion=source.duel?.motion||attackVariant(source,f,sequence);
  source.visualStrike={tick:sim.tick,dir:source.dir,sequence,motion};
 }
 const seq=(target.visualHit?.sequence??-1)+1;
 const react=hitMotions[(Math.floor(hash(target.id*37)*hitMotions.length)+seq)%hitMotions.length];
 target.visualHit={tick:sim.tick,x:target.x,y:target.y,dx:dx/d,dy:dy/d,kind,fatal,horse,motion,react,sequence:seq};
 if(fatal){target.visualDeath=target.visualHit;target.visualDeath.fall=fallMotions[(Math.floor(hash(target.id*93)*3)+seq)%3];}
 // Bounded, world-space evidence. Retain each hit rather than replacing its previous ground mark.
 const marks=sim.bloodMarks||(sim.bloodMarks=[]);
 const e=target.visualHit;
 const mark={tick:e.tick,x:e.x+e.dx*(e.kind==='ranged'?3:7),y:e.y+e.dy*4,horse:e.horse,fatal:e.fatal,kind:e.kind,seed:target.id*37+seq};
 if(marks.length<4000)marks.push(mark);
 else {
  // Permanent fatal marks cannot be overwritten by a nonfatal droplet.
  // Max 2,000 casualties; at least half the ring remains available for nonfatal stains.
  let i=((sim.bloodCursor||0)+1)%4000,attempt=0;
  while(marks[i].fatal&&attempt++<4000)i=(i+1)%4000;
  if(attempt<4000){marks[i]=mark;sim.bloodCursor=i;}
 }

}
function age(sim,event,step){return Math.max(0,((sim.tick??0)-event.tick)*step);}
function pose(sim,u,f,step){
 const hit=u.visualHit, elapsed=hit?age(sim,hit,step):Infinity;
 const swing=u.visualStrike, swingAge=swing?age(sim,swing,step):Infinity;
 const [dx,dy]=DIR[u.dir||f.dir]||DIR.e;
 if(u.dead||u.state==='die')return {state:'die',variant:'die-'+(u.visualDeath?.fall||'fall-back'),dx:0,dy:0};
 if(u.dying||elapsed<.32||u.state==='hit'){
  const duration=u.dying?.17:.32;
  const p=elapsed<duration?clamp(elapsed/duration,0,.999):u.dying?.999:clamp((u.stateAge||0)/.32,0,.999);
  const reaction=hit?.react||'recoil';
  const recoil=elapsed<.32?Math.sin(p*Math.PI)*(reaction==='twist'?5.0:reaction==='knee'?2.2:4.1):0;
  return {state:'hit',variant:'hit-'+reaction,progress:p,dx:(hit?.dx||0)*recoil,dy:(hit?.dy||0)*recoil*.46+(reaction==='knee'?Math.sin(p*Math.PI)*1.3:0)};
 }
 if(sim.duelEnabled){
  const bump=u.bodyBump,elapsedB=bump?age(sim,bump,step):Infinity;
  if(elapsedB<.30&&!u.duel){
   const p=elapsedB/.30,k=Math.sin(p*Math.PI)*(bump.hard?3.4:1.7);
   return {state:bump.hard?'hit':'defend',variant:bump.hard?'hit-stagger':'defend-evade',progress:p,dx:bump.dx*k,dy:bump.dy*k*.55};
  }
  if(u.panic?.phase==='flee'||u.panic?.phase==='rally')return Atmos.gait(u,f,u.state)||{state:u.state,dx:0,dy:0};
  if(u.visualBlock&&age(sim,u.visualBlock,step)<.36&&!u.duel){
   const p=age(sim,u.visualBlock,step)/.36;
   const v=DIR[u.visualBlock.dir]||[dx,dy];
   return {state:'defend',variant:'defend-'+(u.visualBlock.motion||blockVariant(u,f,u.visualBlock.tick)),progress:p,dir:u.visualBlock.dir,dx:-v[0]*Math.sin(p*Math.PI)*2.1,dy:-v[1]*Math.sin(p*Math.PI)*1.0};
  }
  const duel=u.duel;
  if(duel&&!duel.cancelled&&sim.time<duel.end&&u.state!=='retreat'){
   const now=sim.time,p=now<duel.impact?clamp((now-duel.start)/(duel.impact-duel.start)*.5,0,.49):clamp(.5+(now-duel.impact)/(duel.end-duel.impact)*.5,.5,.999);
   const v=DIR[duel.dir]||[dx,dy];
   // Brace back during preparation, surge at actual impact, then recover.
   const load=p<.5?-Math.sin(p*2*Math.PI)*1.15:Math.sin((p-.5)*2*Math.PI)*(f.cavalry?3.5:2.1);
   const thrust=p>=.43&&p<=.64?Math.sin((p-.43)/.21*Math.PI)*1.3:0;
   return {state:'attack',variant:'attack-'+duel.motion,progress:p,dir:duel.dir,dx:v[0]*(load+thrust),dy:v[1]*(load+thrust)*.64-(duel.motion==='chop'&&p<.5?Math.sin(p*2*Math.PI):0)};
  }
  if(u.state==='attack'){
   const ranged=f.role==='archer'&&u.weapon!=='dagger'||f.role==='lightcav'&&f.faction==='xianbei';
   if(ranged&&Number.isFinite(u.shotStart)&&sim.time>=u.shotStart&&sim.time<u.shotUntil){
    return {state:'attack',variant:'attack-'+(u.shotMotion||'draw'),progress:clamp((sim.time-u.shotStart)/.88,0,.999),dx:0,dy:0};
   }
   return {state:'defend',dx:0,dy:0};
  }
  if(u.state==='defend'&&u.engaged){
   const seq=Math.floor(sim.time/2.5+hash(u.id*27)*2),p=((sim.time+hash(u.id*13)*2.5)%2.5)/2.5;
   const m=blockVariant(u,f,seq);
   return {state:'defend',variant:'defend-'+m,progress:Math.min(.99,p<.20?p*2.5:p>.83?.5+(p-.83)*2.8:.5),dx:0,dy:0};
  }
  return Atmos.gait(u,f,u.state)||{state:u.state,dx:0,dy:0};
 }
 if(swingAge<.48&&u.state!=='retreat'){
  const progress=clamp(.50+swingAge/.48*.50,0,.999);
  const reach=Math.sin((1-progress)*Math.PI)*2.1;
  return {state:'attack',variant:swing.motion?'attack-'+swing.motion:null,progress,dx:dx*reach,dy:dy*reach*.33};
 }
 if(u.state==='attack'){
  // Real individual engine has a combat cooldown. Show preparation before hit when timing is known.
  // Legacy formation-view attack phases instead use state age; it has no individual damage clock.
  const next=attackVariant(u,f,(swing?.sequence??-1)+1+(Number.isFinite(u.attackClock)?0:(u.meleeCycle??Math.floor(Math.round(sim.tick-(u.stateAge||0)*30)/19))));
  const p=Number.isFinite(u.attackClock)&&u.engaged
    ? clamp((.58-u.attackClock)/.58*.49,0,.49)
    : Number.isFinite(u.meleeDuration)&&u.engaged?clamp((sim.time-u.meleeStart)/u.meleeDuration,0,.999):clamp((u.stateAge||0)/.73,0,.999);
  return {state:'attack',variant:next?'attack-'+next:null,progress:p,dx:dx*Math.sin(p*Math.PI)*1.3,dy:dy*Math.sin(p*Math.PI)*.35};
 }
 return Atmos.gait(u,f,u.state)||{state:u.state,dx:0,dy:0};
}
function stain(c,x,y,seed,level,horse,opacity=1){
 const s=horse?1.45:1,n=level===2?9:4;
 c.globalAlpha=opacity*.75;c.fillStyle='#542724';
 for(let i=0;i<n;i++){
  const px=Math.round(x+(hash(seed*37+i*7)-.5)*15*s);
  const py=Math.round(y+(hash(seed*71+i*13)-.5)*7*s);
  c.fillRect(px,py,i%3===0?3:2,i%2===0?2:1);
 }
 c.fillStyle='#863b30';c.globalAlpha=opacity*.50;
 c.fillRect(Math.round(x-2*s),Math.round(y-1),Math.max(3,Math.round(4*s)),2);
 c.globalAlpha=1;
}
// Deterministic ballistic pixel droplets. Start at the struck body, not the current screen/soldier position.
// Distinct spread for slicing vs stabbing; particles decelerate and arc down to the ground.
function spray(c,u,event,seconds,level){
 const life=event.kind==='ranged'?.48:.73;
 if(level===0||seconds<0||seconds>life)return 0;
 const p=clamp(seconds/life,0,1),height=event.horse?17:11;
 const n=level===2?(event.kind==='ranged'?18:event.fatal?42:30):11;
 const cut=['slash','chop','backhand','rise','diagonal','hook','overhead'].includes(event.motion);
 const length=event.kind==='ranged'?17:cut?37:30;
 const baseSeed=u.id*131+event.sequence*337;
 let painted=0;
 for(let i=0;i<n;i++){
  const a=hash(baseSeed+i*17),b=hash(baseSeed+i*37+3),d=hash(baseSeed+i*61+5);
  const spread=(a-.5)*(cut?43:29),travel=(.38+b*.78)*length;
  const t=1-(1-p)*(1-p);
  const x=event.x+(event.dx*travel-event.dy*spread)*t;
  const y=event.y-height+(event.dy*travel+event.dx*spread)*t*.48-7*d*Math.sin(p*Math.PI)+height*p*p;
  const size=level===2&&i%7===0?3:i%3===0?2:1;
  c.globalAlpha=Math.min(1,(1-p)*2.3)*(.75+a*.25);
  c.fillStyle=i%4===0?'#c04b39':i%3===0?'#853029':'#a3392c';
  c.fillRect(Math.round(x),Math.round(y),size,size);painted++;
  // Brief pixel streak for the largest droplets only, not a neon effect.
  if(p>.04&&p<.42&&size===2){c.globalAlpha*=.48;c.fillRect(Math.round(x-event.dx*2),Math.round(y-event.dy),1,1);}
 }
 c.globalAlpha=1;return painted;
}
const api={strike,age,pose,stain,spray,attackVariant,blockVariant,shotVariant,swordMotions,spearMotions,hitMotions};
host.BattleCombatVisuals=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
