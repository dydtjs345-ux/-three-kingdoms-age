/** Deterministic, bounded utility AI and explicit exchange DTOs for the game. */
import {traitModifiers} from "./traits.mjs";
const finite=(x,d=0)=>Number.isFinite(x)?x:d;
const clamp=(x,lo=0,hi=100)=>Math.min(hi,Math.max(lo,x));
const num=(x,d=0)=>clamp(finite(x,d));
const signed=(x,d=0)=>clamp(finite(x,d),-100,100);
const skillsList=["diplomacy","intrigue","command","stewardship","learning","prowess"];
const actionOrder=["politics","diplomacy","romance","education","estate","intrigue","war","rest"];
const actionKeys={politics:"drivePolitics",diplomacy:"driveDiplomacy",romance:"driveRomance",education:"driveEducation",estate:"driveEstate",intrigue:"driveIntrigue",war:"driveWar"};
const actionList=new Set(actionOrder);
const cachedModifiers=new WeakMap();
let emptyModifiers;
function lookupModifiers(traits){
 if(!Array.isArray(traits)||!traits.length)return emptyModifiers??=Object.freeze({...traitModifiers([])});
 // The world may append in-place; the fingerprint detects both appended and replaced traits.
 const stamp=traits.join("|");
 const cached=cachedModifiers.get(traits);
 if(cached?.stamp===stamp)return cached.modifiers;
 const modifiers=Object.freeze({...traitModifiers(traits)});
 cachedModifiers.set(traits,{stamp,modifiers});
 return modifiers;
}
function currentAge(person,month){
 return Number.isFinite(person?.born)&&Number.isFinite(month)?
   Math.max(0,Math.floor((month-person.born)/12)):
   Number.isFinite(person?.age)?Math.max(0,person.age):null;
}
export function evaluateCharacter(person={}){
 const modifiers=lookupModifiers(person.traits);
 const stress=num(person.stress);
 const stressBurden=clamp((stress-45)*.13,0,9);
 const skills=Object.fromEntries(skillsList.map(k=>[k,Math.round(clamp(num(person.skills?.[k],40)+finite(modifiers[k])-stressBurden))]));
 return {skills,modifiers,stress,
   naturalHealth:num(65+finite(modifiers.health)),
   stressBias:finite(modifiers.stress),
   fertilityBias:finite(modifiers.fertility)};
}
function tieOpinion(state,a,b){
 if(!a||!b)return 0;
 const t=state?.ties?.[a+"|"+b]??state?.ties?.[(a<b?a+"|"+b:b+"|"+a)];
 return signed(t?.opinionBy?.[a]??t?.opinion);
}
const drawRandom=rng=>{
 const n=typeof rng==="function"?rng():.5;return clamp(finite(n,.5),0,1);
};
const intensityFor=score=>score>=60?"strong":score>=37?"normal":"cautious";
export function decideAction(state,person,rng,context={}){
 if(person?.alive===false||!person?.id)return {type:"rest",intensity:"cautious",score:0,targetId:null,reason:"unavailable"};
 const {skills:s,modifiers:m,stress}=evaluateCharacter(person);
 const id=person.id,target=context.targetId??null;
 const age=currentAge(person,state?.month),isAdult=age===null||age>=18;
 const ranked=person.rank==="king"||person.rank==="lord"||person.rank==="castellan";
 const military=ranked||person.rank==="commander";
 const targetFor={
  politics:context.politicsTargetId??person.liegeId??target,
  diplomacy:context.diplomacyTargetId??target,
  romance:context.romanceTargetId??target,
  education:context.pupilId??context.educationTargetId??target,
  estate:context.estateTargetId??target,
  intrigue:context.intrigueTargetId??target,
  war:context.warTargetId??target
 };
 const opinion=type=>signed(context[type+"Opinion"]??context.opinion,tieOpinion(state,id,targetFor[type]));
 const estate=state?.estates?.[person.estateId];
 const politicalTension=num(context.politicalTension,context.politicsTargetId?38:14);
 const foreignTension=num(context.foreignTension,context.diplomacyTargetId?35:10);
 const estateNeed=num(context.estateNeed,Number.isFinite(estate?.stability)?100-estate.stability:24);
 const grudge=num(context.grudge,Math.round(Math.max(0,-opinion("intrigue"))*.7));
 const warPressure=num(context.warPressure,context.warTargetId?40:0);
 const pupilNeed=num(context.pupilNeed,context.pupilId?70:15);
 const hasExplicitAvailability=Array.isArray(context.available);
 const available=hasExplicitAvailability?new Set(context.available.filter(x=>actionList.has(x))):null;
 const out={
  politics: 15+s.diplomacy*.28+s.intrigue*.14+politicalTension*.25+(ranked?8:0)+opinion("politics")*.05,
  diplomacy: 13+s.diplomacy*.43+s.learning*.08+foreignTension*.19+opinion("diplomacy")*.11,
  romance: 13+s.diplomacy*.27+opinion("romance")*.20+(person.spouseId?-9:9),
  education: 13+s.learning*.40+s.stewardship*.09+pupilNeed*.22+opinion("education")*.05,
  estate: 14+s.stewardship*.44+estateNeed*.21+(estate?.ownerId===id?6:0),
  intrigue: 10+s.intrigue*.44+grudge*.21-Math.max(0,opinion("intrigue"))*.16,
  war: 10+s.command*.35+s.prowess*.17+warPressure*.24+(military?5:0),
  rest: 15+stress*.59+Math.max(0,-finite(m.health))*.25+finite(m.stress)*.24
 };
 const implicit={
  politics:!!(targetFor.politics||ranked),
  diplomacy:!!(targetFor.diplomacy&&foreignTension>0),
  romance:context.eligiblePartners!==false&&(context.eligiblePartners===true||!!targetFor.romance&&opinion("romance")>=0),
  education:!!(targetFor.education&&pupilNeed>=35),
  estate:!!estate,
  intrigue:!!(targetFor.intrigue&&grudge>=20),
  war:military&&warPressure>=22
 };
 let best=null;
 for(const type of actionOrder){
  if(type!=="rest"){
   if(isAdult===false&&["romance","intrigue","war"].includes(type))continue;
   if(hasExplicitAvailability?!available.has(type):!implicit[type])continue;
   if(type==="romance"&&context.eligiblePartners===false)continue;
  }
  const ambition=type==="rest"?0:finite(m[actionKeys[type]]);
  const burden=type==="rest"?0:Math.max(0,stress-45)*.18;
  const opportunity=clamp(finite(context.actionBias?.[type]),-20,20);
  const score=clamp(out[type]+ambition+opportunity-burden+(drawRandom(rng)-.5)*7.0,-100,155);
  if(!best||score>best.score)best={type,score,intensity:intensityFor(score),targetId:targetFor[type]??null,
   reason:type==="rest"?"recovery":Math.abs(ambition)>=8?"trait":opportunity?"context":"opportunity"};
 }
 return {...best,score:Math.round(best.score*10)/10};
}
export function checkTraitConditions(person,condition={}){
 const ids=new Set(Array.isArray(person?.traits)?person.traits:[]);
 const {skills,modifiers,stress}=evaluateCharacter(person);
 if(condition.requiresTraits?.some(id=>!ids.has(id)))return false;
 if(condition.forbidsTraits?.some(id=>ids.has(id)))return false;
 if(condition.anyTraits?.length&&!condition.anyTraits.some(id=>ids.has(id)))return false;
 if(Number.isFinite(condition.maxStress)&&stress>condition.maxStress)return false;
 if(Number.isFinite(condition.encounterMin)&&finite(modifiers.encounter)<condition.encounterMin)return false;
 return !Object.entries(condition.minSkills??{}).some(([k,v])=>skills[k]===undefined||skills[k]<v);
}
export function encounterWeight(person,domain){
 const {modifiers:m,stress}=evaluateCharacter(person);
 return Math.round(clamp(1+finite(m.encounter)/50+finite(m[actionKeys[domain]])/100-Math.max(0,stress-75)/140,.25,2.4)*1000)/1000;
}
export function commanderProfile(person){
 if(!person?.id)return null;
 const {skills:s,modifiers:m,stress}=evaluateCharacter(person);
 const round=x=>Math.round(num(x));
 const leadership=round(s.command*.63+s.diplomacy*.22+8+finite(m.leadership));
 const initiative=round(s.command*.42+s.intrigue*.25+12+finite(m.initiative));
 const discipline=round(s.command*.46+s.stewardship*.24+13+finite(m.discipline));
 const aggression=round(40+s.prowess*.16+(finite(m.driveWar)*.4)+finite(m.aggression));
 const values={
  assault:round(aggression*.55+s.prowess*.23+finite(m.offense)),
  hold:round(discipline*.56+leadership*.26+finite(m.defense)),
  maneuver:round(initiative*.45+s.command*.35+finite(m.mobility)),
  regroup:round(leadership*.45+discipline*.43-stress*.12)
 };
 const preference=Object.keys(values).sort((a,b)=>values[b]-values[a])[0];
 return {
  schema:"aod.commander.v1",personId:person.id,name:String(person.name??""),realm:person.realm??null,rank:person.rank??null,alive:person.alive!==false,
  traits:Array.isArray(person.traits)?[...new Set(person.traits.filter(x=>typeof x==="string"))]:[],
  skills:{...s},stress,leadership,initiative,discipline,aggression,
  tacticalTendencies:values,preferredPosture:preference
 };
}
