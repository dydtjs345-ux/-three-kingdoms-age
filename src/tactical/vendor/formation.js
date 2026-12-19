(function(host){
"use strict";
const mounted=new Set(["lightcav","armored","cataphract","heavycav"]);
const roles={light:64,sword:56,spear:48,archer:52,heavy:39,lightcav:110,armored:94,cataphract:88,heavycav:90,elite:54};
const mix=i=>{let v=Math.imul(i+1,0x9e3779b1);v^=v>>>16;v=Math.imul(v,0x85ebca6b);return ((v^(v>>>13))>>>0)/4294967296};
const dirs=["e","se","s","sw","w","nw","n","ne"];
const direction=(dx,dy)=>dirs[(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8];
function create(engine,{side,faction,role,index,count,x,y,id}){
 const cavalry=mounted.has(role),face=side===0?1:-1,i=index??0;
 const columns=Math.max(1,Math.ceil(Math.sqrt(count*(cavalry?1.31:1.55)))), rows=Math.ceil(count/columns);
 const spacingX=cavalry?22:14, spacingY=cavalry?10.3:7.8;
 const cx=x??(side===0?470:1930)+(i%2?-face*150:face*106);
 const cy=y??285+i*119;
 const f={id:id??engine.formations.length,index:i,side,faction,role,x:cx,y:cy,
  initial:count,alive:count,state:"idle",dir:face===1?"e":"w",face,cols:columns,rows,
  spacingX,spacingY,cavalry,speed:roles[role]||48,
  ranged:role==="archer",ammo:Number.MAX_SAFE_INTEGER,
  front:(rows-1)*spacingX/2,morale:1,cohesion:1,stamina:1,units:[],
  vx:0,vy:0,order:{type:"hold",x:cx,y:cy},routed:false,hold:false,localEngaged:0,visualFront:(rows-1)*spacingX/2};
 for(let j=0;j<count;j++){
  const uid=engine.actors.length,r=Math.floor(j/columns),c=j%columns, width=Math.min(columns,count-r*columns);
  const a=mix(uid+(engine.seed||0)*13),b=mix(uid+31281);
  const offsetX=((rows-1)/2-r)*spacingX+(a-.5)*1.1;
  const offsetY=(c-(width-1)/2)*spacingY+(b-.5)*.8;
  const u={id:uid,formation:f.id,side,faction,role,rank:r,column:c,offsetX,offsetY,
   x:cx+offsetX*face,y:cy+offsetY,prevX:cx+offsetX*face,prevY:cy+offsetY,
   rx:cavalry?6.5:3.65,ry:cavalry?4.1:2.85,cavalry,stagger:a,phase:b*5,
   dir:f.dir,state:"idle",stateAge:0,age:0,dead:false,dying:false,engaged:false,nearEnemy:-1,
   weapon:role==="archer"?"bow":null};
  f.units.push(u);engine.actors.push(u);
 }
 return f;
}
host.BattleFormation={create,direction};if(typeof module!=="undefined"&&module.exports)module.exports=host.BattleFormation;
})(globalThis);
