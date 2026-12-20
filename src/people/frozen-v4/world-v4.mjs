import {dispatchV4,realmKey,relation,chronicle,kinOf} from "./commands.mjs";
import {normalizeV4Traits} from "./society-ai.mjs";
const stem=["연","온","윤","목","사","담","백","우","해","두","가","명","추","서","단","호","경","미","루","진","소","율","자","라","하","마","비","원","선","지","유","황","은","기","국","랑","도","묵","미","우","창","위","을","고","솔","림","설","수"];
const tail=["진","마","선","비","담","서","온","단","름","란","현","하","지","윤","겸","수"];
export const factions={goguryeo:"고구려",baekje:"백제",silla:"신라",gaya:"가야",yan:"후연",wa:"왜","northern-yan":"북연","eastern-jin":"동진","east-buyeo":"동부여"};
const culture=Object.keys(factions).slice(0,6);
export function randomV4(s){
 let t=s.rng|0;if(!t)t=0x5e99;
 t^=t<<13;t^=t>>>17;t^=t<<5;
 return (s.rng=t>>>0)/4294967296;
}
export const characterTraitLabels=Object.freeze({
 loyal:"충직",cautious:"신중",ambitious:"야심",just:"공정",diplomatic:"외교적",pragmatic:"실용적",jealous:"질투",generous:"관대",
 compassionate:"자애",callous:"냉담",greedy:"탐욕",sadistic:"잔혹",deceitful:"기만",trusting:"잘 믿음",paranoid:"의심",straightforward:"직설",
 honest:"정직",diligent:"근면",lazy:"게으름",patient:"인내",impatient:"조급",calm:"침착",wrathful:"다혈질",brave:"용감",
 craven:"겁이 많음",vengeful:"복수심",forgiving:"너그러움",humble:"겸손",arrogant:"오만",stubborn:"고집",gregarious:"사교적",shy:"수줍음"
});
const npcTraitPool=Object.keys(characterTraitLabels);
const conflictPairs=[["compassionate","callous"],["generous","greedy"],["deceitful","honest"],["trusting","paranoid"],["diligent","lazy"],["patient","impatient"],["calm","wrathful"],["brave","craven"],["vengeful","forgiving"],["humble","arrogant"],["gregarious","shy"]];
function defaultTraits(base,id){
 // Do not advance the old random stream just to distribute traits.
 let v=19;for(const c of id)v=(v*31+c.codePointAt(0))>>>0;
 const extra=Array.from({length:1+(v%3)},(_,i)=>npcTraitPool[((v>>>i*6)+i)%npcTraitPool.length]);
 const list=normalizeV4Traits([base,...extra]);
 return list.filter((t,i)=>!conflictPairs.some(pair=>pair.includes(t)&&list.slice(0,i).includes(pair.find(x=>x!==t))));
}
export function createSociety({seed=400,people=96,startYear=400,historicalScenario=false,customCharacter=null,choiceDemo=false}={}){
 const n=Math.max(24,Math.min(800,Number(people)||96));
 const s={format:"aod-v4",version:1,startYear:Number(startYear)||400,month:0,rng:Number(seed)>>>0,next:1,
   playerId:"observer",people:{},houses:{},titles:{},estates:{},factions,diplomacy:{},relations:{},secrets:{},claims:[],rebellions:[],
   queue:[],chronicle:[],ai:{last:{}},cooldowns:{},seen:{},tokens:{},facts:{},pending:null,commands:[],
   counters:{marriages:0,births:0,deaths:0,successions:0,rebellions:0,decisions:0,v3:0,v4:0},maxPopulation:Math.max(n*2,160),
   names:tail,traits:["loyal","cautious","ambitious","just","diplomatic","pragmatic","jealous","generous"]};
 const rand=()=>randomV4(s),ints=(lo,hi)=>lo+Math.floor(rand()*(hi-lo+1));
 function person(id,name,h,rank,age,sex,extra={}){
  return s.people[id]={id,name,house:h.id,faction:h.faction,rank,alive:true,born:-age*12-ints(0,11),sex,
    parents:[],spouse:null,liege:null,home:h.home,gold:ints(36,114),prestige:ints(5,55),
    influence:rank==="king"?94:rank==="lord"?ints(43,75):ints(9,43),legitimacy:ints(42,80),stress:ints(0,29),ambition:ints(20,88),loyalty:ints(25,88),
    traits:defaultTraits(s.traits[ints(0,7)],id),skills:Object.fromEntries(["diplomacy","intrigue","command","stewardship"].map(k=>[k,ints(24,85)])),...extra};
 }
 const hs=Math.floor(n/4);
 for(let i=0;i<hs;i++){
  const id="h"+i,house=s.houses[id]={id,name:stem[i%stem.length]+(i>=stem.length?String(1+Math.floor(i/stem.length)):""),faction:culture[i%6],home:"e"+i,births:0};
  const e=s.estates[house.home]={id:house.home,name:house.name+"가의 고을",grain:ints(36,93),stability:ints(48,85),wealth:ints(25,65),
    terrain:i%3===0?"river":"plains",coast:i%3===0,border:i%3===0?culture[(i+1)%6]:null,owner:id+"a"};
  const a=person(id+"a",house.name+tail[i%16],house,i<6?"king":"lord",ints(40,54),"m",{title:"t"+i});
  const b=person(id+"b",house.name+tail[(i+5)%16],house,"courtier",ints(36,47),"f");
  a.spouse=b.id;b.spouse=a.id;
  const c=person(id+"c",house.name+tail[(i+9)%16],house,"courtier",ints(18,19),i%2===0?"m":"f",{parents:[a.id,b.id]});
  const d=person(id+"d",house.name+tail[(i+12)%16],house,"child",ints(4,14),i%2===0?"f":"m",{parents:[a.id,b.id]});
  if(i>=6)a.liege="h"+(i%6)+"a";
  for(const p of [b,c,d])p.liege=a.id;
  s.titles[a.title]={id:a.title,estate:e.id,holder:a.id,rank:a.rank,name:e.name+" 작위",version:1};
  for(const x of [a,b,c,d])for(const y of [a,b,c,d])if(x!==y)s.relations[x.id+"|"+y.id]={opinion:ints(12,82),loyalty:ints(32,85),grudge:ints(0,14)};
  if(i>=6)s.relations[a.id+"|"+a.liege]={opinion:ints(-65,75),loyalty:ints(12,88),grudge:ints(0,40)};
 }
 for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){
   const k=realmKey(culture[i],culture[j]);
   s.diplomacy[k]={status:(i===0&&j===4)?"war":(i===1&&j===2)?"tense":(i===3&&j===5)?"allied":"neutral",score:ints(-10,26)};
 }
 const h=s.houses.h0;
 person(s.playerId,"왕실 기록관",h,"observer",33,"f",{home:h.home,liege:"h0a",influence:53});
 for(const a of Object.values(s.people)){
  if(a.alive&&a.id!=="observer"&&a.faction==="goguryeo")s.relations[a.id+"|observer"]={opinion:ints(-20,63),loyalty:50,grudge:5};
 }
 if(s.startYear===400){s.people.h0a.historicalId="gwanggaeto";s.people.h0a.name="광개토대왕";s.facts.sillaUnderPressure=true;s.facts.gayaIronTrade=true;}
 if(s.startYear===642&&historicalScenario){
   const king=s.people.h0a,yeon=s.people.h6a??s.people.h0c,observer=s.people.observer;
   king.name="영류왕";king.historicalId="yeongnyu";yeon.name="연개소문";yeon.historicalId="yeon-gaesomun";yeon.influence=85;
   yeon.liege=king.id;observer.influence=64;observer.rank="lord";
   s.relations[yeon.id+"|observer"]={opinion:71,loyalty:50,grudge:0,friend:true};
   s.facts.courtCrisis=true;s.facts.successionDispute=true;
 }
 if(s.startYear===417&&historicalScenario){
   const king=s.people.h1a,haegu=s.people.h7a??s.people.h1c;
   king.name="전지왕";king.historicalId="jeonji";king.gold=Math.max(9,king.gold);
   haegu.name="병관좌평 해구";haegu.historicalId="haegu";haegu.liege=king.id;
   s.playerId=king.id;s.facts.baekjeDrought417=true;s.facts.saguFortCommissioned417=true;
 }
 if(s.startYear===501&&historicalScenario){
   const king=s.people.h1a,baekga=s.people.h7a;
   if(baekga){
    king.name="무령왕";king.historicalId="muryeong";
    baekga.name="좌평 백가";baekga.historicalId="baekga";baekga.liege=king.id;baekga.influence=Math.max(56,baekga.influence);
    s.estates[baekga.home].name="가림성";s.playerId=baekga.id;s.facts.garimRevoltGrounds=true;
   }
 }
 if(s.startYear===479&&historicalScenario){
   const h=s.people.h3a, guestHouse=s.houses.h5;
   const envoy=person("southern-qi-envoy","남제 사절",guestHouse,"envoy",41,"m");
   h.historicalId="haji";h.name="가라왕 하지";s.playerId=h.id;
   envoy.name="남제 사절";envoy.faction="southern-qi";envoy.rank="envoy";envoy.title=null;
   s.factions={...s.factions,"southern-qi":"남제"};
   s.diplomacy[realmKey("gaya","southern-qi")]={status:"neutral",score:18};
   s.relations[envoy.id+"|"+h.id]={opinion:17,loyalty:50,grudge:0};
   s.facts.garaDiplomaticChannelActive=true;
 }
 if(choiceDemo&&s.startYear===400){s.playerId="h6a";s.people.h12a.liege=s.playerId;}
 if(customCharacter&&s.playerId==="observer"&&s.startYear===400){
   if(customCharacter.role==="lord")s.playerId="h6a";
   const v=s.people[s.playerId];
   v.name=String(customCharacter.name??"").trim().slice(0,32)||v.name;
   v.traits=normalizeV4Traits(customCharacter.traits,{player:true});
 }
 return s;
}
export function cyclePeople(s,rng){
 const first=s.month%12===0;
 for(const p of Object.values(s.people)){
  if(!p.alive)continue;
  const age=Math.floor((s.month-p.born)/12);
  if(p.rank==="child"&&age>=16){
    p.rank="courtier";p.influence+=8;
    chronicle(s,{type:"family",actor:p.id,other:p.parents[0],title:p.name+"의 성년",text:"자기 이름으로 문서에 답할 수 있게 됐습니다.",scope:"known"});
  }
  if(first){
    const mortality=age<5?.005:age<45?.003:age<60?.016:age<73?.055:age<83?.135:.3;
    if(rng()<mortality&&p.id!==s.playerId){dispatchV4(s,{type:"death",actorId:p.id,system:true},rng);continue;}
    p.stress=Math.max(0,p.stress-5);p.gold=Math.min(250,p.gold+(p.title?16:6));
  }
  if(p.sex==="f"&&p.spouse&&p.alive&&!p.pregnant&&age>=20&&age<=39&&rng()<.022){
    dispatchV4(s,{type:"createPregnancy",actorId:p.id,otherId:p.spouse},rng);
  }
  if(first&&p.liege&&p.title){
    const r=s.relations[p.id+"|"+p.liege];
    if(r&&r.opinion<-35&&r.loyalty<38&&rng()<.05)dispatchV4(s,{type:"openRebellion",actorId:p.id,otherId:p.liege},rng);
  }
 }
 if(first){
  const adults=Object.values(s.people).filter(p=>p.alive&&!p.spouse&&p.id!==s.playerId&&Math.floor((s.month-p.born)/12)>=19&&Math.floor((s.month-p.born)/12)<=43);
  for(const a of adults){
    if(a.spouse||rng()>.18)continue;
    const mates=adults.filter(b=>!b.spouse&&b.sex!==a.sex&&b.id!==a.id&&b.faction===a.faction&&kinOf(s,a,b)==="none");
    const b=mates[Math.floor(rng()*mates.length)];
    if(b)dispatchV4(s,{type:"offerMarriage",actorId:a.id,otherId:b.id},rng);
  }
 }
 if(first)for(const e of Object.values(s.estates)){
   e.grain=Math.max(0,Math.min(150,e.grain+Math.round(rng()*32)-15));
   e.stability=Math.max(0,Math.min(100,e.stability+(e.grain>44?3:-4)));
 }
 if(s.startYear===400&&s.month>24)s.facts.sillaUnderPressure=false;
}
