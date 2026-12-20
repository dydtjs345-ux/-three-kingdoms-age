import {concreteEncounter} from "./variants.mjs";
/** A dependency-free, JSON-serializable encounter prototype. No campaign writes. */
const clamp=(x,lo=-100,hi=100)=>Math.min(hi,Math.max(lo,x));
const key=(a,b)=>a+"|"+b;
const realmKey=(a,b)=>[a,b].sort().join("|");
const fields={
 actor:{gold:[0,1e9],prestige:[-100,1e6],legitimacy:[0,100],stress:[0,100]},
 other:{gold:[0,1e9],prestige:[-100,1e6],legitimacy:[0,100],stress:[0,100]},
 estate:{grain:[0,1e9],stability:[0,100],wealth:[0,100],population:[0,1e9]},
};
const list=x=>Array.isArray(x)?x:[x];
const copy=x=>JSON.parse(JSON.stringify(x));
export function rng(w){
 let t=w.events.seed|0;
 if (!t) t=0x6d2b79f5;
 t^=t<<13;t^=t>>>17;t^=t<<5;
 return (w.events.seed=t>>>0)/4294967296;
}
export function eventState(seed=400) {
 return {v:1,seed:seed>>>0,next:1,mix:0,inflight:{},history:{},cooldowns:{},queued:[],journal:[],stats:{history:0,fiction:0},monthStamp:null,flags:{}};
}
const parents=p=>p?.parents??[];
const spouses=p=>p?.spouses??[];
const shares=(a,b)=>a.some(x=>b.includes(x));
export function kinship(w,a,b){
 if(!a||!b||a.id===b.id)return "none";
 if(spouses(a).includes(b.id)||spouses(b).includes(a.id))return "spouse";
 if(parents(a).includes(b.id))return "parent";
 if(parents(b).includes(a.id))return "child";
 if(shares(parents(a),parents(b)))return "sibling";
 const ap=parents(a).map(i=>w.people[i]),bp=parents(b).map(i=>w.people[i]);
 if(ap.some(p=>parents(p).includes(b.id)))return "grandparent";
 if(bp.some(p=>parents(p).includes(a.id)))return "grandchild";
 if(ap.some(p=>shares(parents(p),parents(b))))return "aunt-uncle";
 if(bp.some(p=>shares(parents(p),parents(a))))return "niece-nephew";
 if(ap.some(p=>bp.some(q=>shares(parents(p),parents(q)))))return "cousin";
 if(spouses(a).some(i=>shares(parents(w.people[i]),parents(b)))||
    spouses(b).some(i=>shares(parents(w.people[i]),parents(a))))return "in-law";
 if((a.family??[]).includes(b.id)||(b.family??[]).includes(a.id))return "household";
 return "none";
}
export function householdView(w,id) {
 const a=w.people[id];
 return Object.values(w.people).filter(b=>b.id!==id).map(b=>({
  id:b.id,name:b.name,kin:kinship(w,a,b),alive:!!b.alive,guardian:b.guardian??null
 })).filter(x=>x.kin!=="none");
}
const findWard=(w,a)=>Object.values(w.people).filter(p=>p.alive&&parents(p).includes(a.id)&&Number.isFinite(p.age)&&p.age<16&&!p.guardian).sort((a,b)=>a.age-b.age||a.id.localeCompare(b.id))[0]??null;
export function bind(w,actorId,otherId,estateId,cachedWard) {
 const a=w.people[actorId],b=w.people[otherId],e=w.estates[estateId];
 if(!a?.alive||!b?.alive||a.id===b.id||!e) return null;
 const authority=b.liege===a.id?"vassal":a.liege===b.id?"liege":
    a.faction!==b.faction?"foreign":a.liege && b.liege===a.liege?"peer":"court";
 const foreign=b.faction!==a.faction?b.faction:(e.border&&e.border!==a.faction?e.border:null);
 const diplomacy=foreign?(w.diplomacy[realmKey(a.faction,foreign)]??{status:"unknown",score:0}):{status:"domestic",score:0};
 const pair=w.relationships[key(b.id,a.id)]??{opinion:null,loyalty:null,tie:"none"};
 const kin=kinship(w,a,b);
 const tie=kin==="spouse"?"spouse":kin!=="none"?"family":pair.tie??"none";
 const ward=cachedWard===undefined?findWard(w,a):cachedWard;
 return {a,b,e,authority,foreign,realmStatus:diplomacy.status,realmScore:diplomacy.score??0,
   opinion:pair.opinion,loyalty:pair.loyalty,tie,kin,ward,
   personal:tie==="none"?(pair.opinion==null?"unknown":pair.opinion>=55?"friend":pair.opinion<=-45?"rival":"neutral"):tie,
   owns:e.owner===a.id, year:w.year,season:["winter","spring","summer","autumn"][Math.floor((w.month%12)/3)]};
}
export function scope(w,c,id){return !!w.events.flags[key(c.a.id,c.b.id)+"|"+(id)]}
const predicates={
 authority:(c,v)=>list(v).includes(c.authority),
 diplomacy:(c,v)=>list(v).includes(c.realmStatus),
 personal:(c,v)=>list(v).includes(c.personal),
 kin:(c,v)=>list(v).includes(c.kin),
 hasWard:(c,v)=>!!c.ward===v,
 faction:(c,v)=>list(v).includes(c.a.faction),
 otherFaction:(c,v)=>list(v).includes(c.b.faction),
 otherHistorical:(c,v)=>list(v).includes(c.b.historicalId),
 actorHistorical:(c,v)=>list(v).includes(c.a.historicalId),
 rank:(c,v)=>list(v).includes(c.a.rank),
 otherRank:(c,v)=>list(v).includes(c.b.rank),
 season:(c,v)=>list(v).includes(c.season),
 terrain:(c,v)=>list(v).includes(c.e.terrain),
 owns:(c,v)=>c.owns===v,
 coast:(c,v)=>!!c.e.coast===v,
 border:(c,v)=>!!c.foreign===v,
 trait:(c,v)=>list(v).some(x=>(c.a.traits??[]).includes(x)),
 otherTrait:(c,v)=>list(v).some(x=>(c.b.traits??[]).includes(x)),
 minYear:(c,v)=>c.year>=v,maxYear:(c,v)=>c.year<=v,
 maxOpinion:(c,v)=>c.opinion!=null&&c.opinion<=v,minOpinion:(c,v)=>c.opinion!=null&&c.opinion>=v,
 minLoyalty:(c,v)=>c.loyalty!=null&&c.loyalty>=v,maxLoyalty:(c,v)=>c.loyalty!=null&&c.loyalty<=v,
 minRealmScore:(c,v)=>c.realmScore>=v,maxRealmScore:(c,v)=>c.realmScore<=v,
 maxGrain:(c,v)=>c.e.grain<=v,minGrain:(c,v)=>c.e.grain>=v,
 maxStability:(c,v)=>c.e.stability<=v,minStability:(c,v)=>c.e.stability>=v,
 minGold:(c,v)=>c.a.gold>=v,maxGold:(c,v)=>c.a.gold<=v,
 minOtherGold:(c,v)=>c.b.gold>=v,
 minInfluence:(c,v)=>(c.a.influence??0)>=v,minOtherInfluence:(c,v)=>(c.b.influence??0)>=v,
 maxStress:(c,v)=>c.a.stress<=v,minStress:(c,v)=>c.a.stress>=v,
 flag:(c,v,w)=>scope(w,c,v), noFlag:(c,v,w)=>!scope(w,c,v),
 worldFlag:(c,v,w)=>w.facts?.[v]===true,
 minAge:(c,v)=>c.a.age!=null&&c.a.age>=v,minOtherAge:(c,v)=>c.b.age!=null&&c.b.age>=v
};
export function matches(w,c,rule={}){
 return !!c && Object.entries(rule).every(([k,v])=>!!predicates[k]?.(c,v,w));
}
export function validate(catalog){
 const ids=new Set();
 for(const event of catalog){
  if(ids.has(event.id)||!["history","fiction"].includes(event.kind)) throw Error("Duplicate or invalid event: "+event.id);
  ids.add(event.id);
  if(!event.when||!event.title||!event.scene||!event.choices?.length||!(event.weight>0)) throw Error("Incomplete: "+event.id);
  if(event.kind==="history"&&(!/^https:\/\//.test(event.source?.url)||!event.source.fact||event.when.minYear==null||event.when.maxYear==null))throw Error("Historical event missing evidence/date: "+event.id);
  const known=o=>Object.keys(o??{}).every(k=>k in predicates);
  if(!known(event.when)||!(event.scenes??[]).every(x=>known(x.when)&&!!x.text)||!(event.bias??[]).every(x=>known(x.when)&&x.factor>0)||!event.choices.every(x=>known(x.when)))throw Error("Invalid predicate: "+event.id);
  if(new Set(event.choices.map(x=>x.id)).size!==event.choices.length) throw Error("Duplicate choice: "+event.id);
  if(!event.choices.some(x=>!Object.keys(x.when??{}).length&&(x.effects??[]).every(e=>!(e[0]==="add"&&e[3]<0&&["gold","grain"].includes(e[2])))))
    throw Error("An always-available non-payment fallback is required: "+event.id);
 }
 for(const event of catalog)for(const choice of event.choices){
  if(choice.then&&(!ids.has(choice.then.id)||choice.then.delay<1))throw Error("Invalid next event: "+event.id);
  for(const d of [choice,...(choice.risk?[choice.risk]:[])])for(const x of d.effects??[]){
   const [op,area,name,n]=x;
   if(op==="add"&&fields[area]?.[name]&&Number.isFinite(n))continue;
   if(["opinion","loyalty","diplomacy"].includes(op)&&Number.isFinite(area))continue;
   if(op==="flag"&&typeof area==="string")continue;
   if(op==="guardian"&&area==="other"&&event.when.hasWard===true)continue;
   throw Error("Invalid effect "+event.id+": "+JSON.stringify(x));
  }
 }
 return catalog;
}
const phase=w=>w.year*12+w.month;
const rootId=ev=>ev.rootId??ev.id;
const uniquely=(ev,c)=>ev.once==="world"?rootId(ev):ev.once==="actor"?key(rootId(ev),c.a.id):null;
const cooldownKey=(ev,c)=>key(rootId(ev),c.a.id);
const catalogCache=new WeakMap();
function indexCatalog(catalog){
 if(catalogCache.has(catalog))return catalogCache.get(catalog);
 const byId=new Map(catalog.map(x=>[x.id,x]));
 const roots=catalog.filter(x=>!x.rootId||!byId.has(x.rootId));
 const byAuthority={};
 for(const a of ["vassal","liege","peer","foreign","court"]){
   byAuthority[a]=roots.filter(e=>!e.follow&&(e.when.authority==null||list(e.when.authority).includes(a)));
 }
 const indexed={roots,byId,byAuthority};catalogCache.set(catalog,indexed);return indexed;
}
function historyGate(w,ev,c){
 const u=uniquely(ev,c);
 const reserved=u&&Object.values(w.events.inflight).some(z=>(z.rootId??z.eventId.split("~")[0])===rootId(ev)&&(ev.once==="world"||z.actor===c.a.id)&&w.people[z.actor]?.alive&&w.people[z.other]?.alive&&!!w.estates[z.estate]);
 return !reserved&&(!u||!w.events.history[u])&&(w.events.cooldowns[cooldownKey(ev,c)]??-1)<=phase(w);
}
const where=(w,c,s)=>(s??"").replace(/\{(host|visitor|place|realm|ward)\}/g,(_,p)=>({
 host:c.a.name,visitor:c.b.name,place:c.e.name,ward:c.ward?.name??"어린 가족",realm:w.factions[c.foreign]?.name??"이웃 세력"
}[p]));
function rowsFor(w,ev,c){
 return ev.choices.filter(x=>matches(w,c,x.when)&&canPay(c,[...(x.effects??[]),...(x.risk?.effects??[])])).map(x=>({
    id:x.id,label:where(w,c,x.label),hint:where(w,c,x.hint),effects:x.effects??[]
 }));
}
function candidates(w,actorId,catalog){
 const a=w.people[actorId]; if(!a?.alive)return [];
 const owned=Object.values(w.estates).filter(e=>e.owner===actorId||e.steward===actorId);
 const relevant=owned.length?owned:(w.estates[a.home]?[w.estates[a.home]]:[]);
 if(!relevant.length)return [];
 const cast=Object.values(w.people).filter(b=>b.alive&&b.id!==actorId&&(b.faction===a.faction||
    relevant.some(e=>e.border===b.faction)||kinship(w,a,b)!=="none"||
    !!w.diplomacy[realmKey(a.faction,b.faction)]));
 const bins=[], {byId,byAuthority}=indexCatalog(catalog),ward=findWard(w,a);
 const sorted=Object.fromEntries(Object.entries(byAuthority).map(([relation,rootList])=>[relation,rootList.filter(e=>
   (e.when.minYear==null||w.year>=e.when.minYear)&&(e.when.maxYear==null||w.year<=e.when.maxYear)&&
   (e.when.faction==null||list(e.when.faction).includes(a.faction))
 )]));
 for(const estate of relevant) for(const b of cast) {
   const c=bind(w,actorId,b.id,estate.id,ward);
   for(const root of sorted[c.authority]) if(matches(w,c,root.when)&&historyGate(w,root,c)){
     const e=concreteEncounter(w,c,root,byId);
     if(!rowsFor(w,e,c).length)continue;
     let weight=e.weight;
     for(const r of e.bias??[])if(matches(w,c,r.when))weight*=r.factor;
     bins.push({e,c,weight});
   }
 }
 // Variants share the same selection opportunity, cooldown and historical uniqueness.
 const multiplicity={};
 for(const x of bins){const id=rootId(x.e);multiplicity[id]=(multiplicity[id]??0)+1;}
 for(const x of bins)x.weight/=multiplicity[rootId(x.e)];
 return bins;
}
const picker=(w,bins)=>{
 if(!bins.length)return null;
 let r=rng(w)*bins.reduce((sum,x)=>sum+x.weight,0);
 for(const x of bins){r-=x.weight;if(r<0)return x}
 return bins.at(-1);
};
const explain=c=>({authority:c.authority,diplomacy:c.realmStatus,personal:c.personal,kin:c.kin,opinion:c.opinion,loyalty:c.loyalty});
function issue(w,{e,c},scheduled=false){
 const entry={id:"enc-"+w.events.next++,eventId:e.id,rootId:rootId(e),kind:e.kind,actor:c.a.id,other:c.b.id,estate:c.e.id,opened:phase(w),scheduled};
 w.events.inflight[c.a.id]=entry;
 return present(w,e,c,entry);
}
function present(w,e,c,entry){
 return {...copy(entry),title:where(w,c,e.title),scene:where(w,c,e.scenes?.find(x=>matches(w,c,x.when))?.text??e.scene)+(e.contextLine?" "+where(w,c,e.contextLine):""),basis:e.source??null,
   context:explain(c),route:e.variant??null,choices:rowsFor(w,e,c),place:c.e.name,visitor:c.b.name};
}
export function getPending(w,actorId,catalog){
 const z=w.events.inflight[actorId];if(!z)return null;
 const e=indexCatalog(catalog).byId.get(z.eventId),c=bind(w,actorId,z.other,z.estate);
 if(!e||!c||!matches(w,c,e.when))return null;
 return present(w,e,c,z);
}
/** Draw an event for one actor. Call at most on the intended monthly cadence. */
export function draw(w,actorId,catalog,{forceKind,allowRandom=true}={}){
 const pending=getPending(w,actorId,catalog);
 if(pending)return pending;
 delete w.events.inflight[actorId];
 for(const q of [...w.events.queued]){
  if(q.actor!==actorId||q.due>phase(w))continue;
  const ix=indexCatalog(catalog),root=ix.byId.get(q.eventId),c=bind(w,q.actor,q.other,q.estate);
  if(!root||!c||phase(w)>(q.expires??q.due)){
    w.events.queued.splice(w.events.queued.indexOf(q),1);continue;
  }
  const e=concreteEncounter(w,c,root,ix.byId);
  if(!matches(w,c,e.when)||!historyGate(w,e,c)||!rowsFor(w,e,c).length)continue;
  w.events.queued.splice(w.events.queued.indexOf(q),1);
  return issue(w,{e,c},true);
 }
 if(!allowRandom)return null;
 const pool=candidates(w,actorId,catalog);
 if(!pool.length)return null;
 const h=pool.filter(x=>x.e.kind==="history"),f=pool.filter(x=>x.e.kind==="fiction");
 if(forceKind && !["history","fiction"].includes(forceKind))throw Error("Invalid forced bucket");
 const want=forceKind??(w.events.mix===4?"history":"fiction");
 const matched=want==="history"?h:f;
 const found=picker(w,matched.length?matched:forceKind?[]:pool);
 if(!found)return null;
 if(!forceKind&&h.length&&f.length)w.events.mix=(w.events.mix+1)%5;
 return issue(w,found);
}
function changed(w,c,effects,applied){
 for(const [op,a,b,n] of effects??[]) {
  if(op==="add"){
   const target={actor:c.a,other:c.b,estate:c.e}[a];
   const range=fields[a]?.[b];if(!target||!range)throw Error("Bad field");
   const before=target[b]??0;
   target[b]=clamp(before+n,...range);
   applied.push({op,who:target.id,field:b,delta:target[b]-before});
  }else if(op==="diplomacy"&&c.foreign&&c.realmStatus!=="unknown"){
   const k=realmKey(c.a.faction,c.foreign),d=w.diplomacy[k]??={status:"neutral",score:0};
   const before=d.score??0;d.score=clamp(before+a);
   applied.push({op,who:k,field:"score",delta:d.score-before});
  }else if(op==="opinion"||op==="loyalty"){
   const k=key(c.b.id,c.a.id),r=w.relationships[k]??={opinion:0,loyalty:50,tie:"none"};
   if(op==="loyalty"&&c.authority!=="vassal")continue;
   const before=r[op];r[op]=clamp((before??(op==="loyalty"?50:0))+a,op==="loyalty"?0:-100,100);
   applied.push({op,who:k,field:op,delta:r[op]-(before??(op==="loyalty"?50:0))});
  }else if(op==="guardian"&&a==="other"&&c.ward){
   c.ward.guardian=c.b.id;applied.push({op,who:c.ward.id,field:"guardian",delta:1,guardian:c.b.id});
  }else if(op==="flag"){
   const k=key(c.a.id,c.b.id)+"|"+a;w.events.flags[k]=true;
   applied.push({op,who:k,field:"flag",delta:1});
  }
 }
}
function canPay(c,effects) {
 const totals={};
 for(const [op,a,b,n] of effects??[])if(op==="add"&&(b==="gold"||b==="grain"))totals[a+"|"+b]=(totals[a+"|"+b]??0)+Math.min(n,0);
 return Object.entries(totals).every(([k,n])=>{const [a,b]=k.split("|");return ({actor:c.a,other:c.b,estate:c.e}[a][b]??0)+n>=0});
}
export function resolve(w,id,actorId,choiceId,catalog){
 const z=w.events.inflight[actorId];
 if(!z||z.id!==id)return {ok:false,reason:"stale"};
 const e=indexCatalog(catalog).byId.get(z.eventId),c=bind(w,z.actor,z.other,z.estate);
 if(!e||!c||!matches(w,c,e.when)){delete w.events.inflight[actorId];return {ok:false,reason:"context"};}
 const ch=e.choices.find(x=>x.id===choiceId);
 if(!ch||!matches(w,c,ch.when)||!canPay(c,ch.effects)||!canPay(c,[...(ch.effects??[]),...(ch.risk?.effects??[])]))return {ok:false,reason:"choice"};
 // Resolution mutates only after all technical/resource checks have passed.
 const risk=ch.risk&&rng(w)<clamp(ch.risk.chance-(c.a.skills?.[ch.risk.skill]??0)*0.004+(c.opinion<0?.08:0),.08,.88);
 const applied=[];changed(w,c,ch.effects,applied);
 if(risk)changed(w,c,ch.risk.effects,applied);
 if(ch.then&&(!risk||!ch.then.onSuccess)){w.events.queued.push({actor:z.actor,other:z.other,estate:z.estate,eventId:ch.then.id,due:phase(w)+ch.then.delay,expires:phase(w)+ch.then.delay+(ch.then.grace??6)});}
 delete w.events.inflight[actorId];
 const u=uniquely(e,c);if(u)w.events.history[u]=true;
 w.events.cooldowns[cooldownKey(e,c)]=phase(w)+(e.cooldown??18);
 w.events.stats[e.kind]++;
 const result={ok:true,id,eventId:e.id,rootId:rootId(e),actorId,otherId:z.other,kind:e.kind,kin:c.kin,ward:c.ward?.id??null,title:where(w,c,e.title),choice:choiceId,
   text:where(w,c,risk?ch.risk.text:ch.result),risk:!!risk,applied,time:phase(w)};
 w.events.journal.push(result);if(w.events.journal.length>240)w.events.journal.shift();
 return copy(result);
}
export function autoChoice(w,entry,catalog){
 const e=indexCatalog(catalog).byId.get(entry.eventId),c=bind(w,entry.actor,entry.other,entry.estate);
 if(!c||!e)return null;
 const weights=(ch)=>{
   let s=ch.ai??0;
   for(const t of c.a.traits??[])s+=ch.aiTraits?.[t]??0;
   for(const [op,x,k,n] of ch.effects??[]){
    if(op==="add"&&x==="actor"&&k==="gold")s+=n/7;
    if(op==="opinion")s+=x*(c.personal==="friend"?.45:.11);
    if(op==="loyalty")s+=x*.22;
    if(op==="diplomacy"&&c.realmStatus!=="war")s+=x*.16;
   }
   return s;
 };
 return e.choices.filter(ch=>matches(w,c,ch.when)&&canPay(c,ch.effects)&&canPay(c,[...(ch.effects??[]),...(ch.risk?.effects??[])]))
     .sort((a,b)=>weights(b)-weights(a)||a.id.localeCompare(b.id))[0]?.id??null;
}
/** Execute one event pass per campaign month. AI resolution is bounded and deterministic. */
export function processMonth(w,playerId,catalog,{aiBudget=2,playerRandom=true}={}){
 if(w.events.monthStamp===phase(w))return {alreadyProcessed:true,player:getPending(w,playerId,catalog),ai:[]};
 w.events.monthStamp=phase(w);
 const player=draw(w,playerId,catalog,{allowRandom:playerRandom});
 const actors=Object.keys(w.people).filter(i=>i!==playerId&&w.people[i].alive&&(w.people[i].age??16)>=16).sort();
 const ai=[];if(actors.length){
    const shift=(w.events.aiCursor??Math.floor(rng(w)*actors.length))%actors.length;
    w.events.aiCursor=(shift+Math.min(aiBudget,actors.length))%actors.length;
    for(let i=0;i<Math.min(aiBudget,actors.length);i++){
      const id=actors[(i+shift)%actors.length],e=draw(w,id,catalog),choice=e&&autoChoice(w,e,catalog);
      if(choice)ai.push(resolve(w,e.id,id,choice,catalog));
    }
 }
 return {player,ai};
}
