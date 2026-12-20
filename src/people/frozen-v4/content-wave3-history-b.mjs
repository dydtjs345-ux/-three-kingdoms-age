const nh="https://contents.history.go.kr/";
const yb="mobile/kc/view.do?levelId=kc_n101140";
const dt="front/kc/printViewPopup.do?levelId=kc_i100300";
const rows=[
["anwon-seals",545,"goguryeo","succession",["kin","vassal"],"front/hm/view.do?levelId=hm_009_0070","안원왕 말기의 두 가지 증언","두 외척 집안이 왕실에 출입할 권리를 서로 다르게 기억합니다. 어느 집의 회고도 왕위가 이미 정해졌다는 근거로 쓸 수는 없습니다.","『삼국사기』는 안원왕의 사망을 545년으로 적지만, 왕위를 둘러싼 외척의 갈등은 『일본서기』가 전한다.","두 집의 진술을 별개로 받는다","문서가 합쳐지는 동안 어느 편의 몫도 자동으로 인정되지 않았습니다.","record","다음 공식 회동까지 대리인을 정한다","서로의 출입을 따로 협의하고 즉위를 단정하지 않았습니다.","mediation"],
["hyeryang-leavers",551,"goguryeo","religion",["vassal","peer"],"front/nh/view.do?levelId=nh_005_0030_0040_0010","혜량이 떠난 뒤의 경책","나무궤를 맡았던 이가 두고 간 경책의 이름을 들고 왔습니다. 떠난 승려를 따르지 않은 사람도 허락을 받고 이를 읽고 싶다고 합니다.","국사편찬위원회는 『삼국사기』 거칠부 열전을 바탕으로 551년 고구려 승려 혜량의 신라 망명을 설명한다.","남은 독경 모임을 만나 관계를 잇는다","떠난 이들과 남은 이들을 다른 이름으로 낙인찍지 않았습니다.","friendship","경책의 주인과 위탁자를 대조한다","아무 명의도 분명치 않은 것은 보관했습니다.","record"],
["tang-letterheads",618,"goguryeo","diplomacy",["vassal","peer"],"mobile/kc/view.do?code=kc_age_10&levelId=kc_i100300","새 왕조 소식을 들은 서기","당 건국의 소식이 전해진 날, 예전에 수에 보냈던 문장의 호칭을 새 편지에 그대로 써도 되냐고 묻습니다.","618년 수 양제가 사망하고 이연이 당을 건국했다.","기존 사행의 장부부터 확인한다","받는 조정이 다른 편지는 같은 서랍에 뒤섞지 않았습니다.","record","문안의 호칭을 가까운 가신과 합의한다","정해지지 않은 관계를 새 약조처럼 적지 않았습니다.","mediation"],
["shuda-quarters",643,"goguryeo","religion",["vassal","peer"],"front/ta/view.do?levelId=ta_p71r_0020_1320","숙달 일행이 읽을 자리","새 강론이 열릴 터에 이미 다른 모임이 잡혀 있습니다. 장소가 한 곳뿐인데 먼저 있던 약속은 누가 살필까요?","『동국역사』의 643년 기록은 고구려가 당에 도교를 청해 숙달 등의 도사와 경전을 받았다고 전한다.","기존 모임과 새 강론의 시간을 나눈다","어느 한 쪽도 장소 전체를 넘겨받은 것은 아닙니다.","mediation","두 모임이 함께 읽을 수 있는 날을 정한다","참석은 선택으로 남기고 공부할 사람을 연결했습니다.","friendship"],
["xiangli-letters",644,"goguryeo","diplomacy",["vassal","peer"],dt,"상리현장과 두 종류의 답","상리현장이 돌아가기 전에 서리가 접견의 답과 조정 안에서만 돌릴 보고를 한 장에 적어 왔습니다.","당 사신 상리현장은 신라와의 관계를 두고 고구려를 압박했으며 연개소문은 당의 제안을 거절했다. 국사편찬위원회는 이를 644년 전쟁 전 교섭의 맥락에서 설명한다.","조정 안의 보고와 사신에게 보낼 답을 가른다","가신의 의견까지 공식 대답이 되지 않게 했습니다.","mediation","전임 접견 기록의 표현을 확인한다","누구의 답인지 확인되지 않는 부분을 표시했습니다.","record"],
["go-immu-envoy",647,"goguryeo","diplomacy",["kin","vassal"],yb,"고임무 앞에 놓인 빈 서찰","고임무 일행의 귀환 문서에 사람의 이름만 남길지, 그 사람이 맡은 일까지 적을지를 두고 의견이 갈립니다.","647년 보장왕의 아들 고임무가 당에 사신으로 갔다.","사행을 함께 정리할 가신을 돕는다","같이 일한 사람의 이름과 수고를 공식 장부에 남겼습니다.","friendship","사행의 역할부터 대조한다","왕자의 일이 곧 모든 동행의 일이 되지 않도록 적었습니다.","record"],
["boknam-taishan",666,"goguryeo","diplomacy",["kin","vassal"],yb,"태산에서 돌아온 의례 순서","고복남의 일행이 본 의례의 차례를 적어 왔습니다. 어떤 이는 국내 예식에도 그대로 옮기자고 합니다.","고구려 태자 고복남은 666년 당 태산의 봉선 의식에 참석했다.","외국 의례의 기록과 국내 예식을 구분한다","다른 조정에서 본 일이 국내에 곧바로 적용되지는 않았습니다.","mediation","일행이 같은 순서를 보았는지 확인한다","공통으로 기억하는 순서에만 표시를 달았습니다.","record"],
["nam-saeng-retainers",666,"goguryeo","succession",["kin","vassal"],dt,"누구에게 남았는지 묻는 공문","연씨 집안의 갈등 때문에 관리가 누군가의 친족이라는 이유만으로 한 편에 넣은 명단을 가져왔습니다.","666년 무렵 연개소문 사후 막리지가 된 연남생은 권력을 두고 동생들과 갈등했다.","명단의 근거를 한 줄씩 다시 묻는다","당사자의 말 없이 들어간 이름을 다시 가렸습니다.","record","관리의 가계와 맡은 직임을 따로 적는다","가족과 이어진 일이 곧 직무상 서약이 되지는 않았습니다.","mediation"],
["tang-migrant-receipts",669,"tang","politics",["vassal","peer"],"mobile/kc/view.do?levelId=kc_i100200","낯선 고을의 첫 인수증","당 관리에게 새로 온 사람들의 옛 주소와 도착한 집을 한 줄에 쓰라는 지시가 내려왔습니다. 가족이 서로 다른 곳에 기록된 경우가 보입니다.","당은 669년 고구려 유민 일부를 강남·회남·산남·경서 지역으로 옮겼다.","두 주소와 가족의 증언을 함께 확인한다","다른 곳에 도착한 가족의 기록을 뒤늦게 잇기 시작했습니다.","record","임시 명부와 최종 명부를 구분한다","인수 숫자가 실제 집안의 수와 같다고 단정하지 않았습니다.","mediation"],
["bojang-liaodong-office",677,"tang","diplomacy",["vassal","peer"],yb,"요동에서 보내야 할 첫 답","보장왕의 새 칭호가 적힌 문서가 왔지만, 귀환한 사람들은 무엇이 지금의 벼슬이고 무엇이 옛 왕호였는지 묻습니다.","당 고종은 677년 보장왕을 요동도독에 임명하고 조선왕에 봉했다.","새 관직의 업무만 따로 적는다","옛 왕호가 곧바로 옛 지배권을 돌려준다고 쓰지 않았습니다.","mediation","받아 써야 할 명칭을 맞춰 본다","다른 판단이 필요한 조항에는 표시를 남겼습니다.","record"]
];
const worldGates={
 "anwon-seals":{actorHistorical:"anwon",fact:"anwonInLawDisputeActive"},
 "hyeryang-leavers":{actorHistorical:"yangwon",fact:"hyeryangTookAsylumInSilla"},
 "tang-letterheads":{actorHistorical:"yeongnyu",fact:"newsOfTangFoundingReachedCourt"},
 "shuda-quarters":{actorHistorical:"bojang",fact:"shudaDaoistsArrived"},
 "xiangli-letters":{actorHistorical:"yeon-gaesomun",fact:"xiangliPresentedTangDemands"},
 "go-immu-envoy":{actorHistorical:"bojang",fact:"goImmuMissionReturned"},
 "boknam-taishan":{actorHistorical:"bojang",fact:"boknamTaishanMissionReturned"},
 "nam-saeng-retainers":{actorHistorical:"yeon-namsaeng",fact:"yeonBrothersConflictActive"},
 "tang-migrant-receipts":{actorHistorical:"tang-gaozong",fact:"goguryeoResettlementOrderActive"},
 "bojang-liaodong-office":{actorHistorical:"tang-gaozong",fact:"bojangLiaodongCommissionConfirmed"}
};
export const historyWave3B=rows.map(([id,y,faction,theme,roles,url,title,scene,fact,a,ar,ac,b,br,bc])=>({
 id:"h3b-"+id,title,scene,theme,roles,source:{url:nh+url,fact},requires:{yearMin:y,yearMax:y+1,faction,minAge:18,...worldGates[id]},
 choices:[{id:"a",label:a,result:ar,command:ac},{id:"b",label:b,result:br,command:bc}]
}));
