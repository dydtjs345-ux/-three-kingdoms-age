import { esc } from "./people-ui.js?v=0.7.0";
const fmt = (n) =>
  Number.isFinite(n) ? Math.round(n).toLocaleString("ko-KR") : "—";
const btn = (text, attrs = "") =>
  `<button type="button" ${attrs}>${text}</button>`;
const ledger = (pairs) =>
  `<dl class="crt-ledger">${pairs.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
export function governmentPanel(g, screen = "estate") {
  if (!g.enabled)
    return `<section class="crt crt-section"><h3>공공 회계와 관직 업무</h3><p>기존 저장의 재고와 개인 재산을 유지하면서 공공 국고·가구 식량·월간 장부를 적용합니다. 적용 후 모든 국가와 NPC에 같은 월간 규칙을 사용합니다.</p>${btn("내정 엔진 적용", "data-gov-enable")}</section>`;
  const s = g.estate;
  const summary = ledger([
    ["공공 국고", fmt(g.cash) + "금"],
    ["수비 준비도", fmt(g.readiness)],
    ["가구 식량", fmt(s.houseGrain)],
    ["공공 곡창", fmt(s.publicGrain) + " / " + fmt(s.capacity)],
    ["군량 분류", fmt(s.militaryReserve)],
    ["현지 보류금", fmt(s.heldCash) + "금"],
  ]);
  let html = `<section class="crt crt-section government-panel"><h3>실제 월간 내정 장부</h3><p>군량 분류는 기존 영지 곡물 재고에 포함된 예비분입니다. 소속 마을·군량을 다시 합산하지 않습니다.</p>${summary}`;
  if (screen === "court" || screen === "estate")
    html += `<h3>관직 · 업무 · 봉급</h3><ol class="crt-roll">${g.offices.map((o) => `<li><div><strong>${o.name} · ${esc(o.holder?.name || "공석")}</strong><small>${o.holder ? `역량 ${o.skillValue} · 충성 ${Math.round(o.holder.loyalty)} · ` : ""}${esc(o.tasks.find((t) => t[0] === o.task)?.[1])} · 봉급 ${o.salary}%</small></div>${g.canGovern ? btn("설정", `data-gov-office="${o.id}"`) : ""}</li>`).join("")}</ol>${g.canGovern ? btn("사재 200금 → 공공 국고", 'data-gov-type="transfer-private" data-gov-amount="200"') : ""}`;
  if (screen === "estate") {
    if (g.canGovern && s.direct && !s.locked)
      html += `<form id="govPolicyForm"><label>직할 세율<select id="govTax">${[5, 10, 15, 20, 25, 30, 35].map((n) => `<option value="${n}" ${s.tax === n ? "selected" : ""}>${n}%</option>`).join("")}</select></label>${btn("세율 확인", 'data-gov-type="tax"')}<label>구휼 정책<select id="govPolicy">${[
        ["balanced", "균형"],
        ["relief", "구휼 우선"],
        ["store", "비축 우선"],
      ]
        .map(
          ([id, n]) =>
            `<option value="${id}" ${s.policy === id ? "selected" : ""}>${n}</option>`,
        )
        .join(
          "",
        )}</select></label>${btn("정책 확인", 'data-gov-type="policy"')}</form><div class="peo-actions">${btn("공공 곡물 100 구휼", 'data-gov-type="relief" data-gov-amount="100"')}${btn("곡물 100 매입", 'data-gov-type="buy-grain" data-gov-amount="100"')}${btn("곡물 100 판매", 'data-gov-type="sell-grain" data-gov-amount="100"')}${btn("공공 국고 → 현지 금고 100금", 'data-gov-type="fund-estate" data-gov-amount="100"')}</div><h3>공공 공역 · 기존 4슬롯/대기열 공유</h3><ol class="crt-roll">${s.buildings.map((b) => `<li><div><strong>${esc(b.name)} · ${b.level}단계</strong><small>다음 단계 ${b.cash * (b.level + 1)}금 · 목재 ${b.timber * (b.level + 1)}${b.id === "workshop" ? " · 철 80" : ""}</small></div>${btn("계획 확인", `data-gov-build="${b.id}"`)}</li>`).join("")}</ol>`;
    else
      html += `<p>${s.locked ? "현지 통제권 분쟁 중입니다. 청원·휴전 교섭을 통해 해결하세요." : "직할령의 실제 소유자만 이 정책과 공공 창고를 처분할 수 있습니다."}</p>`;
    const r = g.ledger;
    if (r)
      html += `<details open><summary>${r.turn}개월차 경제 단계 결산</summary><p>이후 인카운터·상속·명령 거래는 현재 잔액에 별도로 반영됩니다.</p>${ledger(
        [
          ["곡창 기초", fmt(r.openingPublic)],
          ["실제 수확", fmt(r.harvest)],
          ["곡물세", fmt(r.grainTax)],
          ["구휼 / 식량 소모", fmt(r.relief) + " / " + fmt(r.eaten)],
          ["식량 부족", fmt(r.hunger * 100) + "%"],
          ["변질 / 넘침", fmt(r.storageLoss) + " / " + fmt(r.overflow)],
          [
            "군량 분류 / 공공 군수 소모",
            fmt(r.transferred) + " / " + fmt(r.militaryUse),
          ],
          ["곡창 기말", fmt(r.closingPublic)],
          ["가구 식량 기말", fmt(r.closingHouse)],
          ["과세액 / 실수납", fmt(r.assessed) + " / " + fmt(r.received)],
          ["미확인 수납 차액", fmt(r.shortfall)],
          ["현지 금고 배정", fmt(r.localAllocation)],
          ["현지 관리자 봉급", fmt(r.administratorSalary)],
          [
            "공납 요구 / 실제 납부",
            fmt(r.tributePromised) + " / " + fmt(r.tributePaid),
          ],
        ],
      )}</details>`;
    const c = g.courtLedger;
    if (c)
      html += `<details><summary>공공 국고의 월간 수입·지출</summary>${ledger([
        ["기초", fmt(c.openingCash)],
        ["직할 세입", fmt(c.directTax)],
        ["공납 수입", fmt(c.tributeReceived)],
        ["관직 봉급", fmt(c.officialSalaries)],
        ["현지 관리자 봉급", fmt(c.administratorSalaries)],
        ["현지 금고 배정", fmt(c.localAllocation)],
        ["행정 지출", fmt(c.administration)],
        ["기존 시설·병력 유지비", fmt(c.legacyMaintenance || 0)],
        ["별도 개인 자금의 유지비 부담", fmt(c.privateMaintenance || 0)],
        ["공납 납부", fmt(c.tributePaid)],
        ["기말", fmt(c.endingCash)],
      ])}</details>`;
  }
  if (screen === "politics" || screen === "estate") {
    if (g.vassals.length)
      html += `<details><summary>직속 봉신 공납 협정 · ${g.vassals.length}개 영지</summary><ol class="crt-roll">${g.vassals.map((v) => `<li><div><strong>${esc(v.name)} · ${esc(v.owner?.name)}</strong><small>${v.rate}% · 요구 ${v.due}금 / 실납부 ${v.paid}금</small></div>${g.canGovern && !v.locked ? `<select data-gov-tribute="${esc(v.id)}" aria-label="${esc(v.name)} 공납률">${[10, 15, 20, 22, 25, 30].map((n) => `<option value="${n}" ${v.rate === n ? "selected" : ""}>${n}%</option>`).join("")}</select>${btn("협정 확인", `data-gov-tribute-confirm="${esc(v.id)}"`)}` : ""}</li>`).join("")}</ol></details>`;
    const p = g.politics;
    if (p)
      html += `<h3>청원 · ${esc(p.phase)}</h3><p>${p.reasons.map(esc).join(" / ")}</p><p>개혁 지지 ${p.reformCount}명 · 조정 지지 ${p.governmentCount}명</p><div class="peo-actions">${g.canGovern ? p.choices.map((ch) => btn(esc(ch.label), `data-gov-choice="${esc(ch.id)}"`)).join("") : ""}</div><details><summary>공개 입장과 확인된 물자</summary><ol class="crt-roll">${p.actors.map((a) => `<li><div><strong>${esc(a.person?.name)} · ${esc(a.stance)}</strong><small>근거 ${a.recognition ? "인정" : "유보"} · 약속 ${a.pledge.cash}금/${a.pledge.grain}곡물 · 실제 제공 ${a.contribution.cash}금/${a.contribution.grain}곡물</small></div></li>`).join("")}</ol></details>${p.conflict ? `<p>분쟁 상태 ${esc(p.conflict.status)} · 개혁파 확정 ${p.conflict.claim.cash}금/${p.conflict.claim.grain}곡물 · 조정 확정 ${p.conflict.government.cash}금/${p.conflict.government.grain}곡물</p><p>전투 결과·사상자·영지 이전을 미리 결정하지 않습니다. 이 장부만으로 군대를 동원하지 않습니다.</p>` : ""}`;
  }
  if (g.evidence.length)
    html += `<details><summary>열람 가능한 감사 증거 ${g.evidence.length}건</summary><ol class="crt-roll">${g.evidence.map((e) => `<li><div><strong>${esc(e.person?.name)} · 확인액 ${e.cash}금</strong><small>${e.closed ? `환수 ${e.recovered}금 · 처리 완료` : "미해결"}</small></div>${g.canGovern && !e.closed ? btn("환수 확인", `data-gov-recover="${esc(e.id)}"`) : ""}</li>`).join("")}</ol></details>`;
  return html + "</section>";
}
