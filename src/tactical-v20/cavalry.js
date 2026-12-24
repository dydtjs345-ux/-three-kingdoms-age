/* Tactical game mounted wing routing. Chooses actual living enemy formations; no damage applied here. */
(function(host){
'use strict';
const dirs=['e','se','s','sw','w','nw','n','ne'];
const dir=(x,y)=>dirs[(Math.round(Math.atan2(y,x)*4/Math.PI)+8)%8];
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const active=f=>f&&f.alive>0&&!f.routed&&!f.hold&&!f.reserve;
const foot=f=>active(f)&&!f.cavalry&&f.role!=='archer';
const engaged=f=>f.inContact||f.localEngaged>=Math.max(1,f.alive*.06)||f.state==='attack'||f.state==='defend';
function frontsEngaged(engine,f){return engine.formations.some(g=>g.side===f.side&&foot(g)&&engaged(g));}
function center(f,visual=false){
 if(!visual)return {x:f.x,y:f.y};
 let x=0,y=0,n=0;
 for(const u of f.units||[])if(!u.dead&&!u.dying){x+=u.x;y+=u.y;n++;}
 return n?{x:x/n,y:y/n}:{x:f.x,y:f.y};
}
function chooseTarget(engine,f,origin=f,visual=false){
 if(!frontsEngaged(engine,f))return null;
 let best=null,high=-Infinity;
 for(const g of engine.formations){
  if(g.side===f.side||!active(g))continue;
  const c=center(g,visual),gap=Math.hypot(c.x-origin.x,c.y-origin.y);
  if(gap>1050)continue;
  // Battles have dynamically moving formations, not a predetermined target or win.
  const vulnerable=g.role==='archer'?370:engaged(g)&&!g.cavalry?190:g.cavalry?28:95;
  const screened=engine.formations.some(q=>q!==g&&q.side===g.side&&foot(q)&&q.role==='spear'&&!engaged(q)&&Math.hypot(q.x-g.x,q.y-g.y)<130);
  const score=vulnerable-gap*.35-(screened?180:0)-(g.role==='spear'?160:0)-(g.cavalry?80:0)+(1-g.alive/g.initial)*45;
  if(score>high){high=score;best=g;}
 }
 return best;
}
const heading=(p,dx,dy,h)=>{
 const a=Math.atan2(dy,dx),prev=p.heading??a;
 return prev+clamp(Math.atan2(Math.sin(a-prev),Math.cos(a-prev)),-2.1*h,2.1*h);
};
class BattleCavalry{
 constructor(){this.plans=new Map();this.totals={releases:0,charges:0,reforms:0,retargets:0,archerTargets:0};}
 update(sim,h){
  const t=sim.time;
  for(const f of sim.formations){
   if(!f.cavalry||f.routed||!f.alive||sim.ended){f.mountedPhase=null;this.plans.delete(f.id);continue;}
   const horseArcher=f.role==='lightcav'&&(f.nativeRanged!==undefined?f.nativeRanged&&!f.nativeAmmoEmpty:f.faction==='xianbei');
   let p=this.plans.get(f.id);
   if(!p||!p.pose||!Number.isFinite(p.at)){
    if(t<(f.role==='lightcav'?3.2:4.7)+f.side*1.35)continue;
    const c=center(f,true),sign=f.role==='lightcav'?-1:1;
    p={phase:'sweep',at:t,sign,heading:Math.atan2(sign*.6,f.face),target:null,scanAt:t,
       pose:{...c,dx:f.face,dy:0,phase:'sweep',t}};
    this.plans.set(f.id,p);this.totals.releases++;
   }
   const pos=p.pose, margin=p.sign<0?235+f.side*38:1165-f.side*38;
   const clampPoint=(x,y)=>({x:clamp(x,130,2270),y:clamp(y,175,1225)});
   const setPhase=phase=>{p.phase=phase;p.at=t;if(phase==='charge')this.totals.charges++;if(phase==='reform')this.totals.reforms++;};
   const pick=()=>{
    const g=chooseTarget(sim,f,pos,true);
    if(g&&p.target!==g.id){if(p.target!=null)this.totals.retargets=(this.totals.retargets||0)+1;p.target=g.id;if(g.role==='archer')this.totals.archerTargets=(this.totals.archerTargets||0)+1;}
    return g;
   };
   let g=sim.formations[p.target];
   if(!active(g))g=null;
   if(p.phase==='sweep'&&t>=p.scanAt){g=pick();p.scanAt=t+.65;}
   if(p.phase==='wheel'&&(!g||t>=p.scanAt)){
    // Re-evaluate only on the approach, never halfway through a landed attack.
    g=pick();p.scanAt=t+1.4;
    if(!g){p.target=null;setPhase('reform');}
   }
   if((p.phase==='charge'||p.phase==='engage')&&!g)setPhase('hook');
   const c=g?center(g,true):null;
   const lineX=1200-(f.face*90);
   let goal,speed=91;
   const base=f.role==='lightcav'?110:88;
   if(p.phase==='sweep'){
    goal=clampPoint(lineX,margin); speed=base;
    if(g&&Math.abs(pos.y-margin)<70&&Math.abs(pos.x-lineX)<140){setPhase('wheel');}
   }
   if(p.phase==='wheel'&&c){
    goal=clampPoint(c.x+f.face*95,c.y+p.sign*(145+Math.min(50,(g.cols||8)*4)));speed=base;
    if(Math.hypot(pos.x-goal.x,pos.y-goal.y)<28){
     if(horseArcher){setPhase('engage');p.contactAt=t;}
     else setPhase('charge');
    }
   }
   if(p.phase==='charge'&&c){
    const dx=c.x-pos.x,dy=c.y-pos.y,d=Math.hypot(dx,dy)||1;
    // Stop at the near edge of the infantry/archer formation instead of traversing it.
    goal=clampPoint(c.x-dx/d*36,c.y-dy/d*36);speed=base*1.18;
    const actual=center(f,true);
    if(f.localEngaged>0||Math.hypot(actual.x-c.x,actual.y-c.y)<57){
     setPhase('engage');p.contactAt=t;
    }else if(t-p.at>9)setPhase('hook');
   }
   if(p.phase==='engage'&&c){
    const distance=horseArcher?180:35;
    const dx=c.x-pos.x,dy=c.y-pos.y,d=Math.hypot(dx,dy)||1;
    goal=clampPoint(c.x-dx/d*distance,c.y-dy/d*distance);speed=base*.40;
    const pressure=(f.localEngaged||0)/Math.max(1,f.alive);
    if(t-p.at>(horseArcher?6:5.5)||(!horseArcher&&pressure>.58&&t-p.at>2.5))setPhase('hook');
   }
   if(p.phase==='hook'){
    goal=clampPoint(pos.x-f.face*85,margin); // fixed exit after first sample
    p.exit??=goal;goal=p.exit;speed=base*.83;
    if(Math.hypot(pos.x-goal.x,pos.y-goal.y)<22){setPhase('reform');p.exit=null;p.reformAt=t;}
   }
   if(p.phase==='reform'){
    goal=clampPoint(1200-f.face*280,margin);speed=base*.57;
    const actual=center(f,true),near=Math.hypot(actual.x-goal.x,actual.y-goal.y)<55;
    if(near&&t-p.at>3.5&&!f.tactic?.transitionActive){g=pick();if(g){setPhase('wheel');p.scanAt=t+1.4;}}
   }
   if(!goal)goal={x:pos.x,y:pos.y};
   const dx=goal.x-pos.x,dy=goal.y-pos.y,d=Math.hypot(dx,dy);
   // Destination clock cannot outrun a wheel or physical reassembly.
   const transition=f.tactic?.transitionActive?(.58+.42*(f.tactic.transitionProgress||0)):1;
   const actual=center(f,true),lag=Math.hypot(actual.x-pos.x,actual.y-pos.y);
   const shift=Math.min(d,speed*h*transition*(lag>110?.42:lag>55?.68:1));
   if(d>1){p.heading=heading(p,dx,dy,h);pos.x+=dx/d*shift;pos.y+=dy/d*shift;}
   pos.dx=Math.cos(p.heading);pos.dy=Math.sin(p.heading);pos.phase=p.phase;pos.t=t;
   // Legacy renderer recognizes 'charge' as both mounted contact and actual engagement query.
   f.mountedPhase=p.phase==='engage'&&!horseArcher?'charge':p.phase==='engage'?'wheel':p.phase;
   f.mountedTarget=p.target;
  }
 }
 pose(f,u){
  const p=this.plans.get(f.id)?.pose;
  if(!p||u.dead||u.dying)return null;
  const rank=u.rank,col=u.column-(f.cols-1)/2;
  const longitudinal=(f.rows*.5-rank)*23+(u.stagger-.5)*7;
  const flank=col*10.4+(rank%2?3.2:-3.2)+Math.sin(p.t*3+u.phase*2)*1.3;
  const x=p.x+longitudinal*p.dx-flank*p.dy*.66;
  const y=p.y+flank*(.52+.48*Math.abs(p.dx))+longitudinal*p.dy*.48;
  return {x,y,state:p.phase==='charge'?'charge':p.phase==='engage'?'defend':'run',dir:dir(p.dx,p.dy||.0001),engage:p.phase==='engage'};
 }
 stats(){return {...this.totals};}
}
BattleCavalry.chooseTarget=chooseTarget;BattleCavalry.frontsEngaged=frontsEngaged;
host.BattleCavalry=BattleCavalry;
if(typeof module!=='undefined'&&module.exports)module.exports=BattleCavalry;
})(typeof globalThis==='undefined'?window:globalThis);
