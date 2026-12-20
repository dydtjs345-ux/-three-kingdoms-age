/** Authority boundary. Domain commands, never raw edits to the real campaign. */
export const commandTypes = new Set("offerMarriage breakMarriage beginAffair endAffair createPregnancy investigate reveal claim mediation rivalry friendship appointGuardian conceal pay reconcile record offerAlliance openRebellion plot relief tax grantTitle birth death succession transferEstate assassinationAttempt punish revoltSettlement appointOffice authorizeShelter localRuling".split(" "));
const alive=(s,id)=>s.people[id]?.alive;
const age=(s,p)=>Math.floor((s.month-p.born)/12);
const clamp=(x,lo=0,hi=100)=>Math.min(hi,Math.max(lo,x));
const pair=(a,b)=>a+"|"+b;
const mark=(s,p,key,n)=>p[key]=clamp((p[key]??50)+n, key==="prestige"?-100:0,key==="prestige"?1e6:100);
export const relation=(s,a,b)=>s.relations[pair(a,b)]??{opinion:0,loyalty:50,grudge:0,friend:false,rival:false};
const mutableRel=(s,a,b)=>s.relations[pair(a,b)]??={...relation(s,a,b)};
const bond=(s,a,b,n)=> {
 const r=mutableRel(s,b,a);r.opinion=clamp(r.opinion+n,-100,100);if(n<0)r.grudge=clamp((r.grudge??0)-n);
};
export const realmKey=(a,b)=>[a,b].sort().join("|");
export function whoKnows(s,scope,actor,other,extra=[]){
 const set=new Set([actor,other,...extra].filter(Boolean));
 if(scope==="known"){
  for(const id of [...set]){
   const p=s.people[id];if(!p)continue;
   if(p.spouse)set.add(p.spouse);
   if(p.liege)set.add(p.liege);
  }
 }
 return [...set].sort();
}
export function chronicle(s,{type,actor,other,title,text,scope="known",knownBy,rootId,success=true,canonical=false}){
 const row={id:"log-"+s.next++,month:s.month,kind:type,actorId:actor,otherId:other,title,text,scope,
  knownBy:knownBy??whoKnows(s,scope,actor,other),rootId:rootId??null,success,canonical};
 s.chronicle.push(row); if(s.chronicle.length>4000)s.chronicle.splice(0,s.chronicle.length-4000);
 return row.id;
}
export function relationType(s,a,b){
 if(a.spouse===b.id)return "spouse";
 if(b.liege===a.id)return "vassal";
 if(a.liege===b.id)return "liege";
 if(kinOf(s,a,b)!=="none")return "kin";
 if(a.faction!==b.faction)return "foreign";
 return "peer";
}
export function kinOf(s,a,b){
 if(!a||!b||a.id===b.id)return "none";
 if(a.spouse===b.id)return "spouse";
 if(a.parents.includes(b.id))return "parent";
 if(b.parents.includes(a.id))return "child";
 if(a.parents.some(id=>b.parents.includes(id)))return "sibling";
 if(a.parents.some(id=>s.people[id]?.parents.includes(b.id)))return "grandparent";
 if(b.parents.some(id=>s.people[id]?.parents.includes(a.id)))return "grandchild";
 if(a.parents.some(id=>s.people[id]?.parents.some(p=>b.parents.includes(p))))return "aunt-uncle";
 if(b.parents.some(id=>s.people[id]?.parents.some(p=>a.parents.includes(p))))return "niece-nephew";
 if(a.parents.some(id=>b.parents.some(j=>s.people[id]?.parents.some(x=>s.people[j]?.parents.includes(x)))))return "cousin";
 const p=s.people[a.spouse],q=s.people[b.spouse];
 if(p?.parents.some(id=>b.parents.includes(id))||q?.parents.some(id=>a.parents.includes(id))||p?.parents.includes(b.id)||q?.parents.includes(a.id))return "in-law";
 return "none";
}
const findSecret=(s,a,b,id)=>id?(s.secrets[id]?.knownBy.includes(a)?s.secrets[id]:null):Object.values(s.secrets).find(z=>!z.revealed&&z.active!==false&&(z.actor===a||z.other===a||z.actor===b||z.other===b)&&z.knownBy.includes(a));
function canPair(s,a,b){return a.id!==b.id&&age(s,a)>=18&&age(s,b)>=18&&kinOf(s,a,b)==="none"}
function politicalChance(s,a,b){return clamp(.35+(a.skills.intrigue-b.skills.intrigue)/170+(a.influence-b.influence)/240+(relation(s,b.id,a.id).opinion/500),.05,.9)}
function logSystem(s,type,a,b,title,text,scope="public",knownBy){
 return chronicle(s,{type,actor:a.id,other:b?.id??null,title,text,scope,knownBy,canonical:true});
}
function lockPair(s,a,b,n){
 const r=mutableRel(s,a.id,b.id);r.opinion=clamp(r.opinion+n,-100,100);
 bond(s,a.id,b.id,n);
}
function addSecret(s,kind,a,b,{linked}={}){
 const id="secret-"+s.next++, z={id,kind,actor:a.id,other:b.id,knownBy:whoKnows(s,"secret",a.id,b.id),linked:linked??null,revealed:false,active:true,month:s.month};
 s.secrets[id]=z;return z;
}
function enqueue(s,after,data){s.queue.push({month:s.month+after,...data})}
const money=(p,n)=>{p.gold=Math.max(0,Math.min(1e6,p.gold+n))};
function defect(s,a,b){return b?.id===a.liege||!!a.title}
function setSpouses(s,a,b,spouse){
 a.spouse=spouse?b.id:null;b.spouse=spouse?a.id:null;
 if(spouse)lockPair(s,a,b,10);
}
function endLife(s,a,reason){
 if(!a.alive)return;
 a.alive=false;a.died=s.month;
 const spouse=s.people[a.spouse];if(spouse?.spouse===a.id)spouse.spouse=null;
 a.spouse=null;
 s.counters.deaths++;
 logSystem(s,"death",a,null,a.name+"의 죽음",reason+" 후 가문의 어른들이 모였습니다.");
 const t=s.titles[a.title];
 if(t?.holder===a.id){
  const heir=Object.values(s.people).filter(p=>p.alive&&p.house===a.house&&p.id!==a.id&&!p.title)
   .sort((x,y)=>Number(y.parents.includes(a.id))-Number(x.parents.includes(a.id))||x.born-y.born||x.id.localeCompare(y.id))[0];
  dispatchV4(s,{type:"succession",actorId:a.id,otherId:heir?.id??null,titleId:t.id,system:true},()=>.5);
 }
 const successor=s.titles[a.title]?.holder;
 for(const p of Object.values(s.people))if(p.alive&&p.liege===a.id)p.liege=successor&&successor!==p.id?successor:null;
}
export function dispatchV4(s,cmd,rng=()=>.5){
 const a=s.people[cmd.actorId],b=s.people[cmd.otherId],type=cmd.type;
 if(!commandTypes.has(type)||!a||(!a.alive&&type!=="succession")||((cmd.otherId&&!b)||(b?.alive===false&&type!=="birth")))return {ok:false,reason:"missing-or-dead"};
 if(["birth","death","succession","assassinationAttempt","revoltSettlement"].includes(type)&&!cmd.system)return {ok:false,reason:"system-only"};
 const fail=reason=>({ok:false,reason}),ok=(extra={})=>({ok:true,...extra});
 if(type==="record")return ok();
 if(["offerMarriage","breakMarriage","beginAffair","endAffair","createPregnancy","offerAlliance","openRebellion","rivalry","friendship","appointGuardian","claim","grantTitle","transferEstate","punish","appointOffice","authorizeShelter"].includes(type)&&(!b||a.id===b.id))return fail("counterpart-required");
 const e=s.estates[a.home];
 switch(type){
 case "offerMarriage":{
  if(!canPair(s,a,b)||a.spouse||b.spouse)return fail("ineligible-marriage");
  const acceptance=clamp(.53+relation(s,b.id,a.id).opinion/210+a.skills.diplomacy/350-b.stress/300,.08,.92);
  if(rng()>acceptance){bond(s,a.id,b.id,-3);return fail("declined")}
  setSpouses(s,a,b,true);s.counters.marriages++;
  logSystem(s,"marriage",a,b,a.name+"와 "+b.name+"의 혼인","두 사람과 양쪽 집안이 혼인을 공개했습니다.");
  return ok();
 }
 case "breakMarriage":
  if(a.spouse!==b.id||b.spouse!==a.id)return fail("not-spouses");
  setSpouses(s,a,b,false);lockPair(s,a,b,-12);
  logSystem(s,"divorce",a,b,"혼인 약속의 끝",a.name+"와 "+b.name+"의 관계가 결별로 기록됐습니다.","known");return ok();
 case "beginAffair":{
  if(!canPair(s,a,b)||(!a.spouse&&!b.spouse)||a.spouse===b.id)return fail("ineligible-relationship");
  if(Object.values(s.secrets).some(z=>z.kind==="affair"&&z.active&&!z.revealed&&[a.id,b.id].every(x=>x===z.actor||x===z.other)))return fail("existing-affair");
  if(rng()>clamp(.42+relation(s,b.id,a.id).opinion/220+(b.ambition-b.loyalty)/360,.08,.87)){bond(s,a.id,b.id,-5);return fail("declined")}
  const z=addSecret(s,"affair",a,b);lockPair(s,a,b,6);
  enqueue(s,3,{type:"affair-review",actorId:a.id,otherId:b.id,secretId:z.id});
  return ok({secretId:z.id});
 }
 case "endAffair":{
  const z=Object.values(s.secrets).find(z=>z.kind==="affair"&&z.active&&(!cmd.secretId||z.id===cmd.secretId)&&[a.id,b.id].every(x=>x===z.actor||x===z.other));if(!z)return fail("no-affair");
  z.active=false;lockPair(s,a,b,-4);return ok({secretId:z.id});
 }
 case "createPregnancy":{
  if(!canPair(s,{...a,spouse:null},{...b,spouse:null})&&a.spouse!==b.id)return fail("ineligible-family");
  const mother=[a,b].find(p=>p.sex==="f");const other=[a,b].find(p=>p.sex==="m");
  if(!mother||!other||age(s,mother)>43||mother.pregnant||age(s,mother)<18||age(s,other)<18)return fail("ineligible-pregnancy");
  const affair=Object.values(s.secrets).find(z=>z.kind==="affair"&&z.active&&[a.id,b.id].every(x=>x===z.actor||x===z.other));
  if(a.spouse!==b.id&&!affair)return fail("no-relationship");
  const z=affair?addSecret(s,"lineage",mother,other,{linked:affair.id}):null;
  mother.pregnant=true;
  enqueue(s,9,{type:"birth",actorId:mother.id,otherId:other.id,secretId:z?.id??null,spouseAtConception:mother.spouse});
  return ok({secretId:z?.id});
 }
 case "birth":{
  if(a.sex!=="f"||!a.pregnant)return fail("not-pregnant");a.pregnant=false;
  const trueParent=b??null, z=s.secrets[cmd.secretId],presentedFather=z?s.people[cmd.spouseAtConception]:trueParent;
  if(Object.values(s.people).filter(x=>x.alive).length>=s.maxPopulation)return fail("population-cap");
  const id="person-"+s.next++,house=s.houses[a.house],n=(house.births=(house.births??0)+1);
  const c={id,name:house.name+(s.names[n%s.names.length])+((n>12)?(" "+n):""),house:a.house,faction:a.faction,rank:"child",alive:true,born:s.month,
    sex:rng()<.5?"f":"m",parents:[a.id,...(presentedFather?[presentedFather.id]:[])],spouse:null,liege:a.liege,home:a.home,gold:10,
    prestige:0,influence:4,legitimacy:54,stress:0,ambition:Math.floor(25+rng()*55),loyalty:55,traits:[s.traits[Math.floor(rng()*s.traits.length)]],
    skills:Object.fromEntries(["diplomacy","intrigue","command","stewardship"].map(k=>[k,Math.floor(25+rng()*55)]))};
  s.people[id]=c;s.counters.births++;
  if(z){z.child=id;z.legalFather=presentedFather?.id??null; enqueue(s,18,{type:"lineage-review",actorId:a.id,otherId:trueParent?.id,secretId:z.id});}
  logSystem(s,"birth",a,null,c.name+"의 출생","가계 장부에 새 이름이 올랐습니다.","known",[...new Set([...whoKnows(s,"known",a.id,presentedFather?.id),...Object.values(s.people).filter(x=>x.alive&&x.faction===a.faction&&x.rank==="observer").map(x=>x.id)])]);
  return ok({childId:id});
 }
 case "death":endLife(s,a,cmd.reason??"세월이 지나");return ok();
 case "succession":{
  const t=s.titles[cmd.titleId];if(!t||t.holder!==a.id||a.alive)return fail("no-vacancy");
  if(b&&(b.title||b.house!==a.house))return fail("invalid-heir");
  t.holder=b?.id??null;t.version++;
  if(b){b.title=t.id;b.rank=t.rank;b.home=t.estate;b.liege=a.liege;mark(s,b,"influence",12);}
  if(s.estates[t.estate])s.estates[t.estate].owner=b?.id??null;
  const h=s.houses[a.house];h.succession=(h.succession??0)+1;
  s.counters.successions++;
  logSystem(s,"succession",a,b,t.name+"의 계승",b?b.name+"에게 작위와 고을 책임이 넘어갔습니다.":"받을 수 있는 후계가 없어 자리가 비었습니다.");
  return ok();
 }
 case "transferEstate":
 case "grantTitle":{
  const t=s.titles[cmd.titleId];if(!t||t.holder!==a.id||b.title)return fail("no-authority");
  t.previousHolder=t.holder;t.holder=b.id;t.version++;
  b.title=t.id;b.rank=t.rank;b.home=t.estate;if(a.title===t.id){a.title=null;a.rank="courtier";}
  if(s.estates[t.estate])s.estates[t.estate].owner=b.id;
  logSystem(s,"politics",a,b,t.name+"의 이양",b.name+"이 고을을 맡았다고 공개 기록됐습니다.");
  return ok();
 }
 case "appointOffice":{
  if(!e||e.owner!==a.id||age(s,b)<18||a.faction!==b.faction)return fail("no-authority");
  if(!["grain-clerk","archive-custodian"].includes(cmd.office))return fail("unknown-office");
  const offices=e.offices??={};if(offices[cmd.office]?.holder===b.id)return fail("already-appointed");
  offices[cmd.office]={holder:b.id,appointed:s.month,tookOfficeUnder:a.id};
  mark(s,b,"prestige",3);bond(s,a.id,b.id,6);
  logSystem(s,"politics",a,b,e.name+"의 새 담당자",b.name+"에게 해당 고을의 실무를 맡겼습니다. 작위와 영지 소유권은 이전하지 않았습니다.");
  return ok({office:cmd.office,holder:b.id});
 }
 case "authorizeShelter":{
  if(!e||e.owner!==a.id||a.gold<7)return fail("no-relief-budget");
  money(a,-7);e.shelterUntil=Math.max(e.shelterUntil??0,s.month+6);e.stability=clamp(e.stability+4);bond(s,a.id,b.id,4);
  logSystem(s,"relief",a,b,"비탈의 한시 거처","영지 소유권은 그대로 두고 여섯 달 동안 거처를 열었습니다.");
  return ok();
 }
 case "offerAlliance":{
  if(a.faction===b.faction||!a.title||!b.title||a.influence<35||b.influence<35)return fail("no-authority");
  const k=realmKey(a.faction,b.faction),old=s.diplomacy[k]??{status:"neutral",score:0};
  if(old.status==="war")return fail("at-war");
  if(rng()>clamp(.53+relation(s,b.id,a.id).opinion/220+a.skills.diplomacy/350,.10,.9))return fail("declined");
  s.diplomacy[k]={status:"allied",score:clamp(old.score+17,-100,100)};
  logSystem(s,"diplomacy",a,b,"동맹의 인장","협의 끝에 두 세력이 상호 동맹을 기록했습니다.");
  return ok();
 }
 case "openRebellion":{
  if(a.liege!==b.id||a.influence<38||s.rebellions.some(z=>z.active&&z.actor===a.id))return fail("no-grounds");
  const r={id:"revolt-"+s.next++,actor:a.id,other:b.id,active:true,month:s.month};s.rebellions.push(r);
  s.counters.rebellions++;bond(s,a.id,b.id,-20);enqueue(s,5,{type:"revoltSettlement",actorId:a.id,otherId:b.id,revoltId:r.id});
  logSystem(s,"rebellion",a,b,a.name+"의 반기","봉신이 기존 권한에 공개적으로 이의를 제기했습니다.");return ok();
 }
 case "revoltSettlement":{
  const r=s.rebellions.find(z=>z.id===cmd.revoltId);if(!r?.active)return fail("closed");
  r.active=false;r.result=rng()<politicalChance(s,a,b)?"concession":"contained";
  if(r.result==="concession"){mark(s,a,"influence",10);mark(s,b,"legitimacy",-7);}
  else{mark(s,a,"influence",-14);mark(s,b,"legitimacy",4);}
  logSystem(s,"rebellion-settlement",a,b,"반란의 결말",r.result==="concession"?"조정이 일부 요구를 받아들였습니다.":"세력이 흩어지고 협의가 끝났습니다.");return ok();
 }
 case "plot":{
  if(!b||a.id===b.id||a.influence<23)return fail("no-grounds");
  if(Object.values(s.secrets).some(z=>z.kind==="plot"&&z.active&&!z.revealed&&z.actor===a.id&&z.other===b.id))return fail("duplicate");
  const z=addSecret(s,"plot",a,b);z.knownBy=[a.id];enqueue(s,3,{type:"assassinationAttempt",actorId:a.id,otherId:b.id,secretId:z.id});return ok({secretId:z.id});
 }
 case "assassinationAttempt":{
  const z=s.secrets[cmd.secretId];if(!z?.active||z.revealed)return fail("plot-blocked");
  const success=rng()<clamp(.12+(a.skills.intrigue-b.skills.intrigue)/220+(a.influence-b.influence)/380,.025,.46);
  z.active=false;z.attempted=true;z.success=success;
  if(success)endLife(s,b,"원인이 확인되지 않은 일로");
  else{mark(s,b,"stress",15);z.knownBy=[...new Set([...z.knownBy,b.id])];
    enqueue(s,2,{type:"plot-review",actorId:b.id,otherId:a.id,secretId:z.id});}
  logSystem(s,"intrigue",b,null,success?"끝나지 않은 의혹":"암살 모의가 어긋나다",success?"책임자가 알려지지 않았습니다.":"시도가 실패했습니다. 배후는 아직 공표되지 않았습니다.","secret",z.knownBy);
  return ok({secretId:z.id,success});
 }
 case "investigate":{
  const z=findSecret(s,a.id,b?.id,cmd.secretId);
  if(!z){if(a.gold>=4)money(a,-4);return ok({discovery:false})}
  if(rng()>clamp(.45+(a.skills.intrigue-48)/140+a.influence/400,.10,.9))return fail("unproven");
  z.proof=true;if(!z.knownBy.includes(a.id))z.knownBy.push(a.id);return ok({secretId:z.id,discovery:true});
 }
 case "reveal":{
  const z=findSecret(s,a.id,b?.id,cmd.secretId);
  if(!z||z.revealed||(!z.proof&&!(z.actor===a.id&&z.kind!=="plot")))return fail("no-proof");
  z.revealed=true;z.active=false;
  if(z.kind==="lineage"&&z.child&&s.people[z.child])s.people[z.child].biologicalFather=z.other;
  if(z.kind==="plot"){mark(s,s.people[z.actor],"legitimacy",-13);if(b)bond(s,a.id,b.id,-16);}
  logSystem(s,"reveal",s.people[z.actor],s.people[z.other],"비밀이 공개되다",z.kind==="lineage"?"출생을 둘러싼 혈통 의혹과 증거가 공개됐습니다.":z.kind==="plot"?"조사 결과 공모자의 이름이 드러났습니다.":"그동안 숨겨져 있던 개인 관계가 알려졌습니다.");
  return ok({secretId:z.id});
 }
 case "conceal":{
  const z=findSecret(s,a.id,b?.id,cmd.secretId);if(z&&!z.revealed)z.concealed=true;
  mark(s,a,"stress",5);return ok({secretId:z?.id});
 }
 case "claim": {
  const claimant={id:"claim-"+s.next++,claimant:a.id,against:b.id,title:b.title??null,month:s.month,active:true};
  s.claims.push(claimant);bond(s,a.id,b.id,-6);mark(s,a,"influence",3);return ok();
 }
 case "punish":if(a.id!==b.liege&&!a.title)return fail("no-authority");mark(s,b,"influence",-9);lockPair(s,a,b,-7);return ok();
 case "rivalry":mutableRel(s,a.id,b.id).rival=true;lockPair(s,a,b,-10);return ok();
 case "friendship":mutableRel(s,a.id,b.id).friend=true;lockPair(s,a,b,8);return ok();
 case "appointGuardian":{
  const kid=Object.values(s.people).find(x=>x.alive&&age(s,x)<16&&!x.guardian&&x.parents.includes(a.id));
  if(!kid||age(s,b)<18)return fail("no-ward");
  kid.guardian=b.id;kid.skills.diplomacy=clamp(kid.skills.diplomacy+3);bond(s,a.id,b.id,7);return ok({ward:kid.id});
 }
 case "mediation":case "reconcile":
  if(b){lockPair(s,a,b,6);mutableRel(s,b.id,a.id).loyalty=clamp((relation(s,b.id,a.id).loyalty??50)+3);}
  mark(s,a,"stress",-4); if(e)e.stability=clamp(e.stability+2);return ok();
 case "pay":
  if(a.gold<8)return fail("insufficient-gold");money(a,-8);if(b){money(b,5);bond(s,a.id,b.id,6)}return ok();
 case "relief":
  if(!e||e.owner!==a.id||a.gold<9)return fail("no-relief-budget");money(a,-9);e.grain=clamp(e.grain+12,0,180);e.stability=clamp(e.stability+6);return ok();
 case "localRuling": {
  const valid=["audit","publish","discretion","holding-use","local-agreement","instruction"];
  if(!e||!b||a.id===b.id||!valid.includes(cmd.ruling)||!/^(?:w3[cr]|w4[a-z]+)-[a-z0-9-]+$/.test(cmd.rootId??"")||!["a","b"].includes(cmd.choiceId))return fail("invalid-ruling");
  (e.rulings??=[]).push({key:cmd.rootId,choice:cmd.choiceId,month:s.month,kind:cmd.ruling,actor:a.id,counterpart:b.id});
  if(e.rulings.length>32)e.rulings.shift();
  if(cmd.ruling==="local-agreement"&&a.faction!==b.faction){
    const d=s.diplomacy[realmKey(a.faction,b.faction)];
    if(d&&d.status!=="war")d.score=clamp(d.score+3,-100,100);
    lockPair(s,a,b,4);
  }else if(cmd.ruling==="audit"){mark(s,a,"stress",2);bond(s,a.id,b.id,-1);}
  else if(cmd.ruling==="publish"){mark(s,a,"prestige",2);bond(s,a.id,b.id,-3);}
  else if(cmd.ruling==="holding-use"){e.stability=clamp(e.stability+1);bond(s,a.id,b.id,3);}
  else if(cmd.ruling==="instruction"){lockPair(s,a,b,3);mark(s,a,"prestige",1);}
  else {lockPair(s,a,b,2);}
  return ok();
 }
 case "tax":
  if(!e||e.owner!==a.id||e.grain<8)return fail("no-tax-base");money(a,11);e.grain-=8;e.stability=clamp(e.stability-5);if(b)bond(s,a.id,b.id,-3);return ok();
 default:return fail("unsupported");
 }
}
