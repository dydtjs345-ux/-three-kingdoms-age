/* Command interface is shared by UI, automation, and future character systems. */
(function(host){
'use strict';
const O=host.BattleOrders||(typeof module!=='undefined'&&module.exports?require('./orders.js'):null);
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function rating(n,d){return Number.isFinite(n)?clamp(n,0,100):d;}
function profile(raw={}){
 raw=raw&&typeof raw==='object'?raw:{};
 const list=x=>Object.freeze(Array.isArray(x)?[...new Set(x.filter(s=>typeof s==='string'&&s.trim()).map(s=>s.trim().slice(0,40)))].slice(0,16):[]);
 const preferences=raw.preferences&&typeof raw.preferences==='object'?raw.preferences:{};
 const habits=Object.freeze({
  aggression:rating(preferences.aggression,50), risk:rating(preferences.risk,50),
  preferredOrders:list(preferences.preferredOrders),preferredRoles:list(preferences.preferredRoles)
 });
 return Object.freeze({version:1,id:String(raw.id??'unassigned').slice(0,64),name:String(raw.name??'').slice(0,64),
  traits:list(raw.traits),personality:String(raw.personality??'neutral').slice(0,40),
  leadership:rating(raw.leadership,50),experience:rating(raw.experience,0),preferences:habits});
}
function assign(engine,side,raw){
 if(!engine||![0,1].includes(side))return null;
 if(!Array.isArray(engine.commanders))engine.commanders=[null,null];
 return engine.commanders[side]=profile(raw);
}
function issue(engine,side,raw={}){
 if(typeof raw==='string')raw={type:raw};
 if(!engine||![0,1].includes(side)||!raw||!Array.isArray(engine.formations))return {ok:false,reason:'invalid-side',results:[]};
 const specified=Array.isArray(raw.ids)?raw.ids:Number.isInteger(raw.id)?[raw.id]:Number.isInteger(raw.formation)?[raw.formation]:null;
 const ids=specified?[...new Set(specified)]:engine.formations.filter(f=>f.side===side&&f.alive&&
  (raw.type==='deploy-reserve'?(f.hold||f.reserve):(!f.hold&&!f.reserve))).map(f=>f.id);
 if(raw.type==='encircle'){
  const group=ids.map(id=>O.get(engine,id)).filter(f=>f&&f.side===side&&!O.enabled(engine,f,'encircle'));
  if(group.length<2)return {ok:false,reason:'encircle-needs-two-formations',results:[]};
  const target=O.targetFor(engine,group[0],false,raw.target??null);
  if(!target)return {ok:false,reason:'no-enemy-target',results:[]};
  const h=engine.height??1400, margin=Math.min(85,h*.11);
  if(target.y<=margin||target.y>=h-margin)return {ok:false,reason:'encircle-no-room',results:[]};
  const results=group.map((f,i)=>O.issue(engine,f.id,{type:'encircle',target:target.id,
      wing:i%2===0?-1:1,source:raw.source??'general'}));
  for(const id of ids)if(!group.some(f=>f.id===id))results.push({ok:false,reason:'not-owned-or-unavailable',formation:id});
  return {ok:results.some(r=>r.ok),results};
 }
 const result=[];
 for(const id of ids){
  const f=O.get(engine,id);
  if(!f||f.side!==side){result.push({ok:false,reason:'not-owned',formation:id});continue;}
  result.push(O.issue(engine,id,{...raw,source:raw.source??'general'}));
 }
 return {ok:result.some(r=>r.ok),results:result};
}
function autoFor(engine,side){
 return engine.auto!==false&&engine.autoEnabled!==false&&
  (!Array.isArray(engine.autoEnabled)||engine.autoEnabled[side]!==false);
}
function tick(engine,h){
 if(!engine||engine.ended||!Number.isFinite(h)||h<=0)return;
 engine.commandAutoClock=(engine.commandAutoClock??.25)-h;
 if(engine.commandAutoClock>0)return;
 engine.commandAutoClock+=.58;
 for(const f of engine.formations){
  if(!autoFor(engine,f.side)||f.manualOrder||f.alive<=0||f.routed)continue;
  const send=(type,more={})=>O.issue(engine,f.id,{type,source:'auto',...more});
  const threat=O.targetFor(engine,f,false);
  const retreating=O.targetFor(engine,f,true);
  const d=threat?Math.hypot(threat.x-f.x,threat.y-f.y):Infinity;
  if(f.hold||f.reserve){
   const alliedPressure=engine.formations.some(o=>o.side===f.side&&o.id!==f.id&&!o.routed&&o.alive>0&&
       ((o.inContact&&(o.pressure??0)>.12)||o.alive<.67*o.initial));
   const line=engine.formations.filter(o=>o.side===f.side&&o.id!==f.id&&!o.hold&&!o.reserve);
   const broken=line.filter(o=>o.routed||o.alive<=0).length;
   if((alliedPressure&&d<850)||(threat&&broken>=3)||(threat&&line.every(o=>o.routed||o.alive<=0)))send('deploy-reserve');
   continue;
  }
  if(f.order?.intent==='charge'&&['runup','contact','disengage'].includes(f.chargePhase))continue;
  if(retreating&&(!threat||d>270)&&Math.hypot(retreating.x-f.x,retreating.y-f.y)<410&&f.role!=='archer'){
   if(f.order?.intent!=='pursuit'||f.order.target!==retreating.id)send('pursuit',{target:retreating.id});
   continue;
  }
  if(!threat)continue;
  if(f.role==='archer'&&d<340&&d>135){
   if(f.order?.intent!=='hold')send('hold');
  }else if(f.cavalry&&d<380&&d>95&&f.order?.intent!=='charge'&&!f.spentCharge&&(f.fatigue??0)<.58){
   send('charge',{target:threat.id});
  }else if((f.order?.intent!=='assault'&&f.order?.intent!=='charge')||f.order?.target!==threat.id||
           (f.order?.intent==='charge'&&f.chargePhase==='rally')){
   send('assault',{target:threat.id});
  }
 }
}
const value={profile,assign,issue,tick};
host.BattleCommander=value;if(typeof module!=='undefined'&&module.exports)module.exports=value;
})(typeof globalThis==='undefined'?window:globalThis);
