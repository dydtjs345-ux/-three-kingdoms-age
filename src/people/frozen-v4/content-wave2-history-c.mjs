const c=(slug,title,scene,theme,roles,yearMin,yearMax,faction,url,fact,opts,req={})=>({
 id:"h2c-"+slug,title,scene,theme,roles,source:{url,fact},requires:{yearMin,yearMax,faction,...req},
 choices:opts.map(([id,label,result,command,extra])=>({id,label,result,command,...extra}))
});
const h="https://contents.history.go.kr/";
export const historyWaveC=[
c("imnyugak-feast-counsel","누각 아래의 구휼 청원","연회를 준비한 임류각의 문 밖에 {visitor}이 오랜 가뭄을 적은 청원서를 들고 섰습니다. 누각의 품삯과 마을의 곡물은 같은 장부에 적힐까요?","relief",["vassal"],500,501,"baekje",h+"mobile/nh/view.do?levelId=nh_006_0050_0010_0030","삼국사기는 500년에 임류각을 지었다고 전하며 동성왕이 가뭄 속 간언을 받아들이지 않았다는 기록도 전합니다.",[
 ["audience","연회 외에 구휼 청원을 들을 자리를 열어준다","굶주린 사람 수를 먼저 대조할 수 있게 됐습니다.","mediation"],
 ["budget","의전 비용 일부를 고을 곡물에 돌린다","연회의 모양새보다 새 배급 약속이 조정 기록에 남았습니다.","relief"]],{actorHistorical:"dongseong",fact:"imnyugakDroughtAudience"}),
c("geonwon-debt-dates","건원 원년으로 갚을 빚","새 연호가 반포된 뒤 {visitor}이 옛 날짜로 적힌 차용 문서를 가져옵니다. 원금을 묻기 전에 갚는 날이 언제인지부터 말이 갈립니다.","law",["vassal","peer"],536,537,"silla",h+"mobile/hm/view.do?levelId=hm_011_0040","536년 신라 법흥왕은 건원 연호를 채택했습니다.",[
 ["dualdates","옛 기한과 새 날짜를 나란히 적는다","당사자들은 빚이 새로 생긴 것이 아님을 확인합니다.","record"],
 ["mediation","날짜가 모호한 약정만 함께 맞춘다","채무를 일괄로 지우지 않고 양쪽의 기록을 받아 적었습니다.","mediation"]],{actorHistorical:"beopheung",fact:"geonwonPromulgated"}),
c("yeongnyu-map-gift","사신이 청한 지도","당 사절 {visitor}이 다음 교섭 때도 읽을 수 있는 땅의 기록을 청합니다. 그림을 줄지, 이름과 풍습을 적은 문서를 줄지 결을 나눠야 합니다.","diplomacy",["foreign"],628,628,"goguryeo",h+"front/nh/view.do?levelId=nh_005_0040_0020","628년 고구려가 당에 지도를 보냈다는 기록이 있습니다.",[
 ["publicmap","의례에 쓸 공개 도본의 목록만 합의한다","교섭 기록은 남았으나 약조나 국경이 바뀌지는 않았습니다.","record"],
 ["gazetteer","지명과 풍습을 적은 문서를 먼저 제안한다","사신과 무엇을 교환할 수 있을지 다시 정했습니다.","mediation"]],{actorHistorical:"yeongnyu",otherFaction:"tang",fact:"goguryeoTangEmbassy628"}),
c("jipsabu-ledger-handover","품주의 마지막 인계","{visitor}은 예전 관청에서 빌려간 물자까지 새로 정리하는 곳에서 한 번에 결산하자고 합니다. 인계 전 후 어느 이름 아래에 적어야 합니까?","politics",["vassal"],651,651,"silla",h+"mobile/kc/view.do?code=kc_o100400","651년 품주가 개편되어 집사부가 설치됐다는 기록이 있습니다.",[
 ["separate","인계 전후 장부를 일단 나눈다","기한과 담당을 바꾸지 않은 채 새 관청은 필요한 사본만 받았습니다.","record"],
 ["outstanding","미지급 건부터 증빙을 맞춘다","돈을 한 쪽에 몰아 쓰지 않도록 지출을 살폈습니다.","investigate"]],{actorHistorical:"jindeok",fact:"jipsabuFinanceHandover"}),
c("alcheon-declines-council","앉을 수 없는 상석","회의 상석으로 불려온 {visitor}이 자리를 사양합니다. 그의 뜻이 이미 정해졌는지, 먼저 적어야 할 사람은 누구인지 의견이 다릅니다.","succession",["peer","vassal","liege"],654,654,"silla",h+"mobile/nh/view.do?levelId=nh_009_0020_0010_0010","진덕여왕 사망 후 신라에서 알천을 추대했으나 그가 사양하고 김춘추가 즉위했다는 기록이 전합니다.",[
 ["declined","본인이 사양했다는 말만 문서에 남긴다","다음 후보를 자동으로 지목하진 않았습니다.","record"],
 ["council","서명할 사람을 확인한 뒤 다시 모인다","후계가 난상토론 속에서 정해진 사실처럼 쓰이지 않았습니다.","mediation"]],{otherHistorical:"alcheon",fact:"jindeokDeadAndValidCandidates"}),
];
historyWaveC.push(
c("xiaowen-mourning","북위에서 입은 흰옷","북위 사절 {visitor}이 흰옷을 입은 효문제의 조의를 전합니다. 받은 예를 장부에 적는 일과 두 조정의 관계를 다시 약조하는 일은 다릅니다.","diplomacy",["foreign"],491,492,"goguryeo",h+"mobile/kc/view.do?code=kc_age_10&levelId=kc_n101700","장수왕이 사망했다는 소식에 북위 효문제가 애도식을 치렀다고 전합니다.",[
 ["ceremony","조의를 공식으로 받고 글의 종류를 적는다","위로에 대한 답례가 새 조약으로 읽히지 않도록 했습니다.","record"],
 ["letter","군주 집안 이름으로 짧게 감사를 보낸다","양국의 의무가 아니라 유족의 예로 전했습니다.","mediation"]],{otherFaction:"northern-wei",fact:"jangsuDeadXiaowenCondolence"}),
c("buyeo-families","부여에서 남겨 온 명부","부여에서 온 {visitor}은 남은 사람의 이름이 새 장부에서 빠지지 않았는지 먼저 묻습니다. 거처가 생겨도 고향의 약정이 그대로 이어질까요?","refugees",["foreign"],494,496,"goguryeo",h+"mobile/nh/view.do?levelId=nh_005_0030_0020_0050","494년 물길의 압박을 받은 부여 왕실이 고구려에 항복했다고 기록됩니다.",[
 ["lodging","빈집과 봄까지의 식량을 함께 배정한다","사람들은 머물 곳을 얻었지만 옛 토지 소유권을 자동으로 넘기지 않았습니다.","relief"],
 ["receipts","부여의 서리들과 합쳐 기존 물품 청구를 확인한다","남겨 온 기록을 쓸 수 있는 범위를 정했습니다.","investigate"]],{actorHistorical:"munja",otherFaction:"buyeo",fact:"buyeoSurrenderRefugeesUnplaced"}),
c("mireuk-queen-inscription","서탑에 남기는 왕후의 이름","봉안기에 적힐 이름과 돌을 다듬은 사람의 이름이 한 장에 올라왔습니다. 둘이 같은 역할을 맡았다고 쓸 수는 없습니다.","religion",["spouse","kin","vassal"],639,639,"baekje",h+"front/hm/view.do?levelId=hm_024_0050","금제 사리봉영기는 사택적덕의 딸인 백제 왕후의 기부와 639년 사리 봉안을 기록합니다. 전체 가람의 창건 경위와는 별개의 근거입니다.",[
 ["house","후원자의 기록에는 기부 항목만 적는다","봉안기의 이름을 공사 전체의 소유처럼 읽지 않도록 했습니다.","record"],
 ["craft","장인의 공은 별도의 장부에 적어 보상한다","기부와 품삯을 한쪽 이름에 합치지 않았습니다.","pay"]],{actorHistorical:"mu",fact:"sataekQueenAliveMireukDedication"}),
c("gyogi-petition","교기의 거처를 두고","{visitor}은 자신이 묵던 곳에서 더 지낼 수 없다는 말을 들었습니다. 내일 조정에 나갈 권리와 가족에게 안부를 전할 일은 별개라고 합니다.","politics",["kin","vassal","peer"],642,642,"baekje",h+"mobile/kc/view.do?code=kc_age_10&levelId=kc_n101560","642년 백제 의자왕 초기 정치 변동 때 왕족 교기 등 추방 기록이 전합니다.",[
 ["hearing","거처를 바꾸기 전에 당사자의 진술을 받는다","문은 열었으나 다른 가족에게 벌을 대신 묻지 않았습니다.","investigate"],
 ["post","가족에게 개인 서신을 보내도록 보장한다","사적 왕래와 조정의 출입을 따로 남겼습니다.","mediation"]],{actorHistorical:"uija",otherHistorical:"gyogi",fact:"gyogiResidenceDisputed"}),
c("five-commandery-records","웅진에서 바뀐 서류 표제","고을의 {visitor}에게서 전임과 새 관청의 인장이 같이 붙은 영수증이 왔습니다. 하나만 받으면 누군가는 이미 냈던 것을 또 내야 합니다.","politics",["vassal","foreign","peer"],660,661,"tang",h+"front/hm/view.do?levelId=hm_014_0050","660년 백제 멸망 뒤 당은 5도독부를 두려 했습니다. 모든 관청이 실제로 충분히 가동된 것은 아닙니다.",[
 ["recognize","기존 영수증은 임시로 인정하고 이중 징수를 막는다","통치권이 바뀌는 것과 다시 물건을 받는 일을 분리했습니다.","record"],
 ["hear","충돌하는 명령에 대해 고을 담당자의 진술부터 듣는다","장부의 표제를 통일하되 성립하지 않은 권한까지 확정하진 않았습니다.","mediation"]],{fact:"baekjeFallenUngjinAdministrationActive"})
);
