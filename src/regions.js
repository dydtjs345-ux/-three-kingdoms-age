// Geographic reference names, NOT verified AD 400 settlement names or political borders.
export const REGIONAL_ANCHORS = [
  [
    ["ansi", "안시 일대", 122.97, 40.86],
    ["baegam", "백암 일대", 123.36, 41.28],
    ["bisa", "비사 일대", 121.7, 39.1],
    ["sinseong", "신성 일대", 123.9, 41.86],
    ["wugol", "오골 일대", 124.1, 40.4],
    ["hwangju", "황주 일대", 125.75, 38.67],
  ],
  [
    ["iksan", "익산 일대", 126.96, 35.95],
    ["naju", "나주 일대", 126.72, 35.03],
    ["jeonju", "전주 일대", 127.15, 35.82],
    ["yesan", "예산 일대", 126.85, 36.68],
    ["asan", "아산 일대", 127.0, 36.8],
    ["gangjin", "강진 일대", 126.77, 34.65],
  ],
  [
    ["andong", "안동 일대", 128.73, 36.57],
    ["yeongju", "영주 일대", 128.63, 36.82],
    ["yeongcheon", "영천 일대", 128.94, 35.97],
    ["ulsan", "울산 일대", 129.31, 35.54],
    ["pohang", "포항 일대", 129.34, 36.03],
    ["uljin", "울진 일대", 129.4, 36.99],
  ],
  [
    ["jinju", "진주 일대", 128.08, 35.18],
    ["hapcheon", "합천 일대", 128.17, 35.57],
    ["geochang", "거창 일대", 127.91, 35.69],
    ["namwon", "남원 일대", 127.39, 35.42],
    ["hadong", "하동 일대", 127.75, 35.07],
    ["sacheon", "사천 일대", 128.08, 35.0],
  ],
  [
    ["shenyang", "심양 일대", 123.43, 41.8],
    ["fushun", "무순 일대", 123.95, 41.88],
    ["benxi", "본계 일대", 123.77, 41.3],
    ["fuxin", "부신 일대", 121.66, 42.02],
    ["jinzhou", "금주 일대", 121.14, 41.12],
    ["yingkou", "영구 일대", 122.23, 40.67],
  ],
  [
    ["hunchun", "훈춘 일대", 130.37, 42.86],
    ["dunhua", "돈화 일대", 128.23, 43.37],
    ["ningan", "영안 일대", 129.48, 44.34],
    ["mudanjiang", "목단강 일대", 129.63, 44.58],
    ["harbin", "하얼빈 일대", 126.64, 45.76],
    ["jilin", "길림 일대", 126.55, 43.84],
  ],
];
export const SETTLEMENT_TYPES = {
  smallVillage: "작은 마을",
  largeVillage: "취락",
  town: "소도시",
  city: "도시",
  metropolis: "대도시",
  capital: "수도",
  castle: "성읍",
  mountainFort: "산성",
  fortress: "군사 요새",
  gate: "관문",
  port: "항구",
};
export const DEVELOPMENT = [
  { name: "작은 마을", slots: 4, population: 0, cost: 0 },
  { name: "취락", slots: 4, population: 1200, cost: 600 },
  { name: "소도시", slots: 4, population: 3000, cost: 1500 },
  { name: "도시", slots: 4, population: 6500, cost: 3500 },
  { name: "대도시", slots: 4, population: 12000, cost: 7000 },
];
export const OFFICE_TYPES = {
  king: { name: "왕", rank: 4 },
  governor: { name: "지방 총독", rank: 3 },
  castellan: { name: "성주", rank: 2 },
  administrator: { name: "마을 관리자", rank: 1 },
};
