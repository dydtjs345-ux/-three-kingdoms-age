const eh=(id,title,scene,theme,roles,yearMin,yearMax,faction,url,fact,opts,req={})=>({
 id:"hist-"+id,title,scene,theme,roles,source:{url,fact},requires:{yearMin,yearMax,faction,...req},
 choices:opts.map(([id,label,result,command])=>({id,label,result,command}))
});
const nh="https://contents.history.go.kr/";
export const historicalEvents=[
eh("gaya-long-stem","굽다리가 긴 접시","장인이 새 접시 두 점을 들고 와 어느 집 문양도 찍지 않겠다고 합니다.","economy",["vassal","peer"],400,425,"gaya",
 "https://www.museum.go.kr/MUSEUM/contents/M0501000000.do?relicRecommendId=254442&schM=view",
 "국립중앙박물관은 4세기 말~5세기 초에 길어진 굽다리에 일렬 사각 구멍이 나타났다고 설명합니다.",[
 ["kiln","공동 가마에 작은 후원을 보탠다","여러 집이 같은 가마를 쓰되 비용은 별도로 적습니다.","pay"],
 ["shares","문양 없는 물건을 먼저 거래한다","장인이 어느 집 물건도 아니라며 첫 판매 몫을 나눴습니다.","mediation"]]),
eh("gaya-beads","구슬을 잇는 두 집안","양쪽 가문이 초록·푸른 유리구슬 장식의 소유를 주장합니다.","family",["kin"],400,480,"gaya",
 "https://gimhae.museum.go.kr/kr/html/sub02/020105.html","가야 왕묘에서 여러 색 유리구슬 목걸이가 발견됐습니다.",[
 ["gift","공동 예물로 삼는다","연회 명부에 두 가문 모두의 이름이 올랐습니다.","mediation"],
 ["custody","맡긴 사람 이름부터 확인한다","구슬은 팔지 않고 보관합니다.","investigate"]]),
eh("ungjin-refuge","웅진에 도착한 행렬","한성 유민은 예전 명부를 내밀고, 웅진 가문은 현지 곡간이 비었다고 합니다.","relief",["vassal"],475,477,"baekje",nh+"mobile/nh/view.do?levelId=nh_006_0030_0020_0010_0010","475년 한성 함락 후 웅진 천도가 이루어졌고 유민 안치가 뒤따랐습니다.",[
 ["rations","공동 배급을 제안한다","양쪽 담당자가 비용을 기록했습니다.","relief"],["beds","먼저 비어 있는 집을 확인한다","누가 머물 수 있는지부터 대조합니다.","investigate"]],{actorHistorical:"munju",fact:"alternateCapitalAvailable"}),
eh("dongseong-marriage","혼인을 묻는 사절","아직 두 가문의 이름이 모두 쓰이지 않은 외국 서신이 도착했습니다.","marriage",["foreign"],493,494,"baekje",nh+"mobile/kc/view.do?code=kc_age_10&levelId=kc_n100910","493년 동성왕이 혼인을 청하고 신라가 비지의 딸을 보냈다는 기록이 있습니다.",[
 ["consent","양쪽 가문의 뜻부터 확인한다","혼인은 결정하지 않고 가문의 의사를 묻습니다.","investigate"],["envoy","먼저 공동 사절을 제안한다","개인 결연 대신 공적 관계를 논의합니다.","mediation"]],{actorHistorical:"dongseong",otherFaction:"silla",fact:"marriageEligible"}),
eh("silla-register","세 가지 이름을 쓰던 관청","같은 고을의 창고 명부에 표제가 셋입니다. 새 표제로 통일하면 옛 장부는 누가 읽어야 합니까?","politics",["vassal"],503,504,"silla",nh+"mobile/kc/view.do?levelId=kc_n101720","지증왕이 503년 국호를 신라로 정하고 왕의 호칭을 바꿨습니다.",[
 ["annotate","새 표제를 쓰고 옛 명칭을 부기에 남긴다","누구도 이전 문서의 주인이 달라졌다고 해석하지 않았습니다.","record"],["local","고을의 자필 의견을 받는다","당장 새 표제를 강요하지 않았습니다.","mediation"]],{actorHistorical:"jijeung"}),
eh("mourning-period","상복을 벗는 날짜","서로 다른 기간을 따르던 두 집이 공동 장례에서 예를 맞추지 못합니다.","religion",["kin"],504,505,"silla",nh+"mobile/kc/view.do?levelId=kc_n101720","504년 친족 관계에 따라 상복 입는 기간을 정한 법이 제정됐습니다.",[
 ["kinship","친족 관계를 확인한다","의례 담당자가 사유를 기록합니다.","investigate"],["grief","양가가 작은 예를 함께 올린다","상복 법과 사적인 애도를 따로 둡니다.","reconcile"]],{actorHistorical:"jijeung"}),
eh("siljik-governor","실직주 문서의 빈칸","새 관리 {visitor}가 이전에 누가 문서에 서명했는지 묻습니다.","politics",["vassal"],505,507,"silla",nh+"mobile/hm/view.do?levelId=hm_011_0020","지증왕이 505년 주·군·현을 정하고 실직주에 군주를 파견했다는 기록이 있습니다.",[
 ["clerks","기존 서리와 일을 나눈다","현지 기록을 이어받습니다.","mediation"],["survey","토지와 곡물 명부부터 대조한다","책임자가 볼 수 있는 문서가 선명해졌습니다.","investigate"]],{actorHistorical:"jijeung",otherHistorical:"isabu"}),
eh("usan-terms","섬이 정하는 공물의 몫","섬 사절은 해마다 같은 양을 내놓을 수 없다고 말합니다.","diplomacy",["foreign"],512,513,"silla",nh+"front/hm/view.do?levelId=hm_011_0030","삼국사기는 512년 우산국 항복과 토산물 공납을 기록합니다.",[
 ["review","해마다 양을 다시 정하자고 말한다","약조는 협의 중으로 남습니다.","mediation"],["trade","공물 대신 교역 조건을 적는다","두 조건을 기록했으나 누구도 먼저 서명하지 않았습니다.","record"]],{actorHistorical:"jijeung",otherFaction:"usan",fact:"coastalContact"}),
eh("muryeong-liang","다시 강한 나라라는 편지","사신이 자신감을 적은 문장과 검소한 예물 목록을 나란히 내밉니다.","diplomacy",["foreign"],521,522,"baekje",nh+"front/hm/view.do?levelId=hm_010_0040","삼국사기는 무령왕 21년인 521년에 백제 사신이 양에 갔다고 전합니다.",[
 ["letter","작은 예물과 분명한 말을 보낸다","자주 선물하는 대신 문서가 관계의 출발점이 됐습니다.","record"],["cost","물품 담당자의 견적을 듣는다","가신들이 조달 몫을 합의했습니다.","mediation"]],{actorHistorical:"muryeong",otherFaction:"liang"}),
eh("gaya-marriage","낙동강 건너에서 온 혼인 사신","사신은 아직 두 집의 이름을 문서에 넣지 않았다고 합니다.","marriage",["foreign"],522,523,"silla",nh+"front/hm/view.do?levelId=hm_011_0040","법흥왕 9년인 522년에 가야국 왕이 신라에 혼인을 요청했다고 기록됩니다.",[
 ["ask","당사자들의 뜻부터 확인한다","한 번 물어볼 권한만 주었습니다.","investigate"],["neighbor","인척이 아닌 교류부터 제안한다","사신이 두 장터 사정을 적어 돌아갔습니다.","friendship"]],{actorHistorical:"beopheung",otherFaction:"gaya"}),
eh("silla-temple","새 절의 첫 청원","사찰 부지를 본 이는 구휼에 도움이 된다고 하고, 옆자리의 가신은 기존 의례가 밀릴까 걱정합니다.","religion",["vassal"],527,529,"silla",nh+"front/hm/view.do?levelId=hm_022_0040","이차돈과 법흥왕대 불교 공인은 여러 기록에 전하고, 연도와 설화적 세부에는 차이가 있습니다.",[
 ["grain","작은 공동 구휼부터 약속한다","교리를 강요하지 않고 곡물 분담을 적었습니다.","relief"],["hearing","양쪽 담당자의 청원을 함께 읽는다","새 절 논의의 절차를 정했습니다.","mediation"]],{actorHistorical:"beopheung"}),
eh("geumgwan-terms","김구해의 세 가지 물음","가족의 거처와 곡간, 선대 제사를 별개로 처리해 달라는 청원이 왔습니다.","diplomacy",["foreign"],532,533,"silla",nh+"front/hm/view.do?levelId=hm_011_0040","삼국사기는 532년에 금관가야 김구해가 신라에 항복했다고 전합니다.",[
 ["order","각 항목 담당자를 정한다","조항이 기록됐으나 지배권은 자동 변경되지 않습니다.","record"],["households","지역 가문과 따로 면담한다","앞으로 실제 비용을 누가 질지 묻습니다.","mediation"]],{actorHistorical:"beopheung",otherHistorical:"gim-guhae",otherFaction:"gaya",fact:"surrenderDelegationAvailable"}),
eh("sabi-files","사비로 가는 문서 수레","새 도장부터 옮기자는 의견과 한 철 더 웅진에 남기자는 의견이 맞섭니다.","politics",["vassal"],538,539,"baekje",nh+"mobile/ta/view.do?levelId=ta_h71_0040_0010_0030_0020","성왕이 538년에 웅진에서 사비로 천도하고 남부여라는 국호를 사용했습니다.",[
 ["routes","길과 저장소를 조사한다","천도가 아니라 실사부터 시작했습니다.","investigate"],["copies","사비와 웅진에 기록 사본을 둔다","두 관청이 당분간 같은 장부를 봅니다.","record"]],{actorHistorical:"seong",fact:"alternateCapitalAvailable"}),
eh("first-chronicle","첫 국사의 빈 장","두 가문이 같은 일에 서로 반대되는 증언을 냈습니다.","politics",["vassal","peer"],545,547,"silla",nh+"front/kc/printViewPopup.do?levelId=kc_n101600","이사부의 건의를 받아 545년 진흥왕이 거칠부에게 국사 편찬을 명했습니다.",[
 ["both","두 증언을 모두 남긴다","어느 기억을 채택할지는 읽는 사람에게 돌렸습니다.","record"],["witnesses","서로 다른 증인을 한 사람씩 부른다","서책을 열기 전에 기억부터 대조했습니다.","investigate"]],{actorHistorical:"jinheung",otherHistorical:"geochilbu"}),
eh("han-amended-seal","한강 나루의 다른 도장","나루 상인들이 어제까지 쓰던 도장을 다시 내밀어도 되느냐고 묻습니다.","diplomacy",["foreign"],553,554,"baekje",nh+"mobile/hm/view.do?levelId=hm_011_0070","553년 신라가 백제의 동북 지역을 차지해 신주를 설치했습니다.",[
 ["transit","임시 통행 보장을 제안한다","왕래를 논의했으나 영유권은 이전하지 않습니다.","mediation"],["ledger","양쪽 주장을 장부에 적는다","중복으로 내던 돈이 있는지 먼저 확인합니다.","investigate"]],{actorHistorical:"seong",otherFaction:"silla",fact:"rivalControlsClaimedBorder"}),
eh("daegaya-ledger","고령에서 온 마지막 장부","전임 관리의 약속이 장부에 남아 있습니다. 주인이 바뀐다고 약속까지 없어지는지 아무도 모릅니다.","diplomacy",["foreign"],562,563,"silla",nh+"mobile/hm/view.do?levelId=hm_011_0070","삼국사기는 562년 이사부와 사다함을 보내 가야를 항복시켰다고 기록합니다.",[
 ["read","위임받은 기존 약정을 열람한다","어떤 약속이 아직 효력을 갖는지 검토했습니다.","investigate"],["clerks","기존 서리들과 면담한다","누구에게 일이 옮겨지는지 확인했습니다.","mediation"]],{actorHistorical:"jinheung",otherFaction:"gaya",fact:"surrenderDelegationAvailable"}),
eh("law-copies","고을마다 다른 판결","세 고을 관리가 같은 청원에 다른 형식을 요구합니다.","law",["vassal"],520,522,"silla",nh+"mobile/hm/view.do?levelId=hm_011_0040","법흥왕이 520년 율령을 반포했다고 삼국사기가 전합니다.",[
 ["copies","공통 사본을 보낸다","고을별 절차 차이를 먼저 적었습니다.","record"],["judges","재판 맡은 이들의 합석을 요청한다","다툼 유형을 하나씩 비교했습니다.","mediation"]],{actorHistorical:"beopheung"}),
eh("new-histories","다섯 권이 될 옛 역사","새 책에 들어가지 못할 기록부터 서로 빌려달라는 요청이 옵니다.","education",["vassal","peer"],600,602,"goguryeo",nh+"front/hm/view.do?levelId=hm_028_0090","삼국사기는 600년 태학박사 이문진에게 신집 5권을 만들게 했다고 기록합니다.",[
 ["preserve","원고와 초록을 함께 보존한다","짧은 책과 보존고 목록이 별개로 남았습니다.","record"],["questions","모순되는 문장을 따로 묻는다","한 가문의 판본을 정본으로 정하지 않았습니다.","investigate"]],{actorHistorical:"yeongyang",otherHistorical:"yi-mun-jin"}),
eh("tower-stewards","탑을 지을 집, 탑을 돌볼 집","자장의 청과 별개로 장인들에게 누가 오래 품삯을 지급할지 정해지지 않았습니다.","religion",["vassal","peer"],645,646,"silla",nh+"mobile/kc/view.do?code=kc_age_10&levelId=kc_r100050","황룡사 9층 목탑은 645년 자장의 건의로 건립됐습니다.",[
 ["wage","공방별 품삯을 보증한다","함께 맡은 사람들까지 장부에 올랐습니다.","pay"],["future","건립보다 유지 비용을 먼저 묻는다","후손들의 부담을 협의했습니다.","mediation"]],{actorHistorical:"seondeok",otherHistorical:"jajang"}),
eh("bidam-petition","비담의 상소와 빈 의석","군주의 안부를 묻는 말과 회의 소집 요구가 같은 상소에 실려 있습니다.","politics",["vassal"],647,647,"silla",nh+"front/kc/printViewPopup.do?levelId=kc_n100710","647년 선덕여왕 말 비담의 반란이 일어났고 그 뒤 진덕여왕이 즉위했습니다.",[
 ["hearing","이해관계 있는 신료의 말을 함께 듣는다","폐위 결정 없이 발언만 기록했습니다.","mediation"],["private","비담 개인의 의사를 먼저 묻는다","궁정의 추측을 당사자의 말과 대조했습니다.","investigate"]],{actorHistorical:"seondeok",otherHistorical:"bidam",fact:"successionDispute"}),
eh("chunchu-tang","당으로 가는 김춘추의 문서","국서에 요청을 얼마나 적을지 김춘추가 묻습니다.","diplomacy",["vassal","peer"],648,648,"silla",nh+"front/kc/printViewPopup.do?levelId=kc_n101810","648년 신라 김춘추가 당 태종을 만나 동맹을 논의했습니다.",[
 ["terms","조건을 묻는 문서를 승인한다","상대국에 제안할 뜻을 세웠으나 성립은 미정입니다.","record"],["cost","양측의 부담부터 묻는다","당장 약조를 서두르지 않았습니다.","investigate"]],{actorHistorical:"jindeok",otherHistorical:"kim-chunchu",fact:"chunchuEmbassyAvailable"}),
eh("robes-register","새 관복의 치수","옛 관복을 입은 나이 든 관리가 새 옷을 누가 마련하는지 묻습니다.","politics",["vassal"],649,650,"silla",nh+"mobile/hm/view.do?levelId=hm_011_0060","648년 김춘추 사행 이듬해에 당 관복 제도를 받아들여 공복을 개편했다는 기록이 있습니다.",[
 ["subsidy","형편이 어려운 지방 관청에만 보조한다","받은 관청과 비용이 공개됐습니다.","pay"],["oldnew","새 옷과 옛 이름을 임시로 병기한다","서열이 조용히 바뀌는 일을 막았습니다.","record"]],{actorHistorical:"jindeok"})
];
historicalEvents.push(
eh("oxen-shared-fields","두 집의 소와 세 집의 논","쟁기보다 먼저 다투는 것은 소의 먹이와 품삯입니다. 계절마다 누가 소를 몰지도 남았습니다.","economy",["vassal"],502,504,"silla",nh+"front/tg/view.do?levelId=tg_001_0060","삼국사기는 502년에 우경을 기록합니다. 최초 발명이 아닌 우경 보급의 맥락입니다.",[
 ["season","두 집이 계절마다 번갈아 소를 쓰게 한다","먼저 쓴 집과 늦게 쓴 집의 책임을 분리했습니다.","mediation"],["payment","소 먹이의 몫부터 공동 부담한다","한 번만 마을의 비용을 보탰습니다.","pay"]],{actorHistorical:"jijeung",fact:"farmingHoldAvailable"}),
eh("muryeong-marker","무령왕 지석의 날짜","석공의 초안과 상례를 맡은 관리의 초안이 다릅니다. 지금은 기록을 대조하기에 마지막으로 좋은 때입니다.","family",["vassal","kin"],525,525,"baekje",nh+"mobile/kc/view.do?levelId=kc_n100930","출토된 지석은 무령왕의 523년 사망과 525년 8월 안치를 확인해 줍니다.",[
 ["duplicate","정확한 날짜와 변경 이유를 궁에도 보관한다","무덤 밖 문서도 같은 날짜를 얻었습니다.","record"],["families","가문들이 적어 온 내용을 함께 받는다","다른 날짜의 이유를 기록으로 확인합니다.","investigate"]],{actorHistorical:"seong",fact:"muryeongDeadUngjinHeld"}),
eh("jiso-regency","태후의 이름으로 온 서류","어린 왕의 이름으로 온 서류에 누구의 확인을 더해야 한다는 질문이 도착했습니다.","succession",["vassal","kin"],540,542,"silla",nh+"mobile/kc/view.do?levelId=kc_n101750","진흥왕의 어린 즉위와 어머니 지소의 섭정이 전합니다. 나이는 기록에 따라 차이가 있습니다.",[
 ["attest","서명과 증인을 따로 적는다","문서가 나온 과정이 드러났습니다. 섭정직이 자동으로 바뀌지는 않습니다.","record"],["council","책임 맡을 조정 사람의 말을 함께 듣는다","결정의 근거를 한 사람으로 좁히지 않았습니다.","mediation"]],{actorHistorical:"jiso",fact:"jinheungMinorRegency"}),
eh("maunryeong-marker","고개에 남길 이름","이미 관리 중인 고개의 표석에 이곳의 이름과 수레 일을 맡았던 사람의 이름을 같이 올릴지가 문제입니다.","politics",["vassal"],568,569,"silla",nh+"mobile/hm/view.do?levelId=hm_011_0070","568년 마운령비에는 진흥왕의 순수가 기록돼 있습니다.",[
 ["names","고을의 실제 기여 목록을 함께 새긴다","통행권이나 새 땅을 얻지는 않았지만 고을의 일이 기록됐습니다.","record"],["duties","경계와 주민의 책임을 다른 장부에 적는다","비석에는 경계만, 고을 장부에는 각 집 책임을 두었습니다.","mediation"]],{actorHistorical:"jinheung",fact:"maunryeongOwned"}),
eh("hwarang-candidates","누구를 먼저 들일까","새로운 청년 무리가 어떤 사람을 먼저 들일지 묻습니다. 집안 이름과 함께 지낸 사람의 증언이 다른 경우가 많습니다.","education",["vassal","peer"],576,576,"silla",nh+"front/hm/view.do?levelId=hm_021_0020","삼국사기 576년 진흥왕조는 원화에 이어 화랑을 설명합니다. 단일 설립일을 단정하지는 않습니다.",[
 ["houses","서로 다른 가문에서 후보를 추천받는다","어느 한 집이 명부를 혼자 채우지는 못했습니다.","record"],["watch","가문보다 함께 생활한 증언을 먼저 확인한다","아무도 정식 명부에 들기 전에 추천 사유부터 대조했습니다.","investigate"]],{actorHistorical:"jinheung",fact:"youthInstitutionEligible"}),
eh("gwanreuk-books","해를 세는 책을 싣다","{visitor}은 책을 먼저 보내면 맞춰 읽을 사람이 부족하다고 합니다. 책과 사람을 같이 보내는 비용도 다릅니다.","education",["vassal","peer"],602,603,"baekje",nh+"mobile/nh/view.do?levelId=nh_008_0030_0010_0020_0030","일본서기는 602년 관륵의 역서와 천문·지리 관련 서적 전래를 전합니다.",[
 ["copy","출항 전 조정에 사본을 남긴다","같은 달력을 두 곳에서 대조할 수 있게 됐습니다.","record"],["scholar","읽는 법을 아는 사람과 함께 보낼 몫을 구한다","사람과 책을 따로 보내 생기는 혼선을 줄였습니다.","pay"]],{actorHistorical:"mu",otherHistorical:"gwanreuk",fact:"waPortContact"}),
eh("bunhwang-carving","돌을 벽돌처럼 깎는 장인","자재를 본 장인들이 비 같은 일을 어떻게 견딜지 의견이 다릅니다. 큰 계약 전에 한 덩이로 시험할 수 있습니다.","religion",["vassal"],634,635,"silla",
 "https://my.heritage.go.kr/public/commentary/culSelectDetail.do?ccbaAsno=0000300000000&ccbaCpno=1113700300000&ccbaCtcd=37&ccbaKdcd=11",
 "국가유산청은 634년 분황사 창건과 함께 모전석탑을 건립했을 것으로 추측합니다.",[
 ["trial","한 덩이 가공부터 맡긴다","공방 선택 전에 서로 다른 방식의 물성을 비교했습니다.","investigate"],["contract","장인의 계약을 돌과 작업으로 나눈다","성공하지 못한 자재의 책임도 따로 기록했습니다.","record"]],{actorHistorical:"seondeok",fact:"bunhwangBuildAuthorized"}),
eh("taepyeong-copies","태평송의 두 사본","보내는 문서와 궁에 남기는 문서의 문장을 어디까지 같게 할지 {visitor}이 묻습니다.","diplomacy",["vassal","peer"],650,650,"silla",nh+"mobile/kc/view.do?levelId=kc_n101810","650년 김법민이 진덕왕의 태평송을 당에 바쳤습니다.",[
 ["archive","궁에도 같은 사본을 남긴다","어느 문장을 보냈는지 두 조정 기록을 맞출 수 있습니다.","record"],["restrained","호의는 남기고 약조처럼 읽히는 말을 줄인다","정중한 답은 보냈지만 새로운 동맹은 맺지 않았습니다.","mediation"]],{actorHistorical:"jindeok",otherHistorical:"gim-beopmin",fact:"tangDiplomaticContact"})
);
