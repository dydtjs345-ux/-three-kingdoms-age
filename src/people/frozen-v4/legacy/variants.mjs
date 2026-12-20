/** Narrative routes vary a real pressure and the counterpart's temperament, not their random name. */
export const PRESSURES = [
 {id:"routine", label:"보통의 날", line:"정해진 기한은 없지만 먼저 꺼낸 말은 두 사람 모두에게 남습니다."},
 {id:"scarcity", label:"빠듯한 곳간", line:"남은 양식을 누구에게 얼마나 배정할지가 이 일의 조건이 됐습니다. 말보다 비용을 먼저 셈하는 눈이 있습니다."},
 {id:"witnesses", label:"모두가 지켜보는 자리", line:"같은 결론이라도 누가 보는 앞에서 답하느냐에 따라, 고을에 돌아갈 이야기가 달라집니다."},
 {id:"precedent", label:"다음번의 선례", line:"오늘 한 집에 한 약속을 다음에도 지킬 수 있느냐고 서기관이 묻습니다. 기록할 범위부터 정해야 합니다."},
 {id:"confidence", label:"둘 사이의 이야기", line:"{visitor}은 첫 대답만큼은 두 사람만 아는 채로 남겨 달라고 합니다."},
];
const goldV=n=>["add","actor","gold",n],legV=n=>["add","actor","legitimacy",n],fameV=n=>["add","actor","prestige",n],stressV=n=>["add","actor","stress",n],
 calmV=n=>["add","estate","stability",n],wealthV=n=>["add","estate","wealth",n],opV=n=>["opinion",n],loyV=n=>["loyalty",n],dipV=n=>["diplomacy",n];
