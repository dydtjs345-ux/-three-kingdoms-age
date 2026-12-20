import {baseCatalog as v3Roots,catalog as v3Cards} from "./legacy/catalog.mjs";
import {matches as v3Matches} from "./legacy/engine.mjs";
import {familyEvents} from "./content-family.mjs";
import {realmEvents} from "./content-realm.mjs";
import {courtEvents} from "./content-court.mjs";
import {historicalEvents} from "./content-history.mjs";
import {systemStories} from "./story-core.mjs";
import {historyWaveA} from "./content-wave2-history-a.mjs";
import {historyWaveB} from "./content-wave2-history-b.mjs";
import {historyWaveC} from "./content-wave2-history-c.mjs";
import {historyWaveD} from "./content-wave2-history-d.mjs";
import {familyWave} from "./content-wave2-family.mjs";
import {realmWave} from "./content-wave2-realm.mjs";
import {courtWave} from "./content-wave2-court.mjs";
import {realmExtra} from "./content-wave2-realm-extra.mjs";
import {courtExtra} from "./content-wave2-court-extra.mjs";
import {alpha1Locked} from "./alpha1-locked.mjs";
import {alpha2Locked} from "./alpha2-locked.mjs";
import {historyWave3A} from "./content-wave3-history-a.mjs";
import {historyWave3B} from "./content-wave3-history-b.mjs";
import {historyWave3C} from "./content-wave3-history-c.mjs";
import {familyWave3} from "./content-wave3-family.mjs";
import {courtWave3} from "./content-wave3-court.mjs";
import {realmWave3} from "./content-wave3-realm.mjs";
import {alpha3Locked} from "./alpha3-locked.mjs";
import {courtWave4} from "./content-wave4-court.mjs";
import {kinWave4} from "./content-wave4-kin.mjs";
import {economyWave4} from "./content-wave4-economy.mjs";
import {frontierWave4} from "./content-wave4-frontier.mjs";
import {northWave4} from "./content-wave4-history-north.mjs";
import {southWave4} from "./content-wave4-history-south.mjs";
import {selectWave4} from "./wave4-selection.mjs";
import {createSociety,cyclePeople,randomV4} from "./world-v4.mjs";
import {scoreV4Choice,scheduleSociety,selectV4Partner,selectV4Anchors} from "./society-ai.mjs";
import {chronicle,relation,relationType,kinOf,realmKey,dispatchV4,commandTypes} from "./commands.mjs";
export {createSociety,dispatchV4};
const a1=new Set(alpha1Locked),a2=new Set(alpha2Locked);
const historyNew=[...historicalEvents,...historyWaveA,...historyWaveB,...historyWaveC,...historyWaveD,...historyWave3A,...historyWave3B,...historyWave3C];
const wave3Draft=new Set(["w3f-tutor-leaves-students","w3f-guardian-at-harvest","w3f-only-one-gift-notice"]);
const wave3Fiction=[...familyWave3,...courtWave3,...realmWave3].filter(e=>!wave3Draft.has(e.id));
const packages=[wave3Fiction,systemStories,familyEvents,realmEvents,courtEvents,familyWave,realmWave,courtWave,realmExtra,courtExtra];
const fictionAll=[...packages.flat(),...familyWave3.filter(e=>wave3Draft.has(e.id))];
const targetMoreFiction=(v3Roots.filter(e=>e.kind==="history").length+historyNew.length)*4-v3Roots.filter(e=>e.kind==="fiction").length;
const byFiction=new Map(fictionAll.map(x=>[x.id,x]));
const selected=new Map();
const addLinked=e=>{
 if(!e||selected.has(e.id))return;
 selected.set(e.id,e);
 for(const ch of e.choices){if(ch.next)addLinked(byFiction.get(ch.next));}
};
for(const id of alpha2Locked)if(byFiction.has(id))addLinked(byFiction.get(id));
for(const e of wave3Fiction)addLinked(e);
const followDraft=new Set(fictionAll.flatMap(e=>e.choices.map(ch=>ch.next).filter(Boolean)));
const grouped=packages.map(pack=>pack.filter(e=>!selected.has(e.id)&&!followDraft.has(e.id)));
while(grouped.some(x=>x.length)&&selected.size<targetMoreFiction){
 for(const g of grouped){
  if(selected.size>=targetMoreFiction)break;
  const e=g.shift();if(!e)continue;
  const delta=new Map();
  function look(z){
    if(!z||selected.has(z.id)||delta.has(z.id))return;
    delta.set(z.id,z);for(const ch of z.choices)if(ch.next)look(byFiction.get(ch.next));
  }
  look(e);if(selected.size+delta.size<=targetMoreFiction)addLinked(e);
 }
}
const activeFiction=[...selected.values()];
const legacyBacklog=fictionAll.filter(e=>!selected.has(e.id));
const asRoot=(e,kind)=>({...e,kind,wave:a1.has(e.id)?1:a2.has(e.id)?2:3});
const alpha3Catalog=[
 ...v3Roots.map(e=>({...e,theme:e.kind==="history"?"history":"legacy",roles:["any"],legacy:true,wave:1})),
 ...historyNew.map(e=>({...asRoot(e,"history"),once:"world"})),
 ...activeFiction.map(e=>asRoot(e,"fiction")),
];
const wave4=selectWave4(alpha3Catalog,[northWave4,southWave4],[kinWave4,courtWave4,economyWave4,frontierWave4]);
export const catalogV4=[...alpha3Catalog,...wave4.history.map(e=>({...e,kind:"history",wave:4,once:"world"})),...wave4.fiction.map(e=>({...e,kind:"fiction",wave:4}))];
export const backlog=[...legacyBacklog,...wave4.staged];
export const contentStats={total:catalogV4.length,history:catalogV4.filter(e=>e.kind==="history").length,
 fiction:catalogV4.filter(e=>e.kind==="fiction").length,newOriginals:catalogV4.length-v3Roots.length,
 alpha2Added:catalogV4.filter(e=>e.wave===2).length,alpha3Added:catalogV4.filter(e=>e.wave===3).length,alpha4Added:catalogV4.filter(e=>e.wave===4).length,v3Variants:v3Cards.length,staged:backlog.length};
