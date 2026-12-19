/* Morale and fatigue are simulation-only, advanced by fixed simulation ticks. */
(function(host){
'use strict';
const clip=(x,l=0,h=1)=>Math.max(l,Math.min(h,x));
const num=(x,d=0)=>Number.isFinite(x)?x:d;
function update(engine,h){
 if(!engine||!Number.isFinite(h)||h<=0)return;
 h=Math.min(.25,h);
 const field=engine.formations;
 // Snapshot before any updates to avoid first/second side ordering advantage.
 const routed=field.map(f=>Boolean(f.routed));
 const forces=[0,0], losses=[0,0];
 for(const f of field){
  forces[f.side]+=Math.max(1,f.initial||0);
  losses[f.side]+=Math.max(0,(f.initial||0)-f.alive);
 }
 for(let i=0;i<field.length;i++){
  const f=field[i];if(f.alive<=0)continue;
  const p=clip(num(f.pressure));
  const recent=Math.max(0,num(f.recentLoss))/Math.max(1,f.initial);
  const ranged=clip(num(f.underRanged));
  const ownLoss=clip(1-f.alive/Math.max(1,f.initial));
  const sideLoss=losses[f.side]/Math.max(1,forces[f.side]);
  const intent=f.order?.intent, action=f.order?.type;
  const withdrawing=action==='withdraw', rallying=action==='rally';
  const moving=typeof f.moving==='boolean'?f.moving:num(f.physicalSpeed)>1;
  const charging=action==='charge'&&moving;
  const braced=intent==='defend'&&p<.65;
  let nearbyHostile=false, allyRouteWeight=0, nearbyAllies=0;
  for(let j=0;j<field.length;j++){
   if(j===i)continue;
   const o=field[j];if(o.alive<=0)continue;
   // Squared horizontal battlefield distances (avoid hypot inside inner loop).
   const d=(f.x-o.x)**2+(f.y-o.y)**2;
   if(o.side!==f.side){
    if(!routed[j]&&d<205**2)nearbyHostile=true;
   }else if(d<255**2){
    if(routed[j])allyRouteWeight+=1-d/(255**2);
    else if(!o.hold)nearbyAllies++;
   }
  }
  const recovering=p<.06&&ranged<.13&&!nearbyHostile;
  let fatigue=clip(num(f.fatigue));
  // Melee takes a toll even while stationary. Withdrawing at a walk is less costly than a rout.
  const heat=p*.032 + (charging?.032:moving?.011:0) + (routed[i]&&moving?.012:0);
  const rest=recovering?(moving?.012:rallying?.089:.043):(!moving&&p<.12?.018:0);
  fatigue=clip(fatigue+(heat-rest)*h);
  f.fatigue=fatigue;

  let morale=clip(num(f.morale,.87)/(f.moraleScale||1));
  const aim=clip(.94-ownLoss*.68-sideLoss*.15-fatigue*.24+(nearbyAllies?.036:0),.15,.98);
  const loss=recent*1.14*(f.moraleLoss??1)+ranged*.026+p*(.020+fatigue*.043)+
   Math.min(1.7,allyRouteWeight)*.034*(f.moraleLoss??1)+(nearbyHostile&&p>.38&&nearbyAllies===0?.019:0);
  const rate=recovering?(rallying?.24:withdrawing?.106:.067):.039;
  const rebound=(aim-morale)*rate;
  morale=clip(morale+(rebound-loss*(braced?.78:1))*h);
  f.morale=morale*(f.moraleScale||1);
  const floor=.27+fatigue*.10;
  if(!routed[i]){
   if((morale<floor&&(p>.09||recent>.025||ranged>.32||nearbyHostile))||morale<.13){
    // Require sustained pressure, so one bad sample is never a route by itself.
    f.routeStress=num(f.routeStress)+h;
    if(f.routeStress>=.60){
     f.routed=true;f.routeStress=0;f.rallyProgress=0;
     if(engine.total)engine.total.routes=(engine.total.routes||0)+1;
     if(typeof engine.event==='function')engine.event('route',f);
    }
   }else f.routeStress=Math.max(0,num(f.routeStress)-h*2);
  }else if(rallying&&recovering&&fatigue<.82&&f.alive>=2){
   f.rallyProgress=num(f.rallyProgress)+h;
   if(f.rallyProgress>=2.6&&morale>.39){
    f.routed=false;f.routeStress=0;f.rallyProgress=0;
    f.morale=Math.max(.43,f.morale);
    if(typeof engine.event==='function')engine.event('regroup',f);
   }
  }else if(f.rallyProgress)f.rallyProgress=Math.max(0,f.rallyProgress-h*1.5);
 }
}
const value={update};
host.BattleMorale=value;if(typeof module!=='undefined'&&module.exports)module.exports=value;
})(typeof globalThis==='undefined'?window:globalThis);
