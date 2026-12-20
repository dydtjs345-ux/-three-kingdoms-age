import {validate} from "./engine.mjs";
import {expandEncounters} from "./variants.mjs";
const add=(who,k,n)=>["add",who,k,n], gold=n=>add("actor","gold",n), fame=n=>add("actor","prestige",n),
 leg=n=>add("actor","legitimacy",n), stress=n=>add("actor","stress",n), grain=n=>add("estate","grain",n),
 calm=n=>add("estate","stability",n), wealth=n=>add("estate","wealth",n), op=n=>["opinion",n], loyal=n=>["loyalty",n],
 dip=n=>["diplomacy",n], flag=s=>["flag",s];
const next=(id,delay)=>({id,delay,onSuccess:true});
const ch=(id,label,result,effects=[],extra={})=>({id,label,result,effects,...extra});
const E=(id,title,scene,when,choices,extra={})=>({id,title,scene,when,choices,weight:1,kind:"fiction",...extra});
const F=(id,title,scene,when,choices)=>E(id,title,scene,when,choices,{follow:true,cooldown:24});
const paid=(n,ai=2)=>({when:{minGold:n},ai});
const H=(id,title,scene,when,source,choices,extra={})=>E(id,title,scene,when,choices,{
 kind:"history",once:"world",source,weight:2.2,...extra
});
const source=(url,fact)=>({url,fact});
const fictionBase=[
E("double-seal","두 개의 봉인","{visitor}이 곡물 창고의 명패 두 장을 놓습니다. 같은 창고를 봉인했는데 하나에는 들어온 곡물이, 다른 하나에는 사라진 곡물이 적혀 있습니다.",{authority:"vassal",maxOpinion:20,maxGrain:42,owns:true},[
 ch("audit","두 장 모두 공개한다","결산을 공개하자 창고지기가 겨울 약속을 기억한다고 나섰습니다.",[fame(3),op(-7),loyal(-5),flag("seal-audit")],{then:next("warehouse-oath",1),aiTraits:{just:6}}),
 ch("private","봉신과 조용히 장부를 맞춘다","분쟁은 밖으로 새지 않았지만 제때 풀지 못한 곡물은 장부에서 사라졌습니다.",[op(7),loyal(3),calm(-3)])],
 {bias:[{when:{maxLoyalty:35},factor:2},{when:{diplomacy:"war"},factor:1.6}]}),
F("warehouse-oath","창고지기의 증언","지난번 봉인 조사가 {place}에 돌아왔습니다. 창고지기는 누구의 잘못인지보다, 먼저 약속한 겨울 무급 노역 면제를 지켜 달라고 합니다.",{authority:"vassal",flag:"seal-audit",owns:true},[
 ch("protect","증언과 겨울 약속을 모두 보장한다","사람들은 말한 대가가 벌이 아니었다는 것을 기억합니다.",[gold(-14),calm(7),loyal(4)],paid(14)),
 ch("seal","증언을 봉하고 기록만 남긴다","소문은 잠잠해졌지만 창고지기는 다시는 입을 열지 않겠다고 합니다.",[op(-3),calm(-2)])]),
E("three-names","아이 셋의 이름","{visitor}이 명부 귀퉁이의 세 이름을 가리킵니다. 한집의 세 일손이 모두 공동 부역에 나가면 올겨울 밥을 지을 어른이 없습니다.",{authority:"vassal",minLoyalty:65,owns:true,diplomacy:["war","tense"]},[
 ch("exempt","한 명의 부역만 면제한다","집은 일손을 지켰지만, 같은 사정을 가진 이웃의 청원이 이어졌습니다.",[op(6),loyal(5),leg(-2),calm(4)]),
 ch("same","명부는 바꾸지 않고 집에 곡물을 보낸다","공평한 부역 명부는 유지됐습니다. 곡물은 내일 배급됩니다.",[grain(-9),leg(4),op(-2)],{when:{minGrain:9}}),
 ch("listen","다른 집의 사정도 함께 조사하게 한다","아직 면제는 없지만 마을마다 어떤 손이 비게 될지 확인하기로 했습니다.",[stress(2),op(1)])]),
E("gate-cord","성문 위의 새 끈","성문 위의 {visitor} 가문 끈이 군주의 표식보다 높게 걸렸습니다. 그는 그 문을 지난겨울 대신 지켰다는 말을 덧붙입니다.",{authority:"vassal",personal:"rival",owns:true},[
 ch("credit","공로는 새기되 끈의 높이는 맞춘다","공로와 권위를 따로 남겼습니다. 봉신은 형식적인 허리를 굽혔습니다.",[fame(3),op(3),loyal(2)],{aiTraits:{diplomatic:4}}),
 ch("remove","규정대로 끈을 내리게 한다","다음 날 끈은 내려갔지만 문지기의 표정은 더 딱딱해졌습니다.",[leg(4),op(-8),loyal(-3)])]),
E("broken-tiles","기왓장 셋","{visitor}이 깨진 기왓장만 들고 왔습니다. 자재가 빼돌려졌는지, 흙이 잘못 구워졌는지 어느 쪽도 쉽게 입증되지 않습니다.",{authority:"vassal",owns:true,maxGold:80},[
 ch("inspect","장인과 봉신을 함께 불러 확인한다","실수와 손실의 책임을 분리했습니다. 공사는 느려도 신뢰를 건졌습니다.",[gold(-10),calm(4),op(5)],paid(10)),
 ch("defer","다음 마감까지 기존 약정을 유지한다","보상은 꺼내지 않았지만 재료도 제때 오지 않았습니다.",[wealth(-3),loyal(-3)])]),
E("single-cart","수레 한 대의 나루","물이 오른 뒤 {visitor}이 좁은 나루를 빌려 주겠다고 합니다. 나룻길을 고치면 두 집 수레가 겨우 한 대씩 지나갈 수 있습니다.",{authority:["peer","vassal"],terrain:"river",owns:true},[
 ch("share","둘이 갹출하고 통행 수입을 나눈다","판자를 함께 깔았습니다. 아직 약정에 쓰지 않은 품목이 남았습니다.",[gold(-18),wealth(7),op(6),flag("ferry-share")],{...paid(18),then:next("third-cargo",2)}),
 ch("alone","우리 쪽 선착장부터 수리한다","수입은 지켰지만 가까운 길 하나를 얻을 기회는 사라졌습니다.",[calm(-3),op(-5)])]),
F("third-cargo","세 번째 토산물","나루를 같이 쓴 지 두 달입니다. 소금도 비단도 아닌 땔감 거래가 커졌는데, {visitor}과 맺은 약정엔 땔감이 없습니다.",{flag:"ferry-share",authority:["peer","vassal"],terrain:"river",owns:true},[
 ch("renegotiate","땔감 몫을 새로 합의한다","정확한 몫을 적자 여러 수레가 늦게나마 돌아왔습니다.",[wealth(4),op(-1)]),
 ch("let","이번 계절만 기존 몫으로 둔다","명문 규칙보다 관계를 앞세운 결정은 다음 교섭 때 전례가 됐습니다.",[op(8),wealth(-2)])]),
E("night-stay","머물러도 되는 밤","{realm} 사신 {visitor}은 돌아갈 도장을 받았지만 수행원 하나가 쓰러졌습니다. 체면 때문에 출발을 미룰 수 없다고 합니다.",{authority:"foreign",diplomacy:"allied",maxOpinion:45},[
 ch("guest","숙소를 하루 더 내주되 기록은 남기지 않는다","사신은 체면을 지켰고, 수행원은 나을 시간을 얻었습니다.",[gold(-12),op(9),dip(4)],paid(12)),
 ch("public","공식 사유를 적어 연장한다","사절단은 시간을 얻었습니다. 사신은 자기 나라에 해명할 일이 생겼습니다.",[dip(3),op(-4),fame(2)])]),
E("empty-boat","강에 띄운 빈 배","{place}에 닿은 빈 배에 국경 양쪽의 작업 표지가 모두 새겨 있습니다. {visitor}은 자기 나라 선착장의 것이라고 주장합니다.",{authority:"foreign",diplomacy:["neutral","allied","truce"],terrain:"river"},[
 ch("repair","공동 수리를 조건으로 반환한다","조각난 판자가 양쪽 장터의 이야기거리가 됐습니다.",[gold(-11),dip(7),op(3)],paid(11)),
 ch("record","배는 묶어 두고 작업 표지만 기록한다","소유가 분명해질 때까지 배는 멈췄습니다.",[dip(-3),leg(2)])]),
E("rain-letter","비가 와도 남는 약속","적국의 {visitor}이 나라 이름도 군기 얘기도 없이, 예전에 함께 고친 지붕만 적었습니다. 받는 이는 너밖에 없을 편지입니다.",{authority:"foreign",diplomacy:"war",personal:"friend"},[
 ch("reply","사적인 안부만 답한다","{visitor}은 너의 침묵이 아니었다는 사실을 기억합니다.",[op(12),stress(-4),flag("rain-answered")],{then:next("postwar-letter",2),
  risk:{chance:.38,skill:"diplomacy",text:"답장이 사람들 입에 오르내렸습니다. 거래는 없었지만 의심이 남았습니다.",effects:[leg(-4),stress(5)]}}),
 ch("file","답장하지 않고 편지를 보관한다","외교의 말은 한 줄도 어긋나지 않았습니다. 옛 친구는 답을 받지 못했습니다.",[op(-9),leg(3),stress(4)])],
 {bias:[{when:{trait:"loyal"},factor:1.55},{when:{minOpinion:80},factor:1.6}]}),
F("postwar-letter","빈자리의 답장","전운이 걷히자 {visitor}이 국경 가까이 와 오래전 사적인 답장을 다시 읽자고 합니다.",{authority:"foreign",diplomacy:["truce","neutral","allied"],flag:"rain-answered",personal:"friend"},[
 ch("witness","공식 사신을 입회시킨다","두 사람의 말은 공식 기록에 남았습니다. 친구의 편지는 더 이상 두 사람만의 것이 아닙니다.",[dip(7),op(-3)]),
 ch("private","예전처럼 두 사람끼리 읽는다","정치에도 힘이 되는 우정이지만 이번 합의 역시 공식 조약은 아닙니다.",[op(8),stress(-4)])]),
E("one-pass","남은 통행표","휴전의 끝날. 서로 다른 집으로 돌아갈 두 사람이 양국 인장이 찍힌 마지막 표 한 장을 들고 있습니다.",{authority:"foreign",diplomacy:"truce",border:true},[
 ch("extend","두 사람이 쓸 수 있도록 연장을 청한다","신속하진 않았지만 어느 집을 더 귀하게 여긴다는 말은 나오지 않았습니다.",[dip(3),calm(-2)]),
 ch("first","먼 길부터 먼저 보내자고 권한다","한 사람은 제때 갔고 한 사람은 그 결정을 잊지 않았습니다.",[dip(-3),op(-2),fame(2)])]),
E("hide-price","가죽에 적힌 가격","{visitor}이 양쪽 통역을 데려왔습니다. 같은 가죽을 한쪽은 상등, 다른 쪽은 마른 가죽이라고 부릅니다.",{authority:"foreign",diplomacy:["neutral","allied"],personal:"rival"},[
 ch("samples","장터 한복판에서 표본을 함께 고른다","다툼을 끝내진 못했지만 앞으로는 같은 눈금으로 값을 매깁니다.",[gold(-16),dip(6),wealth(5)],paid(16)),
 ch("tariff","기존 값으로만 거래한다","수입은 당장 흔들리지 않았지만 거래 수레가 줄었습니다.",[wealth(-4),op(-3),dip(-2)])]),
E("name-on-plank","판자에 남은 이름","흘러온 창고 판자에 {visitor} 집안의 이름이 남아 있습니다. 가족 선물로 돌려주면 국경 건너 땅의 권리를 인정한 것처럼 보일 수도 있습니다.",{authority:"foreign",terrain:"river",diplomacy:["neutral","allied"],personal:["family","spouse"]},[
 ch("record","양국 관리가 보는 앞에서 반환한다","가족의 예의와 영지 기록이 다른 일임을 문서에 남겼습니다.",[dip(5),op(3),leg(2)]),
 ch("house","가족 집에 사적으로 물어준다","집안은 고마워했지만 국경 관리는 결산을 이해하지 못했습니다.",[gold(-10),op(9),leg(-2)],paid(10)),
 ch("hold","사정이 확인될 때까지 보관한다","기록은 바뀌지 않았습니다. 집안에서는 너의 답을 기다립니다.",[op(-4)])]),
E("last-seat","향연의 끝자리","잔치에서 {visitor}이 가장 늦게 도착한 작은 영주에게 자기 자리를 내줬습니다. 칭찬하면 경쟁자의 평판도 함께 올라갑니다.",{authority:["peer","court"],personal:"rival"},[
 ch("praise","모두 앞에서 양보를 칭찬한다","서로의 명성은 같이 올랐지만 예전의 앙금은 조금 가셨습니다.",[fame(2),add("other","prestige",4),op(8)],{aiTraits:{just:4}}),
 ch("seat","정해 둔 자리표를 다시 펼친다","순서는 지켰으나 잔칫상 위 이야기가 끊겼습니다.",[leg(3),op(-4),stress(3)])]),
E("upturned-cup","술잔 밑의 돌","{visitor}이 술잔을 거꾸로 놓습니다. 우정을 부탁하는 건지 지붕을 부탁하는 건지, 군주에게는 알려지고 싶지 않다는 말만 분명합니다.",{authority:["peer","court"],personal:"friend",minInfluence:32},[
 ch("roof","우리 집에 머물 자리를 내준다","친구는 지붕을 얻었습니다. 네 이름도 함께 거론되기 시작했습니다.",[gold(-12),op(10),stress(4)],{...paid(12),aiTraits:{loyal:5}}),
 ch("letter","먼 고을의 소개장만 건넨다","도울 수는 있으나 대신 결정해 줄 수는 없다고 했습니다.",[op(-3),stress(-2)])]),
E("ancestor-face","같은 얼굴의 초상","{visitor}과 너는 같은 시조의 초상화를 두고 서로 다른 이야기를 들었습니다. 듣고 있던 이들은 벌써 다음 대표가 누구인지 눈치를 봅니다.",{authority:["court","peer","liege","vassal"],personal:"family",kin:["sibling","cousin"],maxOpinion:25,minInfluence:35},[
 ch("joint","함께 제향을 이끈다","후계가 확정된 것은 아니지만, 이번에는 두 사람이 같이 나섰습니다.",[leg(4),op(7),add("other","prestige",3)]),
 ch("store","의논이 끝날 때까지 초상을 모신다","초상은 안전해졌지만 한쪽이 다른 쪽을 밀어낸다는 소문이 돌았습니다.",[leg(-2),op(-6)])]),
E("household-guardian","조카가 서 본 마당","{visitor}은 어린 {ward}의 후견을 맡고 싶어 합니다. 아이를 집 가까이 두면 든든하지만, 친족이 고을의 다음 세대까지 가르치는 셈입니다.",{kin:"sibling",hasWard:true,minOtherAge:18,minOpinion:10},[
 ch("appoint","형제에게 아이의 후견을 맡긴다","{ward}의 후견인이 정해졌습니다. 이제 {visitor}도 아이의 성장에 관여합니다.",[["guardian","other"],op(8),stress(-4),leg(-1)],{ai:6,aiTraits:{loyal:5,ambitious:-2}}),
 ch("decline","함께 돌보되 공식 후견은 아직 정하지 않는다","아이의 후견 자리는 비었습니다. 가족은 도와달라는 부탁과 결정을 맡긴다는 말을 구분합니다.",[op(-4),leg(2)])],
 {bias:[{when:{minOpinion:55},factor:2.5},{when:{authority:"vassal",minLoyalty:70},factor:1.55}]}),
E("two-slates","두 아이의 글공부","{visitor}과 너의 집 아이들이 서로의 집안 표지를 바꿔 적으며 웃었습니다. 어른들은 이 웃음이 먼 훗날도 이어질지 궁금해합니다.",{authority:"vassal",minLoyalty:50,noFlag:"tutor-pair",owns:true},[
 ch("teach","둘에게 같은 스승을 붙여준다","한 집안의 체면이 아니라 두 집의 공부에 곡식과 시간을 썼습니다.",[gold(-15),op(5),loyal(5),flag("tutor-pair")],{...paid(15),then:next("old-slates",12)}),
 ch("apart","각자 가문에서 공부하게 한다","규율은 지켰지만 두 서판은 다시 교실에서 만나지 못했습니다.",[leg(2),op(-1)])]),
F("old-slates","바뀐 서판","지난해 같은 서판에 쓰던 두 아이가 둑 수리 책임을 나누어 적었습니다. {visitor}은 아이들 약속을 어른이 처음부터 고칠 것인지 묻습니다.",{authority:"vassal",flag:"tutor-pair",owns:true},[
 ch("trial","이번 수리는 두 집에 맡긴다","함께 맡은 일이 무사히 끝나자 봉신은 다음 일도 겁내지 않았습니다.",[calm(6),loyal(6)]),
 ch("oversee","최종 배분은 성주가 한다","일은 빨랐지만 한 집에서만 책임자가 나왔습니다.",[leg(3),loyal(-2)])]),
E("stones-in-camp","활 대신 바둑돌","전쟁 소식으로 정신없는 저녁, {visitor}이 군량 장부 옆에 바둑돌을 올려놓습니다. 젊은 지휘자들은 다음 수보다 급료를 궁금해합니다.",{authority:["peer","vassal"],diplomacy:"war",personal:"friend"},[
 ch("ledger","장부부터 공개하고 모자란 급료를 보탠다","돌은 두지 못했지만, 젊은이들은 군량이 어디로 가는지 알게 됐습니다.",[gold(-18),op(7),calm(5)],paid(18)),
 ch("rest","오늘은 쉬고 아침에 장부를 펼친다","친구가 짧게 웃었습니다. 급료의 답은 아직 아침에 있습니다.",[stress(-6),calm(-2)])]),
E("cold-kiln","불 꺼진 가마","{place}의 그릇이 제때 나오지 않았습니다. {visitor}은 누가 독촉했는지보다 오늘 새 땔감을 어떻게 구하느냐가 문제라고 합니다.",{authority:["court","vassal"],owns:true,maxStability:62},[
 ch("extend","납기를 늦추고 공급비를 댄다","장인은 천천히 구울 시간을 얻고 고을은 다음 몫을 약속받았습니다.",[gold(-13),op(6),wealth(4)],paid(13)),
 ch("cut","작은 물량으로 약정을 고친다","오늘 언쟁은 끝났지만 눈앞의 수입은 줄었습니다.",[wealth(-4),calm(2)])]),
E("empty-wedding-seat","혼인 잔치의 빈자리","잔칫상에 앉을 사람이 하나 모자랍니다. {visitor}은 늦는 모친을 기다려 그 자리만은 비워 달라고 부탁했습니다.",{authority:"vassal",personal:"family",minLoyalty:60},[
 ch("leave","첫 상만이라도 그 자리를 남긴다","의전은 조금 흐트러졌지만 누구를 잊지 않았다는 말은 오래 남았습니다.",[op(9),loyal(4),leg(-2)]),
 ch("seat","사절을 먼저 앉히고 다음 상을 준비한다","자리의 격은 지켰으나 가족은 네 뜻을 다 이해하지 못했습니다.",[leg(4),op(-4)])]),
E("inkstone","벼루를 닦은 사람","{visitor}이 조용히 벼루를 닦고 떠났습니다. 먹 밑에는 분실했다고 여겼던 오래된 약정 조각이 고여 있었습니다.",{authority:["court","peer"],maxOpinion:45,maxStress:85},[
 ch("open","지금 문서의 권리를 다시 살핀다","별것 아닌 종이 한 조각이 정당한 권리를 다시 보여 주었습니다.",[wealth(-2),leg(4),op(2)]),
 ch("archive","원본부터 찾아야 한다며 자료를 보존한다","오늘은 누구의 권리도 바뀌지 않았습니다. 그것이 누군가에게는 좋은 소식입니다.",[stress(2),op(-1)])]),
E("winter-horses","겨울에 사는 말","{visitor}은 지금 말 값은 낮고 사료 값은 높다며 현금과 곡물 중 하나만 달라고 합니다.",{authority:"vassal",season:"winter",terrain:"plains",owns:true},[
 ch("cash","재량으로 쓰라고 현금을 내준다","오는 봄 장부에 적힐 것은 말의 숫자만은 아닙니다.",[gold(-16),op(7),loyal(2)],paid(16)),
 ch("fodder","비축 사료를 장부에 적어 넘긴다","구매 여부와 관계없이 겨울 말 여물은 모자라지 않을 겁니다.",[grain(-14),loyal(5)],{when:{minGrain:14}}),
 ch("wait","봄 장터 값을 다시 보고 결정한다","제때 들어갈 지원은 없었고 봉신은 좋은 시기를 놓쳤다고 여깁니다.",[op(-5)])]),
E("flood-bank","두 집이 지은 둑","네가 신임하는 {visitor}이 세운 높은 둑 아래로 다른 논들이 잠겼습니다. 높았던 둑을 그대로 두는 것도 하나의 선택입니다.",{authority:"vassal",personal:"friend",terrain:"river",maxStability:60,owns:true},[
 ch("lower","둑을 일부 낮추고 하류에 물을 돌린다","논은 버텼지만 친구는 자기 노력만 문제 삼았다고 느낍니다.",[calm(8),op(-9),leg(4)]),
 ch("channel","비용을 함께 대고 우회 수로를 낸다","갈등을 줄였으나 곡식과 돈이 동시에 들었습니다.",[gold(-22),calm(6),op(3)],paid(22)),
 ch("measure","측량할 때까지만 둑을 그대로 둔다","책임은 정하지 못했고, 젖은 논은 말라가지 않았습니다.",[calm(-5)])]),
E("dim-beacon","작아진 봉수의 불","{realm} 쪽 목책 위 불빛이 며칠째 작습니다. {visitor}은 그곳 일꾼의 집에 상이 났다는 말을 전했습니다.",{authority:"foreign",diplomacy:["tense","war"],personal:"neutral",border:true},[
 ch("inquiry","민간 왕래를 통해 이유부터 확인한다","확인에 며칠이 들었지만 평범한 일상을 적대의 표시로 오해하진 않았습니다.",[dip(4),stress(-2)]),
 ch("watch","기존 초소에만 식량을 더 보낸다","별도 군단은 부르지 않았습니다. 이웃은 평소보다 불빛이 큰 것을 알아챘습니다.",[grain(-10),dip(-2),calm(4)],{when:{minGrain:10}})]),
E("unwanted-seal","아무도 원하지 않는 인장","{visitor}은 자신보다 다른 후보가 먼저 인장을 잡아야 관리 책임을 나눌 수 있다고 합니다. 자리 다툼과는 정반대의 분쟁입니다.",{authority:"vassal",minLoyalty:58,maxStability:57,owns:true,worldFlag:"successionDispute"},[
 ch("caretakers","한 계절만 공동 관리인으로 맡긴다","법통 논쟁은 남았지만, 창고와 문서에는 담당자가 생겼습니다.",[calm(7),leg(-1),loyal(3)]),
 ch("law","예전 약정의 법통에 따라 한 집을 인정한다","답은 빨랐고, 떨어진 쪽의 불평도 빠르게 퍼졌습니다.",[leg(5),calm(-3),op(-5)])]),
F("yeon-after","아직 봉하지 않은 맹세","{visitor}은 네 답을 받았지만, 모든 봉신이 같은 쪽을 보지는 않습니다. 누가 자기 이익이 걸린 약속을 받아들였는지 다시 셈해야 합니다.",{faction:"goguryeo",otherHistorical:"yeon-gaesomun",minYear:642,maxYear:643,flag:"yeon-backed",worldFlag:"courtCrisis"},[
 ch("council","봉신들이 보는 앞에서 조건을 밝힌다","네 지지는 숨지 않았습니다. 조건을 받아들이지 않을 사람도 이제 공개적으로 나설 수 있습니다.",[leg(4),op(-4),fame(3),flag("terms-public")]),
 ch("renounce","새 약속을 받지 않고 물러난다","지지한다고 답했던 말까지 지울 순 없지만, 더 많은 사람을 끌어들이진 않았습니다.",[op(-9),stress(-4)])]),
E("herb-ledger","어제 산 약초","고을에 병세가 번지는 중입니다. {visitor}은 값을 올리기 전의 매입 장부를 가져와 오늘 값만 보고 사재기를 단정하지 말아 달라고 합니다.",{authority:["court","vassal","peer"],owns:true,worldFlag:"sickness",maxStability:70},[
 ch("buy","실비를 확인해 고을 몫을 공동 구매한다","장부를 확인한 값은 싸지 않았지만 필요한 곳에 먼저 도착했습니다.",[gold(-18),op(4),calm(7)],paid(18)),
 ch("compare","다른 조달처의 장부도 받는다","비교를 할 수 있게 됐으나, 필요한 집은 조금 더 기다리게 됐습니다.",[calm(-3),leg(2)])]),
E("two-songs","홀수로 남은 노래","{visitor}의 악사와 마을 악사는 같은 노래를 한 소절 다르게 기억합니다. 누구 노래가 진짜냐고 물으면 둘 다 자기 쪽이라고 답합니다.",{authority:"foreign",diplomacy:["neutral","allied"],personal:"neutral"},[
 ch("duet","두 버전을 한 차례씩 들려준다","어느 쪽도 지지 않았지만 양쪽 모두 그 소절을 외우게 됐습니다.",[dip(5),op(3)]),
 ch("separate","각자 자기 나라 노래로만 부른다","잔치는 조용하게 끝났습니다. 새로 기억할 것도 많지 않습니다.",[stress(-2)])]),
E("merit-without-blood","피 묻지 않은 공훈","전쟁이 잠잠해진 뒤 {visitor}은 민가와 물자를 지켜낸 이의 이름도 무공록에 기록하자고 청합니다.",{authority:"vassal",personal:"rival",diplomacy:"truce",worldFlag:"recentWar",owns:true},[
 ch("credit","민가를 지킨 공로를 공개 기록한다","장수들은 차갑게 들었지만 마을에서는 기록을 오래 기억합니다.",[fame(3),calm(6),loyal(-2),op(4)]),
 ch("reward","표창 대신 사비로 포상한다","포상은 갔지만 다음에 같은 일을 한 사람의 관례가 되진 않을 겁니다.",[gold(-16),op(4),calm(2)],paid(16)),
 ch("wait","기존 공훈록은 고치지 않는다","아무도 벌을 받지 않았지만 아무도 새로 기억되지 않았습니다.",[op(-4),calm(-2)])])
];
const stele="https://contents.history.go.kr/front/hm/view.do?levelId=hm_009_0040";
const chMove="https://contents.history.go.kr/front/hm/view.do?levelId=hm_009_0050";
const historyBase=[
H("silla-plea","신라에서 온 사절","{visitor}이 신라에서 왔습니다. 왕의 명을 전하지만, 필요한 것은 허락의 말이 아니라 겨울을 넘길 양식이라고 합니다.",{
 minYear:399,maxYear:400,faction:"goguryeo",otherFaction:"silla",authority:"foreign",rank:["king","governor"],diplomacy:["neutral","allied","truce"],worldFlag:"sillaUnderPressure",owns:true
},source(stele,"광개토왕릉비에 신라의 구원 청원 및 서기 400년 고구려 구원군 파견이 기록된다."),[
 ch("supply","곡물을 보내되 병력은 보내지 않는다","양식 지원을 승인했습니다. 이 선택은 실제 역사와 다른 경로가 될 수 있습니다.",[grain(-22),dip(9),op(4)],{when:{minGrain:22}}),
 ch("conference","구원 요청을 회의 안건으로 올린다","지원 의사를 전했습니다. 병력은 아직 동원하지 않았습니다.",[dip(6),leg(2),flag("silla-support-pending")]),
 ch("decline","요청을 거절하고 우리 영지의 비축을 지킨다","창고는 그대로 남았고 사절은 빈손으로 돌아갔습니다.",[dip(-12),op(-7)])]),
H("silseong-return","돌아온 왕위 청구자","{visitor}의 귀환 소문이 {place}에 먼저 왔습니다. 왕좌를 비워 둘 수는 없지만, 누구의 도장을 먼저 받아야 할지가 문제입니다.",{
 minYear:402,maxYear:403,faction:"silla",otherHistorical:"silseong",authority:["peer","court","vassal","liege"],rank:["king","governor","lord"],worldFlag:"naemulDead",minOtherInfluence:32
},source("https://contents.history.go.kr/mobile/nh/view.do?levelId=nh_007_0030_0010_0010","내물왕 뒤에 고구려에 볼모로 갔던 실성이 402년에 신라 왕위에 올랐다. 고구려가 직접 즉위를 주도했는지는 단정하지 않는다."),[
 ch("hear","당사자와 봉신들을 같은 자리에 부른다","네가 자리를 빌려 줬습니다. 임금은 이 자리에서 자동으로 정해지지 않습니다.",[op(7),leg(3),flag("silseong-hearing")]),
 ch("stand","상속 논의에 직접 들지 않는다","당장 어느 왕위 청구인에게도 인장을 맡기지 않았습니다.",[op(-4),stress(-2)])]),
H("baekje-heir","돌아오는 태자","{visitor}이 바다 건너 돌아왔다는 전갈이 도착했습니다. 같은 가문의 두 사람이 관리를 자처하는 지금, 누가 어떤 권리를 갖는지 확인해야 합니다.",{
 minYear:405,maxYear:406,faction:"baekje",otherHistorical:"jeonji",authority:["court","peer","liege","vassal"],rank:["governor","king","lord"],worldFlag:"asinDead",minOtherInfluence:30
},source("https://contents.history.go.kr/front/kc/printViewPopup.do?levelId=kc_n101260","아신왕 사후 왜에서 돌아온 전지가 백제의 왕위 계승 분쟁을 거쳐 405년 왕위에 올랐다."),[
 ch("back","태자의 청구권을 공개 지지한다","왕위 결과를 정한 것이 아니라, 네 이름을 태자의 공식 지지자 명단에 올렸습니다.",[op(9),fame(3),flag("jeonji-backed")],{when:{minOpinion:10}}),
 ch("hold","상속 문서를 먼저 대조한다","원문을 펼치기 전에는 어떤 사람도 네 지지를 기정사실로 삼을 수 없습니다.",[leg(3),op(-2)])]),
H("gaya-iron","쇠를 담은 장부","{visitor}이 무게가 서로 다른 철 덩이 두 점을 놓습니다. {realm}과 거래할 때 무엇을 한 단위로 적느냐에 따라 이문이 달라집니다.",{
 minYear:398,maxYear:418,faction:"gaya",authority:"foreign",coast:true,owns:true,diplomacy:["neutral","allied","truce"],worldFlag:"gayaIronTrade",minInfluence:28
},source("https://contents.history.go.kr/front/km/view.do?levelId=km_005_0060_0020_0040","가야 지역의 철 생산 및 교역을 보여 주는 철정 등 출토 자료가 있다. 이 장부, 인물 및 거래는 창작이다."),[
 ch("standard","공동 계량 기준을 만든다","값을 정할 출발점이 생겼습니다. 다른 장터의 거래를 강제하진 않습니다.",[gold(-14),wealth(8),dip(6)],paid(14)),
 ch("market","장터마다 값을 따로 매긴다","지금 방식의 편리함을 지키고 공동 계량은 다음 기회로 넘겼습니다.",[wealth(1),dip(-2)])]),
H("memorial-stele","비석에 새길 이름","법식 맡은 사람이 명단을 두 겹으로 가져왔습니다. 선왕의 기억을 새기는 일과 각 집이 질 돌봄의 책임이 같은 문서에 놓였습니다.",{
 minYear:413,maxYear:415,faction:"goguryeo",actorHistorical:"jangsu",rank:"king",authority:"vassal",worldFlag:"gwanggaetoDead",owns:true
},source("https://contents.history.go.kr/mobile/kc/view.do?levelId=kc_r100300","장수왕이 414년에 광개토왕릉비를 세웠다. 비문에 왕릉 수묘인 관련 내용이 남아 있다."),[
 ch("share","책임을 장부에 분산해 적는다","비용과 일을 여러 집으로 나눴습니다. 전담 집의 영예도 함께 나뉘었습니다.",[gold(-12),calm(5),loyal(5)],paid(12)),
 ch("record","기존에 맡은 집의 공로와 이름을 명시한다","하던 자리를 지키지만, 그 자리는 앞으로도 일이 많은 자리입니다.",[fame(4),loyal(-3),leg(3)])]),
H("pyongyang-seat","남쪽에 새 도읍을","{visitor}은 행정 일감을 남쪽으로 옮기면 도로가 짧아진다고 말합니다. 오래 북방 창고를 지킨 가문은 수레가 돌려받을 몫을 계산합니다.",{
 minYear:425,maxYear:429,faction:"goguryeo",actorHistorical:"jangsu",rank:"king",authority:"vassal",worldFlag:"canRelocateCapital",owns:true
},source(chMove,"장수왕은 427년에 고구려의 도읍을 평양으로 옮겼다. 결정 과정의 대사 및 가문 반응은 창작이다."),[
 ch("review","천도 검토를 시작하고 북방 창고는 유지한다","옮기는 문제를 처음으로 기록에 올렸습니다. 실제 수도는 아직 그대로입니다.",[gold(-16),loyal(3),flag("capital-review")],paid(16)),
 ch("stay","시설 보강을 우선하고 천도를 미룬다","지금은 북쪽 부역과 창고가 우선입니다. 역사는 다른 방향으로 갈 수 있습니다.",[wealth(3),op(-2)])]),
H("two-seals","두 나라의 봉인","{visitor}이 한 무더기의 도장 자리를 비워 왔습니다. 고구려와의 긴장을 견디려는 두 나라가 받아들일 문장은 아직 하나도 쓰이지 않았습니다.",{
 minYear:432,maxYear:434,faction:["baekje","silla"],otherFaction:["baekje","silla"],authority:"foreign",rank:["king","governor"],
 diplomacy:["neutral","truce"],worldFlag:"sharedGoguryeoPressure",minOpinion:5
},source(chMove,"433년에 신라와 백제가 화친했다는 기록이 있다. 구체적인 문구와 교섭의 진행은 창작이다."),[
 ch("talk","공동 방위를 협상 의제로 올린다","협상을 시작했습니다. 이로써 국가 관계 상태가 즉시 동맹으로 바뀌지는 않습니다.",[dip(12),op(5),flag("mutual-defense-talks")],{when:{minOpinion:24}}),
 ch("trade","교역과 사절의 왕래부터 합의한다","작은 문장이 먼저 쓰였습니다. 큰 문장은 여전히 빈칸입니다.",[dip(6),wealth(4)]),
 ch("reject","아직 도장을 내지 않는다","이미 한 나라의 적이라는 이유만으로 다른 나라의 친구가 되진 않았습니다.",[dip(-4),op(-4)])]),
H("yeon-letter","함께 영웅이 되자","연개소문을 따르는 이도, 왕의 조정을 지키려는 이도 {place}의 대문을 살피고 있습니다. 너에게만 먼저 온 말이 있습니다.",{
 minYear:642,maxYear:642,faction:"goguryeo",otherHistorical:"yeon-gaesomun",authority:["court","peer","liege","vassal"],
 worldFlag:"courtCrisis",minInfluence:48,minOtherInfluence:68
},source("https://contents.history.go.kr/front/hm/view.do?levelId=hm_009_0090","연개소문이 642년에 정변을 통해 권력을 잡았다. 플레이어에게 오는 밀서, 대사, 사건 결과는 모두 창작이다."),[
 ch("join","조건 없이 뜻을 함께하겠다고 답한다","편지에 대한 지지 의사를 보였습니다. 정변 결과가 미리 정해진 건 아닙니다.",[op(13),fame(4),leg(-5),flag("yeon-backed")],
   {when:{minOpinion:35},then:next("yeon-after",1),ai:4,aiTraits:{ambitious:10,cautious:-5}}),
 ch("bargain","봉신들의 자리를 보장하라는 조건을 건다","신뢰가 곧 무조건적인 충성은 아니었습니다. 상대의 답은 아직 오지 않았습니다.",[op(2),leg(2),flag("yeon-terms")],{when:{minOpinion:0,minInfluence:60}}),
 ch("report","받은 말을 왕의 조정에 알린다","네 입장은 분명해졌고, 연개소문도 그 말을 듣게 됐습니다.",[op(-13),leg(6),stress(5),flag("yeon-reported")],{aiTraits:{loyal:7}}),
 ch("wait","아무 도장도 보내지 않는다","편지는 남았지만, 누구도 네 이름으로 약속을 맺을 수 없습니다.",[op(-3),stress(1)],{aiTraits:{cautious:5}})],
 {scenes:[
 {when:{minOpinion:35},text:"연개소문이 보낸 봉투에는 다른 가문의 도장이 없습니다. “나와 뜻을 함께하자. 우리가 함께한다면 후세는 우리를 영웅으로 기억할 것이다.”"},
 {when:{maxOpinion:0},text:"연개소문의 측근이 한밤에 방문했다는 보고가 들어왔습니다. 그는 너를 동지로 부르지 않았고, 지금 왕의 편에 설 것인지 네 침묵부터 재려 합니다."}],
   bias:[{when:{minOpinion:35},factor:2},{when:{authority:"vassal",minLoyalty:65},factor:1.55},{when:{diplomacy:"war"},factor:1.25}]})
];
const fictionExtra=[
E("second-cradle","작아진 요람","{visitor}은 어린 {ward}가 낮에 잠들 자리가 필요하다고 말합니다. 대청 한쪽의 요람을 누구 집에서 마련할지에 뜻밖에도 친족들의 체면이 걸렸습니다.",{kin:"spouse",hasWard:true,minOpinion:18},[
 ch("together","두 집의 이름을 같이 적는다","아이의 물건 하나부터 두 집이 함께 챙겼습니다.",[gold(-9),op(9),stress(-4),flag("cradle-shared")],{...paid(9),then:next("first-lesson",4)}),
 ch("private","고을 목수에게만 조용히 맡긴다","가문 이름 없이도 아이는 잠들 자리를 얻었습니다.",[op(3),leg(-1)])]),
F("first-lesson","두 이름의 첫 수업","지난번 요람에 적었던 두 집 이름을 {ward}가 다르게 읽었습니다. {visitor}은 가족이기도 하지만 어느 집의 어른 말을 먼저 배울지가 궁금합니다.",{kin:"spouse",hasWard:true,flag:"cradle-shared"},[
 ch("two","두 집 말씨를 번갈아 가르친다","아이의 첫 수업은 누구 한쪽을 잊지 않았습니다.",[op(7),stress(-2),leg(2)]),
 ch("own","지금 사는 고을 말부터 가르친다","공부는 한결 빨라졌습니다. 어떤 집은 자기 이름이 더 늦게 불린다고 느낍니다.",[op(-4),stress(-2),leg(3)])]),
E("spouse-ledger","한 지붕, 두 장부","배우자 {visitor}이 곡물 외상 장부를 방 안으로 가져왔습니다. 얼마는 집안의 약속이고 얼마는 고을의 빚이라는 설명부터 서로 다릅니다.",{kin:"spouse",owns:true,maxGold:105},[
 ch("separate","집안 돈과 영지 돈을 다시 나눈다","두 장부가 갈라졌습니다. 당장 남는 돈은 적지만 빚을 떠안을 사람이 분명해졌습니다.",[gold(-12),op(6),leg(5),flag("ledger-split")],{...paid(12),then:next("one-missing-line",2)}),
 ch("shared","이번 계절만 공동 장부로 둔다","오늘 쓸 돈은 생겼습니다. 내년에도 같은 논쟁을 하지 않겠다는 보장은 없습니다.",[wealth(3),op(2),leg(-3)])]),
F("one-missing-line","빠진 한 줄","새 장부를 두 달 썼는데 {visitor}이 지난 계절의 빚 한 줄을 찾아냈습니다. 처음부터 누락된 것인지 다른 집 장부에 있는지 모릅니다.",{kin:"spouse",owns:true,flag:"ledger-split"},[
 ch("show","채권자도 불러 세 장부를 같이 읽는다","정확한 액수는 아직 모르지만, 서로를 빚의 원인으로 부르지는 않게 됐습니다.",[calm(3),op(7),stress(2)],{aiTraits:{just:5}}),
 ch("retain","그 줄은 예전 장부에 남겨둔다","오늘의 결산은 끝났지만, 빠진 한 줄은 아무도 잊지 않았습니다.",[op(-5),leg(-2)])]),
E("sisters-hearth","남겨 둔 아궁이","{visitor}이 부모의 빈집에 그릇을 놓고 왔다고 합니다. 가까운 친족은 그 집을 물려받을 곳으로, 먼 가문은 쉬어갈 곳으로 여겨 왔습니다.",{kin:"sibling",owns:true,maxOpinion:38},[
 ch("common","집을 가족 모두의 쉼터로 남긴다","재산 수입은 줄었지만 친족들이 다시 모일 곳은 생겼습니다.",[wealth(-3),op(8),leg(2)]),
 ch("sale","집을 팔고 나눈 몫을 문서로 적는다","장부는 깔끔해졌으나 그 그릇을 치울 사람은 한동안 없었습니다.",[gold(12),op(-7),stress(3)])]),
E("cousin-audience","한 번만 만나 주시오","사촌 {visitor}은 자기 부탁 대신 직속 봉신의 청원을 가져왔습니다. 너와 직접 말하기 어려운 사람이 둘의 사이에 기대었습니다.",{kin:"cousin",minOpinion:30,rank:["king","governor","lord"]},[
 ch("audience","사촌이 아니라 청원인을 직접 만난다","길을 열어 준 공로와 청원을 허락할 권한을 서로 구분했습니다.",[op(4),leg(4),stress(3)]),
 ch("return","정해진 청원 순서를 밟게 한다","다음부터는 누구든 같은 차례를 받습니다. 사촌에게는 뜻이 잘 전달되지 않았습니다.",[leg(2),op(-5)])]),
E("age-of-key","곳간 열쇠를 내주기엔","성인이 된 {visitor}은 가족에게 보여주던 모범 장부 대신 진짜 곳간 잔액을 확인하겠다고 합니다.",{kin:"child",minOtherAge:16,owns:true,minGrain:22},[
 ch("one","한 계절만 곳간 출납을 맡긴다","책임은 실물로 배워야 한다며 열쇠를 내주었습니다.",[grain(-7),op(7),leg(2),flag("key-loaned")],{then:next("key-account",2)}),
 ch("learn","장부를 구경하게 하되 열쇠는 두지 않는다","낭비는 없었지만 {visitor}에게는 여전히 남의 일이었습니다.",[op(-4),calm(2)])]),
F("key-account","열쇠를 돌려주는 날","{visitor}이 곳간 열쇠와 새 장부를 같이 내놓았습니다. 직접 싸게 산 것이 공로인지, 거래처를 함부로 바꾼 것이 잘못인지 의견이 갈립니다.",{kin:"child",flag:"key-loaned",owns:true},[
 ch("reward","절약한 몫의 일부를 다음 비축에 쓴다","성장할 자리를 주면서도 결산 방식은 고을의 것이 됐습니다.",[grain(7),op(7),calm(4)]),
 ch("audit","다음 마감은 옛 거래처와 대조한다","수치는 공정하게 비교됩니다. 새 거래를 다시 시도할지는 아직 모릅니다.",[leg(4),op(-3)])]),
E("daughters-pledge","돌려준 혼인 예물","인척 {visitor}에게서 혼인 예물 하나가 돌아왔습니다. 파혼을 청한다는 말은 없고, 예물을 더 받지 않겠다는 말만 있습니다.",{kin:"in-law",maxOpinion:40,personal:"family"},[
 ch("ask","예물보다 혼인 당사자의 뜻부터 묻는다","가문 의논이 늦어졌지만 한 사람의 뜻을 빼놓고 약속하진 않았습니다.",[op(6),leg(3),stress(3)]),
 ch("stand","예전 약정을 적은 문서를 다시 보낸다","두 집의 체면은 지켰지만 예물을 돌려보낸 이유는 남았습니다.",[leg(2),op(-7)])]),
E("two-titles","두 가지 호칭","{visitor}이 네 앞에서 가족의 호칭으로 말을 건넸고, 밖으로 나가면서는 직함으로 불렀습니다. 어느 호칭에 기대어 부탁하는지는 아직 모르겠습니다.",{kin:["parent","grandparent"],minInfluence:36},[
 ch("private","먼저 가족 이야기로 듣는다","공적인 결정을 그 자리에서 하진 않았지만, 왜 부탁했는지는 들었습니다.",[op(7),stress(-3),leg(-1)]),
 ch("office","다른 청원인과 같은 자리에서 듣는다","공정하다는 말과 냉정하다는 말이 함께 들어왔습니다.",[op(-5),leg(4)])]),
E("coffer-of-gifts","답례품을 둘 곳","주군 {visitor}이 답례품을 마을 창고에 두고 갔습니다. 마을은 지원품이라 생각하고, 조정에서는 이후에 갚을 예물로 셉니다.",{authority:"liege",owns:true,maxGold:110},[
 ch("reclassify","쓰기 전에 주군에게 성격부터 묻는다","지금 쓸 수 없어진 대신 내년에 갑자기 갚아야 할 빚도 아닙니다.",[op(4),leg(5),wealth(-1)]),
 ch("accept","고을이 받은 지원으로 기록한다","당장 창고가 좋아졌지만 조정은 답례 시간을 셉니다.",[grain(11),op(-4),calm(4)])]),
E("winter-tax-knot","겨울 매듭","{visitor}이 징수 명부의 끝을 매듭지어 왔습니다. 얼어붙은 장터가 녹을 때까지 가게 일을 못 하는 집이 섞여 있습니다.",{authority:"vassal",season:"winter",maxStability:66,owns:true},[
 ch("defer","문제가 있는 집만 납기를 미룬다","다른 집은 기준이 있는지 묻지만 많은 집이 숨을 돌렸습니다.",[gold(-14),calm(7),loyal(5)],paid(14)),
 ch("grain","동전 대신 공동 창고에 곡식으로 받는다","여유 있는 집은 협조했습니다. 같은 가치를 공평하게 셌는지는 아직 말이 나옵니다.",[grain(10),loyal(-3),leg(-1)])]),
E("judge-neighbor","같은 목소리로 읽은 판결","{visitor}은 자기 동네의 다툼을 네가 대신 판결해 주면 겉보기엔 더 공정할 거라고 합니다. 상대는 두 사람이 서로 원수인 걸 알고 있습니다.",{authority:"peer",personal:"rival",maxOpinion:5},[
 ch("neutral","두 고을 어느 쪽도 아닌 사람을 부른다","네 판결은 아니지만 네가 판결할 자리를 비운 일은 기억됐습니다.",[leg(5),op(6),stress(-3)],{aiTraits:{just:5}}),
 ch("chair","문서를 받아 직접 심리를 연다","빠르게 열렸지만 이제 한쪽만 져도 네 의도가 의심받습니다.",[stress(6),op(-4),fame(2)])]),
E("hearth-strangers","장터 뒤의 잠자리","{realm}에서 건너온 가족이 장을 나갈 수는 있지만 돌아갈 곳이 없다고 합니다. 무역은 허락되어도 거처는 별개입니다.",{authority:"foreign",diplomacy:["neutral","truce"],border:true,maxStability:65},[
 ch("season","한 계절 머물 곳을 공적으로 연다","몇 집의 하루가 바뀌었습니다. 식량 배정은 다시 정해야 합니다.",[grain(-12),dip(5),calm(5),flag("shelter-shared")],{when:{minGrain:12},then:next("first-night-work",2)}),
 ch("petition","거처 명부는 사절단을 거쳐 받는다","질서는 지켰으나 오늘 저녁 그들이 갈 지붕은 늘지 않았습니다.",[leg(3),dip(-2)])]),
F("first-night-work","첫 저녁의 품삯","묵게 해 준 가족이 고을 수리 일을 돕고 품삯을 받겠다고 합니다. {visitor}은 보답과 고용은 기록에서 달라야 한다고 주장합니다.",{authority:"foreign",diplomacy:["neutral","truce","allied"],flag:"shelter-shared"},[
 ch("pay","고을 사람과 같은 품삯을 준다","구호 명부가 노동 명부로 바뀌자 하루 묵는 손님이라는 말도 줄었습니다.",[gold(-15),calm(5),wealth(4),dip(3)],paid(15)),
 ch("no","거처와 일은 별개라며 품삯 제안을 돌린다","기록은 복잡해지지 않았고 함께 일할 기회도 없었습니다.",[dip(-3),stress(-1)])]),
E("different-bricks","같은 크기의 다른 기둥","{realm} 목수가 가져온 기둥은 너비는 맞지만 홈이 다릅니다. {visitor}은 전부 반품하면 서로가 더 큰 손해라고 말합니다.",{authority:"foreign",diplomacy:"allied",owns:true},[
 ch("adapt","우리 목수와 합쳐 홈을 다시 판다","새 규격을 이해한 사람은 둘로 늘었고 다음 주문은 덜 낯설 겁니다.",[gold(-11),wealth(6),dip(4)],paid(11)),
 ch("return","계약 규격대로 돌려보낸다","권리는 지켰으나 재료를 기다리는 시간이 다시 시작됐습니다.",[wealth(-3),op(-4),leg(3)])]),
E("fish-and-salt","생선보다 귀한 소금","바다는 잔잔한데 {place}의 염전이 늦었습니다. {visitor}은 시간을 들여 큰 어획을 말리는 것보다 지금 값을 낮춰 파는 쪽을 권합니다.",{coast:true,owns:true,authority:["vassal","peer"],maxGrain:52},[
 ch("dry","창고를 빌리고 소금 주문을 보탠다","며칠간 비축은 줄었습니다. 하지만 한 번 팔아 없앨 생선을 겨울까지 남겼습니다.",[gold(-11),grain(14),wealth(2)],paid(11)),
 ch("sell","장터에서 값싸게 풀어버린다","낮은 값 덕에 마을의 식탁은 풍성해졌지만 비축은 늘지 않았습니다.",[gold(8),calm(5),wealth(-2)])]),
E("polished-buckle","망치를 놓은 날","{visitor}이 바친 허리쇠는 흠이 없지만, 제작을 끝낸 어린 도제의 이름이 빠졌습니다. 바친 사람의 이름만 기록하는 것이 관례라고 합니다.",{authority:["vassal","court"],owns:true,minInfluence:36},[
 ch("name","바친 집과 만든 사람 둘 다 적는다","관례의 글자 수가 늘었고, 전에 이름을 남기지 못했던 사람도 이야기를 꺼냅니다.",[leg(4),op(-3),calm(4)],{aiTraits:{just:4}}),
 ch("apprentice","기록 대신 도제에게 다음 작업을 보장한다","조정의 기록은 그대로이지만 도제는 일할 권리를 받았습니다.",[gold(-9),wealth(3),op(3)],paid(9)),
 ch("old","올해만 이전 방식대로 인수한다","빠르게 명부를 닫았습니다. 잘 만든 손은 밖에 드러나지 않았습니다.",[op(1),calm(-3)])]),
E("shared-winter-roof","한 지붕 아래 두 의례","가족인 {visitor}은 계절 제향을 서로 다른 날에 지내자고 합니다. 한 집에서 같은 하루를 기려야 한다는 어른도 있습니다.",{kin:["spouse","in-law","sibling"],minOpinion:12},[
 ch("both","이틀을 각각의 의례에 내준다","준비가 길었으나 누구도 자기 날을 빼앗겼다고 하지 않았습니다.",[gold(-9),op(7),stress(1)],paid(9)),
 ch("alternate","올해는 먼저 정한 날, 내년에는 다른 날에 한다","답은 짧아졌습니다. 그러나 내년 약속을 기억할 어른이 필요합니다.",[op(2),leg(2)])]),
E("not-betrayal","다른 성의 초청장","정적 {visitor}이 이웃 고을 잔치에 먼저 초청되었습니다. 네 편의 관리들은 이 일이 옮길 직책을 구한 흔적이라고 말합니다.",{authority:"vassal",personal:"rival",maxLoyalty:70,owns:true},[
 ch("direct","봉신에게 앞서 무슨 일이었는지 직접 묻는다","거래는 없었다는 말을 들었습니다. 그 말을 확인할 다음 기회가 남아 있습니다.",[op(4),loyal(3),flag("heard-in-court")],{then:next("invitation-replied",2)}),
 ch("ban","공식 교제를 일시 제한한다","권위는 드러났지만 다음 초청부터는 너에게 알리지 않을 수 있습니다.",[leg(4),op(-9),loyal(-7)])]),
F("invitation-replied","돌아온 봉신의 초청장","{visitor}은 예전 잔치에 초청한 사람에게서 이번에는 너와 같이 참석하라는 답을 받았습니다.",{authority:"vassal",flag:"heard-in-court",owns:true},[
 ch("go","봉신과 함께 간다","이제 누가 누구 대신 말하는지 손님 모두가 볼 수 있습니다.",[op(9),loyal(6),stress(4)]),
 ch("decline","이번에는 서신으로만 답한다","예절은 갖췄지만 서로의 뜻을 판별할 기회 하나를 놓쳤습니다.",[leg(2),op(-4)])]),
E("watch-no-war","군기 없는 시장","{realm}과 사이가 나빠지자 {visitor}은 시장날의 국가 표지를 두 나라 모두 내리자고 합니다. 누구 땅인지까지 잊자는 뜻은 아니라고 합니다.",{authority:"foreign",diplomacy:"tense",border:true,maxRealmScore:5},[
 ch("open","시장 이틀 동안 민간 거래만 열어둔다","도발은 피했고 상인에게는 들어올 이유가 남았습니다.",[wealth(6),dip(5),leg(-2)]),
 ch("symbol","표지는 남기고 한쪽 장터만 닫는다","영역은 분명히 했으나 당장 통행할 믿음은 줄었습니다.",[dip(-5),leg(4),wealth(-3)])]),
E("guardians-keeper","두 집 사이의 약속","가족 {visitor}이 어린 {ward}의 보호를 청했지만 지금은 집안 관계가 좋지 않습니다. 두 집이 직접 만나기보다 중재인을 내세우는 게 낫다는 의견도 있습니다.",{kin:["sibling","cousin"],hasWard:true,maxOpinion:5,minOtherAge:19},[
 ch("mediator","낯선 후견인 대신 공동 중재부터 청한다","후견은 아직 정하지 않았습니다. 아이를 둘러싼 불신부터 천천히 풀기로 했습니다.",[gold(-10),op(8),stress(-2)],paid(10)),
 ch("keep","지금은 아이를 집에 둔다","갈등 상황에서 급히 맡기지 않았습니다. 상대는 부탁을 거절당했다고 여깁니다.",[op(-5),leg(3)])]),
E("spring-seed","봄 씨앗 항아리","{visitor}이 홍수 때 젖은 씨앗뿐이라며 네 항아리 하나를 청합니다. 받을 몫을 정하느라 늦으면 좋은 땅도 비게 됩니다.",{authority:"vassal",terrain:"river",season:"spring",maxStability:68,owns:true},[
 ch("lend","다음 수확에서 갚기로 하고 씨앗을 빌려준다","비어 있을 논에 씨가 들어갔지만 이번 계절 창고는 가벼워졌습니다.",[grain(-14),calm(8),loyal(4)],{when:{minGrain:14},aiTraits:{generous:6}}),
 ch("labor","고을 일손을 보내 쓸 씨앗을 골라준다","큰 약속 없이 조금씩 살려냈습니다. 못 쓰게 된 씨앗의 소유자가 다투지는 않았습니다.",[op(4),calm(3),stress(2)])])
];
const story=(id,title,scene,when,firstLabel,firstResult,firstEffects,secondLabel,secondResult,secondEffects=[],firstExtra={})=>E(
 id,title,scene,when,[ch("commit",firstLabel,firstResult,firstEffects,firstExtra),ch("hold",secondLabel,secondResult,secondEffects)],{cooldown:22}
);
const authoredFiction=[
story("silk-wedding-measure","혼수의 자","{visitor}은 비단이 짧다는 말을 듣고 두 집안이 길이를 재는 자부터 다르다고 합니다.",{kin:"in-law",diplomacy:"domestic"},"두 집안의 자로 함께 잰다","모자란 길이보다 앞으로 쓸 기준을 합의했습니다.",[op(7),leg(2)],"두 집이 이미 약속한 몫만 받는다","잔치는 예정대로 치르지만 누가 옳았는지는 남았습니다.",[op(-4),stress(-2)]),
story("inherited-bell-rope","종의 새 주인","{place}의 오래된 종을 물려받을 {visitor}은 소유보다 새벽마다 울릴 의무부터 정해달라 합니다.",{kin:"sibling",diplomacy:"domestic",owns:true},"종과 의무를 함께 넘긴다","상속이 명확해지지만, 종이 울리지 않는 날의 책임도 새 주인에게 넘어갑니다.",[leg(4),op(-4),flag("bell-sole-duty")],"마을 당번을 따로 정한다","가족은 종을 갖지만 앞으로도 다툼을 중재해야 합니다.",[op(6),calm(3),stress(2)]),
story("spouse-quiet-urn","빈 항아리의 뚜껑","배우자 {visitor}이 망자의 물건을 정리하다 봉인된 항아리를 발견했습니다. 그 사람의 유언은 내용을 공개하지 말라는 것뿐이었습니다.",{kin:"spouse",diplomacy:"domestic",worldFlag:"bereavement"},"배우자와 단둘이 확인한다","의문은 풀리나 다시 봉인한 이유를 설명하기 어려워졌습니다.",[op(7),stress(-3),leg(-3)],"봉인 채로 보관한다","유언은 지켰지만 집안 사람들은 빈자리를 각자 해석합니다.",[leg(4),stress(3)]),
story("child-unfamiliar-vow","아이의 낯선 약속","{visitor}이 {ward}에게 약속한 물건을 내주겠다고 합니다. 무심코 건넨 네 물건도 그 약속에 들어 있었습니다.",{kin:"child",diplomacy:"domestic",hasWard:true},"둘이 함께 약속을 다시 정한다","아이는 책임지는 법을 배우고, 동생은 기다려야 합니다.",[op(4),leg(2),stress(2)],"이번엔 물건을 내어준다","아이의 체면은 섰지만 내 말을 대신 약속하는 전례가 생겼습니다.",[op(6),leg(-3)]),
story("parent-autumn-keys","가을에 맡긴 열쇠","부모 {visitor}이 겨울 창고 열쇠를 맡기며 장부는 가을이 끝날 때까지 자신에게 두라고 합니다.",{kin:"parent",diplomacy:"domestic",season:"autumn"},"열쇠부터 받아 문을 함께 연다","부모의 체면을 살렸지만 누가 운영하는지는 당분간 모호합니다.",[op(8),leg(-2),calm(4)],"장부와 열쇠를 함께 받을 때까지 기다린다","책임은 분명해지지만 집안의 세대교체는 느려졌습니다.",[leg(4),op(-3)]),
story("cousin-song-claim","묘 앞의 두 노래","사촌 {visitor}은 같은 조상의 묘 앞에서 부르는 노래가 두 가지인 이상, 기일을 굳이 하나로 정할 이유가 없다고 합니다.",{kin:"cousin",diplomacy:"domestic"},"두 날을 모두 인정한다","두 갈래 가문의 체면도 서고 비용과 의무도 두 몫이 되었습니다.",[gold(-11),op(8),leg(3)],"번갈아 한 번씩 지낸다","비용은 줄지만 첫 순서를 두고 눈치가 오갑니다.",[op(-4),stress(-2)],paid(11)),
story("spouse-market-share","장터 밑의 작은 몫","{visitor}은 {place} 장터의 수익 일부를 혼인 재산으로 간주해 달라고 합니다. 장터가 커진 건 두 사람이 주변을 설득한 뒤였습니다.",{kin:"spouse",diplomacy:"domestic",owns:true},"기여를 장부에 적고 이익을 나눈다","신임이 깊어지지만 앞으로 개인 몫을 가문 돈처럼 쓸 순 없습니다.",[wealth(-2),op(10),flag("market-share-written")],"몫 대신 공동 지출을 합의한다","재산은 나뉘지 않으나 앞으로 큰 지출을 함께 정해야 합니다.",[op(4),stress(3)]),
story("vassal-loan-seeds","빌린 씨앗, 남은 각서","직속 봉신 {visitor}이 흉년에 곡식을 빌렸다는 각서를 내밉니다. 빌린 쪽은 이사 갔고, 남은 가족만 {place}에 있습니다.",{authority:"vassal",diplomacy:"domestic",maxGrain:40,owns:true},"남은 가족의 채무를 유예한다","비축은 차지 않았으나 지금 굶는 가족도 늘지 않았습니다.",[calm(7),loyal(3),leg(-2)],"일부만 갚고 장부를 닫게 한다","창고는 조금 채웠지만 떠난 사람이 아니라 남은 사람이 부담했습니다.",[grain(7),calm(-3),op(-4)]),
E("peer-roof-gift","지붕을 고친 손","동료 {visitor}이 무너진 {place}의 관문 지붕을 수리하고 자기 이름은 새기지 말아달라고 합니다.",{authority:"peer",personal:"rival",diplomacy:"domestic",owns:true},[ch("commit","글 없이 감사만 전한다","상대는 원하는 대로 얻고 호의의 의도는 여전히 알 수 없습니다.",[op(7),calm(5)]),ch("hold","수리비를 갚고 이름은 적지 않는다","빚은 남지 않지만 호의를 거래처럼 끝냈습니다.",[gold(-12),op(-1),leg(3)],paid(12))],{cooldown:22}),
story("foreign-salt-stones","소금 자루의 돌","{realm}에서 온 {visitor}은 같은 무게의 소금이 덜 하얀 까닭을 비라고 설명합니다. 상인은 자루를 묶은 끈이 처음부터 달랐다고 합니다.",{authority:"foreign",diplomacy:"neutral",coast:true},"두 항구의 표준 자루를 함께 정한다","이번 대금은 보류됐지만 다음 거래의 기준은 생겼습니다.",[dip(6),wealth(4),stress(2)],"지금 있는 재고 중 마른 것만 받는다","거래는 끊기지 않았지만 두 항구의 저울은 계속 따로 놉니다.",[dip(-2),wealth(2)]),
story("foreign-old-name","낯선 이름의 인장","동맹인 {realm}의 {visitor}이 교역 문서를 내밀었는데 인장에 지금 쓰지 않는 옛 지명이 적혀 있습니다.",{authority:"foreign",diplomacy:"allied"},"옛 이름과 새 이름을 함께 적는다","문서는 통과됐지만 두 서기관이 해석을 맞춰야 합니다.",[dip(6),op(4),leg(-1)],"새 인장을 받기까지 미룬다","국경 기록은 깔끔하나 약속한 물량은 때를 놓쳤습니다.",[wealth(-4),leg(3),dip(-2)]),
story("foreign-empty-litter","빈 가마의 통과","휴전국 {realm}의 {visitor}은 사람이 타지 않은 가마를 먼저 보내 달라고 합니다. 건너편에는 혼인한 누이가 기다립니다.",{authority:"foreign",diplomacy:"truce",border:true},"공식 표지를 달고 통과시킨다","가족 간 약속과 휴전의 절차를 함께 지켰지만 가마가 눈에 띕니다.",[dip(6),op(4),stress(3)],"사절이 함께 갈 때까지 기다린다","오해는 줄었지만 기다리는 쪽은 약속이 취소된 줄 압니다.",[op(-5),leg(3)]),
story("liege-rice-debt","받지 못한 영수증","상전 {visitor}의 지난 약속 덕에 {place}의 곡식을 급히 사들였지만 대금 청구서에는 정작 네 이름만 있습니다.",{authority:"liege",diplomacy:"domestic",minGrain:10},"약속을 공적으로 확인받는다","나중에 판단할 근거는 생기고, 상전은 공개된 빚을 부담스러워합니다.",[leg(5),op(-6)],"다음 공납에 대금을 반영해 달라고 청한다","당장 싸우지는 않았지만, 협의가 깨지면 내 재정이 떠안습니다.",[op(3),stress(3)]),
story("court-roster","명부의 마지막 칸","{visitor}은 {place}의 관리 명부 마지막 칸이 왜 매년 비어 있는지 알고도 지금까지 묻지 않았다고 합니다.",{authority:"court",personal:"neutral",diplomacy:"domestic"},"빈자리의 내력을 조사한다","오래된 배려인지 숨은 특권인지 갈라지는 동안 인사는 늦어졌습니다.",[leg(4),stress(3),calm(-2)],"앞으로 빈자리를 없앤다","새 명부는 공평해 보이나 예전 약속을 믿던 이가 입을 열었습니다.",[op(-5),leg(2),calm(-3)]),
story("widowed-affinal-room","닫힌 안채의 방","인척 {visitor}이 망자가 쓰던 방에서 아직 가족의 물건을 꺼내지 말아달라고 합니다. 다음 계절엔 새 혼인이 예정되어 있습니다.",{kin:"in-law",diplomacy:"domestic",worldFlag:"bereavement"},"다른 방을 손봐 자리를 마련한다","기억과 새 가족을 모두 챙겼지만 지출과 뒷말을 감수했습니다.",[gold(-16),op(9),stress(2)],"물건을 양가 입회 아래 옮긴다","새 가족은 환영받지만 오래된 가족에게는 작별이 빨라졌습니다.",[leg(3),op(-6)],paid(16)),
story("niece-river-token","나루를 지킨 조카","조카 {visitor}이 {place} 나루의 통행표를 내밉니다. 자신이 가족인 줄 몰랐던 수문지기에게 정식으로 품삯을 받았다고 합니다.",{kin:"niece-nephew",terrain:"river",diplomacy:"domestic",minOtherAge:15},"품삯 지급 장부에 그대로 적는다","조카도 수문지기도 일한 몫을 얻지만 가문의 사람을 쓰는 선례가 생겼습니다.",[op(6),calm(4),leg(-1)],"가문 지원 없이 다른 나루를 알아보게 한다","독립의 기회가 생겼지만 현재 나루는 이유를 모른 채 일손을 잃습니다.",[leg(3),wealth(-3)]),
story("spouse-offering","두 제단의 기름","배우자 {visitor}은 {place}에서 양가 제사에 쓸 기름을 절반씩 나누지 말자고 합니다. 올해는 한쪽이 유난히 많은 사람을 잃었습니다.",{kin:"spouse",diplomacy:"domestic",worldFlag:"bereavement"},"올해만 한쪽에 더 보낸다","슬픔은 돌봤으나 특례가 관습이 되진 않도록 설명해야 합니다.",[gold(-7),op(8),leg(-2)],"평소 몫을 지키고 손님맞이를 돕는다","경제 부담은 비슷해도 어느 집은 위로가 부족했다고 느낍니다.",[leg(2),op(-3)],paid(7)),
story("court-seamstress-note","옷단 안쪽의 표시","{visitor}이 새 옷단 안쪽에 예전에 사라진 궁정 장인의 바느질 표시가 남았음을 밝혀냅니다.",{authority:"court",personal:"friend",diplomacy:"domestic"},"표시를 장인의 공으로 기록한다","재능은 이름을 얻었지만 현재 납품 집안은 공을 빼앗겼다고 느낍니다.",[leg(5),op(8),wealth(-2)],"의복을 돌려보내고 경위를 묻는다","낭비는 줄지만 문제를 제기한 친구에게 당장 답은 주지 못했습니다.",[op(-3),stress(3)]),
story("foreign-barley-host","보리 두 말의 보증","외국 상인 {visitor}이 빚을 갚지 못한 {realm} 사람 대신 납부하겠다고 합니다. 두 사람은 서로 모른다고 주장합니다.",{authority:"foreign",diplomacy:"tense",minGrain:10},"보증인을 정식으로 인정한다","빚은 해결됐으나 외국 상인의 약속을 제도에 들이는 전례가 됩니다.",[grain(8),dip(5),leg(-2)],"일부만 징수해 둘을 돌려보낸다","관계는 깨끗해지지만 손실과 남은 의문은 장부에 남습니다.",[grain(3),leg(3),dip(-2)]),
story("vassal-hidden-garden","장부 밖의 텃밭","봉신 {visitor}은 비축밭으로 신고한 {place}의 땅 일부를 병든 사람들에게 텃밭으로 빌려 주었습니다.",{authority:"vassal",diplomacy:"domestic",minLoyalty:60,owns:true},"다른 땅을 찾아주고 비축밭을 회복한다","제도와 선의를 함께 살렸으나 비용이 추가됐습니다.",[gold(-14),grain(6),calm(4),loyal(4)],"이용권을 올해만 인정한다","주민은 안심했지만 약속한 비축량은 줄어듭니다.",[calm(7),loyal(5),leg(-2)],paid(14)),
story("peer-old-tree","매매한 나무의 그늘","동료 {visitor}은 밭의 나무를 샀어도, 그 아래 열리는 아이들의 수업을 쫓아낼 권리까진 사지 않았다고 합니다.",{authority:"peer",personal:"neutral",diplomacy:"domestic"},"수업할 수 있게 새 조건을 적는다","수업이 안정됐고 개인 소유지 이용의 새 관례가 생겼습니다.",[op(6),calm(4),leg(-1)],"공용 마당을 따로 찾는다","권리는 깔끔히 나뉘었지만 아이들과 마을이 옮기는 수고를 감수합니다.",[leg(4),calm(-2)]),
story("foreign-border-stake","낮아진 국경 말뚝","교전 중인 {realm}의 {visitor}이 쓰러진 경계 말뚝을 어디에 세워야 할지만 묻는 편지를 보냈습니다.",{authority:"foreign",diplomacy:"war",border:true},"옛 경계 기록을 함께 확인하자고 답한다","민가 분쟁을 늦췄지만 아직 두 나라가 인정한 합의는 아닙니다.",[dip(5),calm(5),leg(-1)],"전쟁이 끝날 때까지 보류한다","군주의 입장은 명확하지만 비어 있는 경계의 불안은 쌓입니다.",[leg(3),calm(-4)]),
story("aunt-blind-oath","목소리로 세는 약속","어른 {visitor}은 예전 혼인 약정의 증인이었지만 문서는 볼 수 없고, 당시 맹세하던 목소리만 기억한다고 말합니다.",{kin:"aunt-uncle",diplomacy:"domestic"},"증언과 장부를 함께 기록한다","가족의 기억을 존중했지만 서로 다른 증거를 판정하기 어렵습니다.",[op(8),stress(3),leg(2)],"두 집이 새 약정을 맺게 한다","의문은 반복되지 않겠지만 오래된 권리의 일부는 재협상해야 합니다.",[leg(3),op(-4)]),
story("friend-exchanged-grains","벼와 기장의 자리","친구 {visitor}이 남은 기장과 집안의 종자벼를 바꾸자고 합니다. 양이 같아도 두 밭에서 돌아오는 수확은 다릅니다.",{personal:"friend",terrain:"plains",diplomacy:"domestic",maxGrain:45},"이번 수확에 맞춰 두 번에 나눠 바꾼다","흉작 위험을 나눴지만 내 창고를 한동안 비워둡니다.",[op(7),calm(4),stress(3)],"지금 비율로 한 번에 거래한다","당장 식량은 돌지만 수확이 나쁜 쪽이 그 차이를 감수합니다.",[grain(8),op(-2)])
];
const historyExtra=[
H("sukgun-402","숙군성에서 온 급보","요동 쪽 길이 바빠지자 {visitor}이 {place}에서 보낸 요청은 교전보다 피난 수레와 장터의 통행이 먼저였습니다.",{minYear:402,maxYear:403,
 faction:"goguryeo",otherFaction:"yan",authority:"foreign",diplomacy:["war","tense"],border:true,worldFlag:"sukgunContested"},
 source("https://contents.history.go.kr/mobile/nh/view.do?levelId=nh_005_0030_0020_0010","402년 광개토왕이 후연의 숙군성을 공격한 일은 사료에 전한다. 피난과 통행 협의는 창작이다."),[
 ch("corridor","피난 수레 통과를 따로 협의한다","국경 전쟁은 끝나지 않았지만, 장터 밖 통행을 교전과 분리해 기록했습니다.",[dip(6),calm(4),fame(2)]),
 ch("own","우리 고을의 피난 대책만 정한다","공동 문서는 남기지 않았습니다. 우리 고을의 준비는 빨라졌습니다.",[dip(-3),leg(3)])]),
H("jeonji-oversea","바다 건너 왕자의 소식","{visitor}의 소식이 바다 건너에서 왔습니다. 편지에 답하면 태자를 잊지 않았다는 뜻이 되지만, 다른 후보도 곧 그 사실을 알게 됩니다.",{
 minYear:400,maxYear:404,faction:"baekje",otherHistorical:"jeonji",rank:["king","governor","lord"],worldFlag:"jeonjiAbroad"},
 source("https://contents.history.go.kr/mobile/kc/view.do?levelId=kc_n101260","전지는 397년 왜에 건너가 405년 귀국했다. 그사이의 편지와 답장은 창작이다."),[
 ch("letter","공개 서신으로 안부를 묻는다","왕자의 안부를 공식으로 기록했습니다. 계승권을 그 자리에서 확정하지는 않습니다.",[op(8),leg(3),flag("jeonji-addressed")],{when:{minOpinion:10}}),
 ch("verify","일단 건너온 사람의 말을 확인한다","지지를 보내지 않고 소식이 어디서 왔는지만 확인했습니다.",[stress(2),op(-2)])]),
H("gao-yun-reply","고운의 답례","북연의 {visitor}이 인사를 전해 왔습니다. 가까운 뿌리를 말하는 서신과 실제 경계의 셈법은 쉽게 하나가 되지 않습니다.",{
 minYear:407,maxYear:409,faction:"goguryeo",otherFaction:"northern-yan",otherHistorical:"gao-yun",otherRank:"king",
 authority:"foreign",diplomacy:["neutral","allied","truce"],worldFlag:"gaoYunCourtActive"},
 source("https://contents.history.go.kr/mobile/nh/view.do?levelId=nh_005_0030_0020_0010","북연의 고운이 즉위한 뒤 고구려와 사신을 주고받은 사실이 전한다. 후연과 북연을 같은 세력으로 처리하지 않는다."),[
 ch("kin","가까운 역사에 답하되 정책은 따로 쓴다","인사는 받았으나 경계의 권리까지 인정한 것은 아니라고 문서에 남겼습니다.",[dip(8),op(5),leg(2)]),
 ch("gifts","예물만 받고 화답은 짧게 끝낸다","교류는 끊지 않았지만 가까운 사이란 표현을 받아쓰지도 않았습니다.",[op(-3),wealth(2)])]),
H("east-buyeo-tribute","끊긴 동부여의 조공","{visitor}은 이번에 배에 실릴 공물이 없다고 말합니다. 공물의 주인은 지난 약속이 서로 다르게 적혔다고 주장합니다.",{
 minYear:410,maxYear:411,faction:"goguryeo",otherFaction:"east-buyeo",authority:"foreign",worldFlag:"eastBuyeoTributeSuspended",
 diplomacy:["tense","neutral","war"],border:true},
 source(stele,"광개토왕릉비에 동부여 관련 조공과 원정이 고구려의 관점에서 기록되며 통상 410년 기사로 본다."),[
 ch("renew","어느 쪽 장부인지 확인한 뒤 새로 합의한다","왕복 문서는 늘었지만 먼저 전쟁을 정하진 않았습니다.",[dip(6),leg(2),stress(3)]),
 ch("suspend","다음 수확기까지 통행과 공물 문제를 나눈다","수레는 지나가지만 공물 문제는 미결로 남았습니다.",[dip(2),wealth(3),leg(-2)])]),
H("baekje-sutra","낯선 경전의 후원","{visitor}이 새로 베껴 쓸 경전을 보여줍니다. 연등 하나를 밝히는 것과 고을의 돈을 정기적으로 내는 것은 다르다고 봉신들은 말합니다.",{
 minYear:400,maxYear:424,faction:"baekje",authority:["foreign","court"],rank:["king","governor"],owns:true,
 worldFlag:"baekjeJinBuddhistContact"},
 source("https://contents.history.go.kr/front/hm/view.do?levelId=hm_022_0020","백제의 불교 수용과 관련해 384년 마라난타의 도착이 전한다. 여기서 등장하는 후원 청원은 뒤 시대의 창작이다."),[
 ch("copy","작은 필사에 한 번만 후원한다","후원은 기록됐지만 다음 해에 낼 금까지 맹세하지는 않았습니다.",[gold(-14),op(7),fame(5)],paid(14)),
 ch("hear","누구나 듣되 고을의 후원은 보류한다","배움의 자리와 고을의 돈을 분리했습니다.",[leg(2),op(-3)])]),
H("park-jesang-hostages","두 아우를 돌려보내 달라","{visitor}에게 먼저 확인할 것은 사절의 위세가 아니라, 아직 돌아오지 못한 친족들의 실제 거처입니다.",{
 minYear:417,maxYear:419,faction:"silla",actorHistorical:"nulji",otherHistorical:"park-jesang",rank:"king",
 worldFlag:"sillaPrincesHeld",minOpinion:15},
 source("https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_10&levelId=kc_n100730","눌지 때 복호와 미사흔의 귀환에 박제상이 관여했다는 전승이 있다. 전승 간 상세 연대와 내용은 차이가 있다."),[
 ch("delegation","귀환을 요청할 정식 사절을 편성한다","아우를 부를 길을 찾기 시작했습니다. 귀환 여부는 협상에 달려 있습니다.",[gold(-12),op(8),flag("silla-hostage-delegation")],paid(12)),
 ch("wait","두 사람의 거처부터 다시 확인한다","안전을 먼저 물었습니다. 오늘은 고향으로 돌아온 사람이 없습니다.",[stress(3),leg(2)])]),
H("chunchu-appeal","김춘추의 청원","{visitor}이 백제와의 위기를 말하며 도움을 구합니다. 신라와의 관계도, 놓지 않은 옛 영지 이야기도 빠뜨릴 수 없는 자리입니다.",{
 minYear:642,maxYear:642,faction:"goguryeo",otherFaction:"silla",otherHistorical:"kim-chunchu",authority:"foreign",
 worldFlag:"sillaBaekjeCrisis",diplomacy:["tense","neutral","truce","allied"]},
 source("https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_10&levelId=kc_n101300","642년에 김춘추가 고구려에 구원을 청했으나 영토 문제 등으로 뜻을 이루지 못했다는 기록이 전한다."),[
 ch("supply","원병은 정하지 않고 민간 보급만 의논한다","사료상의 결말과 다른 합의의 여지가 열렸습니다. 실제 군단은 움직이지 않습니다.",[dip(8),op(6),flag("chunchu-negotiation")],{when:{minOpinion:18}}),
 ch("decline","말을 듣되 구원은 약속하지 않는다","사절은 적어도 네가 약속하지 않은 것을 들었습니다.",[dip(-6),op(-4),leg(3)])]),
H("daebang-coast","대방 해안에서 온 급보","{place} 쪽 해안의 장부가 일부 젖은 채 도착했습니다. 큰 군사 보고에 묻힌 마을의 손실을 어디에 적을지 {visitor}이 묻습니다.",{
 minYear:404,maxYear:404,faction:"goguryeo",otherFaction:"wa",authority:"foreign",coast:true,worldFlag:"daebangCoastDisputed",
 diplomacy:["war","tense"]},
 source(stele,"비문에는 404년 대방계 지역에 왜가 들어왔다는 고구려 측 기록이 있다. 별도 마을 장부는 창작이다."),[
 ch("shelter","해안 고을의 곡물 배정을 늘린다","피난 비용을 고을 장부에 올렸습니다. 비문 속 전과를 강제하지 않습니다.",[grain(-14),calm(8),fame(4)],{when:{minGrain:14}}),
 ch("ledgers","손실 규모부터 따로 기록한다","공방 결과에 덮이지 않도록 마을의 기록을 따로 묶었습니다.",[leg(4),calm(2),dip(-2)])]),
H("georyeon-heir","거련의 책봉","거련 {visitor}의 이름을 적은 문서가 조정 안에 돌고 있습니다. 어린 후계 후보 곁에 누가 먼저 이름을 남길지도 책봉 못지않게 무거운 일입니다.",{
 minYear:408,maxYear:408,faction:"goguryeo",actorHistorical:"gwanggaeto",otherHistorical:"jangsu",rank:"king",
 worldFlag:"georyeonEligibleAndNotHeir",minOtherInfluence:20},
 source("https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_10&levelId=kc_n101700","장수왕의 이름은 거련이며 408년에 태자로 책봉되었다. 주변의 협상과 선택은 창작이다."),[
 ch("convene","가문과 봉신 모두에게 후보를 공개한다","후계 논의에 사람들이 들어왔습니다. 이 사건만으로 후계가 확정되지는 않습니다.",[leg(5),op(8),flag("georyeon-public")],{when:{minOpinion:12}}),
 ch("review","먼저 예법과 권리를 조정한다","문서의 형식부터 손봤습니다. 찬성과 반대가 한꺼번에 기록되지 않습니다.",[leg(3),stress(3)])]),
H("jeonji-gift","왜 사신의 야명주","{visitor}은 빛깔이 좋은 구슬을 두 손으로 놓았습니다. 구슬보다 비싸게 여길 것은 답례의 몫인지, 뜻을 전하는 말인지의 문제입니다.",{
 minYear:409,maxYear:409,faction:"baekje",actorHistorical:"jeonji",otherFaction:"wa",authority:"foreign",
 rank:"king",worldFlag:"waMission409",diplomacy:["neutral","allied","truce"]},
 source("https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_10&levelId=kc_n101710","전지왕 때 왜에서 야명주를 받고 비단 등으로 답례했다는 기록이 있다. 구슬에 초자연적 기능을 부여하지 않는다."),[
 ch("silk","정해진 격의 비단을 답례한다","예물은 고가였지만 왕래의 약속이 어긋나진 않았습니다.",[gold(-20),dip(11),fame(4)],paid(20)),
 ch("note","검소한 예와 다음 방문 약속으로 답한다","받은 것만큼 사치하진 않았습니다. 사신은 약속을 문서로 가져갑니다.",[dip(3),op(-2),leg(2)])]),
H("east-jin-investiture","동진이 보낸 책봉 문서","{visitor}이 먼 조정의 칭호가 적힌 문서를 전했습니다. 예를 받아들이는 것과 나라의 권한을 남에게 주는 일은 다릅니다.",{
 minYear:416,maxYear:416,faction:"baekje",actorHistorical:"jeonji",otherFaction:"eastern-jin",rank:"king",authority:"foreign",
 diplomacy:["neutral","allied","truce"],worldFlag:"jinInvestitureOffered"},
 source("https://contents.history.go.kr/mobile/kc/view.do?code=kc_age_10&levelId=kc_n101710","416년 동진이 전지왕에게 백제왕 등 칭호를 주었다. 선택 결과가 실제 봉신국 편입을 뜻하지 않는다."),[
 ch("ceremony","칭호와 교역 약속을 별개로 받는다","예는 차렸으나 새 권리를 임의로 넘기지 않았습니다.",[fame(7),dip(7),leg(3),flag("jin-credential-received")]),
 ch("limited","호칭보다 왕래에 관한 답서만 보낸다","두 조정의 체면을 나눠 기록했습니다. 받는 쪽은 답을 짧게 여겼습니다.",[dip(-5),leg(4)])]),
H("feng-hong-asylum","풍홍의 피난 청원","북연의 {visitor}이 사람들을 당장 두고 갈 수 없다고 말합니다. {place}에서 묻는 것은 얼마나 머무를지, 그리고 누가 그 몫을 감당할지입니다.",{
 minYear:436,maxYear:436,faction:"goguryeo",actorHistorical:"jangsu",otherFaction:"northern-yan",otherHistorical:"feng-hong",
 authority:"foreign",rank:"king",diplomacy:["neutral","truce","allied"],worldFlag:"northernYanWeiWar"},
 source("https://contents.history.go.kr/mobile/nh/view.do?levelId=nh_005_0030_0030_0010","북위의 압박을 받은 북연 왕 풍홍은 436년에 고구려로 망명했다. 피난 허용 조건과 비용은 가상이다."),[
 ch("grant","기간을 정하고 식량과 거처를 제공한다","피난을 받았지만 북위에 선전포고하거나 새 병력을 만드는 효과는 없습니다.",[grain(-26),dip(12),op(6),flag("feng-hong-sheltered")],{when:{minGrain:26}}),
 ch("limits","국경 안의 민가 구호만 허가한다","굶주린 사람은 도우나 정치적 망명을 보장하진 않았습니다.",[dip(-3),calm(4),leg(3)])])
];
export const history=[...historyBase,...historyExtra];
export const fiction=[...fictionBase,...fictionExtra,...authoredFiction];
export const baseCatalog=validate([...history,...fiction]);
export const catalog=validate(expandEncounters(baseCatalog));