const db=new Map(catalogV4.map(e=>[e.id,e]));
const follow=new Set(catalogV4.flatMap(e=>e.choices.map(ch=>ch.next??ch.then?.id).filter(Boolean)));
const rolesKnown=["spouse","vassal","kin","peer","foreign","liege","any","court"];
const byRole=Object.fromEntries(rolesKnown.map(r=>[r,catalogV4.filter(e=>!e.system&&!e.follow&&!follow.has(e.id)&&e.roles.includes(r))]));
const poolIndex=new Map();
function contextualPool(c){
 const k=[c.year,c.a.faction,c.role,c.kin!=="none",c.court].join("|");
 if(poolIndex.has(k))return poolIndex.get(k);
 const bank=[...new Set([...byRole.any,...(byRole[c.role]??[]),...(c.kin!=="none"?byRole.kin:[]),...(c.court?byRole.court:[])])].filter(e=>{
   const dates=e.legacy?e.when:e.requires;
   const lo=dates?.minYear??dates?.yearMin,hi=dates?.maxYear??dates?.yearMax;
   return (lo==null||lo<=c.year)&&(hi==null||hi>=c.year)&&(dates?.faction==null||listed(dates.faction,c.a.faction));
 });
 if(poolIndex.size>=512)poolIndex.clear();
 poolIndex.set(k,bank);return bank;
}
const commandOverride={
  "realm-empty-stool":{type:"appointOffice",office:"grain-clerk"},
  "realm-stool-witnesses":{type:"appointOffice",office:"archive-custodian"},
  "realm-shore-shelters":{type:"authorizeShelter"},
  "court-field":{type:"transferEstate",returnOnly:true}
};
export function buildEncounterCommand(s,e,c,ch,extra={}){
 let type=ch.command,fields={};
 if(type==="localRuling")fields={ruling:ch.ruling,choiceId:ch.id};
 if(type==="grantTitle"&&commandOverride[e.id]){
   const o=commandOverride[e.id];type=o.type;
   if(o.office)fields.office=o.office;
   if(o.returnOnly){
     // A restitution must identify a parcel; never fall back to the ruler's primary title.
     const t=Object.values(s.titles).find(x=>x.holder===c.a.id&&x.previousHolder===c.b.id&&x.id!==c.a.title);
     if(!t)return null;
     fields.titleId=t.id;
   }
 }
 return {id:"intent-"+s.next++,type,actorId:c.a.id,otherId:c.b.id,month:s.month,rootId:e.id,...extra,...fields};
}
const roll=s=>()=>randomV4(s);
const age=(s,p)=>Math.floor((s.month-p.born)/12);
const year=s=>s.startYear+Math.floor(s.month/12);
const clamp=(x,lo=0,hi=100)=>Math.min(hi,Math.max(lo,x));
function knowledge(s,viewerId,row){return row.scope==="public"||row.knownBy.includes(viewerId);}
function scopeOf(e){return e.secret||e.theme==="affair"||e.theme==="intrigue"?"secret":e.kind==="history"?"public":"known"}
function makeCtx(s,a,b){
 if(!a?.alive||!b?.alive||a.id===b.id)return null;
 const e=s.estates[a.home];if(!e)return null;
 const role=relationType(s,a,b), kin=kinOf(s,a,b);
 const court=a.faction===b.faction&&(a.home===b.home||a.liege===b.id||b.liege===a.id||a.liege!=null&&a.liege===b.liege);
 const r=relation(s,b.id,a.id),fore=b.faction!==a.faction?b.faction:e.border;
 const d=fore?(s.diplomacy[realmKey(a.faction,fore)]??{status:"unknown",score:0}):{status:"domestic",score:0};
 const personal=kin==="spouse"?"spouse":kin!=="none"?"family":r.rival||r.opinion<=-45?"rival":r.friend||r.opinion>=55?"friend":"neutral";
 return {a,b,e,actor:a,other:b,kin,role,court,personal,opinion:r.opinion??0,loyalty:r.loyalty??50,grudge:r.grudge??0,status:d.status,realmScore:d.score,fore,
  year:year(s),ward:null};
}
function listed(v,x){return Array.isArray(v)?v.includes(x):x===v}
function legacyCtx(s,c,e){
 const adapt=p=>({...p,age:age(s,p),family:[]});
 const a=adapt(c.a), b=adapt(c.b);
 const authority=c.a.faction!==c.b.faction?"foreign":c.b.liege===a.id?"vassal":a.liege===b.id?"liege":
    a.liege&&a.liege===b.liege?"peer":"court";
 const hasWard=e.when?.hasWard||e.choices.some(ch=>ch.when?.hasWard||ch.effects?.some(v=>v[0]==="guardian"));
 const ward=hasWard?Object.values(s.people).find(x=>x.alive&&x.parents.includes(a.id)&&age(s,x)<16&&!x.guardian):null;
 return {...c,a,b,authority,foreign:c.fore,realmStatus:c.status,tie:c.personal,ward,owns:c.e.owner===a.id,
  season:["winter","spring","summer","autumn"][Math.floor((s.month%12)/3)]};
}
function reqOk(s,c,req={}){
 for(const [k,v] of Object.entries(req)){
  let ok;
  switch(k){
   case "minOpinion":ok=c.opinion>=v;break;case "maxOpinion":ok=c.opinion<=v;break;
   case "minInfluence":ok=c.a.influence>=v;break;case "minOtherInfluence":ok=c.b.influence>=v;break;
   case "minAge":ok=age(s,c.a)>=v;break;case "otherMinAge":ok=age(s,c.b)>=v;break;
   case "maxGold":ok=c.a.gold<=v;break;case "minGold":ok=c.a.gold>=v;break;case "minStress":ok=c.a.stress>=v;break;
   case "relation":ok=[c.kin,c.personal,c.role,c.court?"court":null].includes(v);break;
   case "statuses":ok=listed(v,c.status);break;
   case "fact":ok=s.facts[v]===true;break;
   case "token":ok=!!s.tokens[c.a.id+"|"+c.b.id+"|"+v];break;
   case "yearMin":ok=c.year>=v;break;case "yearMax":ok=c.year<=v;break;
   case "actorHistorical":ok=listed(v,c.a.historicalId);break;case "otherHistorical":ok=listed(v,c.b.historicalId);break;
   case "faction":ok=listed(v,c.a.faction);break;case "otherFaction":ok=listed(v,c.b.faction);break;
   case "bothSingle":ok=!c.a.spouse&&!c.b.spouse&&c.kin==="none";break;
   case "needsMarriage":ok=(c.a.spouse||c.b.spouse)&&c.kin==="none";break;
   default:ok=false;
  }
  if(!ok)return false;
 }
 return true;
}
const oldWorld=s=>({facts:s.facts,events:{flags:s.tokens}});
function eventOk(s,c,e,scheduled=false){
 if(!c||!e)return false;
 if(e.kind==="history"&&(s.seen[e.id]||s.pending?.root===e.id&&s.pending.actorId!==c.a.id))return false;
 if(!scheduled&&(s.cooldowns[c.a.id+"|"+e.id]??0)>s.month)return false;
 if(e.legacy)return v3Matches(oldWorld(s),legacyCtx(s,c,e),e.when);
 return (e.roles.includes("any")||e.roles.includes(c.role)||e.roles.includes(c.kin!=="none"?"kin":"none")||c.court&&e.roles.includes("court"))&&reqOk(s,c,e.requires);
}
const isSecretType=t=>["plot","beginAffair","endAffair"].includes(t);
const contextual=(s,c,text,opt={})=>(text??"").replace(/\{(host|visitor|place|realm|ward)\}/g,(_,k)=>({
  host:c.a.name,visitor:opt.secretSubject?"상대":c.b.name,place:c.e.name,realm:s.factions[c.fore]??"이웃 나라",
  ward:c.ward?.name??"어린 가족"
}[k]));
function allowed(s,c,e){
 const old=e.legacy?legacyCtx(s,c,e):null;
 return e.choices.filter(ch=>{
  if(old&&!v3Matches(oldWorld(s),old,ch.when))return false;
  const cp=ch.command;
  if(cp==="offerMarriage"&&(c.a.spouse||c.b.spouse||c.kin!=="none"||age(s,c.a)<18||age(s,c.b)<18))return false;
  if(cp==="beginAffair"&&((!c.a.spouse&&!c.b.spouse)||c.kin!=="none"||age(s,c.a)<18||age(s,c.b)<18))return false;
  if(cp==="appointGuardian"&&!Object.values(s.people).some(x=>x.alive&&x.parents.includes(c.a.id)&&age(s,x)<16&&!x.guardian))return false;
  if(cp==="pay"&&c.a.gold<8)return false;
  if(cp==="relief"&&(c.a.gold<9||c.e.owner!==c.a.id))return false;
  if(cp==="tax"&&(c.e.owner!==c.a.id||c.e.grain<8))return false;
  if(cp==="openRebellion"&&(c.a.liege!==c.b.id||c.a.influence<38||s.rebellions.some(z=>z.active&&z.actor===c.a.id)))return false;
  if(cp==="punish"&&c.a.id!==c.b.liege&&!c.a.title)return false;
  if(cp==="breakMarriage"&&(c.a.spouse!==c.b.id||c.b.spouse!==c.a.id))return false;
  if(cp==="endAffair"&&!Object.values(s.secrets).some(z=>z.kind==="affair"&&z.active&&[c.a.id,c.b.id].every(x=>x===z.actor||x===z.other)))return false;
  if(cp==="grantTitle"){
    const o=commandOverride[e.id];
    if(o?.returnOnly&&!Object.values(s.titles).some(t=>t.holder===c.a.id&&t.previousHolder===c.b.id&&t.id!==c.a.title))return false;
    if(o?.office&&(c.e.owner!==c.a.id||c.a.faction!==c.b.faction||age(s,c.b)<18||c.e.offices?.[o.office]?.holder===c.b.id))return false;
    if(o?.type==="authorizeShelter"&&(c.e.owner!==c.a.id||c.a.gold<7))return false;
    if(!o)return false;
  }

  return true;
 });
}
function applyOld(s,c,e,effects,rng){
 const effort=[];
 for(const [act,a,b,num] of effects??[]){
  if(act==="add"){
   const p={actor:c.a,other:c.b,estate:c.e}[a];if(!p)continue;
   p[b]=clamp((p[b]??0)+num,b==="prestige"?-100:0,["gold","population","prestige","grain"].includes(b)?1000000:100);
  }else if(act==="opinion"||act==="loyalty"){
   if(act==="loyalty"&&c.b.liege!==c.a.id)continue;
   const k=c.b.id+"|"+c.a.id,r=s.relations[k]??={...relation(s,c.b.id,c.a.id)};
   r[act]=clamp((r[act]??0)+a,act==="opinion"?-100:0,100);
  }else if(act==="diplomacy"&&c.fore&&c.status!=="unknown"){
   const d=s.diplomacy[realmKey(c.a.faction,c.fore)];if(d)d.score=clamp(d.score+a,-100,100);
  }else if(act==="flag")s.tokens[c.a.id+"|"+c.b.id+"|"+a]=true;
  else if(act==="guardian")effort.push(dispatchV4(s,{type:"appointGuardian",actorId:c.a.id,otherId:c.b.id},rng));
 }
 return effort.every(x=>x.ok);
}
function resolveRoot(s,e,c,ch,followup){
 const rng=roll(s);
 const extra={secretId:followup?.secretId??null};
 const risk=typeof ch.risk==="number"?clamp(ch.risk+(c.b.skills.intrigue-c.a.skills.intrigue)/190+c.a.stress/500,.02,.9):null;
 let report={ok:true};
 const failed=risk!=null&&rng()<risk;
 if(failed)report={ok:false,reason:"risk"};
 else if(e.legacy){const r=ch.risk&&rng()<clamp(ch.risk.chance-(c.a.skills?.[ch.risk.skill]??0)*.004+(c.opinion<0?.08:0),.08,.88);
  report={ok:applyOld(s,c,e,ch.effects,rng),legacyRisk:r};if(r)applyOld(s,c,e,ch.risk.effects,rng);}
 else if(ch.command){
   const cmd=buildEncounterCommand(s,e,c,ch,extra);
   report=cmd?dispatchV4(s,cmd,rng):{ok:false,reason:"no-verified-property"};
   if(cmd)s.commands.push({...cmd,ok:report.ok,reason:report.reason??null});
   if(s.commands.length>512)s.commands.shift();
 }
 const chain=ch.next??ch.then?.id;
 if(chain&&report.ok&&(!report.legacyRisk||!ch.then?.onSuccess))
  s.queue.push({month:s.month+Math.max(1,ch.delay??ch.then?.delay??1),type:"encounter",eventId:chain,actorId:c.a.id,otherId:c.b.id,secretId:report.secretId??extra.secretId,
     secretSubject:!!followup?.secretSubject,carry:ch.delay>=100});
 const scope=report.ok&&ch.command==="localRuling"&&ch.ruling==="publish"&&!followup?.secretId&&!e.secret&&e.theme!=="intrigue"&&e.theme!=="affair"?"public":isSecretType(ch.command)||report.secretId&&ch.command!=="reveal"||followup?.secretId&&ch.command==="reveal"&&!report.ok?"secret":scopeOf(e);
 const secret=s.secrets[report.secretId??extra.secretId];
 const culpritHidden=!!followup?.secretSubject&&secret&&!secret.revealed;
 const knownBy=scope==="secret"?(secret?.knownBy??(ch.command==="plot"?[c.a.id]:[c.a.id,c.b.id])):undefined;
 const prose=report.ok?contextual(s,c,report.legacyRisk?ch.risk.text:ch.result, {secretSubject:culpritHidden}):"결정은 시도됐지만 성사되지 않았습니다. 관계와 조건에 따라 다음 기회가 달라집니다.";
 const logId=chronicle(s,{type:e.kind==="history"?"history":e.theme,actor:c.a.id,other:culpritHidden?null:c.b.id,title:e.title,text:prose,scope,knownBy,rootId:e.id,success:report.ok});
 s.cooldowns[c.a.id+"|"+e.id]=s.month+(e.cooldown??18);
 if(e.kind==="history")s.seen[e.id]=true;
 s.counters.decisions++;s.counters[e.legacy?"v3":"v4"]++;
 return {...report,logId};
}
function chooseEvent(s,c,e,q=null){
 const options=allowed(s,c,e);
 if(!options.length)return false;
 if(c.a.id===s.playerId){
   if(s.pending)return false;
   s.pending={root:e.id,actorId:c.a.id,otherId:c.b.id,opened:s.month,followup:q};return true;
 }
 const rng=roll(s);
 const ranks=options.map(ch=>[ch,scoreV4Choice(s,c,e,ch)+rng()*2.2]).sort((a,b)=>b[1]-a[1]);
 resolveRoot(s,e,c,ranks[0][0],q);return true;
}
function kindWant(s){return (s.mix??0)===4?"history":"fiction"}
function advanceMix(s){s.mix=((s.mix??0)+1)%5}
function consider(s,id,{historyOnly=false,rootId=null}={}){
 const a=s.people[id];if(!a?.alive||age(s,a)<16)return false;
 const rng=roll(s);
 const focus=selectV4Partner(s,id,rng),choices=[];
 const scriptedPartner=rootId&&db.get(rootId)?.requires?.otherHistorical;
 const exactActor=scriptedPartner?Object.values(s.people).find(p=>p.alive&&listed(scriptedPartner,p.historicalId))?.id:null;
 const anchors=selectV4Anchors(s,{historyOnly});
 for(const bId of new Set([exactActor,focus,...(a.spouse?[a.spouse]:[]),...(a.liege?[a.liege]:[]),...anchors])){
  const c=makeCtx(s,a,s.people[bId]);if(!c)continue;
  const bank=contextualPool(c);
  for(const e of bank){
   if((rootId&&e.id!==rootId)||(historyOnly&&e.kind!=="history")||!eventOk(s,c,e)||!allowed(s,c,e).length)continue;
   choices.push({e,c,weight:(e.kind==="history"?2.4:1)*(e.weight??1)});
  }
 }
 if(!choices.length)return false;
 const h=choices.filter(x=>x.e.kind==="history"),f=choices.filter(x=>x.e.kind==="fiction");
 const wanted=kindWant(s)==="history"?h:f;
 const pool=wanted.length?wanted:choices;
 if(h.length&&f.length)advanceMix(s);
 let q=rng()*pool.reduce((a,x)=>a+x.weight,0),selected=pool.at(-1);
 for(const x of pool){q-=x.weight;if(q<0){selected=x;break}}
 return chooseEvent(s,selected.c,selected.e);
}
function handleQueue(s){
 const due=[],later=[];
 for(const q of s.queue)(q.month<=s.month?due:later).push(q);
 s.queue=later;
 for(const q of due){
  const a=s.people[q.actorId];
  if(!a?.alive&&q.carry){
    const old=s.people[q.actorId],child=old&&Object.values(s.people).filter(x=>x.alive&&x.house===old.house&&age(s,x)>=16)
        .sort((a,b)=>b.influence-a.influence)[0];
    if(child){q.actorId=child.id;const z=s.secrets[q.secretId];if(z?.proof&&!z.knownBy.includes(child.id))z.knownBy.push(child.id);}
  }
  let b=s.people[q.otherId];
  if(q.carry&&b&&!b.alive){
   const replacement=Object.values(s.people).filter(x=>x.alive&&x.house===b.house&&x.id!==q.actorId&&age(s,x)>=16)
       .sort((a,b)=>b.influence-a.influence)[0];
   if(replacement){q.otherId=replacement.id;b=replacement;}
  }
  if(q.type==="birth"||q.type==="assassinationAttempt"||q.type==="revoltSettlement"){
    if(q.type==="revoltSettlement"&&(!s.people[q.actorId]?.alive||!b?.alive)){const x=s.rebellions.find(r=>r.id===q.revoltId);if(x)x.active=false;continue;}
    dispatchV4(s,{...q,system:true},roll(s));continue;
  }
  const eid={ "affair-review":"core-affair-review","lineage-review":"core-lineage-review","plot-review":"core-plot-review"}[q.type]??q.eventId;
  const e=db.get(eid),c=makeCtx(s,s.people[q.actorId],b);
  if(!c||!e||!eventOk(s,c,e,true))continue;
  if(q.type==="plot-review")q.secretSubject=true;
  const z=s.secrets[q.secretId];
  if(q.type==="affair-review"&&!z?.active)continue;
  if(c.a.id===s.playerId&&s.pending){if((q.retries??0)<6)s.queue.push({...q,month:s.month+1,retries:(q.retries??0)+1});continue;}
  chooseEvent(s,c,e,q);
 }
}
function settlePending(s,autoPlayer){
 if(!s.pending)return false;
 const view=visibleChoices(s);
 if(!view||!view.choices.length){s.pending=null;return false;}
 if(!autoPlayer)return true;
 const p=s.pending,e=db.get(p.root),c=makeCtx(s,s.people[p.actorId],s.people[p.otherId]);
 const ch=allowed(s,c,e).sort((a,b)=>scoreV4Choice(s,c,e,b)-scoreV4Choice(s,c,e,a))[0];
 if(ch){s.pending=null;resolveRoot(s,e,c,ch,p.followup);}
 return false;
}
export function advanceSociety(s,{months=1,budget=24,autoPlayer=false}={}){
 const ticks=Math.max(0,Math.min(1200,months|0));
 if(!ticks||settlePending(s,autoPlayer))return s;
 for(let i=0;i<ticks;i++){
   s.month++;
   cyclePeople(s,roll(s));
   handleQueue(s);
   if(!s.pending&&s.month%4===0)consider(s,s.playerId);
   // NPCs finish the current month on their own; the player alone blocks the next month.
   for(const id of scheduleSociety(s,{budget})){
    if(randomV4(s)<.24)consider(s,id);
   }
   if(settlePending(s,autoPlayer))break;
 }
 return s;
}
export function openPlayerChoiceDemo(s){
 if(s.startYear!==400||s.month!==0||s.playerId!=="h6a"||s.pending||s.cooldowns["h6a|w3c-orchard"])return null;
 const e=db.get("w3c-orchard"),c=makeCtx(s,s.people.h6a,s.people.h12a);
 if(eventOk(s,c,e))chooseEvent(s,c,e);
 return visibleChoices(s);
}
export function checkPlayerHistory(s,rootId=null){if(!s.pending)consider(s,s.playerId,{historyOnly:true,rootId});return visibleChoices(s)}
export function visibleChronicle(s,viewerId=s.playerId){
 return s.chronicle.filter(x=>knowledge(s,viewerId,x)).map(({id,month,title,text,kind,actorId,otherId,rootId,success,canonical,playerSelection})=>({id,month,title,text,kind,actorId,otherId,rootId,success,canonical, ...(actorId===viewerId&&playerSelection?{playerSelection}:{})}));
}
const declineChoice={id:"@decline",label:"이번에는 관여하지 않는다",result:"이 일에 개입하지 않기로 했다. 상대와 자원에 약속을 남기지 않았습니다."};
export function visibleChoices(s,viewerId=s.playerId){
 const p=s.pending;if(!p||p.actorId!==viewerId)return null;
 const e=db.get(p.root),c=e&&makeCtx(s,s.people[p.actorId],s.people[p.otherId]);if(!c||!eventOk(s,c,e,true))return null;
 const z=s.secrets[p.followup?.secretId],hidden=!!p.followup?.secretSubject&&!z?.revealed;
 const s0=e.legacy?e.scenes?.find(x=>v3Matches(oldWorld(s),legacyCtx(s,c,e),x.when))?.text??e.scene:e.scene;
 const relationLabels={vassal:"봉신",liege:"상위 군주",kin:"친족",spouse:"배우자",foreign:"다른 나라 인물",peer:"동료"};
 const hints={pay:"재정 8 필요",relief:"재정 9 필요 · 영지 구휼",tax:"영지 곡식 사용",plot:"비밀 · 실패 가능",openRebellion:"공개 반란 · 결말 불확실",offerMarriage:"상대의 동의 필요",offerAlliance:"상대의 동의 필요",investigate:"증거 확보 시도",friendship:"개인 관계",rivalry:"개인 관계"};
 return {rootId:e.id,title:e.title,scene:contextual(s,c,s0,{secretSubject:hidden}),source:e.source??null,
   context:hidden?{counterpart:null,relation:null,place:c.e.name}:{counterpart:c.b.name,relation:relationLabels[c.role]??null,place:c.e.name},
   followUp:!!p.followup,
   choices:(()=>{const options=allowed(s,c,e);if(options.length===1)options.push(declineChoice);return options.map(ch=>({id:ch.id,label:contextual(s,c,ch.label,{secretSubject:hidden}),hint:hints[ch.command]??null}));})()};
}
function decisionSnapshot(s,c,hidden){
 const view={gold:c.a.gold,prestige:c.a.prestige,stress:c.a.stress,influence:c.a.influence,legitimacy:c.a.legitimacy,rebellions:s.rebellions.filter(r=>r.actor===c.a.id&&r.active).length};
 if(c.e.owner===c.a.id){view.grain=c.e.grain;view.stability=c.e.stability;view.rulings=c.e.rulings?.length??0;}
 if(!hidden){view.opinion=relation(s,c.b.id,c.a.id).opinion; if(c.b.liege===c.a.id)view.loyalty=relation(s,c.b.id,c.a.id).loyalty;}
 return view;
}
export function getPlayerDecision(s,viewerId=s.playerId){
 const d=s.playerDecision;
 if(!d||d.viewerId!==viewerId)return null;
 const row=s.chronicle.find(x=>x.id===d.logId);
 if(!row||!knowledge(s,viewerId,row))return null;
 const {viewerId:_,logId:__,...shown}=d;
 return {...shown,deltas:shown.deltas.map(x=>({...x})),text:row.text};
}
export function resolvePlayerChoice(s,id){
 const p=s.pending,view=visibleChoices(s),picked=view?.choices.find(x=>x.id===id);
 if(!picked)return {ok:false,reason:"unavailable"};
 const e=db.get(p.root),c=makeCtx(s,s.people[p.actorId],s.people[p.otherId]);
 const hidden=!view.context.counterpart,prior=decisionSnapshot(s,c,hidden);
 const existingQueue=new Set(s.queue);
 s.pending=null;
 const result=resolveRoot(s,e,c,id===declineChoice.id?declineChoice:e.choices.find(x=>x.id===id),p.followup);
 const after=decisionSnapshot(s,c,hidden);
 const row=s.chronicle.findLast(x=>x.id===result.logId);if(row)row.playerSelection=picked.label;
 const exact=s.queue.filter(q=>!existingQueue.has(q)&&q.actorId===c.a.id&&q.otherId===c.b.id&&["encounter","revoltSettlement"].includes(q.type));
 s.playerDecision={viewerId:c.a.id,logId:result.logId,rootId:e.id,title:e.title,choice:picked.label,month:s.month,ok:result.ok,reason:result.reason??null,
   scheduled:exact.length>0,deltas:Object.keys(prior).filter(k=>Number.isFinite(prior[k])&&Number.isFinite(after[k])&&after[k]!==prior[k]).map(k=>({key:k,delta:after[k]-prior[k]}))};
 return result;
}
export function summarizeSociety(s,viewerId=s.playerId){
 const shown=visibleChronicle(s,viewerId),living=Object.values(s.people).filter(p=>p.alive),houses=new Set(living.map(x=>x.house));
 const count=t=>shown.filter(z=>z.kind===t&&z.canonical).length;
 return {year:year(s),month:s.month%12+1,population:living.length,houses:houses.size,
  rebellions:count("rebellion"),marriages:count("marriage"),births:count("birth"),deaths:count("death"),
  successions:count("succession"),knownEvents:shown.length,extinctHouses:Object.keys(s.houses).length-houses.size,originals:contentStats.total};
}
export function getVisiblePersons(s,viewerId=s.playerId){
 const v=s.people[viewerId];if(!v)return [];
 const known=new Set(visibleChronicle(s,viewerId).flatMap(x=>[x.actorId,x.otherId]));
 const children={};
 for(const p of Object.values(s.people))for(const pid of p.parents)(children[pid]??=[]).push(p.name);
 return Object.values(s.people).filter(p=>p.id===viewerId||p.faction===v.faction||p.rank==="king"||kinOf(s,v,p)!=="none"||known.has(p.id))
  .map(p=>({id:p.id,name:p.name,house:s.houses[p.house]?.name,age:age(s,p),rank:p.rank,alive:p.alive,spouseNames:p.spouse?[s.people[p.spouse]?.name].filter(Boolean):[],
    childrenNames:children[p.id]??[],traits:Array.isArray(p.traits)?[...p.traits]:[],relationship:kinOf(s,v,p)==="none"?undefined:kinOf(s,v,p)}));
}
export function importV3Save(s,data){
 if(!data||data.events?.v!==1||!data.people||!data.estates||!Number.isInteger(data.year))throw Error("Not a V3 encounter snapshot");
 s.legacySnapshot=structuredClone(data);return s;
}
export function exportV3Save(s){return s.legacySnapshot?structuredClone(s.legacySnapshot):null}
export function validateV4(){
 if(db.size!==catalogV4.length||byFiction.size!==fictionAll.length)throw Error("Duplicate source ID");
 if(contentStats.history*4!==contentStats.fiction)throw Error("Content balance mismatch");
 if(alpha1Locked.some(id=>!db.has(id))||alpha2Locked.some(id=>!db.has(id))||alpha3Locked.some(id=>!db.has(id)))throw Error("Prior released ID missing");
 const textKeys=new Set();
 for(const e of catalogV4){
  const k=e.scene.trim().replace(/\s+/g," ");
  if(textKeys.has(k))throw Error("Duplicate active scene: "+e.id);
  textKeys.add(k);
 }
 for(const e of [...catalogV4,...backlog]) {
   if(!e.title||!e.scene||!e.choices?.length||e.roles.some(x=>!rolesKnown.includes(x)))throw Error("Invalid event "+e.id);
   if(e.kind==="history"&&(!e.source?.url||!(e.legacy?e.when.minYear!=null:e.requires?.yearMin!=null)))throw Error("History gate "+e.id);
   if(e.wave>=3&&e.kind==="history"&&(!e.requires?.actorHistorical||!e.requires?.fact))throw Error("Missing historical context: "+e.id);
   for(const ch of e.choices){
    if(ch.command&&!commandTypes.has(ch.command))throw Error("Unknown command "+e.id+" "+ch.command);
    const n=ch.next??ch.then?.id;
    if(n&&!(db.has(e.id)?db.has(n):db.has(n)||byFiction.has(n)||backlog.some(item=>item.id===n)))throw Error("Unresolved chain "+e.id+" "+n);
   }
 }
 return contentStats;
}
