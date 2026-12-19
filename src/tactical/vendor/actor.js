(function(host){
"use strict";
const F=host.BattleFormation||(typeof require==="function"&&require("./formation.js"));
const CELL=22;
class Grid {
 constructor(w,h,n){this.cols=Math.ceil(w/CELL)+2;this.rows=Math.ceil(h/CELL)+2;this.cells=Array.from({length:this.cols*this.rows},()=>[]);this.loc=new Int32Array(n).fill(-1);}
 key(x,y){return (Math.floor(y/CELL)+1)*this.cols+Math.floor(x/CELL)+1}
 add(u){const k=this.key(u.x,u.y);if(!this.cells[k])return;this.cells[k].push(u);this.loc[u.id]=k;}
 update(u){
  const k=this.key(u.x,u.y),old=this.loc[u.id];if(old===k)return;
  if(old>=0){const prev=this.cells[old],i=prev.indexOf(u);if(i>=0){prev[i]=prev[prev.length-1];prev.pop();}}
  this.add(u);
 }
 clear(){for(const b of this.cells)b.length=0;this.loc.fill(-1);}
 occupied(x,y,u){
  const k=this.key(x,y);
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)for(const v of this.cells[k+dy*this.cols+dx]||[]){
   if(v===u)continue;
   const sx=u.rx+v.rx,sy=u.ry+v.ry,px=(x-v.x)/sx,py=(y-v.y)/sy;
   if(px*px+py*py<.998)return true;
  }
  return false;
 }
 enemy(u){
  const k=this.key(u.x,u.y);
  let nearest=null,best=34*34;
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)for(const v of this.cells[k+dy*this.cols+dx]||[]){
   if(v.side===u.side||v.dead||v.dying)continue;
   const dd=(v.x-u.x)**2+(v.y-u.y)**2;
   if(dd<best){best=dd;nearest=v;}
  }
  return nearest;
 }
}
function xyClamp(v,min,max){return Math.max(min,Math.min(v,max))}
function state(u,next,h){
 if(u.state===next)u.stateAge+=h;
 else {u.state=next;u.stateAge=0;}
}
function update(engine,h){
 const us=engine.actors;
 if(!engine._actorGrid||engine._actorGrid.loc.length!==us.length)engine._actorGrid=new Grid(engine.width||2400,engine.height||1400,us.length);
 const grid=engine._actorGrid;grid.clear();
 for(const f of engine.formations)f.localEngaged=0;
 for(const u of us){
  u.prevX=u.x;u.prevY=u.y;u.engaged=false;u.nearEnemy=-1;
  if(u.dead){u.age+=h;continue;}
  if(u.dying){
   state(u,"hit",h);u.hitUntil=(u.hitUntil??.20)-h;
   if(u.hitUntil<=0){u.dead=true;u.dying=false;u.age=0;state(u,"die",h);}
   continue;
  }
  grid.add(u);
 }
 // Rotate and alternate admission order so one faction never monopolizes a contested slot.
 const pass=engine._actorAdmission=(engine._actorAdmission||0)+1,start=pass*53%(us.length||1);
 for(let i=0;i<us.length;i++){
  const u=us[(start+(pass%2?i:us.length-i))%us.length];
  if(u.dead||u.dying)continue;
  const f=engine.formations[u.formation], order=f.moveIntent||f.order.type;
  const withdrawing=f.routed||order==="withdraw", offensive=order==="attack"||order==="charge"||order==="flank";
  const v=grid.enemy(u);
  const reach=u.cavalry?16:f.role==="spear"?13:9.5;
  let gap=v?Math.hypot(v.x-u.x,(v.y-u.y)*1.13):Infinity;
  let tx=f.x+u.offsetX*f.face,ty=f.y+u.offsetY;
  if(v&&!withdrawing&&u.rank<3&&offensive&&(!f.ranged||gap<16)){
   const dx=v.x-u.x,dy=v.y-u.y,d=Math.hypot(dx,dy)||1;
   if(gap<=reach){tx=u.x;ty=u.y;}
   else if(gap<29){tx=v.x-reach*.7*dx/d;ty=v.y-reach*.7*dy/d;}
  }
  const dx=tx-u.x,dy=ty-u.y,d=Math.hypot(dx,dy);
  let moved=0,mdx=0,mdy=0;
  if(d>.14){
   const speed=(f.speed||48)*(u.cavalry&&order==="charge"?1.43:1.13); 
   const p=Math.min(speed*h,d)/d, ax=dx*p,ay=dy*p;
   // These candidate steps are mutually exclusive single reservations, not penetration-fix passes.
   const slide=u.stagger<.5?-1:1;
   const steps=[[ax,ay],[ax,0],[0,ay],[ax*.7-ay*.64*slide,ay*.7+ax*.64*slide],[ax*.7+ay*.64*slide,ay*.7-ax*.64*slide]];
   for(const [a,b] of steps){
    if(a*dx+b*dy<=0||Math.hypot(a,b)<.06)continue;
    const nx=xyClamp(u.x+a,18,(engine.width||2400)-18),ny=xyClamp(u.y+b,16,(engine.height||1400)-16);
    if(engine.traversable&&!engine.traversable(u.x,u.y,nx,ny,u.rx,u.ry))continue;
    if(grid.occupied(nx,ny,u))continue;
    mdx=nx-u.x;mdy=ny-u.y;u.x=nx;u.y=ny;moved=Math.hypot(mdx,mdy);grid.update(u);break;
   }
  }
  const enemy=grid.enemy(u);
  gap=enemy?Math.hypot(enemy.x-u.x,(enemy.y-u.y)*1.13):Infinity;
  u.nearEnemy=enemy?.id??-1;u.engaged=Boolean(enemy&&gap<=reach&&!withdrawing);
  if(f.ranged)u.weapon=!withdrawing&&gap<=(u.weapon==="dagger"?19:12)?"dagger":"bow";
  let next="idle";
  if(u.engaged){
   f.localEngaged++;u.dir=F.direction(enemy.x-u.x,enemy.y-u.y);
   next=(engine.time+u.phase)%1.21<.61?"attack":"defend";
  }else if(moved>.13){
   u.dir=F.direction(mdx,mdy);
   next=withdrawing?"retreat":order==="charge"&&u.cavalry&&moved/h>f.speed*.60?"charge":moved/h>f.speed*.96?"run":"march";
  }else{
   if(enemy&&gap<24)u.dir=F.direction(enemy.x-u.x,enemy.y-u.y);
   if(order==="hold"&&enemy&&gap<25)next="defend";
   if(f.ranged&&(f.volleyUntil||0)>engine.time&&((engine.time+u.phase)%1)<.75)next="attack";
  }
  if(!u.dying&&u.hitUntil>0){u.hitUntil-=h;next="hit";}
  state(u,next,h);
 }
}
host.BattleActor={update,Grid};if(typeof module!=="undefined"&&module.exports)module.exports=host.BattleActor;
})(globalThis);
