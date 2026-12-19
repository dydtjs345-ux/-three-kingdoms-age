import { FACTIONS, RESOURCES } from "./data.js?v=0.6.0";
import { project } from "./geography.js?v=0.6.0";
import { foundationFields } from "./settlements.js?v=0.6.0";
// Stable authored anchor keys. Labels are modern geographic references, not AD 400 place names.
export const EXPANSION_ANCHORS = [
  ["goguryeo", "kaesong", "개성", 126.55, 37.97],
  ["goguryeo", "haeju", "해주", 125.72, 38.04],
  ["goguryeo", "sariwon", "사리원", 125.75, 38.51],
  ["goguryeo", "anbyon", "안변", 127.52, 39.04],
  ["goguryeo", "hamhung", "함흥", 127.54, 39.91],
  ["goguryeo", "chongjin", "청진", 129.77, 41.79],
  ["goguryeo", "kanggye", "강계", 126.6, 40.97],
  ["goguryeo", "uiju", "의주", 124.53, 40.2],
  ["goguryeo", "kapsan", "갑산", 128.29, 41.1],
  ["goguryeo", "hyesan", "혜산", 128.18, 41.4],
  ["goguryeo", "tumen", "두만 상류", 128.65, 42.15],
  ["goguryeo", "taedong", "대동 상류", 126.9, 39.5],
  ["baekje", "cheongju", "청주", 127.49, 36.64],
  ["baekje", "gongju", "공주", 127.0, 36.6],
  ["baekje", "seosan", "서산", 126.45, 36.78],
  ["baekje", "boryeong", "보령", 126.61, 36.33],
  ["baekje", "gwangju", "광주", 126.85, 35.16],
  ["baekje", "suncheon", "순천", 127.49, 34.95],
  ["baekje", "haenam", "해남", 126.6, 34.57],
  ["baekje", "gimje", "김제", 126.88, 35.8],
  ["silla", "chungju", "충주", 127.92, 36.99],
  ["silla", "jecheon", "제천", 128.21, 37.14],
  ["silla", "danyang", "단양", 128.37, 36.98],
  ["silla", "yeongdeok", "영덕", 129.37, 36.42],
  ["silla", "cheongsong", "청송", 129.05, 36.44],
  ["silla", "miryang", "밀양", 128.75, 35.49],
  ["gaya", "sancheong", "산청", 127.87, 35.42],
  ["gaya", "hamyang", "함양", 127.72, 35.52],
  ["gaya", "uiryeong", "의령", 128.26, 35.32],
  ["gaya", "changnyeong", "창녕", 128.5, 35.54],
  ["yan", "yixian", "의현", 121.24, 41.54],
  ["yan", "beipiao", "북표", 120.77, 41.8],
  ["yan", "jianping", "건평", 119.64, 41.4],
  ["yan", "ningcheng", "영성", 119.35, 41.6],
  ["yan", "chifeng", "적봉", 118.95, 42.26],
  ["yan", "tongliao", "통료", 122.26, 43.62],
  ["yan", "kailu", "개로", 121.32, 43.6],
  ["yan", "liaoyang", "요양", 123.17, 41.1],
  ["tribes", "qiqihar", "치치하얼", 123.96, 47.34],
  ["tribes", "daqing", "대경", 125.1, 46.59],
  ["tribes", "suihua", "수화", 126.99, 46.65],
  ["tribes", "jiamusi", "가목사", 130.36, 46.8],
  ["tribes", "tonghe", "통하", 128.74, 45.99],
  ["tribes", "yilan", "의란", 129.57, 46.33],
  ["tribes", "fuyu", "부유", 124.82, 45.18],
  ["tribes", "songyuan", "송원", 124.83, 45.14],
  ["tribes", "taonan", "도남", 122.78, 45.34],
  ["tribes", "baicheng", "백성", 122.84, 45.62],
  ["tribes", "zalut", "자루트 초원", 120.91, 44.55],
  ["tribes", "horqin", "커얼친 초원", 121.8, 44.2],
  ["wa", "hakata", "하카타", 130.42, 33.59],
  ["wa", "ito", "이토시마", 130.2, 33.55],
  ["wa", "munakata", "무나카타", 130.54, 33.8],
  ["wa", "karatsu", "가라쓰", 129.97, 33.45],
  ["wa", "saga", "사가", 130.3, 33.25],
  ["wa", "kumamoto", "구마모토", 130.71, 32.8],
  ["wa", "yatsushiro", "야쓰시로", 130.6, 32.5],
  ["wa", "kagoshima", "가고시마", 130.55, 31.6],
  ["wa", "hyuga", "휴가", 131.42, 32.4],
  ["wa", "oita", "오이타", 131.61, 33.23],
  ["wa", "buzen", "부젠", 131.13, 33.61],
  ["wa", "suou", "스오", 131.57, 34.05],
  ["wa", "nagato", "나가토", 131.18, 34.37],
  ["wa", "izumo", "이즈모", 132.76, 35.37],
  ["wa", "kibi", "기비", 133.81, 34.67],
  ["wa", "harima", "하리마", 134.68, 34.83],
  ["wa", "yamato", "야마토", 135.8, 34.48],
  ["wa", "kawachi", "가와치", 135.6, 34.6],
];
export const PROVINCE_COUNTS = [10, 8, 7, 5, 7, 7, 6];
export function addExpansionSites(w) {
  // Earlier prototypes put these eastern commanderies in the northern aggregate.
  for (const id of ["dongokjeo", "yemaek"]) {
    const s = w.settlements.find((s) => s.id === id);
    s.owner = "r0";
    s.administrator = "r0";
    s.culture = "goguryeo";
    for (const units of Object.values(s.forces))
      if (Array.isArray(units)) for (const u of units) u.owner = "r0";
  }
  for (const [i, a] of EXPANSION_ANCHORS.entries()) {
    const [nation, key, label, lon, lat] = a,
      f = FACTIONS.findIndex((f) => f.id === nation);
    const [x, y] = project([lon, lat]);
    const s = {
      id: `site:${key}`,
      name: `${label} 관할`,
      geo: [lon, lat],
      x,
      y,
      owner:
        nation === "wa" && key === "ito"
          ? "v6"
          : nation === "wa" && key === "munakata"
            ? "l6"
            : `r${f}`,
      administrator: nation === "wa" && key === "munakata" ? "m6" : `r${f}`,
      culture: nation,
      terrain: i % 3 === 0 ? "forest" : "plain",
      natural:
        i % 3 === 0
          ? ["grain", "timber", "leather"]
          : i % 3 === 1
            ? ["grain", "iron", "stone"]
            : ["grain", "horses", "textile"],
      population: 2400 + (i % 5) * 700,
      manpower: 240 + (i % 5) * 70,
      coast: false,
      stock: Object.fromEntries(
        RESOURCES.map((r) => [r, r === "grain" ? 1600 : 80]),
      ),
      slots: [
        { type: "farm", level: 1 },
        { type: "barracks", level: 1 },
        null,
        null,
      ],
      queue: null,
      recruitQueue: [],
      fort: { type: "earthen", level: 1 },
      siege: null,
      unrest: 0,
      neighbors: [],
      settlementType:
        nation === "wa" && key === "yamato"
          ? "capital"
          : i % 4 === 0
            ? "town"
            : "castle",
      development: {
        stage: i % 4 === 0 ? 2 : 1,
        investment: 0,
        lastInvestment: -1,
      },
      history: {
        kind: "geographic-reference",
        periodVerified: false,
        note: "현대 지리 참조 지명. 400년 거점·경계·정치 소속은 역사적 추정, 성 설치는 가상 설정.",
      },
    };
    foundationFields(s, i);
    w.settlements.push(s);
  }
  w.worldEdition = "expanded-400-v1";
  w.historicalContext = {
    year: 400,
    certainty: "interpretation",
    note: "광개토왕 남정과 신라 지원, 백제·왜의 군사적 연계, 가야 여러 세력과 후연·고구려 경쟁을 참고한 평화 시작 대체역사. 당시 일률적인 국경·동맹 조약을 재현한 것이 아님.",
    blocs: [
      { members: ["goguryeo", "silla"], relation: "군사 지원·영향력 (비대칭)" },
      { members: ["baekje", "wa"], relation: "교류·군사 연계 (범위 논쟁)" },
      { members: ["gaya", "wa"], relation: "교류·복수 정치체" },
      { members: ["goguryeo", "yan"], relation: "요동 경쟁·교전" },
      { members: ["tribes"], relation: "여러 독립 집단을 편의상 묶음" },
    ],
  };
  w.relations["r2>r0"] = 25;
  w.relations["r0>r2"] = 15;
  w.relations["r6>r1"] = 25;
  w.relations["r1>r6"] = 25;
  w.relations["r4>r0"] = -30;
  w.relations["r0>r4"] = -30;
}
