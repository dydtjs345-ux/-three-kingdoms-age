/* Render-only battle atmosphere. Events are world anchored and consume no game RNG.
   Fixed event capacity and visible sprite/particle caps prevent uncontrolled work. */
(function(host){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function hash(n){let a=Math.imul((n|0)+1,0x9e3779b1);a^=a>>>16;return(a>>>0)/4294967296;}
const DIR={e:[1,0],se:[.707,.707],s:[0,1],sw:[-.707,.707],w:[-1,0],nw:[-.707,-.707],n:[0,-1],ne:[.707,-.707]};
const LIMIT=224;
function record(sim,type,x,y,seed=0,dx=0,dy=0){
 if(!Number.isFinite(x)||!Number.isFinite(y))return;
 const q=sim.atmosphere||(sim.atmosphere=[]);
 const e={type,x,y,tick:sim.tick,seed,dx:dx||0,dy:dy||0};
 if(q.length<LIMIT)q.push(e);else{const i=(sim.atmosphereCursor||0)%LIMIT;q[i]=e;sim.atmosphereCursor=(i+1)%LIMIT;}
}
function movement(sim){
 // Stagger the work and preserve the true origin of each moving person's dust.
 if(sim.ended||sim.tick%6!==0)return;
 const us=sim.actors;
 for(let i=(sim.tick/6|0)%7;i<us.length;i+=7){
  const u=us[i];if(u.dead||u.dying)continue;
  const f=sim.formations[u.formation],speed=Math.hypot(u.moveVX||0,u.moveVY||0);
  if(speed<(f.cavalry?32:22)||!['march','run','charge','retreat'].includes(u.state))continue;
  const pace=f.cavalry||u.panic?.phase==='flee'||u.state==='charge';
  if(hash(u.id*17+sim.tick*31)>(pace?.54:.17))continue;
  const [dx,dy]=DIR[u.dir]||DIR.e;
  record(sim,pace?'run':'step',u.x-dx*3,u.y-dy*2,u.id*13+sim.tick,-dx,-dy);
 }
}
function cloudFrame(e,t,upper){
 const heavy=e.type==='charge',fight=e.type==='clash'||e.type==='block',run=e.type==='run';
 const life=heavy?4.7:fight?3.8:run?2.45:1.65;
 if(t<0||t>=life)return null;
 const p=t/life,r=hash(e.seed*13+7);
 const fade=Math.min(1,p*8)*Math.pow(1-p,.85);
 const size=(heavy?1.65:fight?1.10:run?.85:.58)*(.55+p*.83)*(.75+r*.4);
 // The ground dust has a short opposite-direction drift; the upper wisps move in the wind.
 const wind=upper?21:8;
 return {x:e.x+e.dx*(run?12:5)*p+wind*p,y:e.y+e.dy*5*p-(upper?12+17*p:3*p),
  size:size*(upper?1.33:1),alpha:fade*(upper?(heavy?.56:fight?.42:.26):(heavy?.94:fight?.78:.76)),frame:((e.seed>>>0)%4)+(upper?4:0)};
}
function haze(c,sim,atlas,bounds,level,zoom,upper){
 if(!level||zoom<.22||!atlas)return 0;
 const q=sim.atmosphere||[],limit=level===2?(upper?50:100):(upper?20:52);
 let n=0;const len=q.length,offset=sim.atmosphereCursor||0;
 for(let j=0;j<len&&n<limit;j++){
  const e=q[(offset+len-1-j+len)%len],t=(sim.tick-e.tick)/30;
  if(upper&&(e.type==='step'||e.type==='run'&&hash(e.seed)>.27))continue;
  if(level===1&&hash(e.seed*3)>.55)continue;
  const v=cloudFrame(e,t,upper);if(!v||!bounds(v.x,v.y,70))continue;
  const w=Math.round(64*v.size),h=Math.round(40*v.size);
  c.globalAlpha=v.alpha*(level===1?.59:1);
  c.drawImage(atlas,(v.frame%4)*64,(v.frame>>2)*40,64,40,Math.round(v.x-w/2),Math.round(v.y-h/2),w,h);n++;
 }
 c.globalAlpha=1;
 return n;
}
function trail(c,u,f,sim,level){
 // Only the active contact/recovery window of a real, uncancelled strike.
 const d=u.duel;if(!level||!d||d.cancelled||u.dead||u.dying||u.panic?.phase==='flee')return 0;
 const t=sim.time-d.impact;if(t<-.10||t>.18)return 0;
 const [dx,dy]=DIR[d.dir]||DIR.e,theta=Math.atan2(dy,dx);
 const horse=!!f.cavalry,h=horse?18:11;
 const y=u.y-h,x=u.x;let n=0;
 const fade=(1-clamp(Math.abs(t)/.19,0,1))*(level===2?.52:.25);
 const shaft=['spear','armored','cataphract','lightcav'].includes(f.role);
 const r=horse?22:shaft?17:13;
 if(['slash','chop','backhand','rise','diagonal','hook','overhead'].includes(d.motion)){
  const sign=dx>=0?1:-1;const rising=d.motion==='rise'||d.motion==='backhand';
  const a=rising?1.18:(['chop','overhead','diagonal'].includes(d.motion)?-1.42:-1.04);
  const span=rising?-2.1:2.18;
  for(let i=0;i<11;i++){
   const k=i/10,ang=theta+(a+k*span)*sign;
   const sx=x+Math.cos(ang)*r,sy=y+Math.sin(ang)*r*(['chop','rise','overhead','diagonal'].includes(d.motion)?.88:.55);
   c.globalAlpha=fade*(.35+.65*k);c.fillStyle=i>7?'#e4d8b8':'#aea99a';
   c.fillRect(Math.round(sx),Math.round(sy),i>7?2:1,i===10?2:1);n++;
  }
 }else{
  for(let i=0;i<4;i++){const a=.5+i*.20;c.globalAlpha=fade*(.3+i*.16);
   c.fillStyle=i===3?'#ece4ca':'#aaa99a';
   c.fillRect(Math.round(x+dx*r*a),Math.round(y+dy*r*a*.67),i===3?2:1,1);n++;
  }
 }
 c.globalAlpha=1;return n;
}
function sparks(c,sim,u,level){
 if(!level)return 0;
 const b=u.visualBlock,bump=u.bodyBump;
 const event=b&&(!bump||b.tick>=bump.tick)?b:bump?.hard?bump:null;
 if(!event)return 0;
 const t=(sim.tick-event.tick)/30;if(t<0||t>.30)return 0;
 const p=t/.30,source=sim.actors[event.source??event.other],dx=source?source.x-u.x:1,dy=source?source.y-u.y:0;
 const a=Math.atan2(dy,dx),h=sim.formations[u.formation]?.cavalry?18:11;
 const x=u.x+Math.cos(a)*4,y=u.y-h+Math.sin(a)*3;
 const n=level===2?7:3;
 for(let i=0;i<n;i++){
  const angle=a+(hash(u.id*59+event.tick+i*7)-.5)*2.5;
  const dist=(5+hash(i*41+u.id)*12)*p;
  c.globalAlpha=(1-p)*(.66+hash(i*14)*.3);
  c.fillStyle=i%3===0?'#ead5a0':'#bfa36b';
  c.fillRect(Math.round(x+Math.cos(angle)*dist),Math.round(y+Math.sin(angle)*dist*.65-5*Math.sin(Math.PI*p)),i===0?2:1,1);
 }
 c.globalAlpha=1;return n;
}
function gait(u,f,state){
 if(!['march','run','charge','retreat'].includes(state)||!Number.isFinite(u.gaitDistance))return null;
 const speed=Math.hypot(u.moveVX||0,u.moveVY||0),horse=!!f.cavalry;
 const length=horse?(state==='charge'?27:23):state==='run'?15:state==='retreat'?13:11;
 const p=((u.gaitDistance/length+(u.phase||0)*.13)%1+1)%1;
 const [dx,dy]=DIR[u.dir]||DIR.e;
 const lean=state==='charge'?1.5:state==='run'?1:0;
 return {state,progress:p,dx:dx*lean,dy:dy*lean*.4-(speed>4?Math.abs(Math.sin(p*Math.PI*2))*(horse?1.1:.6):0)};
}
const api={record,movement,haze,trail,sparks,gait,cloudFrame,LIMIT};
host.BattleAtmosphere=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
