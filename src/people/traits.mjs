// 독립 창작 특성: 각 행은 id | 이름 | 생성 비용 | 게임 내 성향/설명 | 실제 증감 값.
export const CATEGORIES=Object.freeze({
 personality:"성격",innate:"선천적",genetic:"유전",education:"교육",acquired:"후천적",
 health:"건강",lifestyle:"생활 방식",combat:"전투·지휘관"
});
const keys={
 d:"diplomacy",i:"intrigue",c:"command",s:"stewardship",l:"learning",p:"prowess",
 f:"fertility",h:"health",t:"stress",o:"opinion",dp:"drivePolitics",dd:"driveDiplomacy",dr:"driveRomance",
 de:"driveEducation",ds:"driveEstate",di:"driveIntrigue",dw:"driveWar",a:"offense",b:"defense",m:"mobility",
 le:"leadership",n:"initiative",q:"discipline",g:"aggression",e:"encounter"
};
const rules=Object.freeze({
 personality:`
loyal|충직|4|한 번 맺은 군신 관계를 버리는 일이 드물다.|o4 dp5 di-5 q4
cautious|신중|3|사절의 대답을 기다린 뒤 위험한 결정을 내린다.|i2 dd5 dw-5 n-2
ambitious|야심|5|가문의 현재 작위에 만족하지 않고 다음 자리를 노린다.|dp9 i3 t3 di4
just|공정|5|가까운 집안이라도 기록과 증언을 먼저 대조한다.|o5 s2 dp5 di-4
diplomatic|외교적|6|적대하는 사람 사이에서도 말을 열어 갈 길을 찾는다.|d7 dd7 g-3
pragmatic|실용적|4|체면보다 지금의 물자와 명령 이행을 앞에 둔다.|s5 ds6 t-2
jealous|질투|0|가까운 사람이 다른 이를 따르는 일에 민감하다.|dr5 di5 t5 o-4
generous|관대|4|손해를 감수해도 곤경에 처한 이를 도우려 한다.|o6 dd3 ds-3
compassionate|자애|4|자기 집이 아니어도 배고픈 사람의 사정을 묻는다.|o7 dd4 dw-4 t1
callous|냉담|0|사람이 입은 상처를 정책 결정의 근거로 잘 삼지 않는다.|o-6 di5 t-4 s2
greedy|탐욕|0|작은 이득도 놓치지 않지만 인심을 잃기 쉽다.|s3 ds9 o-7 di2
sadistic|잔혹|0|징벌로 권위를 보이려 하며 협조를 얻기 어렵다.|g8 di5 o-9 d-4
honest|정직|4|손해를 보더라도 자기 말을 나중에 뒤집지 않는다.|o6 d3 di-8
deceitful|기만|3|자기 계획을 숨기고 상대의 허점을 늦게 드러낸다.|i7 di7 o-6
trusting|잘 믿음|1|새 사람의 호의를 먼저 받아들이고 배신을 늦게 의심한다.|dd5 dr4 i-5
paranoid|의심|2|뜻밖의 선물보다 누가 함께 보냈는지부터 확인한다.|i4 di5 t6 dd-5
straightforward|직설|2|돌려 말하지 않아 의도는 분명하나 손님이 섭섭할 수 있다.|n3 d-3 q2 o-2
diligent|근면|5|오래 걸리는 장부와 훈련도 끝을 내며 일을 쌓아 둔다.|s6 l3 ds7 t3
lazy|게으름|0|위급하지 않은 일을 뒤로 미루고 새 역할을 피한다.|s-7 ds-6 de-4 t-3
patient|인내|4|긴 갈등을 바로 끝내려 하지 않고 유리한 시점을 고른다.|t-5 de4 b5 n-2
impatient|조급|1|시간이 걸리는 일이라면 충분히 기다리지 못하고 먼저 나선다.|n5 dp3 t5 q-5
calm|침착|5|나쁜 소식 앞에서도 말과 행동의 순서를 흐트러뜨리지 않는다.|t-7 c3 q6
wrathful|다혈질|0|공개적인 모욕에 곧바로 반응해 갈등을 키울 수 있다.|g8 dw5 t6 d-5
brave|용감|6|몸을 사려야 할 때에도 책임을 피하려 하지 않는다.|p4 le6 dw6 t-3
craven|겁이 많음|0|상대가 강하면 체면을 버리고라도 물러설 길을 찾는다.|dw-8 le-5 t5 i2
vengeful|복수심|1|오래전 빚을 기억하고 즉시 풀리지 않는 원한도 품는다.|di8 g4 t3 o-4
forgiving|너그러움|3|사과를 들으면 오래된 원한보다 앞으로의 관계를 본다.|o6 dd4 di-5 t-2
humble|겸손|3|명예를 혼자 차지하기보다 공을 세운 이에게 돌린다.|o5 de3 dp-3
arrogant|오만|0|타인의 충고를 쉽게 받아들이지 않으며 앞자리를 원한다.|dp6 le2 o-6 d-4
stubborn|고집|1|한 번 정한 방침을 오래 밀지만 실패해도 바꾸기 어렵다.|q5 b3 n-3 dd-4
gregarious|사교적|5|낯선 사람을 모임에 불러 새로운 우정을 만들기 쉽다.|d5 dd5 dr5 t-2
shy|수줍음|0|여럿 앞에 나서는 일보다 글과 소수의 사귐을 편하게 여긴다.|l4 de4 dd-6 dr-4
temperate|절제|4|먹고 마시는 일보다 남겨 둘 몫과 기한을 생각한다.|h4 ds5 q3 t-2
gluttonous|탐식|0|접대에는 후하지만 잔칫상이 자주 과해진다.|o3 h-5 ds-4 dr1
curious|호기심|4|모르는 일을 들으면 건너편 사람에게도 직접 묻는다.|l5 de7 d2 e4
methodical|차근차근|4|일 순서를 미리 써 두고 급해도 한 단계씩 해결한다.|s5 ds5 q4 n-2
independent|자립|4|상관의 도움을 기다리기보다 자기 자원 안에서 해결한다.|dp4 ds3 n4 o-2
reclusive|은거 성향|1|공적인 노출을 피하고 사람 없는 곳에서 생각을 가다듬는다.|dd-7 dr-4 de5 t-4
idealistic|이상주의|2|당장의 편의보다 오래 지킬 만한 약속을 우선한다.|dp5 dd4 ds-4 t2
skeptical|회의적|3|좋아 보이는 제안이라도 아직 모르는 비용부터 적는다.|i4 ds3 dd-2 e-2
tenderhearted|여린 마음|1|결별과 다툼을 깊이 받지만 화해의 손길은 먼저 낸다.|dr6 dd3 t7 o4
`,
 innate:`
innate-balance|타고난 균형감|4|움직이는 발판에서도 중심을 빨리 되찾는다.|p5 m5
innate-quiet-voice|낮은 목소리|2|조용한 대화에서 상대가 말을 끝낼 때까지 기다린다.|d3 dd3
innate-resonant|울림 있는 목소리|4|먼 곳의 사람에게도 지시를 또렷하게 전한다.|c3 le6
innate-light-sleeper|얕은 잠|0|작은 소리에도 깨고 장기간의 불면에 취약하다.|i3 h-3 t4
innate-deep-sleeper|깊은 잠|3|짧은 휴식에도 회복하지만 뜻밖의 부름을 놓친다.|h5 t-5 n-2
innate-quick-ear|빠른 청각|3|일상의 작은 소리 차이를 먼저 구별한다.|i3 l2 n3
innate-sharp-vision|먼눈|5|먼 곳의 색과 움직임을 빨리 알아본다.|c3 p3 n5
innate-grip|단단한 악력|3|힘이 오래 가 수공 작업과 방패를 들기가 수월하다.|p4 b3
innate-long-breath|긴 호흡|4|한꺼번에 무리하지 않고 활동을 오래 유지한다.|h4 p3 m3
innate-flexible|유연한 몸|3|좁고 불편한 자세에서 동작을 쉽게 바꾼다.|p4 m4 a2
innate-coarse-skin|거친 피부|2|마찰에 강하지만 손끝으로 세밀한 결을 느끼기는 어렵다.|h3 p2 s-2
innate-fine-touch|섬세한 손끝|4|가는 실과 고르지 않은 표면을 손으로 알아본다.|l4 s4
innate-rapid-recovery|빠른 회복|6|오래 움직인 뒤에도 몸 상태를 빨리 되찾는다.|h8 t-3
innate-sensitive|예민한 감각|1|작은 표정과 냄새를 일찍 느끼지만 쉽게 피로해진다.|i4 d3 t5
innate-placid-pulse|고른 맥|4|갑자기 긴장하는 상황에도 몸 반응이 크지 않다.|t-6 q4
innate-thick-hair|숱 많은 머리|1|가문 안에서 기억하기 쉬운 외모를 지녔다.|o2 h1
innate-recognizable|뚜렷한 인상|3|한 번 만난 사람에게 오래 기억된다.|o4 d2 i-2
innate-plain-face|눈에 띄지 않는 인상|2|사람이 많은 곳에 있어도 쉽게 주목받지 않는다.|i4 o-2
`,
 genetic:`
gen-strong-frame|굵은 골격|6|집안에 보이는 튼튼한 체격이 격한 움직임에 유리하다.|h7 p6 m-2
gen-light-frame|가벼운 골격|4|몸이 가벼워 이동이 빠르지만 무거운 장비는 힘들다.|m7 p-2 h-2
gen-long-lived|장수 혈통|7|집안에서 기력이 오래가는 경향을 보인다.|h12 f2
gen-frail-line|허약 혈통|0|몸이 쉽게 기울어 회복에 더 많은 시간이 든다.|h-10 t3 f-4
gen-high-fertility|다산 혈통|6|집안에서 아이가 태어날 가능성이 상대적으로 높다.|f11 h1
gen-low-fertility|저출산 혈통|0|혼인 뒤에도 후계가 생기기까지 기다림이 길 수 있다.|f-12 t1
gen-keen-memory|오래가는 기억|6|처음 배운 이야기와 사람 이름을 오래 기억한다.|l8 de6 i2
gen-short-recall|짧은 기억|0|배운 내용의 순서를 보관하려면 자주 기록해야 한다.|l-6 de-3 s-2
gen-long-stride|넓은 보폭|4|평탄한 길을 달리거나 걸을 때 한 걸음이 길다.|m6 p3
gen-compact|낮은 중심|4|등짐을 지거나 거친 비탈에서 발이 안정적이다.|b4 p4 m1
gen-cold-adapted|추위에 강한 집안|4|추운 지방에 오래 머물러도 기력이 잘 꺾이지 않는다.|h6 b2
gen-heat-adapted|더위에 강한 집안|4|긴 더위에도 식사와 활동이 비교적 일정하다.|h5 m3
gen-scar-fast|상처 자국이 잘 남음|1|상처는 아물어도 흔적이 뚜렷해 이름과 얼굴이 같이 기억된다.|h1 o2 p-1
gen-weak-joints|약한 관절|0|오래 달리거나 무거운 갑옷을 입을 때 몸을 더 아껴야 한다.|h-6 p-5 m-5
gen-high-contrast|짙은 눈썹|1|같은 집안 사람이라는 말이 오가기 쉬운 눈매다.|o2
gen-dim-dark|어둠에 약한 눈|0|빛이 적으면 주위 형태를 늦게 알아본다.|n-5 i-3
gen-stable-blood|회복력이 강한 집안|6|계절마다 몸이 바뀌어도 기력을 일정하게 유지한다.|h8 t-2 f2
gen-irregular-sleep|고르지 않은 잠의 혈통|0|성장 뒤에도 잠드는 시각이 들쑥날쑥해 피로가 남는다.|h-5 t4 q-2
`,
 education:`
edu-clerk|기록관 수업|5|명단과 청원의 작성 순서를 배우고 기록을 대조한다.|l6 s5 de4
edu-interpreter|통역 수업|6|말이 다른 사람의 의도를 정확히 전하는 훈련을 받았다.|d7 l5 dd6
edu-ritual|제례 교육|5|의례 자리 배치와 가족의 예를 구분해 다룬다.|l6 o4 dp4
edu-generalship|병법 교육|7|부대 관리와 명령 전달을 배우고 준비 과정을 중시한다.|c8 le6 q4 dw5
edu-supply|보급 교육|6|창고량과 이동에 쓸 몫을 나누어 계획한다.|s7 c3 ds6 q3
edu-scribe|서찰 수련|4|짧은 공문에도 사실과 부탁을 나누어 적는다.|l5 d4 dd4
edu-public-rhetoric|변론 수련|6|서로 다른 진술의 요점을 가려 사람들 앞에서 말한다.|d7 dp6 o3
edu-village-law|향리 판결 수업|5|땅과 빚의 관례를 익혀 긴 분쟁에서도 자료를 읽는다.|s5 l5 dp3 i2
edu-herbal|약초 지식|5|몸 상태를 관찰하고 위태로운 계절에 휴식을 마련한다.|l6 h5 t-2
edu-history|사서 공부|4|오래된 왕위·가문 분쟁의 선례를 기억한다.|l7 de5 dp2
edu-surveyor|측량 학습|6|경계와 물길을 직접 재어 장부의 수치를 바로잡는다.|s7 ds7 l2
edu-broker|장시 교섭 수련|5|거래가 끝난 뒤에도 다시 만나도록 가격을 조정한다.|s5 d4 ds5
edu-craft-apprentice|공방 도제 교육|4|재료값보다 낭비되는 품이 어디서 생기는지 읽는다.|s5 l4 ds3
edu-song|가무 교육|4|잔치와 제례에서 쓸 음률을 배우며 교류의 자리를 만든다.|d4 dr4 o4
edu-diplomatic-host|사절 접빈 교육|6|상대의 예를 확인하고 빠뜨린 접견 순서를 고친다.|d8 dd7 o3
edu-security|문서 대조 훈련|5|바뀐 인장과 빠진 증언을 눈여겨본다.|i7 l4 di5
edu-oral-history|구전 수련|4|사람에게 들은 이야기를 출처별로 나누어 보관한다.|l5 de5 o3
edu-equestrian|기승 교육|6|말과의 호흡부터 배워 빠르게 대열을 바꾸기 쉽다.|m7 c5 p3
`
});
// 나머지 범주는 아래에서 독립 편집한다.
const laterRules=Object.freeze({
acquired:`
acq-returnee|망명에서 돌아온 사람|4|다른 왕실의 관행을 배워 돌아왔지만 신뢰 회복이 과제다.|d5 dd5 i3 o-3
acq-alien-court|타국 궁정 경험|4|자기 나라와 다른 관례를 알아 사절의 뜻을 잘 읽는다.|d5 dd8 o-2
acq-market-dispute|장터 분쟁 중재|4|가격과 집안 사이의 원한을 분리하는 법을 익혔다.|d4 s3 ds4
acq-plague-care|역병 간호 경험|3|가족들이 가장 힘들어하는 일부터 찾아 도움을 모았다.|h3 o5 ds3
acq-mediation|가문 중재 경험|6|상속 논쟁에서 각 집이 실제로 원하는 바를 찾는다.|d6 dp4 o5
acq-court-disfavor|조정 실각|0|공직을 잃은 경험으로 새 후원자를 경계한다.|i4 di5 o-5 t5
acq-harvest-keeper|흉년 창고 관리|5|재고가 줄어도 파종에 쓸 몫을 미리 남기는 습관이 있다.|s7 ds7
acq-grief|오랜 상중|0|가까운 사람을 잃은 뒤 사교를 줄이고 기록을 돌본다.|t7 dr-5 de3
acq-former-hostage|볼모 생활|5|낯선 조정에서 서약과 개인적 약속의 차이를 읽는다.|i5 d4 dd5 t2
acq-veteran-envoy|노련한 사신|6|가까운 나라뿐 아니라 멀리 떨어진 조정의 체면도 읽는다.|d7 dd8 i3
acq-exile|유배 경력|1|가문이 멀어져 홀로 재산과 관계를 꾸린 경험이 있다.|s4 i3 o-4 dp-3
acq-witness|유일한 증인|2|숨겨진 일을 기억하지만 남 앞에서 말하는 데 부담이 있다.|i7 t5 e5
acq-double-credit|두 집의 채권자|3|같은 약조에 얽힌 두 집의 거래 순서를 배웠다.|s5 ds4 di3
acq-claw-back|몰수 후 재기|5|집안 재산이 줄었을 때 빚을 정리하고 살길을 찾았다.|s6 ds7 t-3
acq-adoption|양가 생활|4|친가와 양가 양쪽의 관습을 인정하며 관계를 맺는다.|d4 o5 dr4
acq-judgment|판결을 번복한 경험|3|한 번 결론을 냈어도 새 증언을 늦게나마 듣는다.|l4 dd4 dp2
acq-mentor-loss|스승과 결별|1|배운 방법을 처음부터 의심해 자기 방식을 세운다.|l4 de6 o-2
acq-royal-trust|왕실의 두터운 신뢰|6|중요한 일이 몰리지만 왕실과 동료 사이 조율이 가능하다.|dp8 le4 o5 t2
`,
health:`
health-healed|기력이 돌아옴|4|긴 휴식 뒤 예전보다 규칙적으로 일과를 유지한다.|h7 t-3 p2
health-sturdy|튼튼한 몸|5|계절 변화에 덜 흔들리고 먼 길 뒤에도 힘이 남는다.|h8 p3 f2
health-febrile|잦은 열|0|한 해에 여러 번 쉬어야 해 큰 일을 맡기 어렵다.|h-8 t4 c-2
health-old-injury|묵은 부상|0|한동안 힘을 쓰면 오래전 다친 자리에 통증이 온다.|p-6 m-6 h-4
health-foot-pain|발 통증|0|오래 서거나 비탈이 이어지면 움직임이 눈에 띄게 느려진다.|m-9 p-3 t3
health-weak-lungs|숨이 가쁨|0|짧게 움직일 수는 있어도 지속적인 격한 활동이 어렵다.|h-6 p-5 m-5
health-tremor|손떨림|0|정교한 연습에 시간이 더 들지만 말과 판단은 유지한다.|p-4 l-2 s-3
health-blurred|흐릿한 시야|0|가까이 다가가고 나서야 세부를 확인할 수 있다.|n-5 m-2 i-3
health-hearing-loss|청력 저하|0|멀리서 들린 말과 여러 사람이 겹친 발언을 놓치기 쉽다.|d-3 c-4 n-4
health-chronic-pain|오랜 통증|0|몸 상태를 잘 아는 날과 무리하기 쉬운 날이 번갈아 온다.|h-5 t6 q-2
health-slow-healing|늦은 상처 회복|0|작게 다쳐도 움직임을 되찾을 때까지 더 오래 쉬어야 한다.|h-9 p-3 t4
health-strong-appetite|좋은 식욕|3|한 끼를 마치고 나면 힘이 빠르게 돌아오는 편이다.|h4 p2 s-1
health-restful|편안한 잠|3|일과를 마친 뒤 쉬면 스트레스가 비교적 잘 풀린다.|t-6 h4
health-night-terror|뒤숭숭한 꿈|0|잠에서 자주 깨어 어두운 시간의 긴장을 오래 느낀다.|t7 h-4 n1
health-stiffness|굳은 움직임|0|움직이기 시작하는 데 오래 걸리며 방향을 급히 못 바꾼다.|m-6 n-4 p-2
health-vigorous|왕성한 기력|6|쉬는 날이 길지 않아도 여러 업무를 같은 날 소화한다.|h7 p4 n4
health-delicate-diet|예민한 속|0|낯선 음식이 오래 이어지면 몸 상태가 쉽게 나빠진다.|h-5 t3 m-2
health-seasonal-fatigue|철따라 오는 피로|0|바쁜 계절의 끝에 쉬지 못하면 다음 일의 집중력이 줄어든다.|h-4 t5 s-2
`,
 lifestyle:`
life-frugal|검소한 생활|4|일용 물건을 고쳐 쓰고 당장 쓰지 않을 재정을 남긴다.|s5 ds7 t-2
life-lavish|호화로운 생활|0|궁정의 눈길을 끌지만 유지하는 데 많은 재물이 든다.|o5 d3 ds-7
life-daily-walk|매일 걷는 습관|3|잠깐이라도 밖을 걸어 긴장과 뻣뻣함을 풀곤 한다.|h4 t-4 m3
life-bookworm|장부와 책을 가까이|5|남는 시간이 생기면 글과 옛 기록을 읽는다.|l7 de8 dd-2
life-worker-meals|일꾼과 한 끼|4|관리의 보고만 듣기보다 주민과 같이 앉아 묻는다.|o7 d3 ds4
life-hunter|산길과 사냥|5|야외에서 길을 찾는 데 익숙하지만 집을 오래 비운다.|m5 p4 dw3 dr-2
life-night-owl|밤에 활동|2|밤의 고요함에 일을 잘하지만 이른 부름을 놓친다.|i4 di5 h-2 n-1
life-early-riser|일찍 일어남|3|사람이 모이기 전에 일어나 할 일을 정리한다.|s3 n4 q3 t-2
life-hospitality|손님을 자주 맞음|5|모르는 집과도 식사를 하며 새 약속을 만들곤 한다.|d5 dd7 dr4
life-no-drinking|술을 멀리함|3|긴 잔치 뒤에도 다음 날 일을 차질 없이 해낸다.|h5 q4 t-2 o-1
life-feast-regular|잔치 단골|1|농담과 소문을 얻지만 늦은 귀가가 잦다.|d4 i3 e5 t2 h-4
life-morning-archery|아침 활쏘기|4|몸이 느슨해지지 않도록 작은 기술을 매일 반복한다.|p5 q4 a3
life-letter-exchange|편지를 즐김|4|가까운 사람에게도 가끔 글로 안부와 걱정을 전한다.|d4 dr6 de4
life-garden|뜰을 돌봄|3|식물과 물길을 돌보며 생각을 정리하고 먹을거리를 남긴다.|t-6 ds4 h2
life-animal-keeper|가축 돌보기|4|동물의 기력 변화와 사료 부족을 일찍 알아챈다.|s4 ds4 m3
life-collect-gifts|선물을 모음|2|물건의 출처를 기억하고 보여 주려 하나 재정이 새기 쉽다.|o3 l3 ds-4
life-woodwork|나무를 깎는 취미|3|손을 쓰며 생각을 가라앉히고 오래 쓰는 물건을 좋아한다.|s4 p2 t-3
life-story-circle|이야기 모임|4|고을의 말과 가족의 기억을 듣고 사람들을 이어 준다.|d4 o4 dr4 de3
`,
combat:`
combat-shield-drill|방패 훈련|5|받아내고 질서를 유지하는 데 익숙하며 무리한 돌진을 삼간다.|b8 q6 m-2 g-2
combat-spear-line|창 대열 숙련|5|이웃 대열과 거리를 지키는 방어에 강하다.|b7 q7 a2
combat-sword-focus|검술 집중|5|근거리 대련의 작은 틈을 빨리 읽고 먼저 움직인다.|p6 a7 n3
combat-bow-control|장궁 숙련|5|먼 목표에 흔들리지 않고 손과 시선을 일정하게 둔다.|p5 a5 q4
combat-horse-master|기마 통솔|7|기수들의 간격과 말의 기력을 함께 고려한다.|c7 m7 le5 dw3
combat-heavy-rider|중장기병 경험|7|장비가 무거워도 처음 충돌에서 대열의 힘을 유지한다.|a9 b4 m-3 g3
combat-recon|정찰 지휘|6|추측보다 확인된 정보를 모으고 상황을 빠르게 고친다.|i5 n8 m5 dw2
combat-fortress|성곽 수비 지휘|6|긴 방어 기간 동안 경계와 물자 순서를 나눈다.|b10 q5 c5 ds3
combat-river-escort|강변 호위 경험|5|흩어지기 쉬운 무리를 모아 이동 순서를 정한다.|m6 q5 c3
combat-mountain-guide|산악 행군 지휘|6|거친 고갯길에서도 느린 무리가 낙오되지 않게 한다.|m8 le4 c3
combat-night-discipline|야간 규율|4|시야가 좁아질 때일수록 손짓과 신호의 순서를 지킨다.|q8 n3 g-2
combat-rearguard|후위 방호|5|뒤에 남은 인원을 수습하고 질서 있는 후퇴를 중시한다.|b8 le5 q4 g-3
combat-reserve|예비대 운용|6|처음부터 모든 부대를 쓰지 않고 상황 변화에 대비한다.|n6 b5 q7 dw2
combat-cohesion|대열 결속|5|부대원끼리 멀어지지 않게 하고 급한 방향 전환을 자제한다.|le6 q8 m-2
combat-veteran|여러 전역 경험|7|먼저 앞서기보다 인원의 피로와 오늘 가능한 일을 가늠한다.|c7 t-4 le7
combat-impetuous|돌진 선호|1|작은 틈을 보면 기다리는 대신 빠르게 달려드는 쪽을 택한다.|g9 n4 a4 b-6 q-5
combat-hold-ground|위치 고수|3|주어진 자리를 오래 지키지만 환경 변화에 느리게 반응한다.|b9 q5 n-5 g-4
combat-quick-order|빠른 지시|5|짧고 똑똑한 말로 혼란 전에 여러 사람을 움직인다.|n8 le5 c3
combat-deliberate|숙고형 지휘|4|잘 보이지 않는 상황에서 확인이 될 때까지 방침을 미룬다.|q7 b5 n-4
combat-logistics|지속 작전 관리|6|반복되는 이동에서 식량·휴식·변경 인원 관리를 중시한다.|c5 s5 h3 ds4
combat-foreign-service|이국 병영 생활|5|말과 장비가 다른 사람 사이의 명령 방식을 조정한다.|c5 d5 le5 dd3
combat-exhausted|전역 피로|0|예전 경험은 남았으나 휴식이 없으면 명령이 늦어진다.|h-6 t6 n-5 c-2
`
});

