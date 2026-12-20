import { UNITS } from "./data.js?v=0.7.0";
import { forceSummary, garrisonCapacity } from "./forces.js?v=0.7.0";
import { upkeepBreakdown } from "./economy.js?v=0.7.0";
import { canManage } from "./world.js?v=0.7.0";
export function territoryForces(w, s, owner, own) {
  const summary = forceSummary(w, s, owner),
    pay = upkeepBreakdown(w, owner);
  const types = [
    ...new Set(
      [...s.forces.reserve, ...s.forces.garrison]
        .filter((u) => u.owner === owner)
        .map((u) => u.type),
    ),
  ];
  return `<section class="force-overview"><div class="section-title">영지 병력 <small>평시에는 지도에 표시하지 않음</small></div><div class="stats-grid"><div class="stat"><small>징집 가능</small><b>${summary.eligible}</b></div><div class="stat"><small>훈련 중</small><b>${summary.training}</b></div><div class="stat"><small>미동원 상비군</small><b>${summary.reserve}</b></div><div class="stat"><small>수비대 / 수용</small><b>${summary.garrison} / ${garrisonCapacity(s)}</b></div><div class="stat"><small>출정 병력</small><b>${summary.field}</b></div><div class="stat"><small>징집병 요양</small><b>${summary.wounded}</b></div></div>${own ? '<button class="primary wide" data-action="openMuster">군단 소집 · 병력 선택</button>' : ""}<p class="rule-note">개인 전체 월 비용: 상비 ${Math.ceil(pay.standing)} · 훈련 ${Math.ceil(pay.training)} · 수비 ${Math.ceil(pay.garrison)} · 출정 추가 ${Math.ceil(pay.field)} · 동원 징집병 ${Math.ceil(pay.militia)}금. 건물 유지비는 별도.</p>${types
    .map((type) => {
      const reserve = s.forces.reserve
          .filter((u) => u.type === type && u.owner === owner)
          .reduce((n, u) => n + u.strength, 0),
        garrison = s.forces.garrison
          .filter((u) => u.type === type && u.owner === owner)
          .reduce((n, u) => n + u.strength, 0);
      return `<div class="force-row"><b>${UNITS[type].name}</b><span>상비 ${reserve} · 수비 ${garrison}</span>${own ? `<button data-action="garrison" data-type="${type}" data-count="25" ${reserve < 25 ? "disabled" : ""}>수비 +25</button><button data-action="ungarrison" data-type="${type}" data-count="25" ${garrison < 25 ? "disabled" : ""}>상비로 25</button>` : ""}</div>`;
    })
    .join("")}</section>`;
}
export function musterForm(w, s, owner) {
  const available = {};
  for (const u of s.forces.reserve.filter(
    (u) => u.owner === owner && !UNITS[u.type].militia,
  ))
    available[u.type] = (available[u.type] || 0) + u.strength;
  return `<p class="modal-sub">${s.name}의 실제 보유 병력에서 일부만 소집합니다. 훈련 완료만으로 야전군이 생기지 않습니다.</p><div class="muster-form"><label>지휘관<select id="musterCommander">${w.characters
    .filter(
      (c) =>
        c.alive &&
        c.faction === w.characters.find((c) => c.id === owner).faction,
    )
    .map(
      (c) =>
        `<option value="${c.id}" ${c.id === owner ? "selected" : ""}>${c.name} · 지휘 ${c.command}</option>`,
    )
    .join(
      "",
    )}</select></label><label>집결 위치<select id="musterRally">${w.settlements
    .filter((t) => canManage(w, owner, t))
    .map(
      (t) =>
        `<option value="${t.id}" ${t.id === s.id ? "selected" : ""}>${t.name}</option>`,
    )
    .join(
      "",
    )}</select></label><label>징집병 (가용 ${Math.min(s.manpower, forceSummary(w, s, owner).eligible)})<input id="musterLevies" type="number" min="0" max="${forceSummary(w, s, owner).eligible}" value="0" step="25"></label>${Object.entries(
    available,
  )
    .map(
      ([type, n]) =>
        `<label>${UNITS[type].name} · 보유 ${n}<input data-force-count="${type}" type="number" min="0" max="${n}" value="0" step="25"></label>`,
    )
    .join(
      "",
    )}</div><p class="rule-note">징집병은 1–3개월 집결, 상비군은 즉시 준비됩니다. 다른 집결지는 실제 경로로 이동합니다. 출정 추가 급료와 군량이 발생하며 본거지에서 안전하게 해산해야 합니다.</p><button class="primary" data-action="confirmMuster" data-source="${s.id}">선택 병력 동원</button>`;
}
