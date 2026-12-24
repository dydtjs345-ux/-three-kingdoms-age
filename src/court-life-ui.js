import { esc } from "./people-ui.js?v=0.8.0";
import { TRAITS } from "./people-rules.js?v=0.8.0";
const btn = (text, data) => `<button type="button" ${data}>${text}</button>`;
export function privateCourtPanel(v) {
  if (!v) return "";
  const roles = Object.entries(v.roles)
    .map(
      ([id, r]) =>
        `<option value="${id}">${r.name} · 최소 월${r.wage}금</option>`,
    )
    .join("");
  return `<section class="crt"><header class="crt-title"><span>개인 재산으로 운영</span><h2>방문객과 사적 가신</h2></header><div class="crt-section"><p>사적 직무는 작위·영지 소유권·국가 관직을 부여하지 않습니다. 가족 동행은 기존 인물만 이동합니다.</p>${v.canHost ? `<label>초빙할 직무<select id="privateRole">${roles}</select></label>${btn("공개 초빙 공고 · 12금", "data-private-call")}${btn(`치트 편집 ${v.cheat ? "ON → OFF" : "OFF → ON"}`, "data-private-cheat")}<form id="privateSearch"><input id="privateQuery" placeholder="기존 인재 이름·ID 검색"><button>검색</button></form><div class="court-directory">${v.candidates.map((p) => `<div class="peo-view"><img src="${p.portrait}" width="48" height="48" loading="lazy" alt=""><b>${esc(p.name)}</b><small>${esc(p.id)} · 적성 ${p.fit}</small>${btn("초청 · 5금", `data-private-invite="${esc(p.id)}"`)}</div>`).join("")}</div>` : "<p>선택한 영지에 실제 궁정 관리 권한이 없습니다.</p>"}<h3>현재 방문·고용 기록</h3>${v.rows.map((r) => `<article class="peo-view"><img src="${r.person.portrait}" width="64" height="64" loading="lazy" alt=""><h4>${esc(r.person.name)} · ${r.person.age}세</h4><p>${{ invited: "여행 중", guest: "방문객", member: "사적 가신" }[r.status]} · ${v.roles[r.role].name}${r.wage !== null ? ` · 월 ${r.wage}금 · 충성 ${r.loyalty} · 체불 ${r.unpaid}개월` : ""}${r.lastPay ? `<br>지난 지급 ${r.lastPay.paid}/${r.lastPay.due}금` : ""}</p><small>${r.person.portraitInfo.shared ? "북방·왜 전용 복식 미제공 · 공유 삽화 은행" : "400년경을 참고한 가상 삽화"} · ${r.person.portraitInfo.label}</small><p>동행: ${r.companions.map((p) => esc(p.name)).join(", ") || "없음"}</p>${r.status === "guest" ? btn("영입 제안", `data-private-recruit="${esc(r.person.id)}"`) : r.status === "member" ? btn("직무·녹봉 변경", `data-private-role="${esc(r.person.id)}"`) : ""}${["guest", "member"].includes(r.status) ? btn("방문 종료·해임", `data-private-dismiss="${esc(r.person.id)}"`) : ""}${v.cheat && ["guest", "member"].includes(r.status) ? btn("능력·특성 편집", `data-private-edit="${esc(r.person.id)}"`) : ""}</article>`).join("") || "<p>현재 기록 없음. 다음 달부터 방문이 발생합니다.</p>"}<h3>이 궁정의 기록</h3><ol>${v.events
    .slice(-10)
    .reverse()
    .map((e) => `<li>${e.turn}월차 · ${esc(e.type)} · ${esc(e.message)}</li>`)
    .join("")}</ol></div></section>`;
}
export function privateCourtForm(v, id, type) {
  const r = v.rows.find((r) => r.person.id === id);
  if (!r) return "";
  const roles = Object.entries(v.roles)
    .map(
      ([id, o]) =>
        `<option value="${id}" ${r.role === id ? "selected" : ""}>${o.name}</option>`,
    )
    .join("");
  if (type === "edit")
    return `<h2>${esc(r.person.name)} · 실제 능력과 특성</h2><p>NPC 성격은 최대3개이며 상충 특성을 거절합니다.</p><div class="stats-grid">${Object.entries(
      r.person.baseSkills,
    )
      .map(
        ([id, n]) =>
          `<label>${esc({ charisma: "외교", intrigue: "계략", command: "지휘", stewardship: "관리", learning: "학문", martial: "무예" }[id])}<input type="number" min="0" max="100" data-private-skill="${id}" value="${n}"></label>`,
      )
      .join(
        "",
      )}</div><div class="trait-selector">${TRAITS.map((t) => `<label><input type="checkbox" data-private-trait="${t.id}" ${r.person.traits.includes(t.id) ? "checked" : ""}>${esc(t.name)}</label>`).join("")}</div>${btn("편집안 확인", `data-private-review="edit" data-private-person="${esc(id)}"`)}${btn("취소", "data-court-cancel")}`;
  return `<h2>${esc(r.person.name)} · ${type === "recruit" ? "영입 제안" : "직무와 녹봉"}</h2><p>상대가 거절할 수 있습니다. 영입비는 수락 시 개인 재산 사이에 이전됩니다.</p><label>사적 직무<select id="privateOfferRole">${roles}</select></label>${type === "recruit" ? '<label>영입비<input id="privateFee" type="number" min="5" max="100" value="10"></label>' : ""}<label>월 녹봉<input id="privateWage" type="number" min="3" max="20" value="${r.wage || v.roles[r.role].wage}"></label>${btn("제안 확인", `data-private-review="${type}" data-private-person="${esc(id)}"`)}${btn("취소", "data-court-cancel")}`;
}
