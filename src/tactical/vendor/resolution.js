/* Fictional game combat rules. Position owns contact; this module owns damage. */
(function(host){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const power={light:.18,sword:.29,spear:.25,archer:.15,heavy:.31,lightcav:.23,armored:.32,cataphract:.38,elite:.33};
const range={light:20,sword:22,spear:31,archer:19,heavy:24,lightcav:28,armored:29,cataphract:32,elite:24};
function alive(u){return u&&!u.dead&&!u.dying;}
function apply(engine,target,dmg){
 if(!alive(target)||!(dmg>0))return;
 const f=engine.formations[target.formation];
 target.hp=(target.hp??1)-dmg;
 if(target.hp>0){
  if(dmg>.10)target.hitUntil=Math.max(target.hitUntil||0,.15);
  return;
 }
 target.deathPosition=[target.x,target.y];target.dying=true;target.dead=false;
 target.age=0;target.hitUntil=.17+(target.stagger||0)*.10;
 target.state='hit';target.stateAge=0;target.engaged=false;
 f.alive--;f.recentLoss=(f.recentLoss||0)+1;
 engine.total.casualties++;
 if(engine.rng()<.18)engine.emit('droppedEquipment',target.x+2,target.y+1,{life:17});
}
function targetFormation(engine,f,maxRange){
 let result=null,best=maxRange;
 for(const g of engine.formations){
  if(g.side===f.side||!g.alive||g.routed)continue;
  const d=Math.hypot(f.x-g.x,f.y-g.y);
  if(d<best){result=g;best=d;}
 }
 return result;
}
function update(engine,h){
 const queue=engine.projectiles;
 for(let i=queue.length-1;i>=0;i--){
  const p=queue[i];p.ttl-=h;if(p.ttl>0)continue;
  queue.splice(i,1);
  const u=engine.actors[p.target];
  if(alive(u)&&Math.hypot(p.x-u.x,p.y-u.y)<51){
   const f=engine.formations[u.formation];f.underRanged=Math.min(1,(f.underRanged||0)+.17);
   apply(engine,u,p.power*(p.attackMultiplier||1)/(f.defenseMultiplier||1));
  }
 }
 const hits=[];
 for(const f of engine.formations){
  f.recentLoss=(f.recentLoss||0)*Math.exp(-h*.42);
  f.underRanged=(f.underRanged||0)*Math.exp(-h*.7);
  const wasInContact=!!f.inContact;f.pressure=0;f.inContact=false;
  if(f.routed||!f.alive||f.order?.type==='withdraw')continue;
  const archer=f.ranged??f.role==='archer';
  if(archer&&(f.ammo??Number.MAX_SAFE_INTEGER)>0){
   f.volleyClock=(f.volleyClock??1)-h;
   if(f.volleyClock<=0){
    const g=targetFormation(engine,f,f.rangedRange||375);
    if(g){
     f.volleyClock=2.65+engine.rng()*.65;
     const targets=g.units.filter(alive), shooters=f.units.filter(alive);
     const n=Math.min(24,Math.ceil(shooters.length*.38));
     let shots=0;
     for(let j=0;j<n&&targets.length;j++){
      const u=shooters[Math.floor(j*shooters.length/n)];
      const v=targets[(Math.floor(engine.rng()*targets.length))];
      const d=Math.hypot(v.x-u.x,v.y-u.y);
      if(d<42||d>(f.rangedRange||365)||u.engaged||u.weapon==='dagger')continue;
      shots++;if(u.state!=='attack')u.stateAge=0;u.state='attack';u.shotUntil=engine.time+.25;
      const ttl=.56+d*.0016;
      queue.push({ttl,target:v.id,x:v.x,y:v.y,attackMultiplier:f.attackMultiplier||1,power:.34+engine.rng()*.30});
      engine.emit('arrow',u.x,u.y-13,{tx:v.x,ty:v.y-4,life:ttl});
     }
     if(shots){if(Number.isFinite(f.ammo))f.ammo--;f.volleyUntil=engine.time+.40;engine.total.arrows++;engine.event('volley',f,g);}
    }else f.volleyClock=.40;
   }
  }
  const charging=f.cavalry&&f.order?.type==='charge';
  f.chargeCooldown=Math.max(0,(f.chargeCooldown||0)-h);
  if(!charging)f.chargeMomentum=0;
  if(charging&&!wasInContact&&f.physicalSpeed>22)f.chargeMomentum=Math.min(1,(f.chargeMomentum||0)+h*.72);
  if((f.order?.intent==='regroup'||f.order?.intent==='hold')&&f.fatigue<.45&&f.chargeCooldown<=0)f.spentCharge=false;
  f.rushWindow=Math.max(0,(f.rushWindow||0)-h);
  let contacts=0;
  for(const u of f.units){
   if(!alive(u))continue;
   u.attackClock=(u.attackClock??((u.phase||0)*.28))-h;
   const v=engine.actors[u.nearEnemy];
   if(!alive(v)||v.side===f.side)continue;
   const dx=v.x-u.x,dy=v.y-u.y,d=Math.hypot(dx,dy*1.16);
   if(!u.engaged||d>(range[f.role]||21)||archer&&u.weapon!=='dagger')continue;
   contacts++;
   if(charging&&(!f.chargePhase||f.chargePhase==='contact')&&contacts===1&&f.chargeMomentum>.33&&f.chargeCooldown<=0&&f.fatigue<.77){
    f.rushWindow=.58;f.chargeMomentum=0;f.chargeCooldown=5;f.spentCharge=true;
    engine.total.cavalryCharges++;engine.event('charge',f,engine.formations[v.formation]);
   }
   if(u.attackClock>0)continue;
   const g=engine.formations[v.formation];
   const rush=f.rushWindow>0;
   const base=power[f.role]||.23, morale=clamp(f.morale||0,.25,1);
   const p=(.60+engine.rng()*.8)*base*(.65+morale*.48)*(rush?1.50:1)*(g.order?.intent==='defend'?.75:v.state==='defend'?.82:1)*(g.role==='heavy'?.82:1);
   hits.push([v,p*(f.attackMultiplier||1)*(v.cavalry?(f.antiCavalry||1):1)/(g.defenseMultiplier||1)]);
   u.attackClock=.65+engine.rng()*.85;
  }
  if(contacts>0&&!wasInContact){
   engine.total.melees++;engine.event('melee',f);
  }
  f.inContact=contacts>0;
  f.pressure=contacts/Math.max(1,f.alive);
 }
 for(const hit of hits)apply(engine,hit[0],hit[1]);
}
const value={update,apply};
host.BattleResolution=value;if(typeof module!=='undefined'&&module.exports)module.exports=value;
})(typeof globalThis==='undefined'?window:globalThis);