const tensions=[
 ["loyal","deceitful"],["cautious","impatient"],["generous","greedy"],["compassionate","callous","sadistic"],
 ["honest","deceitful"],["trusting","paranoid"],["diligent","lazy"],["patient","impatient"],
 ["calm","wrathful"],["brave","craven"],["vengeful","forgiving"],["humble","arrogant"],
 ["gregarious","shy","reclusive"],["temperate","gluttonous"],["idealistic","pragmatic"],
 ["innate-light-sleeper","innate-deep-sleeper"],["innate-resonant","innate-quiet-voice"],
 ["innate-coarse-skin","innate-fine-touch"],["innate-recognizable","innate-plain-face"],
 ["gen-strong-frame","gen-light-frame"],["gen-long-lived","gen-frail-line"],
 ["gen-high-fertility","gen-low-fertility"],["gen-keen-memory","gen-short-recall"],
 ["gen-long-stride","gen-compact"],["health-restful","health-night-terror"],
 ["health-sturdy","health-febrile"],["health-vigorous","health-seasonal-fatigue"],
 ["life-frugal","life-lavish"],["life-night-owl","life-early-riser"],
 ["life-no-drinking","life-feast-regular"],["combat-impetuous","combat-deliberate","combat-hold-ground"]
];
const opposition=new Map();
for(const group of tensions)for(const id of group){
 const set=opposition.get(id)??new Set();
 for(const x of group)if(x!==id)set.add(x);
 opposition.set(id,set);
}
export const TRAITS=Object.freeze(Object.entries({...rules,...laterRules}).flatMap(([category,rows])=>rows.trim().split("\n").map(row=>{
 const [id,name,cost,description,raw]=row.split("|");
 const modifiers=Object.fromEntries(raw.split(" ").map(x=>{
   const [,k,n]=x.match(/^([a-z]+)(-?\d+)$/)??[];
   if(!keys[k]||!Number.isFinite(+n))throw Error("Invalid trait modifier "+id+": "+x);
   return [keys[k],+n];
 }));
 return Object.freeze({id,name,category,cost:+cost,description,
  opposes:Object.freeze([...(opposition.get(id)??[])]),modifiers:Object.freeze(modifiers)});
})));
export const TRAIT_BY_ID=Object.freeze(Object.fromEntries(TRAITS.map(t=>[t.id,t])));
export const MODIFIER_KEYS=Object.freeze(Object.values(keys));
const own=(id)=>Object.hasOwn(TRAIT_BY_ID,id);
function idRows(ids){
 if(!Array.isArray(ids))return [];
 return [...new Set(ids.filter(id=>typeof id==="string").map(id=>id.trim().toLowerCase()).filter(own))];
}
export function normalizeTraits(ids,{npc=false,allowContradictions=false}={}){
 const chosen=new Set();let personalities=0;
 for(const id of idRows(ids)){
   const t=TRAIT_BY_ID[id];
   if(t.category==="personality"&&npc&&personalities>=3)continue;
   if((npc||!allowContradictions)&&t.opposes.some(x=>chosen.has(x)))continue;
   chosen.add(id);if(t.category==="personality")personalities++;
 }
 return [...chosen];
}
const empty=Object.freeze(Object.fromEntries(MODIFIER_KEYS.map(k=>[k,0])));
const cache=new Map();
export function traitModifiers(ids){
 const canonical=idRows(ids);
 if(!canonical.length)return empty;
 const key=canonical.slice().sort().join("|");
 let result=cache.get(key);
 if(result)return result;
 result={...empty};
 for(const id of canonical)for(const [k,n] of Object.entries(TRAIT_BY_ID[id].modifiers))result[k]+=n;
 if(cache.size>=4096)cache.clear();
 cache.set(key,Object.freeze(result));return result;
}
// Simulation abstraction: tendencies run in families, not a medical model or a claim about real populations.
export function inheritTraits(parentATraits,parentBTraits,rng=Math.random){
 const hapA=new Set(idRows(parentATraits)), hapB=new Set(idRows(parentBTraits));
 const possible=[...new Set([...hapA,...hapB])].filter(id=>["innate","genetic"].includes(TRAIT_BY_ID[id].category));
 const passed=[];
 for(const id of possible){
  const trait=TRAIT_BY_ID[id],both=hapA.has(id)&&hapB.has(id);
  const likelihood=trait.category==="genetic"?(both?.84:.40):(both?.55:.18);
  if(rng()<likelihood)passed.push(id);
 }
 return normalizeTraits(passed,{npc:true});
}
