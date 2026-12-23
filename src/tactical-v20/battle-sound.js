/* Small mobile Web Audio mixer. User gesture unlocks sound; game state is read-only. */
(function(host){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const priority={metal:1,shield:1.04,swing:.38,hit:.92,fall:.84,step:.22,hoof:.63,arrow:.66,bow:.60,arrowhit:.73,cry:.94,pain:.76,drum:.88};
const gains={metal:.61,shield:.64,swing:.25,hit:.56,fall:.65,step:.39,hoof:.64,arrow:.42,bow:.36,arrowhit:.45,cry:.50,pain:.33,drum:.6};
const cooldown={metal:.030,shield:.04,swing:.045,hit:.045,fall:.06,step:.10,hoof:.12,arrow:.09,bow:.09,arrowhit:.07,cry:.46,pain:.20,drum:.8};
function spatial(e,cam,w=900,h=550){
 const zoom=clamp(cam.zoom||1,.14,3.5);
 const dx=e.x-cam.x,dy=(e.y-cam.y)*1.12,radius=clamp(390/Math.sqrt(zoom),220,950),d=Math.hypot(dx,dy);
 const near=1/(1+(d/radius)**2);
 // At large zoom reduce distant/out-of-frame Foley but preserve the low ambient crowd bed.
 const edge=Math.max(Math.abs(dx)/(w/(2*zoom)+120),Math.abs(dy)/(h/(2*zoom)+100));
 const outside=edge>1?Math.max(.05,1/(edge*edge*edge)):1;
 const gain=near*outside*(zoom<.45?.55:zoom<.85?.77:1)*e.strength*(gains[e.type]||.4);
 return {gain,pan:clamp(dx/(Math.max(180,w/(2*zoom))),-.92,.92),cut:Math.round(600+7800*near*Math.min(1,zoom+.45)),score:gain*(priority[e.type]||.5)};
}
function pending(sim,after,cam,w,h){
 const res=[];
 for(const e of sim.soundEvents||[]){
  if(e.id<=after||sim.tick-e.tick>26)continue;
  const s=spatial(e,cam,w,h);
  if(s.gain>.019)res.push({e,s});
 }
 res.sort((a,b)=>b.s.score-a.s.score||b.e.id-a.e.id);
 return res;
}
function ambient(sim,cam){
 const zoom=clamp(cam.zoom||1,.14,3.5);let n=0,local=0,all=0;
 for(const f of sim.formations||[]){
  if(!f.alive)continue;
  all+=f.alive;const e=f.localEngaged||0;n+=e;
  const d=Math.hypot(f.x-cam.x,f.y-cam.y);local+=e/(1+d/450);
 }
 const activity=clamp((n*.65+local*.35)/Math.max(1,all*.22),0,1);
 return {wind:sim.phase==='ended'?.035:.09+(zoom<.45?.045:0),crowd:activity*(zoom<.55?.34:.24)};
}
class BattleSound{
 constructor(opts={}){
  this.ctx=null;this.buffer=null;this.meta=null;this.enabled=false;this.loading=false;this.error=null;
  this.volume=.68;this.master=null;this.compressor=null;this.voices=new Set();this.beds={};
  this.cursor=0;this.model=null;this.last={};this.maxVoices=24;this.played=0;this.skipped=0;
  this.activePaused=true;this.assetRoot=opts.assetRoot||'assets/';this.makeContext=opts.makeContext||(()=>{const C=host.AudioContext||host.webkitAudioContext;if(!C)throw Error('Web Audio 미지원');return new C();});
 }
 async enable(sim){
  if(this.enabled)return true;if(this.loading)return false;
  this.loading=true;this.error=null;
  try{
   if(!this.ctx){
    this.ctx=this.makeContext();
    this.master=this.ctx.createGain();this.master.gain.value=0;
    this.compressor=this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value=-16;this.compressor.knee.value=18;this.compressor.ratio.value=5;this.compressor.attack.value=.008;this.compressor.release.value=.15;
    this.master.connect(this.compressor);this.compressor.connect(this.ctx.destination);
   }
   // Critical: resume is invoked synchronously in the trusted button event, before awaits.
   const resume=this.ctx.resume();
   if(!this.buffer){
    const [meta,bytes]=await Promise.all([fetch(this.assetRoot+'battle-sound.json?v=20').then(r=>{if(!r.ok)throw Error('음향 목록 로딩 오류');return r.json()}),fetch(this.assetRoot+'battle-sound.mp3?v=20').then(r=>{if(!r.ok)throw Error('사운드 파일 로딩 오류');return r.arrayBuffer()})]);
    this.meta=meta.clips;this.buffer=await this.ctx.decodeAudioData(bytes);
   }
   await resume;if(this.ctx.state!=='running')throw Error('소리 재생 허용 필요');
   this.enabled=true;this.model=sim;this.cursor=sim?.soundSeq||0;this.activePaused=true;this.last={};
   return true;
  }catch(e){this.error=e.message||String(e);this.enabled=false;return false;}
  finally{this.loading=false;}
 }
 setVolume(value){this.volume=clamp(Number(value)||0,0,1);if(this.enabled&&!this.activePaused)this.master.gain.setTargetAtTime(this.volume,this.ctx.currentTime,.055);}
 stopVoices(){
  for(const node of [...this.voices]){try{node.stop();}catch{}}
  this.voices.clear();for(const b of Object.values(this.beds)){try{b.node.stop();}catch{}}
  this.beds={};
 }
 disable(){this.enabled=false;this.activePaused=true;if(this.master&&this.ctx)this.master.gain.setTargetAtTime(0,this.ctx.currentTime,.026);this.stopVoices();}
 makeBed(type){
  const clip=this.meta[type]?.[0];if(!clip)return;
  const node=this.ctx.createBufferSource(),g=this.ctx.createGain();
  node.buffer=this.buffer;node.loop=true;node.loopStart=clip.start;node.loopEnd=clip.start+clip.duration;
  g.gain.value=0;node.connect(g);g.connect(this.master);
  node.onended=()=>{try{node.disconnect();g.disconnect();}catch{}};
  node.start(this.ctx.currentTime,clip.start);this.beds[type]={node,g};
 }
 resumeBeds(){
  if(!this.beds.wind)this.makeBed('wind');if(!this.beds.crowd)this.makeBed('crowd');
 }
 play(e,s,rate){
  const clips=this.meta[e.type];if(!clips?.length||this.voices.size>=this.maxVoices){this.skipped++;return false;}
  const now=this.ctx.currentTime,last=this.last[e.type]??-100;
  const pace=rate>1?1.35:1;
  if(now-last<(cooldown[e.type]||.08)*pace){this.skipped++;return false;}
  this.last[e.type]=now;
  const clip=clips[(Math.abs(e.seed+e.id*13)%clips.length)];
  const src=this.ctx.createBufferSource(),filter=this.ctx.createBiquadFilter(),gain=this.ctx.createGain();
  src.buffer=this.buffer;src.playbackRate.value=clamp(Math.pow(rate||1,.18),.76,1.3)*(.92+((e.seed>>>0)%15)/100);
  filter.type='lowpass';filter.frequency.value=s.cut;filter.Q.value=.4;
  gain.gain.value=clamp(s.gain,0,.9);
  src.connect(filter);filter.connect(gain);let pan;
  if(typeof this.ctx.createStereoPanner==='function'){pan=this.ctx.createStereoPanner();pan.pan.value=s.pan;gain.connect(pan);pan.connect(this.master);}
  else gain.connect(this.master);
  this.voices.add(src);src.onended=()=>{this.voices.delete(src);try{src.disconnect();filter.disconnect();gain.disconnect();pan?.disconnect();}catch{}};
  try{src.start(now,clip.start,clip.duration);this.played++;return true;}
  catch{this.voices.delete(src);this.skipped++;return false;}
 }
 update(sim,cam,rate,paused,width,height,hidden=false){
  if(!sim||!this.enabled||!this.ctx||!this.buffer)return;
  if(sim!==this.model){this.stopVoices();this.model=sim;this.cursor=sim.soundSeq||0;this.last={};this.activePaused=true;}
  const latest=sim.soundSeq||0;
  if(paused||hidden||this.ctx.state!=='running'||sim.turns?.waiting){
   this.cursor=latest;
   if(!this.activePaused){this.activePaused=true;this.master.gain.setTargetAtTime(0,this.ctx.currentTime,.027);this.stopVoices();}
   return;
  }
  if(this.activePaused){this.activePaused=false;this.master.gain.setTargetAtTime(this.volume,this.ctx.currentTime,.06);this.cursor=latest;this.resumeBeds();return;}
  const bed=ambient(sim,cam);
  for(const [type,b] of Object.entries(this.beds))b.g.gain.setTargetAtTime(bed[type],this.ctx.currentTime,.32);
  if(latest<=this.cursor)return;
  const rows=pending(sim,this.cursor,cam,width,height);this.cursor=latest;
  const cap=rate>=2?6:9;let n=0;
  for(const {e,s} of rows){if(n>=cap||this.voices.size>=this.maxVoices)break;if(this.play(e,s,rate))n++;}
 }
 status(){return {enabled:this.enabled,loading:this.loading,error:this.error,state:this.ctx?.state||'off',played:this.played,voices:this.voices.size,skipped:this.skipped,volume:this.volume};}
}
const api={BattleSound,spatial,pending,ambient};host.BattleSound=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
