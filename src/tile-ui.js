import { TERRAIN_NAMES } from "./territory.js?v=0.5.1";
import { RESOURCE_NAMES, BUILDINGS } from "./data.js?v=0.5.1";
import { estateBuildings } from "./settlements.js?v=0.5.1";
export function tilePanel(w, t, managed) {
  if (!t) return "<p>타일을 선택하세요.</p>";
  const s = w.settlements.find((s) => s.id === t.estateId),
    p = w.regions.find((p) => p.id === t.provinceId),
    f = w.countries.find((f) => f.id === t.nationId),
    owner = w.characters.find((c) => c.id === s?.owner),
    admin = w.characters.find((c) => c.id === s?.administrator),
    buildings = s ? estateBuildings(s).filter((b) => b?.tileId === t.id) : [];
  return `<div class="tile-hierarchy">${f?.name || "미점유 지역"} → ${p?.name || "지방 없음"} → ${s?.name || "영지 없음"}</div><div class="stats-grid"><div class="stat"><small>지형</small><b>${TERRAIN_NAMES[t.terrain]}</b></div><div class="stat"><small>타일 인구</small><b>${t.population}</b></div><div class="stat"><small>개발 단계</small><b>${t.development}</b></div><div class="stat"><small>월 식량 생산</small><b>${t.foodProduction}</b></div><div class="stat"><small>기본 이동 비용</small><b>${t.land ? t.moveCost : "진입 불가"}</b></div><div class="stat"><small>일반 건설</small><b>${t.buildable ? "가능" : "제한"}</b></div></div><p class="rule-note">고유 ID ${t.id}<br>소유자 ${owner?.name || "없음"} · 관리자 ${admin?.name || "없음"}<br>점유 ${t.occupation.state === "occupied" ? "출정군 점유" : t.estateId ? "영지 소속" : t.land ? "미점유 육지" : "바다"} · 도로 ${t.road ? "있음" : "없음"} · 수원 ${t.waterAccess ? "접근 가능" : "없음"}</p><div class="tags">${t.natural.map((r) => `<span class="tag">${RESOURCE_NAMES[r]}</span>`).join("")}</div>${buildings.length ? `<div class="section-title">이 타일의 시설</div>${buildings.map((b) => `<p>${BUILDINGS[b.type].name} ${b.level}단계</p>`).join("")}` : ""}<div class="buttons">${s ? `<button data-action="tileEstate" data-estate="${s.id}">영지 관리</button>` : ""}${managed ? `<button data-action="buildHere" data-tile="${t.id}" ${!t.land ? "disabled" : ""}>이 타일에서 건설</button>` : ""}</div><div class="section-title">인접 육각 타일</div><div class="tile-neighbors">${t.neighbors.map((id) => `<button data-action="selectTile" data-tile="${id}">${id.replace("hex:", "").replace(":", ", ")}</button>`).join("")}</div><p class="rule-note">군단을 선택한 후 육지 타일을 터치하면 경로와 예상 턴을 확인할 수 있습니다. 일반 건설 슬롯은 영지 전체4개이며 타일마다 추가되지 않습니다.</p>`;
}
