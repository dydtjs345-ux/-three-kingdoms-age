/* Age of Dynasties: validate and route UI, AI and future general commands. */
(function(host){
'use strict';
const definitions=[
 ['advance','전진','advance','point'],['hold','정지','hold','none'],['defend','방어','hold','none'],
 ['assault','공격','attack','enemy'],['flank-left','좌측 우회','flank','enemy'],
 ['flank-right','우측 우회','flank','enemy'],['encircle','포위','flank','enemy'],
 ['charge','기병 돌격','charge','enemy'],['deploy-reserve','예비대 투입','advance','point'],
 ['withdraw','전술 후퇴','withdraw','point'],['regroup','재집결','rally','point'],
 ['pursuit','추격','attack','routedEnemy']
];
const aliases={attack:'assault',flank:'flank-left',leftFlank:'flank-left',rightFlank:'flank-right',
 'left-flank':'flank-left','right-flank':'flank-right','cavalry-charge':'charge','tactical-withdrawal':'withdraw',
 deploy:'deploy-reserve',rally:'regroup',pursue:'pursuit','formation-advance':'advance'};
const catalog=Object.freeze(definitions.map(([type,label,action,target])=>Object.freeze({type,label,action,target})));
const modes=new Map(catalog.map(x=>[x.type,x]));
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const active=f=>!!(f&&f.alive>0);
const reserves=f=>f.reserve===true||f.hold===true;
function get(engine,id){
 if(!engine||!Array.isArray(engine.formations)||!Number.isInteger(id))return null;
 const v=engine.formations[id];return v?.id===id?v:engine.formations.find(f=>f.id===id)||null;
}
function targetFor(engine,f,wantRouted,explicit=null){
 const valid=g=>active(g)&&g.side!==f.side&&(wantRouted?g.routed===true:g.routed!==true);
 if(explicit!==null){const g=get(engine,explicit);return valid(g)?g:null;}
 let winner=null, score=Infinity;
 for(const g of engine.formations){
  if(!valid(g))continue;
  const s=Math.hypot(g.x-f.x,(g.y-f.y)*1.12)+(reserves(g)?180:0);
  if(s<score||(s===score&&winner&&g.id<winner.id)){winner=g;score=s;}
 }
 return winner;
}
function enabled(engine,f,type){
 if(engine?.ended)return 'battle-ended';
 if(!active(f))return 'no-formation';
 if(!modes.has(type))return 'unknown-order';
 if(f.routed&&type!=='regroup'&&type!=='withdraw')return 'formation-routed';
 if(type==='charge'&&!(f.cavalry||['lightcav','armored','cataphract'].includes(f.role)))return 'cavalry-required';
 if(type==='deploy-reserve'&&!reserves(f))return 'reserve-required';
 if(reserves(f)&&!['hold','defend','deploy-reserve','regroup'].includes(type))return 'reserve-not-deployed';
 return null;
}
function issue(engine,id,raw){
 if(typeof raw==='string')raw={type:raw};
 raw=raw&&typeof raw==='object'?raw:{};
 const type=typeof raw.type==='string'?(Object.hasOwn(aliases,raw.type)?aliases[raw.type]:raw.type):'';
 const f=get(engine,id), error=enabled(engine,f,type);
 if(error)return {ok:false,reason:error};
 if((raw.x!=null&&!Number.isFinite(raw.x))||(raw.y!=null&&!Number.isFinite(raw.y)))return {ok:false,reason:'invalid-point'};
 if(raw.target!=null&&!Number.isInteger(raw.target))return {ok:false,reason:'invalid-target'};
 const m=modes.get(type), g=m.target==='enemy'||m.target==='routedEnemy'?targetFor(engine,f,m.target==='routedEnemy',raw.target??null):null;
 if(!g&&(m.target==='enemy'||m.target==='routedEnemy'))return {ok:false,reason:m.target==='enemy'?'no-enemy-target':'no-routed-target'};
 const face=f.side===0?1:-1, width=engine.width??2400,height=engine.height??1400;
 const west=Math.min(315,width*.18),east=Math.max(west+1,width-west),north=Math.min(365,height*.26),south=Math.max(north+1,height-north);
 let x=f.x,y=f.y;
 if(type==='advance'||type==='deploy-reserve')x=f.x+face*(type==='deploy-reserve'?340:220);
 if(type==='withdraw'||type==='regroup')x=f.side===0?west+52:east-52;
 if(g){x=g.x;y=g.y;}
 if(m.action==='flank'){
  let wing=type==='flank-left'?-face:face;
  if(type==='encircle')wing=(raw.wing===-1||raw.wing===1)?raw.wing:(f.y<g.y?-1:1);
  // Static gameplay waypoint; the motion engine then handles closing on the target.
  x=g.x+(type==='encircle'?92:-41)*face;
  y=g.y+wing*(type==='encircle'?140:156);
 }
 if(m.target==='point'||m.action==='flank'){
  x=raw.x??x;y=raw.y??y;
 }
 if((m.action!=='hold'&&m.target!=='enemy'&&m.target!=='routedEnemy')||m.action==='flank'){
  const flankMargin=Math.min(85,height*.11);
  x=clamp(x,west,east);y=m.action==='flank'?clamp(y,flankMargin,height-flankMargin):clamp(y,north,south);
 }
 const source=['auto','general'].includes(raw.source)?raw.source:'manual';
 const order={type:m.action,intent:type,x,y,target:g?.id??null,source,at:engine.time??0};
 f.order=order;
 if(source!=='auto')f.manualOrder=true;
 if(type==='deploy-reserve'){
  f.hold=false;f.reserve=false;
  if(engine.total)engine.total.reserveReleases=(engine.total.reserveReleases||0)+1;
  if(typeof engine.event==='function')engine.event('reserve',f);
 }
 if(typeof engine.event==='function'&&source!=='auto')engine.event('order',f,g);
 return {ok:true,formation:f.id,order};
}
const value={catalog,issue,get,enabled,targetFor};
host.BattleOrders=value;if(typeof module!=='undefined'&&module.exports)module.exports=value;
})(typeof globalThis==='undefined'?window:globalThis);
