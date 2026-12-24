/* Fictional formation doctrine. Rule-based, independently callable by commander AI.
   Never decides victory; shapes/movement and bounded game-stat tradeoffs only. */
(function(host){
'use strict';
const Move=host.BattleMovement||(typeof module!=='undefined'&&module.exports?require('./battle-movement.js'):null);
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const alive=u=>u&&!u.dead&&!u.dying;
const active=f=>f&&f.alive>0&&!f.routed&&!f.hold;
const shield=f=>['sword','heavy'].includes(f.role)||f.role==='elite'&&['gaya','xianbei'].includes(f.faction);
const names={line:'전열',shieldWall:'방패벽',spearWall:'창벽',loose:'산개 대형',wedge:'쐐기 대형',flankLeft:'좌측 우회',flankRight:'우측 우회'};
const catalog=Object.freeze(Object.entries(names).map(([id,label])=>Object.freeze({id,label})));
const walls=new Set(['shieldWall','spearWall']);
const flanks=new Set(['flankLeft','flankRight']);
function hash(n){let a=Math.imul(n+1,0x9e3779b1);a^=a>>>16;return(a>>>0)/4294967296;}
function supports(f,id){
 if(!Object.hasOwn(names,id))return false;
 if(id==='line')return true;
 if(id==='shieldWall')return shield(f);
 if(id==='spearWall')return f.role==='spear';
 if(id==='loose')return f.role==='archer'||f.role==='light';
 if(id==='wedge')return !!f.cavalry;
 if(flanks.has(id))return !f.cavalry&&f.role!=='archer';
 return false;
}
function flat(f){return !f?.tactic||f.tactic.id==='line'||flanks.has(f.tactic.id);}
function anchored(f){return walls.has(f?.tactic?.id);}
function targetFor(sim,f){
 let enemy=null,score=Infinity,horse=null,horseScore=Infinity,ranged=null,rangedScore=Infinity;
 for(const g of sim.formations){
  if(g.side===f.side||!active(g))continue;
  const dx=g.x-f.x,dy=g.y-f.y,d=Math.hypot(dx,dy);
  const local=d+Math.abs(dy)*.38;
  if(local<score){score=local;enemy=g;}
  if(g.cavalry&&d<horseScore){horse=g;horseScore=d;}
  if(g.role==='archer'&&d<rangedScore){ranged=g;rangedScore=d;}
 }
 return {enemy,d:enemy?Math.hypot(enemy.x-f.x,enemy.y-f.y):Infinity,horse,horseD:horseScore,ranged,rangedD:rangedScore};
}
function aggression(sim,f){
 const real=sim.commanders?.[f.side]?.preferences?.aggression;
 return Number.isFinite(real)?real/100:.30+.45*hash((sim.seed|0)*7+f.id*137);
}
function choose(sim,f,ctx){
 const {enemy:g,d,horse,horseD,rangedD}=ctx;
 if(!active(f)||!g||sim.phase==='deploy'||sim.ended)return {id:'line',why:'대기 또는 전투 종료'};
 const ag=aggression(sim,f), pressure=(f.localEngaged||0)/Math.max(1,f.alive);
 const edge=(f.visualFront||f.front||0)+(g.visualFront||g.front||0),near=d<edge+120;
 const hostileHorse=horse&&horseD<Math.max(210,edge+145)&&!horse.routed&&(horse.state==='charge'||horse.state==='run'||horse.order?.type==='charge'||['charge','sweep','wheel'].includes(horse.mountedPhase));
 const incoming=(g.target===f.id||g.order?.target===f.id||g.state==='march'||g.state==='run'||g.state==='charge'||g.order?.type==='attack')&&!g.routed;
 if(f.cavalry){
  if(f.role==='lightcav'&&(f.nativeRanged!==undefined?f.nativeRanged&&!f.nativeAmmoEmpty:f.faction==='xianbei'))return {id:'line',why:'기마궁병 기동 사격',target:g.id};
  if((f.state==='charge'||f.order?.type==='charge'||['sweep','wheel','charge'].includes(f.mountedPhase))&&d<420&&(f.fatigue||0)<.62)return {id:'wedge',why:'기병 돌격 준비',target:g.id};
  return {id:'line',why:'기병 재정렬',target:g.id};
 }
 if(f.role==='spear'&&hostileHorse)return {id:'spearWall',why:'적 기병 접근',target:horse.id};
 if(shield(f)&&near&&incoming&&(ag<.63||g.alive>f.alive*.84||hostileHorse)&&pressure<.88){
  return {id:'shieldWall',why:hostileHorse?'적 돌격 차단':'적 전면 접근',target:g.id};
 }
 if(shield(f)&&rangedD<310&&d>edge+24&&ag<.55)return {id:'shieldWall',why:'원거리 공격 대비',target:ctx.ranged?.id??g.id};
 if((f.role==='archer'||f.role==='light')&&((rangedD<390&&d>edge+24)||(f.role==='archer'&&hostileHorse)))return {id:'loose',why:'화살과 돌격에 대비한 분산',target:g.id};
 if(supports(f,'flankLeft')&&near&&ag>.47&&(g.tactic?.id==='shieldWall'||g.tactic?.id==='spearWall'||f.alive>g.alive*1.1||pressure>.32)){
  const sign=f.y<g.y?-1:1;
  return {id:sign<0?'flankLeft':'flankRight',why:'빈 측면으로 우회',target:g.id};
 }
 if(f.role==='spear'&&near&&incoming&&ag<.40&&g.alive>=f.alive*.9)return {id:'spearWall',why:'밀집 방어 준비',target:g.id};
 return {id:'line',why:'기동 및 일반 교전',target:g.id};
}
function set(sim,f,id,why,target,source='auto',duration=0){
 if(!active(f)||!supports(f,id))return {ok:false,reason:'unsupported-or-unavailable'};
 const old=f.tactic;
 if(old?.id===id){
  if(source!=='auto')old.manualUntil=sim.time+duration;
  old.why=why||old.why;old.target=Number.isInteger(target)?target:old.target;
  return {ok:true,id,changed:false};
 }
 f.tactic={id,why:why||names[id],target:Number.isInteger(target)?target:null,since:sim.time,ready:false,cohesion:0,source,
   manualUntil:source!=='auto'?sim.time+Math.max(2,duration||8):0,nextSlots:0,lastAlive:-1,heading:Math.atan2(0,f.face||1)};
 // Must not leave a previously scripted flank packet pinned during a change of doctrine.
 if((!flanks.has(id)||old?.id!==id)&&f.footWing){f.footWing=null;for(const u of f.units){u.wingLaunched=false;u.flank=0;}}
 Move?.begin(sim,f,old?.id||'line');
 const log=sim.tacticLog||(sim.tacticLog=[]);
 log.push({time:sim.time,formation:f.id,side:f.side,id,why:f.tactic.why,source,target:f.tactic.target});
 if(log.length>120)log.shift();
 sim.event?.('tactic',f,sim.formations[f.tactic.target]);
 return {ok:true,id,changed:true};
}
function request(sim,id,raw={}){
 if(typeof raw==='string')raw={id:raw};
 const f=sim.formations[Number(id)],t=raw.id||raw.type;
 if(!f||!Number.isInteger(f.id)||sim.ended)return {ok:false,reason:'invalid-formation'};
 if(raw.target!=null&&(!sim.formations[raw.target]||sim.formations[raw.target].side===f.side||!active(sim.formations[raw.target])))return {ok:false,reason:'invalid-target'};
 const result=set(sim,f,t,raw.why||'지휘관 명령',raw.target,raw.source==='general'?'general':'manual',clamp(Number(raw.duration)||10,2,60));
 if(result.ok&&!result.changed&&raw.regroup){f.tactic.ready=false;Move?.begin(sim,f,f.tactic.id);}
 return result;
}
function assignSlots(f){
 const t=f.tactic;if(!t||flat(f))return;
 const units=f.units.filter(alive).sort((a,b)=>a.rank-b.rank||a.column-b.column);
 const n=units.length;if(!n)return;
 let cols,sx,sy;
 if(t.id==='shieldWall'||t.id==='spearWall'){
  cols=Math.min(19,Math.max(4,Math.ceil(Math.sqrt(n*3.1))));sx=t.id==='shieldWall'?10:10.4;sy=t.id==='shieldWall'?7.5:8;
 }else if(t.id==='loose'){
  cols=Math.min(16,Math.max(3,Math.ceil(Math.sqrt(n*1.65))));sx=23;sy=12.8;
 }else{
  let i=0,row=0;const maxRow=Math.max(2,Math.ceil(Math.sqrt(n)));
  while(i<n){const width=Math.min(n-i,Math.min(11,1+row*2));
   for(let c=0;c<width;c++){const u=units[i++];u.tacticalX=(maxRow*.5-row)*20;u.tacticalY=(c-(width-1)/2)*12;u.tacticalRank=row;}
   row++;
  }
  t.front=maxRow*10;t.width=11*12;t.lastAlive=n;return;
 }
 const rows=Math.ceil(n/cols);
 for(let i=0;i<n;i++){
  const r=Math.floor(i/cols),c=i%cols,width=Math.min(cols,n-r*cols);
  const u=units[i];u.tacticalX=((rows-1)/2-r)*sx;u.tacticalY=(c-(width-1)/2)*sy;u.tacticalRank=r;
 }
 t.front=(rows-1)*sx*.5;t.width=cols*sy;t.lastAlive=n;
}
function basis(sim,f,t){
 if(Number.isFinite(t?.heading))return [Math.cos(t.heading),Math.sin(t.heading)];
 const g=sim.formations[t?.target];
 if(g&&active(g)){
  const dx=g.x-f.x,dy=(g.y-f.y)*.65,d=Math.hypot(dx,dy);
  if(d>.1)return [dx/d,dy/d];
 }
 return [f.face||1,0];
}
function slot(sim,f,u,mountedPose){
 const t=f.tactic;if(!t||flat(f)||!Number.isFinite(u.tacticalX))return null;
 let [dx,dy]=basis(sim,f,t);
 let x=f.x,y=f.y;
 if(t.id==='wedge'&&mountedPose){dx=mountedPose.dx;dy=mountedPose.dy;x=mountedPose.x;y=mountedPose.y;}
 return {x:x+u.tacticalX*dx-u.tacticalY*dy,y:y+u.tacticalX*dy+u.tacticalY*dx,dx,dy,rank:u.tacticalRank};
}
function update(sim){
 for(const f of sim.formations){
  if(!f.tactic){f.tactic={id:'line',since:0,source:'auto',why:'전열 정비',ready:true,cohesion:1,manualUntil:0};}
  if(!active(f)){f.tactic.ready=false;continue;}
  const t=f.tactic;Move?.refresh(sim,f);
  if(sim.time>=t.manualUntil){
   const ctx=targetFor(sim,f), decision=choose(sim,f,ctx);
   // Minimum dwell prevents twitching and repeated swapping if enemy circles the line.
   const urgent=decision.id==='spearWall'&&t.id!=='spearWall';
   const dwell=t.id==='line'?2.0:walls.has(t.id)?10:flanks.has(t.id)?14:7.0;
   const stable=!t.transitionActive||(sim.time-t.since>20&&(t.transitionProgress||0)>.55);
   if((stable&&sim.time-t.since>=dwell)||(urgent&&(!t.transitionActive||sim.time-t.since>7)))set(sim,f,decision.id,decision.why,decision.target);
  }
  const p=f.tactic;
  const enemy=sim.formations[p.target];
  if(enemy&&active(enemy)){
   const desired=Math.atan2((enemy.y-f.y)*.65,enemy.x-f.x);
   const from=Number.isFinite(p.heading)?p.heading:Math.atan2(0,f.face||1);
   const delta=Math.atan2(Math.sin(desired-from),Math.cos(desired-from));
   p.heading=from+clamp(delta,-.24,.24);
  }
  if(flat(f)){
   if(flanks.has(p.id)){
    const g=sim.formations[p.target];
    const lateral=g&&Math.abs(f.y-g.y)>Math.min(80,(g.cols||10)*(g.spacingY||8)*.45);
    p.ready=!!(g&&sim.time-p.since>=3.0&&(!p.transitionActive||p.transitionProgress>=.55)&&(lateral||f.footWing?.hadContact));
    p.cohesion=p.ready?1:0;
   }else{p.ready=!p.transitionActive||p.transitionProgress>=.7;p.cohesion=p.transitionProgress??1;}
   continue;
  }
  if(!Number.isFinite(p.lastAlive)||p.lastAlive<0||sim.time>=p.nextSlots&&Math.abs(f.alive-p.lastAlive)>=Math.max(5,p.lastAlive*(p.transitionActive?.20:.10))){assignSlots(f);p.nextSlots=sim.time+3.0;}
  let close=0,n=0;
  const mountedPose=sim.mounted?.plans?.get(f.id)?.pose;
  for(const u of f.units){if(!alive(u))continue;const q=slot(sim,f,u,mountedPose);if(!q)continue;n++;if(Math.hypot(u.x-q.x,u.y-q.y)<17)close++;}
  p.cohesion=n?close/n:0;
  p.ready=sim.time-p.since>=3.0&&p.cohesion>=.62&&(!p.transitionActive||p.transitionProgress>=.64);
 }
}
function front(sim,f){return !flat(f)?f.tactic.front??f.visualFront??f.front:f.visualFront??f.front??0;}
function flankWaypoint(sim,f,target){
 const t=f.tactic;if(!t||!flanks.has(t.id)||!target||!active(target))return null;
 const sign=t.id==='flankLeft'?-1:1;
 if(!t.waypoint){
  const width=Math.min(115,(target.cols||10)*(target.spacingY||8)*.5);
  t.waypoint={x:clamp(target.x-f.face*(front(sim,target)+35),180,2220),y:clamp(target.y+sign*(width+44),270,1130)};
 }
 if(t.closed)return null;
 const dx=t.waypoint.x-f.x,dy=t.waypoint.y-f.y;
 if(Math.hypot(dx,dy)<20||sim.time-t.since>16){t.closed=true;return null;}
 return {dx,dy};
}
function speed(f){return anchored(f)?.57:f.tactic?.id==='loose'?.86:f.tactic?.id==='wedge'?1.0:1;}
function frontal(sim,def,att){
 if(!att)return false;
 const [ux,uy]=basis(sim,def,def.tactic);
 const dx=att.x-def.x,dy=(att.y-def.y)*.65,d=Math.hypot(dx,dy);
 return d<.01||((ux*dx+uy*dy)/d)>.56;
}
function modifier(sim,att,def,kind){
 const a=att?.tactic,d=def?.tactic;
 let result=1;
 if(a?.ready){
  if(a.id==='shieldWall')result*=.77;
  if(a.id==='spearWall')result*=def?.cavalry?1.13:.82;
  if(a.id==='loose'&&kind!=='ranged')result*=.84;
  if(a.id==='wedge'&&(att.state==='charge'||att.chargePhase==='contact'||att.mountedPhase==='charge'))result*=1.17;
  if(flanks.has(a.id)&&d?.ready&&!frontal(sim,def,att))result*=1.12;
 }
 if(d?.ready){
  const front=frontal(sim,def,att);
  if(d.id==='shieldWall')result*=front?(kind==='ranged'?.60:.76):1.12;
  if(d.id==='spearWall')result*=front?(att?.cavalry?.53:.87):1.16;
  if(d.id==='loose')result*=kind==='ranged'?.70:1.16;
  if(d.id==='wedge'&&kind!=='ranged'&&!front)result*=1.10;
 }
 return clamp(result,.38,1.42);
}
const api={catalog,names,request,update,choose,targetFor,supports,slot,front,flat,anchored,flanks,flankWaypoint,speed,modifier,frontal};
host.BattleTactics=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
