(function(host){
"use strict";
const F=host.BattleFormation||(typeof require==="function"&&require("./formation.js"));
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const point=(x,y,type)=>({type,x,y});
function valid(f,g){return g&&g.side!==f.side&&g.alive>0;}
function targetFor(engine,f,o,seek){
 const v=o.target==null?null:engine.formations[o.target];
 if(valid(f,v))return v;
 if(!seek)return null;
 let best=null,dd=260*260;
 for(const g of engine.formations)if(valid(f,g)&&!g.routed){
  const ds=(g.x-f.x)**2+(g.y-f.y)**2;
  if(ds<dd){best=g;dd=ds;}
 }
 return best;
}
function bodyReach(f,v,dx,dy){
 return Math.max(14,((f.front||0)+(v.front||0))*(.49+.38*Math.abs(dx)/(Math.hypot(dx,dy)||1)));
}
function close(f,v,type){
 const dx=v.x-f.x,dy=v.y-f.y,d=Math.hypot(dx,dy);
 const reach=f.ranged&&f.ammo>0&&type!=="charge"?184:bodyReach(f,v,dx,dy);
 const stop=Math.max(0,d-reach);
 return point(f.x+dx/(d||1)*stop,f.y+dy/(d||1)*stop,type);
}
function available(engine,x,y){
 return { x:clamp(x,90,(engine.width||2400)-90), y:clamp(y,75,(engine.height||1400)-75) };
}
function resolve(engine, f){
 const o=f.order||{}, type=f.routed?"withdraw":o.type||"hold";
 const path=f._moveOrder===o ? f._movePath : (f._moveOrder=o,f._movePath={phase:null});
 if(type!=="charge"){f.chargePhase=null;f.mountedPhase=null;}
 if(type!=="flank")f.flankPhase=null;
 if(f.routed)return point(f.side===0?110:2290,f.y,type);
 if(type==="hold"||type==="rally")return point(o.x??f.x,o.y??f.y,type);
 const v=targetFor(engine,f,o,type==="flank"||type==="charge");
 if(type==="flank"){
  if(!v){f.flankPhase=null;return point(f.x,f.y,"hold");}
  if(!path.phase){path.phase="waypoint";path.waypoint=available(engine,o.x??v.x,o.y??v.y);}
  if(path.phase==="waypoint"&&Math.hypot(f.x-path.waypoint.x,f.y-path.waypoint.y)<14)path.phase="close";
  f.flankPhase=path.phase;
  return path.phase==="waypoint" ? {...path.waypoint,type} : close(f,v,"attack");
 }
 if(type==="charge"&&f.cavalry){
  if(!path.phase){path.phase="runup";path.started=engine.time||0;f.spentCharge=false;}
  if(path.phase==="runup"){
   if(!v){f.chargePhase=f.mountedPhase=null;return point(f.x,f.y,"hold");}
   const dx=v.x-f.x,dy=v.y-f.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
   if(d<=bodyReach(f,v,dx,dy)+16){
    const energy=clamp((f.stamina??1)*(1-(f.fatigue??0)*.62),.32,1);
    const speed=Math.hypot(f.vx,f.vy), build=clamp(speed/f.speed,.35,1);
    const side=f.y<=v.y?-1:1, carry=25+58*energy*build;
    path.phase="contact";path.until=(engine.time||0)+.72+.38*energy;
    path.contact=available(engine,f.x+ux*carry,f.y+uy*carry);
    path.exit=available(engine,path.contact.x-ux*48,path.contact.y-uy*48+side*(74+45*energy));
    // Reserve room laterally in screen space near the edge; never carry the group off-field.
    if(Math.hypot(path.exit.x-path.contact.x,path.exit.y-path.contact.y)<42){
     path.exit=available(engine,path.contact.x-ux*96,path.contact.y-uy*96);
    }
   }else{f.chargePhase="runup";f.mountedPhase="sweep";return point(v.x,v.y,type);}
  }
  if(path.phase==="contact"&&(!v||(engine.time||0)>path.until||Math.hypot(f.x-path.contact.x,f.y-path.contact.y)<9)){
   path.phase="disengage";f.spentCharge=true;
  }
  if(path.phase==="disengage"&&Math.hypot(f.x-path.exit.x,f.y-path.exit.y)<9)path.phase="rally";
  f.chargePhase=path.phase;
  f.mountedPhase={runup:"sweep",contact:"charge",disengage:"hook",rally:"reform"}[path.phase];
  if(path.phase==="contact")return {...path.contact,type};
  if(path.phase==="disengage")return {...path.exit,type:"withdraw"};
  return point(f.x,f.y,"rally");
 }
 if((type==="attack"||type==="charge")&&v)return close(f,v,type);
 if(type==="attack"||type==="charge")return point(f.x,f.y,"hold");
 return point(o.x??f.x,o.y??f.y,type);
}
function move(engine,h){
 for(const f of engine.formations){
  if(!f.alive)continue;
  const q=resolve(engine,f), deltaX=q.x-f.x,deltaY=q.y-f.y,l=Math.hypot(deltaX,deltaY);
  if(l<1){f.vx*=.8;f.vy*=.8;f.moving=false;f.moveIntent=q.type;continue;}
  const terrain=typeof engine.groundAt==="function"?engine.groundAt(f.x,f.y):typeof engine.terrainAt==="function"?engine.terrainAt(f.x,f.y):1;
  const ground=Number.isFinite(terrain)?clamp(terrain,0,1.1):1;
  const speed=f.speed*ground*(q.type==="charge"&&f.cavalry?1.28:q.type==="withdraw"?1.13:1);
  const desired=Math.min(speed,l/h);
  const mix=Math.min(1,h*(f.cavalry?4:6));
  f.vx+=(deltaX/l*desired-f.vx)*mix;f.vy+=(deltaY/l*desired-f.vy)*mix;
  let dx=f.vx*h,dy=f.vy*h;
  const d=Math.hypot(dx,dy);
  if(d>l){dx=deltaX;dy=deltaY}
  if(engine.traversable&&!engine.traversable(f.x,f.y,f.x+dx,f.y+dy)){f.vx=0;f.vy=0;f.moving=false;f.moveIntent=q.type;continue;}
  f.x=clamp(f.x+dx,75,(engine.width||2400)-75);f.y=clamp(f.y+dy,65,(engine.height||1400)-65);
  f.moving=d>.14;
  if(f.moving)f.dir=F.direction(dx,dy);
  f.moveIntent=q.type;
 }
}
host.BattlePosition={move,resolve};if(typeof module!=="undefined"&&module.exports)module.exports=host.BattlePosition;
})(globalThis);
