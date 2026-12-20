/* Documented premises; dialogue, local stakes, alternatives and results are invented. */
const aks=id=>"https://encykorea.aks.ac.kr/Article/"+id;
const nh="https://contents.history.go.kr/mobile/km/view.do?levelId=km_011_0030_0020_0020";
const data=[
["border-names","책성으로 가는 길에 묻는 이름",435,"goguryeo","diplomacy","foreign","E0055692","435년 방문한 북위 사신 이오는 고구려 동북 영역의 경계로 책성을 기록했다.","이오의 일행을 안내한 사람이 지명을 두 가지로 알려 왔습니다. 돌아갈 문서에 어느 쪽을 남길까요?","두 이름을 함께 기록한다","안내인의 설명과 함께 지명을 남겼습니다.","옛 문서의 이름만 적는다","사절은 통일된 표기를 받아 들었습니다."],
["song-exit-list","남조로 간다는 손님의 짐",438,"goguryeo","diplomacy","foreign","https://contents.nahf.or.kr/item/level.do?levelId=gt.d_0004_0010_0030_0030","고구려에 머물던 북연의 풍홍은 438년 남조 송에 망명을 요청했다.","송으로 떠난다는 소문에 풍홍 일행과 거래하던 사람들의 변제 청원이 쌓였습니다.","두 쪽의 거래 장부를 대조한다","아직 거래가 끝나지 않은 품목을 따로 적었습니다.","거처와 거래를 별도로 논의한다","채무 청원이 이주의 허가를 대신하지 않도록 기록했습니다."],
["yeorye-interpreter","여례 일행의 두 문장",472,"baekje","diplomacy","vassal","E0036328","472년 개로왕이 여례와 장무를 북위에 보내 외교 교섭을 시도했다.","국서 본문에 없는 뜻을 통역이 덧붙여야 할지 호송을 맡은 이들이 묻습니다.","본문과 말로 전할 말을 대조한다","통역본에 덧붙일 수 없는 문장을 구분했습니다.","해석의 폭을 사신에게 맡긴다","여례 일행은 답을 듣고 문안을 보완하기로 했습니다."],
["yeono-return","돌아온 여노의 예물 목록",480,"goguryeo","diplomacy","foreign","E0036298","480년 남제에 가던 고구려 사신 여노는 북위에 붙잡혔다가 고구려로 돌아왔다.","남제까지 가지 못한 예물의 목록과 북위가 돌려보낸 품목이 맞지 않습니다.","인수할 때의 서류를 확인한다","확인하지 못한 품목에는 물음표를 남겼습니다.","예물보다 돌아온 사람들을 먼저 챙긴다","물품 분쟁은 뒤로 미루고 여행자의 비용을 먼저 정리했습니다."],
["geumgang-ledger","금강사의 지붕 아래",498,"goguryeo","religion","vassal","E0019639","문자명왕은 498년 금강사를 창건했다.","절을 세우는 비용과 완공 뒤 지붕을 고치는 비용을 한 장부에 적자는 청이 왔습니다.","두 비용을 나눠 기록한다","창건 뒤에 들 돈이 얼마나 되는지 보이기 시작했습니다.","가문마다 맡을 일을 나눈다","다른 집의 기여를 대신 집계하지 않기로 했습니다."],
["liang-first-return","양으로 떠나는 앞선 사행",512,"baekje","diplomacy","foreign","E0019017","무령왕은 512년과 521년에 양에 사신을 보냈다. 이 장면은 512년 사행에서 출발한다.","처음 이 사행에 오른 서기가 돌아오는 길에도 자기 장부를 맡아도 되냐고 묻습니다.","같은 서기에게 귀환 장부를 맡긴다","사행의 출발과 귀환 기록을 한 권으로 묶었습니다.","귀환 때 다른 이가 대조하게 한다","보내는 목록과 돌아오는 목록을 따로 확인합니다."],
["danyang-text","단양이의 첫 강독",513,"baekje","education","peer","E0019017","백제는 513년 오경박사 단양이를 왜에 보냈다.","단양이에게 보낼 사본을 묶던 장인이 학당 몫까지 싣는 건 아닌지 묻습니다.","학당에 남는 사본부터 확인한다","어느 책이 남는지 적은 뒤 짐을 쌌습니다.","도착해 읽을 사람에게 별도 표를 준다","서로 쓰는 표기가 다른 곳에 작은 표를 끼웠습니다."],
["go-readers","고안무에게 맡길 질문",516,"baekje","education","peer","E0019017","백제는 516년 오경박사 고안무를 왜에 보냈다.","후학들이 고안무가 떠나기 전에 같은 문장의 다른 풀이를 물어보려 합니다.","서로 다른 풀이를 둘 다 보낸다","질문지는 답을 미리 정하지 않은 채 봉해졌습니다.","남을 사람부터 함께 읽게 한다","다음 만남에 같은 질문을 다시 들고 오기로 했습니다."],
["liang-artisans","책을 묻고 장인을 묻다",541,"baekje","diplomacy","vassal",nh,"541년 성왕은 양에 사신을 보내 모시박사, 경의, 공장, 화사 등을 구했다.","청할 항목이 길어지자 장인의 거처와 책을 읽을 자리부터 정해 달라는 말이 나왔습니다.","사람과 책을 따로 준비한다","머무를 곳을 정한 뒤 책이 닿을 곳을 적었습니다.","한곳에서 함께 배울 자리를 낸다","회신이 올 때까지 쓸 공간을 나누어 마련했습니다."],
["wangheung-memorial","왕흥사의 이름 없는 자리",577,"baekje","religion","kin","https://portal.nrich.go.kr/kor/collectRelicsUsrView.do?idx=56&menuIdx=1227","위덕왕 때인 577년 왕흥사가 세워졌다. 사리기 명문은 죽은 왕자를 위한 건립을 전한다.","추모의 자리에 어느 집 이름까지 남길지 모인 친족의 생각이 다릅니다.","추모 문안은 짧게 두기로 한다","기여의 내역은 별도 장부에만 남겼습니다.","이름보다 맡은 일을 기록한다","건립을 도운 사람들이 맡은 일로 기록됐습니다."],
["hyeja-lessons","혜자에게 들려줄 질문",595,"goguryeo","education","foreign","E0037554","고구려 승려 혜자는 595년 일본에 건너갔고 쇼토쿠 태자의 스승이 되었다.","같은 경문의 뜻을 놓고 사절의 안내인과 혜자의 동행인이 서로 다른 풀이를 내놓습니다.","두 풀이를 모두 물어본다","어느 풀이가 어느 사람에게서 나왔는지 남겼습니다.","가르칠 말을 혜자에게 맡긴다","설명은 혜자가 현지에서 직접 하기로 했습니다."],
["aja-portrait","아좌가 받을 빈 판",597,"baekje","diplomacy","foreign","E0034404","일본서기는 백제 왕자 아좌가 597년 일본에 건너갔다고 전한다. 전하는 초상의 작자까지 단정하지 않는다.","왕자의 방문을 기념할 물건에 얼굴을 남길지 이름만 남길지를 두고 의견이 갈렸습니다.","그림은 뒤에 결정하고 방문을 기록한다","기념의 말이 현지 물건과 섞이지 않도록 적었습니다.","현지에서 재료부터 물어본다","사절은 쓸 수 있는 재료의 묶음부터 청했습니다."],
["damjing-tools","담징의 종이와 먹",610,"goguryeo","education","peer","E0013838","일본서기는 담징이 610년 일본에 건너가 종이와 먹 등의 제작법을 전했다고 한다.","먼 길을 가는 담징에게 완성품을 들려보낼지, 현지에서 함께 만들 사람을 정할지 묻습니다.","완성품 몇 점을 먼저 건넨다","현지에서 무엇이 만들어지는지 비교할 표본을 남겼습니다.","같이 일할 사람을 먼저 찾는다","방법을 기억하며 적을 동행자를 정했습니다."],
["tang-scriptures","당에서 온 도사의 강론",624,"goguryeo","religion","foreign","E0015518","삼국유사는 624년 당에서 도사와 천존상이 와서 도덕경을 강론했다고 전한다.","강론을 청한 이와 먼저 말을 들었던 이가 남은 자리를 놓고 각자의 사람을 추천합니다.","추천을 받되 자리를 나눈다","두 모임의 사람이 같은 자리에서 강론을 들었습니다.","기록을 남겨 참석하지 못한 이에게 돌린다","강론을 옮겨 적은 사람이 확인할 내용을 표시했습니다."],
["tang-students","함께 돌아올 두 학인",625,"goguryeo","education","vassal","E0037359","영류왕 때인 625년 고구려가 당에 사람을 보내 불교와 도교를 배워 오게 했다.","떠날 사람들은 서로 배우는 것이 다르니 귀국 보고도 따로 받아 달라고 합니다.","따로 보고하고 함께 비교한다","서로의 공부를 한 장부에 덮어쓰지 않기로 했습니다.","돌아와 함께 공개 강독을 연다","두 사람이 같은 자리에서 배운 것을 나누기로 했습니다."]
];
const conditions={
 "border-names":{actorHistorical:"jangsu",otherHistorical:"yi-o",otherFaction:"northern-wei",fact:"weiBorderEmbassy"},
 "song-exit-list":{actorHistorical:"jangsu",otherHistorical:"feng-hong",otherFaction:"northern-yan",fact:"fengHongSongRequest"},
 "yeorye-interpreter":{actorHistorical:"gaero",otherHistorical:"yeorye",fact:"baekjeWeiEmbassy"},
 "yeono-return":{otherFaction:"northern-wei",fact:"yeonoReturnedAndInventoryOpen"},
 "geumgang-ledger":{actorHistorical:"munja",fact:"geumgangFoundingAuthorized"},
 "liang-first-return":{actorHistorical:"muryeong",otherFaction:"liang",fact:"liangTradeEmbassyOpen"},
 "danyang-text":{otherHistorical:"danyang-i",fact:"waScholarExchangeOpen"},
 "go-readers":{otherHistorical:"go-anmu",fact:"waScholarExchangeOpen"},
 "liang-artisans":{actorHistorical:"seong",fact:"liangArtisanPetitionOpen"},
 "wangheung-memorial":{actorHistorical:"wideok",fact:"wangheungDedicationOpen"},
 "hyeja-lessons":{otherFaction:"wa",fact:"hyejaWaMissionOpen"},
 "aja-portrait":{actorHistorical:"aja",otherFaction:"wa",fact:"ajaWaVisitOpen"},
 "damjing-tools":{otherHistorical:"damjing",fact:"damjingWaMissionOpen"},
 "tang-scriptures":{actorHistorical:"yeongnyu",otherFaction:"tang",fact:"tangDaoistEmbassyOpen"},
 "tang-students":{actorHistorical:"yeongnyu",fact:"tangStudentExchangeOpen"}
};
export const historyWaveB=data.map(([id,title,year,faction,theme,role,source,fact,scene,a,ar,b,br])=>({
 id:"h2b-"+id,title,scene,theme,roles:[role],
 source:{url:source.startsWith("https:")?source:aks(source),fact},
 requires:{yearMin:year,yearMax:year+1,faction,...conditions[id]},
 choices:[{id:"a",label:a,result:ar,command:"record"},{id:"b",label:b,result:br,command:"mediation"}]
}));
