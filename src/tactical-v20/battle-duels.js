/* Fictional tactical game: individual attack, contact-at-impact, guard, damage and projectile events.
   No damage is produced by animation alone or by the presence of two adjacent formations. */
(function(host){
'use strict';
const Sound=host.BattleSoundEvents||(typeof require==='function'&&require('./battle-sound-events.js'));
const Atmos=host.BattleAtmosphere||(typeof require==='function'&&require('./battle-atmosphere.js'));
const Reactions=host.BattleReactions||(typeof require==='function'&&require('./battle-reactions.js'));
const Tempo=host.BattleTempo||(typeof module!=='undefined'&&module.exports?require('./battle-tempo.js'):null);
const Tactics=host.BattleTactics||(typeof module!=='undefined'&&module.exports?require('./battle-tactics.js'):null);
const Visuals=host.BattleCombatVisuals||(typeof module!=='undefined'&&module.exports?require('./combat-visuals.js'):null);
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const alive=u=>u&&!u.dead&&!u.dying;
const directions=['e','se','s','sw','w','nw','n','ne'];
const dir=(x,y)=>directions[(Math.round(Math.atan2(y,x)*4/Math.PI)+8)%8];
const vdir={e:[1,0],se:[.707,.707],s:[0,1],sw:[-.707,.707],w:[-1,0],nw:[-.707,-.707],n:[0,-1],ne:[.707,-.707]};
const power={light:.145,sword:.206,spear:.188,archer:.105,heavy:.203,elite:.225,lightcav:.205,armored:.248,cataphract:.275};
const ranges={light:17.5,sword:19.5,spear:25,archer:16.5,heavy:20,elite:22,lightcav:30,armored:31,cataphract:32};
const shielding=f=>['sword','heavy','armored'].includes(f?.role)||f?.role==='elite'&&['gaya','xianbei'].includes(f?.faction);
const mountedArcher=f=>f?.nativeRanged!==undefined?f.cavalry&&f.nativeRanged&&!f.nativeAmmoEmpty:f?.role==='lightcav'&&f.faction==='xianbei';
const rangedRole=f=>f?.nativeRanged!==undefined?f.nativeRanged&&!f.nativeAmmoEmpty:f?.role==='archer'||mountedArcher(f);
function init(sim){
 sim.duelStats={started:0,hits:0,blocks:0,misses:0,interrupts:0,arrows:0,arrowHits:0,arrowMisses:0};
 sim.duelShots=[];sim.duelLog=[];
}
function stats(sim){if(!sim.duelStats)init(sim);return sim.duelStats;}
function log(sim,event,a,b,more={}){
 const q=sim.duelLog||(sim.duelLog=[]);
 q.push({tick:sim.tick,time:sim.time,event,source:a?.id??null,target:b?.id??null,...more});
 // Only diagnostic recent events. Current per-soldier strike and health remain separate.
 if(q.length>256)q.shift();
}
function distance(a,b){return Math.hypot(b.x-a.x,(b.y-a.y)*1.12);}
function range(f){return ranges[f.role]||19;}
function facing(a,b){
 const vec=vdir[a.dir]||[a.side===0?1:-1,0];
 const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
 return d<.01?1:(vec[0]*dx+vec[1]*dy)/d;
}
function combatReady(sim,u,f){
 return alive(u)&&f.alive>0&&!f.hold&&!f.routed&&!Reactions.active(u)&&u.engaged&&
   (!rangedRole(f)||u.weapon==='dagger')&&u.state!=='retreat'&&u.state!=='hit'&&
   !(u.reform?.phase==='detach'||u.reform?.phase==='gather');
}
function begin(sim,u,v,f){
 const k=stats(sim),seq=(u.duelSequence||0)+1;
 u.duelSequence=seq;
 const q=Tempo.hash((sim.seed|0)*71+u.id*229+seq*173);
 const motion=Visuals.attackVariant(u,f,seq-1)||'thrust';
 const windup=({chop:.44,overhead:.44,diagonal:.41,backhand:.37,rise:.41,lunge:.36,slash:.34,hook:.37,brace:.28,low:.31,thrust:.29}[motion]??.32)+q*.20;
 const recover=({chop:.47,overhead:.49,backhand:.43,rise:.45,lunge:.41,thrust:.38,brace:.36}[motion]??.41)+q*.17;
 const duration=windup+recover;
 u.duel={target:v.id,start:sim.time,impact:sim.time+windup,end:sim.time+duration,dir:dir(v.x-u.x,v.y-u.y),motion,sequence:seq,resolved:false};
 u.duelReadyAt=sim.time+Math.max(duration+.32,Tempo.individualInterval(sim,u,f,seq));
 k.started++;
 log(sim,'windup',u,v,{impact:u.duel.impact,motion});
 return u.duel;
}
function blockChance(sim,a,b,fa,fb,kind){
 const front=facing(b,a)>.18,guard=(b.state==='defend'||b.visualBlock&&sim.tick-b.visualBlock.tick<10)&&!b.duel;
 if(!front)return .025;
 if(kind==='ranged')return shielding(fb)?(guard?.29:.12)+(fb.tactic?.ready&&fb.tactic.id==='shieldWall'?.17:0):.055;
 return clamp((shielding(fb)?(guard?.34:.18):(guard?.17:.07))+(fb.tactic?.ready&&fb.tactic.id==='shieldWall'?.16:0),.02,.58);
}
function blocked(sim,a,b,kind){
 const k=stats(sim);
 k.blocks++;
 b.blockSequence=(b.blockSequence||0)+1;
 b.visualBlock={tick:sim.tick,source:a.id,dir:dir(a.x-b.x,a.y-b.y),motion:Visuals.blockVariant(b,sim.formations[b.formation],b.blockSequence)};
 // No blood or HP loss for a successfully blocked strike.
 sim.emit?.('impact',b.x,b.y-(sim.formations[b.formation]?.cavalry?16:11),{life:.22});
 Sound.record(sim,shielding(sim.formations[b.formation])?'shield':'metal',b.x,b.y,kind==='ranged'?.63:1,b.id+sim.tick);
 if(kind==='melee')Atmos.record(sim,'block',b.x,b.y,b.id*29+sim.tick);
 log(sim,'block',a,b,{kind});
}
function miss(sim,a,b,kind,reason){
 const k=stats(sim);if(kind==='ranged')k.arrowMisses++;else k.misses++;
 log(sim,'miss',a,b,{kind,reason});
}
function damage(sim,b,amount,a,kind){
 if(!alive(b)||!(amount>0))return false;
 const f=sim.formations[b.formation];
 b.hp=Math.max(0,(b.hp??1)-amount);
 b.deathWasEngaged=!!b.engaged;
 const fatal=b.hp<=1e-8;
 Visuals.strike(sim,a,b,kind,fatal);
 Sound.record(sim,kind==='ranged'?'arrowhit':'hit',b.x,b.y,fatal?1:.72,b.id+sim.tick);
 if(fatal||(b.id+sim.tick)%7===0)Sound.record(sim,'pain',b.x,b.y,fatal?.85:.58,b.id*13+sim.tick);
 if(kind==='melee'&&(fatal||(b.id+sim.tick)%4===0))Atmos.record(sim,'clash',b.x,b.y,b.id*17+sim.tick);
 if(!fatal)Reactions.hurt(sim,b,Math.min(.24,amount*.65));
 if(fatal){
  b.deathPosition=[b.x,b.y];b.dying=true;b.dead=false;b.hitUntil=.17+(b.stagger||0)*.10;
  b.age=0;b.state='hit';b.stateAge=0;b.engaged=false;
  f.alive--;sim.total.casualties++;
  if(sim.position)f.recentLoss=(f.recentLoss||0)+1;
  else f.morale=clamp(f.morale-.68/Math.max(1,f.initial),0,1);
 }else{
  b.hitUntil=Math.max(b.hitUntil||0,.20+(b.stagger||0)*.08);
 }
 if(kind==='ranged')stats(sim).arrowHits++;else stats(sim).hits++;
 if(sim.position&&kind==='ranged')f.underRanged=Math.min(1,(f.underRanged||0)+.12);
 log(sim,'hit',a,b,{kind,amount,fatal});
 return true;
}
function resolve(sim,attacker,target,kind,shotPower=null){
 if(!alive(target)||target.side===attacker.side)return;
 const fa=sim.formations[attacker.formation],fb=sim.formations[target.formation];
 if(sim.rng()<blockChance(sim,attacker,target,fa,fb,kind)){
  blocked(sim,attacker,target,kind);return;
 }
 const armor=fb.role==='heavy'||fb.role==='cataphract'?.79:fb.role==='armored'?.86:1;
 const morale=clamp(fa.morale??.9,.20,1),fatigue=clamp(fa.fatigue||0,0,1);
 const rush=fa.cavalry&&(sim.mounted?.plans.get(fa.id)?sim.mounted.plans.get(fa.id).phase==='charge':fa.rushWindow>0||fa.chargePhase==='contact'&&(fa.order?.source!=='auto'||sim.time<=(fa._movePath?.until??sim.time)-2.9))?1.37:1;
 let p=shotPower??(power[fa.role]||.18)*(.72+sim.rng()*.56)*Tempo.sizeFactor(sim.count)*(.70+morale*.36)*(1-fatigue*.22)*rush;
 p*=armor*Tactics.modifier(sim,fa,fb,kind)*(fa.campaignPower??1)/(fb.campaignDefense??1);
 return damage(sim,target,p,attacker,kind);
}
function scheduleVolley(sim,f,g){
 const k=stats(sim);
 if(!g||!g.alive||!rangedRole(f))return false;
 const targets=g.units.filter(alive);
 const shooters=f.units.filter(u=>alive(u)&&(u.nativeAmmo===undefined||u.nativeAmmo>0)&&!Reactions.active(u)&&!u.engaged&&u.weapon!=='dagger'&&!(u.reform?.phase==='detach'));
 if(!targets.length||!shooters.length)return false;
 const n=Math.min(34,Math.ceil(shooters.length*.52));
 let count=0;
 for(let j=0;j<n;j++){
  const u=shooters[Math.floor(j*shooters.length/n)];
  // Prefer a nearby live target, but spread shots instead of aiming every archer at one man.
  const start=Math.floor(sim.rng()*targets.length);
  let v=null,best=Infinity;
  for(let m=0;m<Math.min(6,targets.length);m++){
   const t=targets[(start+m*7)%targets.length],d=distance(u,t);
   if(d<40||d>390)continue;
   if(d<best){best=d;v=t;}
  }
  if(!v)continue;
  const delay=Tempo.hash(u.id*131+sim.tick*43)*1.35;
  u.shotStart=sim.time+delay;u.shotUntil=u.shotStart+.88;u.shotSequence=(u.shotSequence||0)+1;u.shotMotion=Visuals.shotVariant(u,u.shotSequence);
  if(u.nativeAmmo!==undefined){if(u.nativeAmmo<=0)continue;u.nativeAmmo--;}
  const launch=u.shotStart+.48;
  sim.duelShots.push({source:u.id,target:v.id,launch,impact:null,x:null,y:null,power:(.22+sim.rng()*.16)*Tempo.sizeFactor(sim.count)});
  count++;
 }
 if(count){f.lastVolleyAt=sim.time;sim.total.arrows++;sim.event?.('volley',f,g);}
 return !!count;
}
function updateShots(sim){
 const k=stats(sim),q=sim.duelShots;
 for(let i=q.length-1;i>=0;i--){
  const p=q[i],a=sim.actors[p.source],b=sim.actors[p.target];
  if(p.impact===null){
   if(sim.time+1e-8<p.launch)continue;
   if(!alive(a)||!alive(b)||Reactions.active(a)||a.weapon==='dagger'||a.engaged||distance(a,b)>420){
    q[i]=q[q.length-1];q.pop();continue;
   }
   const d=distance(a,b),flight=.50+d*.0016;
   p.x=b.x;p.y=b.y;p.impact=sim.time+flight;
   k.arrows++;
   sim.emit?.('arrow',a.x,a.y-13,{tx:p.x,ty:p.y-5,life:flight});
   Sound.record(sim,'bow',a.x,a.y,.66,a.id+sim.tick);Sound.record(sim,'arrow',(a.x+p.x)*.5,(a.y+p.y)*.5,.75,a.id*7+sim.tick);
   log(sim,'launch',a,b,{impact:p.impact});
   continue;
  }
  if(sim.time+1e-8<p.impact)continue;
  q[i]=q[q.length-1];q.pop();
  if(!alive(b)||Math.hypot(b.x-p.x,b.y-p.y)>30){
   miss(sim,a,b,'ranged','target-moved');if(p.x!=null&&p.y!=null){Atmos.record(sim,'step',p.x,p.y,p.source*37+sim.tick);Sound.record(sim,'arrowhit',p.x,p.y,.45,p.source*37+sim.tick);}continue;
  }
  resolve(sim,a,b,'ranged',p.power);
 }
}
function step(sim,h){
 const k=stats(sim);
 // Preserve actual shot flight, including if the archer later falls.
 updateShots(sim);
 const impacts=[];
 for(const u of sim.actors){
  const f=sim.formations[u.formation];
  if(!alive(u)){
   if(u.duel){if(!u.duel.resolved)k.interrupts++;u.duel=null;}
   continue;
  }
  const v=sim.actors[u.nearEnemy],okay=combatReady(sim,u,f)&&alive(v)&&v.side!==u.side&&distance(u,v)<=range(f)+1.2;
  const d=u.duel;
  if(d){
   const b=sim.actors[d.target];
   if(!d.resolved&&(u.state==='retreat'||Reactions.active(u)||u.reform?.phase==='detach'||u.hitUntil>.06)){
    d.resolved=true;d.cancelled=true;k.interrupts++;log(sim,'interrupt',u,b);u.duel=null;continue;
   }
   if(!d.resolved&&sim.time+1e-8>=d.impact){
    d.resolved=true;
    Sound.record(sim,'swing',u.x,u.y,.62,u.id+sim.tick);
    if(!alive(b)||b.side===u.side||distance(u,b)>range(f)+2.0){
     miss(sim,u,b,'melee','out-of-reach');
    }else{
     // The locked direction at wind-up must still point at that enemy at impact.
     const vec=vdir[d.dir],dx=b.x-u.x,dy=b.y-u.y,len=Math.hypot(dx,dy)||1;
     const dot=(vec[0]*dx+vec[1]*dy)/len;
     if(dot<.40)miss(sim,u,b,'melee','target-turned-away');
     else impacts.push([u,b]);
    }
   }
   if(sim.time>=d.end){u.duel=null;if(!Reactions.active(u)){u.state='defend';u.stateAge=0;}}
   else if(!Reactions.active(u)&&u.state!=='hit'&&u.state!=='retreat'){u.state='attack';}
   continue;
  }
  if(!okay){u.duelContact=false;continue;}
  if(!u.duelContact){
   u.duelContact=true;
   u.duelReadyAt=Math.max(u.duelReadyAt||0,sim.time+Tempo.individualDelay(sim,u,f)*.84);
  }
  if(sim.time+1e-8>=u.duelReadyAt){
   begin(sim,u,v,f);u.state='attack';u.stateAge=0;
  }else if(u.state!=='hit')u.state='defend';
 }
 // Determine which attacks physically reached a target first, then resolve damage.
 // Dead/cancelled targets no longer receive blood from a second simultaneous blow.
 for(const [a,b] of impacts)if(alive(b))resolve(sim,a,b,'melee');else miss(sim,a,b,'melee','target-fell');
}
const api={init,step,begin,damage,resolve,blockChance,scheduleVolley,range,mountedArcher,rangedRole};
host.BattleDuels=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