const opt=(label,result,effects,when={},ai=0)=>({id:"context-route",label,result,effects,when,ai});
/** Each non-base cell gets an authored additional choice and a material cost or benefit. */
export const ROUTES = [
 {id:"measured",label:"실리",hook:"{visitor}은 주고받을 몫을 먼저 정하려 합니다.", rows:[
  null,
  opt("지금 쓸 몫에 상한을 정한다","돈을 조금 들여 구멍부터 막았습니다. 추가 요청은 이후에 따로 세기로 했습니다.",[goldV(-5),calmV(3),opV(2)],{minGold:5},6),
  opt("셈에 밝은 두 증인에게 비용을 보여준다","돈 쓴 까닭을 둘이 같은 말로 설명할 수 있게 됐습니다. 원래 분쟁의 답은 아직 열려 있습니다.",[legV(4),opV(2),stressV(2)],{},5),
  opt("이번 일의 상한만 문서에 남긴다","다음 일을 묶지 않는다는 문장으로 지금의 부담을 제한했습니다.",[legV(3),wealthV(2),opV(-2)],{},6),
  opt("서면으로 몫만 건네고 밖에는 내놓지 않는다","서로의 계산은 맞았으나 여러 사람이 함께 확인할 근거는 줄었습니다.",[opV(5),legV(-2)],{},6)
 ]},
 {id:"deliberate",label:"신중",hook:"{visitor}은 급히 도장을 찍느니 의무 한 줄을 놓치지 않는 쪽을 택할 사람입니다.",rows:[
  opt("먼저 확인할 사실 셋을 적는다","당장 승낙한 것은 없지만 양쪽이 같은 사실부터 확인하게 됐습니다.",[opV(3),stressV(-3),legV(1)],{},5),
  opt("장부를 확인할 때까지 의무를 유예한다","급한 지출은 없었습니다. 기다리는 집은 저녁을 한 번 더 견뎌야 합니다.",[opV(-2),stressV(-4),calmV(-2)],{},5),
  opt("공개 자리에는 결정 시각만 알린다","결과를 서두르지 않고 다음 답은 공개적으로 하겠다고 했습니다.",[legV(4),calmV(-3),opV(1)],{},5),
  opt("한 계절만 유효한 시험 약속을 적는다","답은 바뀔 수 있습니다. 그 말 덕에 영구적인 의무부터 걱정할 필요는 없어졌습니다.",[legV(3),opV(4),wealthV(-2)],{},6),
  opt("상대가 먼저 말을 고르도록 시간을 준다","서로 화부터 내지는 않았습니다. 기록을 미뤄 밖에서는 여전히 추측이 돕니다.",[opV(6),stressV(-4),legV(-2)],{},6)
 ]},
 {id:"principled",label:"원칙",hook:"{visitor}은 자기 몫이 줄어도, 다른 사람에게 같은 기준을 써야 한다고 믿습니다.",rows:[
  opt("당사자 둘에게 같은 발언 시간을 준다","누구의 부탁이라고 더 짧게 듣지는 않았습니다. 평결 대신 절차를 기록했습니다.",[legV(5),opV(2),stressV(2)],{},6),
  opt("지금 남은 양만큼 누구에게나 같은 한도를 둔다","힘 있는 집도 같은 상한을 받아들였습니다. 원래 먼저 올 차례라고 하던 집은 못마땅해합니다.",[calmV(4),opV(-4),legV(4)],{},7),
  opt("찬성·반대 이유를 같은 판에 기록한다","하루 승자는 나오지 않았습니다. 대신 나중에 어느 쪽도 자기 말이 지워졌다고 할 수 없게 됐습니다.",[legV(6),fameV(2),opV(-2)],{},7),
  opt("이미 같은 일을 겪은 가문의 기록을 먼저 찾는다","새 은혜를 준 것이 아니라 같은 경우를 같은 방식으로 다룬다는 답을 보냈습니다.",[legV(6),wealthV(-2),stressV(2)],{},7),
  opt("사정은 비공개로 듣고 기준만 공개한다","이름은 드러내지 않았지만 누구에게 같은 규칙이 적용될지는 분명해졌습니다.",[opV(4),legV(4),stressV(3)],{},6)
 ]},
 {id:"steadfast",label:"의리",hook:"{visitor}에게 오래된 관계는 오늘 얻을 몫만으로 헤아릴 수 없는 일입니다.",rows:[
  opt("결정하기 전에 이미 지킨 약속을 확인한다","동의하지 않은 부분은 남았으나, 오래 지켜온 몫을 부정하지는 않았습니다.",[opV(6),stressV(-2),loyV(2)],{},6),
  opt("가장 급한 부담만 내 몫에서 나눈다","곳간을 통째로 열지 않았지만 과거 약속으로 고마움을 산 집에 손을 내밀었습니다.",[goldV(-8),opV(8),loyV(3)],{minGold:8},8),
  opt("상대의 지난 공을 먼저 공개 기록한다","영예는 상대가 얻었습니다. 오늘의 어려운 결정까지 빚으로 바뀌지는 않았습니다.",[opV(6),legV(-2),fameV(2),loyV(2)],{},6),
  opt("예전 관계의 책임만 적고 다른 집으로 넓히지 않는다","남은 관계는 지켰습니다. 이것을 천하의 약속이라고 부르지 않기로 했습니다.",[opV(6),legV(1),loyV(2)],{},7),
  opt("둘만 알고 지킬 수 있는 부분만 약속한다","네 말은 믿겠으나 남들이 확인할 기록은 없다고 서로 인정했습니다.",[opV(9),stressV(-3),legV(-3)],{},8)
 ]},
 {id:"aspiring",label:"야망",hook:"{visitor}은 이 일의 실익만큼이나, 나중에 누구의 이름으로 기억될지도 생각합니다.",rows:[
  opt("공로는 나누되 결정 책임은 네 이름으로 적는다","성과가 나면 네 이름이 남고, 나빠져도 그 기록은 바뀌지 않습니다.",[fameV(5),opV(-2),stressV(4)],{},7),
  opt("가장 작은 비용으로 눈에 띄는 몫만 먼저 한다","보여줄 결과는 생겼지만, 우선순위에 들지 못한 집에서는 불평이 올라왔습니다.",[goldV(-6),fameV(5),calmV(-4)],{minGold:6},7),
  opt("공개 자리에서 새 기준을 발의한다","고을은 네 이름을 기억합니다. 남들도 기록을 갖고 다음에 약속을 따질 수 있습니다.",[fameV(6),legV(2),stressV(5)],{},8),
  opt("정책으로 격상하자고 청한다","기대는 커졌습니다. 이번 사건의 권리가 실제로 넓어진 것은 아닙니다.",[fameV(6),opV(3),legV(-3)],{},8),
  opt("사적인 도움의 공은 넘기고 다음 공개 역할을 구한다","도움은 드러나지 않았습니다. 다음 역할을 누구에게 줄지는 아직 열려 있습니다.",[opV(5),fameV(2),stressV(2)],{},6)
 ]},
 {id:"conciliating",label:"조정",hook:"{visitor}은 이기는 대답보다 나중에 다시 같은 자리에 앉을 대답을 찾습니다.",rows:[
  opt("서로 같다고 인정한 부분만 먼저 서명한다","차이는 남았지만 다시 대화할 한 문장을 확보했습니다.",[opV(6),dipV(2),stressV(-2)],{},7),
  opt("양쪽이 작은 몫만 내도록 기준을 낮춘다","해결 규모는 작아졌지만 부담 때문에 먼저 떠나는 사람은 없었습니다.",[calmV(3),opV(5),wealthV(-2)],{},6),
  opt("승자 없이 양쪽 이유를 공동 발표한다","시끄러운 자리에서도 누구 한쪽을 모욕하지 않자, 다시 의논할 길이 남았습니다.",[calmV(5),opV(6),dipV(3),legV(-2)],{},7),
  opt("먼저 서로 양보할 부분만 새 문서에 적는다","규약을 처음부터 갈아엎지 않고 다음에 고칠 줄을 한 줄 남겼습니다.",[legV(3),opV(6),dipV(2),stressV(2)],{},7),
  opt("상대의 사정을 전할 수 있는 범위를 먼저 묻는다","둘의 신뢰는 올랐지만 공개석에서 아직 할 수 없는 말이 늘었습니다.",[opV(9),stressV(-2),legV(-2)],{},8)
 ]},
];
export function variantId(id,style="measured",pressure="routine"){
 return style==="measured"&&pressure==="routine"?id:id+"~"+style+"~"+pressure;
}
export function expandEncounters(roots){
 return roots.flatMap(e=>ROUTES.flatMap(r=>PRESSURES.map((p,i)=>{
  const id=variantId(e.id,r.id,p.id);if(id===e.id)return e;
  const j=r.rows[i];
  return {...e,id,rootId:e.id,variant:{style:r.id,pressure:p.id,styleLabel:r.label,pressureLabel:p.label},
   title:e.title+" · "+p.label+" / "+r.label,
   contextLine:r.hook+" "+p.line,
   choices:[...e.choices,j],
  };
 })));
}
function styleOf(c) {
 if(ROUTES.some(x=>x.id===c.b.encounterStyle))return c.b.encounterStyle;
 for(const t of c.b.traits??[]){
  const q={cautious:"deliberate",just:"principled",loyal:"steadfast",ambitious:"aspiring",diplomatic:"conciliating",pragmatic:"measured"}[t];
  if(q)return q;
 }
 return "measured";
}
function pressureOf(w,c){
 // Overrides are reserved for a measured demo or authority in an explicit campaign snapshot.
 const explicit=w.encounterSignals?.[c.e.id]?.[c.a.id];
 if(PRESSURES.some(x=>x.id===explicit))return explicit;
 if(c.e.grain<=30||c.a.gold<=40)return "scarcity";
 if(c.e.stability<=38||(c.a.legitimacy<=38&&c.authority!=="foreign"))return "witnesses";
 if(c.personal==="family"||c.personal==="spouse"||c.personal==="friend"){
  if(c.opinion!=null&&c.opinion>=42)return "confidence";
 }
 if(c.authority==="vassal"||(c.authority==="foreign"&&c.realmStatus==="truce"))return "precedent";
 return "routine";
}
export function concreteEncounter(w,ctx,root,byId){
 return byId.get(variantId(root.id,styleOf(ctx),pressureOf(w,ctx)))??root;
}
