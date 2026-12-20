/** Deterministic encounter choice scoring and bounded NPC scheduling. */
const finite=(x,d=0)=>Number.isFinite(x)?x:d;
const cap=(x,a,b)=>Math.max(a,Math.min(x,b));
const str=x=>String(x??"").toLowerCase();
const traitsOf=p=>new Set(Array.isArray(p?.traits)?p.traits.map(str):Object.keys(p?.traits??{}).filter(k=>p.traits[k]).map(str));
export function normalizeV4Traits(raw,{player=false}={}){
 const values=Array.isArray(raw)?raw:raw&&typeof raw==="object"?Object.keys(raw).filter(k=>raw[k]):[];
 const unique=[...new Set(values.filter(x=>typeof x==="string").map(x=>x.trim().toLowerCase()).filter(Boolean))];
 return player?unique:unique.slice(0,3);
}
// Trait preferences modify choice selection, never eligibility, public visibility, or effects.
const personalityRules=[
 [/gift|share|donat|support|mercy|protect|forgive|aid|구휼|기부|용서/, {generous:1.28,compassionate:1.3,callous:-1.1,greedy:-.95,sadistic:-1.1}],
 [/bribe|spy|plot|scheme|secret|covert|private|leverage|밀서|공작/, {deceitful:1.27,trusting:-.56,paranoid:.55,straightforward:-.85}],
 [/audit|investigate|inspect|verify|public|oath|truth|조사|검증/, {honest:.75,paranoid:1.03,diligent:.61,lazy:-.82}],
 [/wait|defer|listen|study|delay|regroup|조율|기다/, {patient:1.38,impatient:-1.55,calm:.57,wrathful:-.51}],
 [/threat|punish|arrest|duel|seize|attack|execute|demand|강경|압박/, {brave:.78,craven:-1.08,sadistic:.85,calm:-.74,vengeful:1.04,forgiving:-1.07}],
 [/accept|concede|retreat|decline|avoid|withdraw|양보|거절/, {humble:.58,arrogant:-1.02,craven:.68,stubborn:-.78}],
 [/feast|host|invite|visit|embassy|banquet|연회|사절/, {gregarious:1.13,shy:-1.10,temperate:-.30,gluttonous:.36}]
];
function preferenceDelta(traits,token){
 let n=0;
 for(const [re,scores] of personalityRules)if(re.test(token))for(const t of traits)n+=finite(Object.hasOwn(scores,t)?scores[t]:0);
 return cap(n,-3.5,3.5);
}
const eligible=(p,w)=>p&&p.alive!==false&&p.dead!==true&&finite(p.age,Number.isFinite(p.born)?Math.floor((w.month-p.born)/12):p.adult===true?16:0)>=16&&p.adult!==false;
const rows=w=>w.people instanceof Map?[...w.people]:Object.entries(w.people??{});
const get=(w,id)=>w.people instanceof Map?w.people.get(id):Object.hasOwn(w.people??{},id)?w.people[id]:undefined;
const entries=xs=>Array.isArray(xs)?typeof xs[0]==="string"?[xs]:xs:xs&&typeof xs==="object"?[xs]:[];
const own=(o,k)=>Object.hasOwn(o,k)?o[k]:undefined;
function commandShape(c){
 if(!Array.isArray(c))return {key:str(c?.field??c?.stat??c?.type??c?.op??c?.command),target:c?.target??c?.who,n:finite(c?.delta??c?.amount??c?.value)};
 return c[0]==="add"?{key:str(c[2]),target:c[1],n:finite(c[3])}:{key:str(c[0]),target:c[1],n:finite(c[1],finite(c[2]))};
}
export function scoreV4Choice(state,ctx,event,option){
 const a=ctx?.actor??{},b=ctx?.other??{},traits=traitsOf(a);
 const skill=k=>cap((finite(a.skills?.[k]??a[k],50)-50)/50,-1,1);
 const liking=cap(finite(ctx?.opinion)/75,-1,1);
 const grudge=cap(finite(ctx?.grudge)/100,0,1);
 const loyalty=cap((finite(ctx?.loyalty,50)-50)/50,-1,1);
 const stress=cap(finite(a.stress)/100,0,1);
 const influence=cap(finite(a.influence,50)/100,0,1);
 const ambition=cap(finite(a.ambition,traits.has("ambitious")?85:45)/100,0,1);
 const kin=ctx?.kin&&ctx.kin!=="none";
 const status=str(ctx?.status?.id??ctx?.status??ctx?.authority), enemy=/war|hostile|rival/.test(status);
 const theme=[event?.theme,event?.category,event?.tags,event?.id,option?.intent,option?.command,option?.id,option?.tags].flat().map(str).join(" ");
 let score=finite(option?.ai)*.65+finite(option?.weight,1)*.08;
 for(const t of traits)score+=finite(option?.aiTraits?.[t])*.55;
 const choiceIntent=[option?.id,option?.intent,option?.command,option?.tags].flat().map(str).join(" ");
 score+=preferenceDelta(traits,choiceIntent);
 const relational=/(gift|aid|protect|support|marry|marriage|guardian|mediation|reconcile|mercy|honou?r|defend|forgive|exempt|share|협력|지원|보호|약속)/.test(theme);
 const coercive=/(threat|punish|rivalry|claim|rebellion|arrest|demand|seize|duel|war|attack|execute|accus|압박|징벌)/.test(theme);
 const covert=/(plot|spy|private|leverage|secret|bribe|scheme|공작|밀서)/.test(theme);
 const civil=/(audit|inspect|harvest|grain|trade|tax|ledger|soil|warehouse|장부|곡물|세금)/.test(theme);
 if(relational)score+=.6+liking*.9+loyalty*.5+(kin?.85:0)+skill("diplomacy")*.7+(traits.has("kind")?.45:0);
 if(coercive)score+=skill("command")*.8+ambition*.55-liking*.70-loyalty*.3+(enemy?.42:0)-(kin?.68:0)+grudge*.74+(traits.has("wrathful")?.65:0);
 if(covert)score+=skill("intrigue")*1.1+ambition*.42+influence*.35-(traits.has("honest")?.70:0);
 if(civil)score+=skill("stewardship")*.80+(traits.has("diligent")?.42:0);
 if(/investigate|inspect|audit|truth|public/.test(theme)&&traits.has("just"))score+=.68;
 if(/wait|listen|rest|delay|step.?back/.test(theme))score+=stress*.72-ambition*.31;
 const all=[...entries(option?.effects),...entries(option?.commands)];
 if(/pay|relief/.test(str(option?.command)))score-=a.gold<28?1.8:0.36;
 if(/conceal|reconcile/.test(str(option?.command)))score+=stress*.45;
 for(const cmd of all){
  const {key,target,n}=commandShape(cmd);
  const x=cap(n,-40,40);
  if(key==="opinion")score+=x*(.042+liking*.013+(kin?.017:0));
  else if(key==="loyalty")score+=x*(.047+(loyalty<0?.016:0));
  else if(key==="stress")score-=x*(.026+stress*.067);
  else if(key==="prestige"||key==="influence"||key==="legitimacy")score+=x*(.047+ambition*.041);
  else if(key==="gold"||key==="grain"){
   const balance=finite(key==="gold"?a.gold:ctx?.estate?.grain,50);
   score+=x*(.037+(balance<20?.028:0))*(target==="other"?(kin||liking>.35?.42:.08):1);
  }else if(key==="stability"||key==="wealth")score+=x*.062;
  else if(key==="diplomacy")score+=x*(.04+skill("diplomacy")*.012);
  else if(/support|gift|alliance|reconcile/.test(key))score+=.45+liking*.42+(kin?.3:0);
  else if(/hostility|rival|arrest|betray|scheme/.test(key))score+=.10+ambition*.45-liking*.5-(kin?.42:0);
 }
 const difficulty=option?.check;
 if(difficulty&&["diplomacy","intrigue","command","stewardship"].includes(difficulty.skill))score+=skill(difficulty.skill)*.9;
 if(b.alive===false&&all.some(c=>commandShape(c).target==="other"))score-=1.5;
 return score;
}
function monthStamp(state){
 const m=Math.trunc(finite(state.month,0));
 return Number.isFinite(state.year)&&m>=0&&m<12?Math.trunc(state.year)*12+m:m;
}
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const rankWeight={king:5,ruler:5,royal:4,prince:4,powerful:4,lord:2.6,noble:2.2,vassal:1.6,officer:1.45};
export function scheduleSociety(state,{budget=24}={}){
 const limit=Math.max(0,Math.trunc(finite(budget,24)));
 if(!limit)return [];
 if(!state.ai||typeof state.ai!=="object"||Array.isArray(state.ai))state.ai={};
 if(!state.ai.last||typeof state.ai.last!=="object"||Array.isArray(state.ai.last))state.ai.last=Object.create(null);
 const last=state.ai.last,m=monthStamp(state);
 const candidates=rows(state).map(([key,p])=>[String(key),p]).filter(([id,p])=>id!==String(state.playerId??state.player??"player")&&eligible(p,state)&&own(last,id)!==m).map(([id,p])=>{
  const previous=finite(own(last,id),-Infinity);
  const ageScore=previous===-Infinity?12:cap(m-previous,0,12);
  return {id,previous,score:(rankWeight[str(p.rank)]??0)+cap(finite(p.influence)/25,0,4)+cap(finite(own(state.ai.priority??{},id)),0,5)+ageScore*.42};
 });
 const order=(a,b)=>a.previous-b.previous||cmp(a.id,b.id);
 candidates.sort(order);
 const selected=candidates.splice(0,Math.min(candidates.length,Math.ceil(limit/2)));
 candidates.sort((a,b)=>b.score-a.score||order(a,b));
 selected.push(...candidates.slice(0,limit-selected.length));
 for(const {id} of selected)Object.defineProperty(last,id,{value:m,writable:true,configurable:true,enumerable:true});
 return selected.map(c=>c.id);
}
const indexes=new WeakMap();
export function invalidateSocietyIndex(state){indexes.delete(state);}
function societyIndex(state){
 const stamp=monthStamp(state), pool=state.people;
 const count=pool instanceof Map?pool.size:null;
 const prior=indexes.get(state);
 if(prior?.stamp===stamp&&prior.pool===pool&&prior.count===count)return prior;
 const ids=rows(state).map(([id])=>String(id)).sort(cmp);
 const value={stamp,pool,count,ids,historical:ids.filter(id=>get(state,id)?.historicalId)};
 indexes.set(state,value);
 return value;
}
export function selectV4Anchors(state,{historyOnly=false}={}){
 const index=societyIndex(state);
 return (historyOnly?index.ids:index.historical).filter(id=>eligible(get(state,id),state));
}
export function selectV4Partner(state,actorId,rng=()=>.5){
 const id=String(actorId), a=get(state,id);
 if(!eligible(a,state))return null;
 const player=String(state.playerId??state.player??"player");
 const close=new Set([...(a.family??[]),...(a.parents??[]),...(a.spouses??[]),...(a.children??[]),a.spouse].filter(Boolean).map(String));
 const ids=societyIndex(state).ids;
 const w=(b,p)=>1+(close.has(b)?3:0)+(a.faction!=null&&a.faction===p.faction?2:0)+(a.liege===b||p.liege===id?3:0);
 const candidate=(b,p)=>b!==id&&eligible(p,state)&&(b!==player||close.has(b)||a.liege===b||p.liege===id);
 let sum=0;
 for(const b of ids){const p=get(state,b);if(candidate(b,p))sum+=w(b,p);}
 let draw=cap(finite(rng(),.5),0,1)*sum, last=null;
 for(const b of ids){
  const p=get(state,b);if(!candidate(b,p))continue;
  last=b;draw-=w(b,p);
  if(draw<0)return b;
 }
 return last;
}
