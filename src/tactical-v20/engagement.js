/* Fictional tactical visualization. Reserve discrete approach slots around actual visible enemies.
   This steers the existing presentation actors, not formation-level casualty calculations. */
(function(host){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const ring=Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)]);
const DIR=['e','se','s','sw','w','nw','n','ne'];
const direction=(x,y)=>DIR[(Math.round(Math.atan2(y,x)*4/Math.PI)+8)%8];
const active=u=>u&&!u.dead&&!u.dying;
function eligible(f,u,sim){
 return f.alive&&!f.hold&&!f.routed&&!['shieldWall','spearWall','loose'].includes(f.tactic?.id)&&!f.cavalry&&f.role!=='archer'&&sim.phase!=='deploy'&&
  (f.state==='attack'||f.state==='defend'||f.visualClose||u.flank===3);
}
class EngagementPlanner{
 constructor(n){
  this.claims=new Uint8Array(n);this.sectors=new Uint8Array(n);
  this.candidateIds=new Int32Array(7);this.candidateCosts=new Float64Array(7);
  this.active=0;this.slots=0;this.fallbacks=0;
 }
 update(sim){
  this.claims.fill(0);this.sectors.fill(0);this.active=0;this.slots=0;this.fallbacks=0;
  const a=sim.actors,heads=sim.gridHeads,links=sim.gridNext;
  // Alternate which actor gets first choice, retaining determinism and fairness.
  const reverse=(sim.tick/6|0)%2===0;
  const offset=(sim.tick*13)%a.length;
  for(let k=0;k<a.length;k++){
   const u=a[(offset+(reverse?a.length-k:k))%a.length],f=sim.formations[u.formation];
   if(!active(u)||!eligible(f,u,sim)){u.contactPlan=null;continue;}
   this.active++;
   // Preserve the flank packet's approach until it reaches its own engagement area or an actual enemy intercepts it.
   if(u.flank&&u.flank<3&&!active(a[u.nearEnemy])) {u.contactPlan=null;continue;}
   let n=0;
   const near=a[u.nearEnemy],radius=154;
   const gx=clamp(Math.floor(u.x/40),0,63),gy=clamp(Math.floor(u.y/40),0,39);
   const maxGX=Math.min(63,gx+4),maxGY=Math.min(39,gy+4);
   const ids=this.candidateIds,costs=this.candidateCosts;
   for(let yy=Math.max(0,gy-4);yy<=maxGY;yy++)for(let xx=Math.max(0,gx-4);xx<=maxGX;xx++){
    for(let id=heads[(yy<<6)+xx];id!==-1;id=links[id]){
     const v=a[id];if(!active(v)||v.side===u.side||sim.formations[v.formation].routed)continue;
     const dx=v.x-u.x,dy=(v.y-u.y)*1.12,d2=dx*dx+dy*dy;
     if(d2>radius*radius)continue;
     // A free slot a little further away beats a crowd around the closest foe.
     const cost=d2+this.claims[id]*620+(u.contactPlan?.target===id?-128:0);
     if(n===ids.length&&cost>=costs[n-1])continue;
     let j=Math.min(n,ids.length-1);
     while(j>0&&cost<costs[j-1]){ids[j]=ids[j-1];costs[j]=costs[j-1];j--;}
     ids[j]=id;costs[j]=cost;if(n<ids.length)n++;
    }
   }
   let best=Infinity,chosen=-1,slot=-1;
   let px=0,py=0;
   for(let j=0;j<n;j++){
    const v=a[ids[j]],id=v.id;
    const preferred=(Math.round(Math.atan2(u.y-v.y,u.x-v.x)*4/Math.PI)+8)%8;
    const reach=sim.formations[v.formation].cavalry?13.5:f.role==='spear'?12.0:10.1;
    const claim=this.sectors[id];
    for(const delta of [0,-1,1,-2,2,-3,3,4]){
     const sec=(preferred+delta+8)%8;
     if(claim&(1<<sec))continue;
     const r=ring[sec],sx=v.x+r[0]*reach,sy=v.y+r[1]*reach*.78;
     let score=(sx-u.x)**2+1.15*(sy-u.y)**2+this.claims[id]*350+Math.abs(delta)*60;
     if(u.contactPlan?.target===id&&u.contactPlan.slot===sec)score-=150;
     if(score<best){
      // Check destination footprint against nearby bodies. Own current footprint is permitted.
      const ix=clamp(Math.floor(sx/40),0,63),iy=clamp(Math.floor(sy/40),0,39);
      let crowd=0;
      for(let y1=Math.max(0,iy-1);y1<=Math.min(39,iy+1);y1++)for(let x1=Math.max(0,ix-1);x1<=Math.min(63,ix+1);x1++)
       for(let other=heads[(y1<<6)+x1];other!==-1;other=links[other]){
        if(other===u.id||other===id)continue;
        const q=a[other];if(!active(q))continue;
        const rr=sim.formations[q.formation].cavalry?10:7.3;
        if(((q.x-sx)/rr)**2+((q.y-sy)/(rr*.77))**2<1)crowd+=q.side===u.side?140:250;
       }
      score+=crowd;
      if(score>=best)continue;
      best=score;chosen=id;slot=sec;px=r[0]*reach;py=r[1]*reach*.78;
     }
    }
   }
   if(chosen>=0){
    this.claims[chosen]++;this.sectors[chosen]|=1<<slot;
    u.contactPlan={target:chosen,slot,px,py};this.slots++;continue;
   }
   // The rear rank is often beyond contact-search range: move around the closest fighting formation.
   const opponent=sim.formations[f.target];
   if(opponent&&opponent.alive&&!opponent.routed){
    const sign=u.stagger<.5?-1:1;
    const edge=(opponent.cols-1)*opponent.spacingY/2;
    const outer=clamp(opponent.y+sign*(edge+17+(u.column%5)*7),80,sim.height-80);
    const depth=opponent.visualFront??(opponent.rows-1)*opponent.spacingX/2;
    const front=opponent.x-f.face*(depth+22+(u.rank%3)*7);
    u.contactPlan={target:-1,x:clamp(front,40,sim.width-40),y:outer,slot:-1};this.fallbacks++;
   }else if(active(near)){
    u.contactPlan={target:near.id,slot:-1,px:-f.face*10,py:0};
   }else u.contactPlan=null;
  }
 }
 steer(sim,u,f){
  const plan=u.contactPlan;if(!plan||!eligible(f,u,sim))return null;
  const v=sim.actors[plan.target],near=sim.actors[u.nearEnemy];
  let tx,ty;
  if(active(v)&&!sim.formations[v.formation].routed){tx=v.x+plan.px;ty=v.y+plan.py;}
  else if(plan.target===-1){tx=plan.x;ty=plan.y;}
  else return null;
  // A soldier intercepts a closer enemy if already within weapon range, instead of walking through them.
  let opponent=active(near)?near:null;
  if(active(v)&&(!opponent||Math.hypot(v.x-u.x,(v.y-u.y)*1.15)<Math.hypot(opponent.x-u.x,(opponent.y-u.y)*1.15)))opponent=v;
  const reach=f.role==='spear'?22:17.5;
  if(opponent&&opponent.side!==u.side){
   const dx=opponent.x-u.x,dy=opponent.y-u.y,d=Math.hypot(dx,dy*1.15);
   if(d<reach){
    const stride=(sim.time*(.83+u.stagger*.48)+u.phase*.87)%1;
    const push=d>9?Math.min(4,(d-9)*.45):Math.max(-2,(d-9)*.45);
    return {tx:u.x+dx/(d||1)*push,ty:u.y+dy/(d||1)*push,dir:direction(dx,dy),
      state:stride<.52?'attack':'defend',engaged:true,target:opponent.id};
   }
  }
  const dx=tx-u.x,dy=ty-u.y,d=Math.hypot(dx,dy);
  return {tx,ty,dir:direction(dx,dy),state:d>10?'run':d>2?'march':'defend',engaged:false,target:-1};
 }
}
host.BattleEngagement=EngagementPlanner;
if(typeof module!=='undefined'&&module.exports)module.exports=EngagementPlanner;
})(globalThis);
