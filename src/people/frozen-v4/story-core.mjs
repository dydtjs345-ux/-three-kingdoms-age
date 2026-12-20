const choice=(id,label,result,command,extra={})=>({id,label,result,command,...extra});
export const systemStories=[
 {id:"core-private-attraction",theme:"affair",secret:true,roles:["peer","foreign","vassal"],requires:{minOpinion:30,minAge:18,otherMinAge:18,needsMarriage:true},title:"닫힌 회랑의 두 사람",scene:"{visitor}과 나눈 이야기가 길어질수록, 밖에서 기다리는 집안 사람에게 무엇을 설명할지 어려워집니다.",choices:[
  choice("together","만나는 일을 두 사람의 비밀로 남긴다","두 사람만 전에 없던 약속을 알게 됐습니다.","beginAffair"),choice("end","더 만날 핑계는 만들지 않는다","관계는 바뀌지 않았습니다. 그 뒤로 같은 회랑에 오래 머물지는 않았습니다.","record")]},
 {id:"core-affair-review",system:true,theme:"affair",secret:true,roles:["any"],title:"예전에는 하지 않던 약속",scene:"{visitor}과의 비밀은 둘만 알지만, 함께할 미래에 관해서는 아직 말을 꺼내지 않았습니다.",choices:[
  choice("family","둘 사이 가족의 가능성을 받아들인다","두 사람은 당분간 다른 누구에게도 얘기하지 않기로 했습니다.","createPregnancy"),choice("part","관계를 끝내고 각자의 가족에게 돌아간다","비밀은 남았으나 둘의 관계는 여기서 끝났습니다.","endAffair"),choice("wait","오늘은 어느 쪽도 약속하지 않는다","결정은 없어도 기다리는 사람은 있습니다.","conceal")]},
 {id:"core-lineage-review",system:true,theme:"succession",secret:true,roles:["any"],title:"다른 글씨로 적힌 이름",scene:"아이의 출생 기록과 그때의 사적인 사정을 함께 아는 사람은 아직 많지 않습니다.",choices:[
  choice("proof","아이가 커도 확인할 수 있게 기록을 남긴다","증거는 더 모였지만 공개 문서는 아직 바뀌지 않았습니다.","investigate",{delay:180,next:"core-ward-claim"}),
  choice("protect","지금 아이의 생활과 법적 보호를 우선한다","비밀은 덮였습니다. 법적 보호나 친권은 이 선택만으로 바뀌지 않습니다.","conceal")]},
 {id:"core-ward-claim",system:true,theme:"succession",secret:true,roles:["any"],title:"어른이 된 아이의 자리",scene:"예전에 닫아 둔 기록을 읽을 사람이 이제 스스로 질문할 나이가 됐습니다. 출생과 상속은 같은 질문이 아닙니다.",choices:[
  choice("proof","증거를 공개하고 권리 심리를 청한다","혈통 문제는 공개됐지만 권리는 회의에서 다시 심리해야 합니다.","reveal",{delay:4,next:"core-claim-hearing"}),
  choice("quiet","그 기록과 상속 문제를 함께 꺼내지 않는다","이름이 알려지지 않았고 이전의 상속 문서는 이번에 바뀌지 않았습니다.","conceal")]},
 {id:"core-claim-hearing",theme:"succession",roles:["any"],title:"누가 그 집의 권리를 잇는가",scene:"이제 비밀보다 상속 문서의 빈칸이 문제입니다. 부유한 친족은 서열이 먼저라고 하고 다른 이들은 오래 맡아온 책임을 말합니다.",choices:[
  choice("claim","상속권을 공식 청구한다","청구가 기록됐습니다. 작위가 넘어간 것은 아닙니다.","claim",{delay:2,next:"core-claim-response"}),
  choice("mediate","상속과 부양 책임을 나누어 협상한다","한 번에 모든 것을 차지하지 않는 길을 찾기 시작했습니다.","mediation")]},
 {id:"core-claim-response",theme:"politics",roles:["vassal","liege","peer","kin"],title:"작위 문서 밖의 동맹",scene:"권리 심리 뒤 가문의 어른들이 자기 의견을 따로 전해 왔습니다. 집안마다 겉과 속의 지지가 같지는 않습니다.",choices:[
  choice("settle","공개 회의에서 양쪽 조건을 기록한다","권리는 아직 다투더라도 조정은 계속 열립니다.","mediation"),choice("rebel","직접 권한에 이의를 제기한다","법통 논쟁을 정치적 문제로 끌어올렸습니다.","openRebellion")]},
 {id:"core-general-glory",theme:"war",roles:["vassal","liege","peer"],requires:{minInfluence:32},title:"왕보다 먼저 불린 이름",scene:"{visitor}의 이름을 들으면 사람들이 먼저 전공을 말합니다. 조정은 공개적인 공로와 다음 권한을 같이 줄지 망설입니다.",choices:[
  choice("recognize","공로는 새기되 새 직위는 따로 논의한다","칭찬과 권력이 분리됐습니다. 이름은 계속 장부에 남습니다.","friendship",{delay:3,next:"core-glory-review"}),choice("contest","공로 분배에 다른 증인을 부른다","네 쪽의 말도 기록됐고 경쟁자의 관계도 달라졌습니다.","rivalry")]},
 {id:"core-glory-review",theme:"politics",roles:["vassal","liege","peer"],title:"칭찬보다 무거운 다음 자리",scene:"지난번 공로를 인정했지만 {visitor}의 다음 자리를 기다리는 사람들이 이제 청원합니다.",choices:[
  choice("appoint","권한을 글로 제한하고 함께 의논한다","다른 집들의 불만도 회의에서 들었습니다.","mediation"),choice("plot","공식 승부 대신 비밀 모의에 기댄다","공개 기록에는 의도가 남지 않았습니다.","plot")]},
 {id:"core-plot-review",system:true,theme:"intrigue",secret:true,roles:["any"],title:"알려지지 않은 공모자",scene:"시도는 어긋났습니다. 아직 드러난 이름은 없고, 조정에 내놓을 증거부터 다툼입니다.",choices:[
  choice("proof","소문과 증거를 갈라 조사한다","의혹을 곧바로 공표하지 않고 확인부터 했습니다.","investigate",{delay:2,next:"core-plot-judgment"}),choice("quiet","조사 사실을 잠시 덮는다","당장 알려진 이름을 더 늘리지 않았습니다.","conceal")]},
 {id:"core-plot-judgment",theme:"intrigue",secret:true,roles:["any"],title:"증거에 찍힌 손도장",scene:"확인한 자료를 공개할지, 정치적 약속과 맞바꿀지 정해야 합니다.",choices:[
  choice("public","입증된 부분만 공표한다","모의의 배후가 공개됐지만 다른 사람을 자동 처벌하지는 않습니다.","reveal",{delay:1,next:"core-plot-terms"}),choice("bargain","비공개 합의를 시도한다","당장의 갈등은 줄었지만 자료가 입증한 사실은 공개되지 않았습니다.","mediation")]},
 {id:"core-plot-terms",theme:"politics",roles:["any"],title:"추궁 뒤의 빈 자리",scene:"공모자가 드러난 다음 날, 누구를 벌할지와 누가 잃은 자리를 맡을지가 하나의 문제처럼 얽혀 있습니다.",choices:[
  choice("punish","권한 안에서 책임을 묻는다","처분은 기존 권한의 범위에 따라 달라집니다.","punish"),choice("compromise","충성 약속과 한시 격리를 협상한다","직책을 자동으로 빼앗지 않고 조정에 남을 조건을 정했습니다.","mediation")]},
 {id:"core-family-match",theme:"marriage",roles:["peer","foreign"],requires:{minAge:18,otherMinAge:18,bothSingle:true},title:"두 사람이 비워 둔 이름",scene:"{visitor}과의 혼인 제안에 가장 가까운 사람들마저 두 사람 모두 원하느냐고 묻습니다.",choices:[
  choice("offer","혼인을 제안하고 상대가 답하도록 둔다","상대의 동의가 있어야만 혼인이 성립합니다.","offerMarriage"),
  choice("wait","지금은 만남을 더 이어간다","정해진 혼인은 없지만 서로의 뜻을 들었습니다.","friendship")]},
];
