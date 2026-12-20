// Historical premise only is sourced; scenes and consequences are fictional.
const A=id=>"https://encykorea.aks.ac.kr/Article/"+id;
const rules={
 "northern-qi-ranks":{actorHistorical:"yangwon",otherFaction:"northern-qi",fact:"qiInvestitureOffered"},
 "cui-liu-reception":{actorHistorical:"yangwon",otherHistorical:"cui-liu",otherFaction:"northern-qi",fact:"cuiLiuReceptionDisputed"},
 "hwando-deeds":{actorHistorical:"yangwon",fact:"hwandoDisorderAndGrantsDisputed"},
 "zhou-sui-seals":{actorHistorical:"pyeongwon",fact:"zhouSuiDocumentsBothReceived"},
 "jangan-neighbors":{actorHistorical:"pyeongwon",fact:"janganActuallyNewCapital"},
 "return-names":{actorHistorical:"yeongnyu",otherFaction:"tang",fact:"tangGoguryeoPrisonerExchange"},
 "monument-memory":{actorHistorical:"yeongnyu",fact:"tangMonumentDelegation"},
 "wideok-after-seong":{actorHistorical:"wideok",fact:"seongDeadAndWideokRecognized"},
 "jin-dadeok-reception":{actorHistorical:"yeongnyu",otherHistorical:"chen-dade",otherFaction:"tang",fact:"tangDadeEnvoyArrived"},
 "tang-warning-discussion":{actorHistorical:"uija",fact:"tangWarningActuallyReceived651"}
};
export const historyWaveD=[
["northern-qi-ranks",550,"goguryeo","diplomacy","foreign","E0035688","북제에서 보낸 긴 호칭","새 책봉문을 읽던 서리가 글줄마다 국왕의 칭호를 그대로 적어야 하는지 묻습니다.","550년 양원왕은 북제로부터 고구려왕 등의 작호를 받았다.","외교문서에는 받은 칭호를 그대로 쓴다","받은 문구를 국내 장부와 섞지 않았습니다.","긴 칭호에 쓰임새를 설명하는 별지를 붙인다","사절이 표기를 다른 문서에도 쓸 수 있도록 반대편에 주석을 달았습니다."],
["cui-liu-reception",552,"goguryeo","diplomacy","foreign","E0035688","최유를 맞이한 빈 의자","예법을 두고 말이 오간 직후, 접견을 맡은 이들이 상대의 자리를 그대로 둘지 묻습니다.","552년 북제 사신 최유의 행동이 고구려에 무례한 것으로 받아들여졌다.","접견을 이어가고 이견을 글로 남긴다","예법 논쟁과 전달할 국서를 따로 처리했습니다.","예법을 논하는 작은 자리를 먼저 열어 준다","서로 기대한 접견 순서의 차이를 확인했습니다."],
["hwando-deeds",557,"goguryeo","politics","vassal","E0035688","환도성에서 꺼내 온 증서","환도성의 소요 뒤, 서리가 서로 다른 사람 이름이 적힌 밭문서 두 장을 내밉니다.","557년 환도성에서 간주리가 모반을 꾀했다는 기록이 있다.","두 문서의 날짜와 증인을 확인한다","소요에 대한 혐의와 밭을 누가 맡을지는 따로 기록했습니다.","올해의 수확 몫부터 임시로 정한다","소유 판단이 나기 전에 다른 곳으로 곡식이 넘어가지 않게 했습니다."],
["zhou-sui-seals",581,"goguryeo","diplomacy","vassal","E0060039","전년 문서와 새 나라의 도장","전년에 쓰던 북주 문서와 올해 받은 수의 문서를 한 상자에 둘지 서리가 묻습니다.","평원왕은 580년 북주와 교섭했고, 581년 북주를 이은 수나라와 외교관계를 맺었다.","두 왕조의 문서를 따로 묶는다","연속되는 조항은 목록에 표시했습니다.","같은 사행의 장부에서 왕조가 바뀐 해를 적는다","물품을 비교할 수 있게 연도별로 표를 나눴습니다."],
["jangan-neighbors",586,"goguryeo","politics","vassal","E0048656","장안성의 새 이웃","장안성으로 옮겨 온 두 가족이 한 치수로 적힌 뜰을 서로 자기 몫이라 합니다.","고구려는 평원왕 28년인 586년 장안성으로 천도했다.","새 이웃 앞에서 집터의 범위를 함께 잰다","서로 물러설 수 있는 작은 공간을 찾아 장부에 적었습니다.","우물로 가는 공동 통로를 먼저 정한다","한 쪽의 집터가 정해지기 전에도 길을 함께 쓸 수 있습니다."],
["return-names",622,"goguryeo","diplomacy","foreign","E0037359","당에서 돌아온 이름","돌아온 사람들이 고향에서 부르던 이름과 그동안 문서에 올라 있던 이름을 서로 다르게 말합니다.","622년 고구려와 당은 앞선 고구려·수 전쟁에서 잡힌 사람들을 교환했다.","두 이름과 확인한 증인을 같이 적는다","고향 사람의 증언이 없던 줄에는 확인을 기다린다고 남겼습니다.","본인이 택한 이름부터 장부에 싣는다","이름이 바로 맞지 않아도 거처 확인을 먼저 할 수 있게 했습니다."],
["monument-memory",631,"goguryeo","diplomacy","peer","E0055847","없어진 표석을 기억하는 법","돌아가며 제사를 돌보던 집이 이제 묻는 것은 다음 모임에 누구를 불러야 하는가입니다.","631년 당 사신 장손사는 고구려의 대수 전쟁 기념물인 경관을 헐었다는 기록이 있다.","참석한 집안의 기억부터 따로 듣는다","공적인 외교 문서와 별도의 기억이 남았습니다.","모임은 열되 새 표석 논의는 미룬다","기념물을 새로 세우는 일과 추모하는 일을 분리했습니다."],
["wideok-after-seong",554,"baekje","succession","vassal","https://db.history.go.kr/id/sg_027r_0020_0010","다음 왕의 첫 청원문","성왕 사망 소식이 확인된 뒤 귀족과 궁정이 다음 군주에게 제출할 첫 청원문의 명단을 서로 다르게 적었습니다.","삼국사기는 성왕이 관산성 전투에서 사망한 뒤 아들 창인 위덕왕이 554년에 즉위했다고 서술합니다.","각 집의 청원을 별지에 함께 받는다","즉위 문서 한 장에 동의와 이견을 덮어쓰지 않았습니다.","먼저 왕실 의례와 공적 승인 절차를 나눈다","조정이 함께 처리해야 할 일만 남겼습니다."],
["jin-dadeok-reception",641,"goguryeo","diplomacy","foreign","E0037359","사절이 듣고 싶어 한 고을 이름","당 사절이 고을 이름의 유래를 묻자, 안내인이 어디까지 답할지 의견을 구합니다.","641년에 당 사절이 고구려의 내정과 지리를 살폈다는 기록이 있다.","공개된 고을 이름의 유래만 이야기한다","사적인 집안 사정과 풍문은 답하지 않았습니다.","어떤 질문을 받았는지 접견 뒤 따로 적는다","다음 사행에도 참고할 수 있도록 답과 질문을 구분했습니다."],
["tang-warning-discussion",651,"baekje","diplomacy","vassal","E0043357","651년 서신을 읽는 두 파벌","당의 서신을 회의에서 읽어 주자 한쪽은 신라에 먼저 뜻을 묻고, 다른 쪽은 답서부터 쓰자고 합니다.","651년 당은 백제에 신라와 싸우지 말고 협력하라고 강하게 요구했다.","우선 당에 짧은 답서를 보낸다","협의할 일이 남았음을 분명히 기록했습니다.","신라가 무엇을 들었는지 먼저 묻는다","서로 전달받은 말이 같은지부터 확인합니다."]
].map(([id,y,faction,theme,role,source,title,scene,fact,a,ar,b,br])=>({
 id:"h2d-"+id,title,scene,theme,roles:[role],source:{url:source.startsWith("https:")?source:A(source),fact},requires:{yearMin:y,yearMax:y+1,faction,...rules[id]},
 choices:[{id:"a",label:a,result:ar,command:"record"},{id:"b",label:b,result:br,command:"mediation"}]
}));
