import { courtSnapshot, executeCourtIntent } from "./campaign-court.js?v=0.8.0";
import { esc } from "./people-ui.js?v=0.8.0";
import { RESOURCE_NAMES } from "./data.js?v=0.8.0";
import { governmentPanel } from "./governance-ui.js?v=0.8.0";
import {
  privateCourtPanel,
  privateCourtForm,
} from "./court-life-ui.js?v=0.8.0";

const titles = {
  map: "지도",
  person: "인물",
  family: "가계도",
  relations: "관계도",
  court: "궁정",
  estate: "영지",
  politics: "정치",
  event: "서신",
  army: "군사",
  diplomacy: "외교",
  records: "기록",
};
const glyphs = {
  map: "▦",
  person: "♙",
  family: "世",
  relations: "結",
  court: "宮",
  estate: "城",
  politics: "政",
  event: "書",
  army: "⚑",
  diplomacy: "盟",
  records: "史",
};
const fmt = (n) =>
  Number.isFinite(n) ? Math.floor(n).toLocaleString("ko-KR") : "—";
const button = (text, attrs = "") =>
  `<button type="button" ${attrs}>${text}</button>`;
const ledger = (pairs) =>
  `<dl class="crt-ledger">${pairs.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
const portrait = (p, mini = true) =>
  p
    ? button(
        `<span class="peo-frame"><img src="${p.portrait}" alt="" loading="lazy"></span>${mini ? `<span>${esc(p.name)}${p.alive ? "" : " †"}</span>` : ""}`,
        `class="peo-portrait ${mini ? "peo-mini" : ""} ${p.alive ? "" : "peo-dead"}" data-court-person="${esc(p.id)}" aria-label="${esc(p.name)} 상세"`,
      )
    : "<span>기록 없음</span>";

// Presentation-only replacement for the prototype's shell, people and court.
// The supplied fake singleton, map snapshot and simulation clock are never loaded.
export function mountCourtShell(api) {
  document.title = "왕조의 땅 v0.8 통합 검증";
  document.body.classList.add("council-ui");
  for (const file of ["people", "court", "council", "shell"]) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `./assets/ui-council/${file}.css?v=0.8.0`;
    document.head.append(link);
  }
  const stage = document.querySelector(".map-section"),
    root = document.createElement("div");
  root.id = "courtShell";
  root.innerHTML = `<nav id="courtNav" aria-label="왕조 메뉴">${Object.entries(
    titles,
  )
    .map(([id, name]) =>
      button(
        `<span aria-hidden="true">${glyphs[id]}</span><small>${name}</small>`,
        `data-court-screen="${id}"`,
      ),
    )
    .join("")}</nav>
    <div class="court-heading"><small>AGE OF DYNASTIES</small><h1>王朝의 땅</h1><p>가문과 영지의 연대기</p></div>
    <section id="courtWindow" class="court-window" hidden aria-label="궁정 화면"><header class="court-window-title"><span>王朝錄 · COURT RECORD</span><h2 id="courtTitle"></h2>${button("×", 'id="courtClose" aria-label="궁정 화면 닫기"')}</header><div id="courtContent"></div></section>
    <aside id="courtDock" class="council-dock" aria-label="우측 관직 관리"></aside>
    ${button("宮 관직 관리", 'id="courtDockToggle" class="council-toggle" aria-expanded="false"')}
    ${button('<span>궁정에서 온 서신</span><b id="courtLetters">—</b>', 'class="court-letter-tab" data-court-screen="event"')}`;
  stage.append(root);
  const confirm = document.createElement("dialog");
  confirm.id = "courtConfirm";
  document.body.append(confirm);
  let screen = "map",
    personId = null,
    estateId = null,
    query = "",
    page = 0,
    candidateQuery = "",
    revision = 0,
    pending = null;
  let openedDock = matchMedia(
    "(min-width:1001px) and (min-height:521px)",
  ).matches;
  let selection = null,
    view = null;
  let editingGovernmentOffice = "treasurer";
  const content = root.querySelector("#courtContent"),
    windowEl = root.querySelector("#courtWindow"),
    dock = root.querySelector("#courtDock");
  function snapshot() {
    return {
      ...courtSnapshot(api.world(), {
        personId: personId || api.world().player,
        estateId: estateId || selection,
        query,
        page,
        candidateQuery,
      }),
      revision,
    };
  }
  const personHeader = (v, title = v.person.name) =>
    `<header class="peo-title"><span>${esc(v.person.dynasty)} · ${esc(v.person.nationName)} · ${esc(v.person.rank)}</span><h2>${esc(title)}</h2></header>`;
  function personView(v) {
    const p = v.person;
    const names = {
      diplomacy: "외교력",
      prowess: "무력",
      command: "지휘력",
      stewardship: "관리력",
      intrigue: "계략력",
      learning: "학식",
    };
    return `<section class="peo-view">${personHeader(v)}<div class="peo-spread"><aside class="peo-hero">${portrait(p, false)}<div class="peo-caption">${p.age}세 · ${p.alive ? "생존" : "사망"}</div><p>개인 재산 ${fmt(p.treasury)}금</p><div>${p.traits.map((t) => `<span class="peo-badge" title="${esc(t.description)}">${t.icon ? `<img class="peo-icon" src="${t.icon}" alt="">` : ""}${esc(t.name)}</span>`).join("")}</div><small>초상은 가상 삽화입니다.</small></aside><div><h3>특성이 반영된 역량</h3><div class="peo-skills">${Object.entries(
      names,
    )
      .map(
        ([id, name]) =>
          `<div><label>${name}</label><meter min="0" max="100" value="${p.skills[id] || 0}"></meter><b>${p.skills[id] || 0}</b></div>`,
      )
      .join("")}</div>${ledger([
      ["스트레스", fmt(p.stress)],
      ["충성도", fmt(p.loyalty)],
      ["영향력", fmt(p.influence)],
      ["정통성", fmt(p.legitimacy)],
      ["전공", fmt(p.experience)],
      ["현재 관직", p.offices.map((o) => esc(o.name)).join(" · ") || "없음"],
      [
        "작위",
        p.titles.length
          ? `<details><summary>${p.titles.length}개 작위</summary>${p.titles.map((t) => esc(t.name)).join("<br>")}</details>`
          : "없음",
      ],
    ])}<div class="peo-actions">${button("가계도", 'data-court-screen="family"')}${button("정치 관계도", 'data-court-screen="relations"')}${button("혼인·교육·상속 명령", 'data-court-legacy="court"')}</div><h3>알려진 가족</h3><div class="peo-kin">${[...p.family.parents, ...p.family.spouses, ...p.family.children].map((p) => `<div>${portrait(p)}</div>`).join("") || "기록 없음"}</div></div></div></section>`;
  }
  function familyView(v) {
    const p = v.person,
      tier = (name, list) =>
        `<section><h3>${name}</h3><div class="peo-tier">${list.map((p) => `<div class="peo-node">${portrait(p)}</div>`).join("") || "기록 없음"}</div></section>`;
    return `<section class="peo-view">${personHeader(v, "가계도")}<p class="peo-legend">공개된 법적 가족 기록 · 인물을 눌러 해당 인물의 가계도를 탐색합니다.</p><div class="peo-tree">${tier("조부모", p.family.grandparents)}${tier("부모", p.family.parents)}${tier("본인과 배우자", [p, ...p.family.spouses])}${tier("자녀", p.family.children)}${tier("형제자매", p.family.siblings)}</div><h3>지정 후계자</h3>${p.family.heir ? portrait(p.family.heir) : "지정 없음 · 사망 시 캠페인 상속 규칙 적용"}${button("후계자·교육 관리", 'data-court-legacy="court"')}</section>`;
  }
  function relationsView(v) {
    const groups = [
      ["직속 주군", v.person.relations.filter((p) => p.bond === "직속 주군")],
      ["직속 봉신", v.person.relations.filter((p) => p.bond === "직속 봉신")],
      ["인물 관계", v.person.relations.filter((p) => p.bond === "인물 관계")],
    ];
    return `<section class="peo-view">${personHeader(v, "정치 관계도")}<p>관계는 방향을 가집니다. 앞 숫자는 선택 인물 → 상대, 뒤 숫자는 상대 → 선택 인물입니다.</p><div class="peo-registry">${groups.map(([name, list]) => `<div><h3>${name} · ${list.length}</h3><div class="peo-branch">${list.map((p) => `<div class="peo-node">${portrait(p)}<small>${p.outgoing} / ${p.incoming}</small></div>`).join("") || "기록 없음"}</div></div>`).join("")}</div></section>`;
  }
  function directory(v) {
    return `<section class="crt"><header class="crt-title"><span>관직과 가신 장부</span><h2>${esc(v.player.nationName)}의 궁정</h2></header><div class="crt-section"><h3>현재 영지의 관할</h3><ol class="crt-roll">${v.roles.map((o) => `<li><div><strong>${o.name}</strong><small>${esc(o.id)}</small></div>${o.holder ? portrait(o.holder) : "공석"}</li>`).join("")}</ol><p>작위·관직·소유권은 각각 관리됩니다. 현지 관리자를 임명해도 영지 소유권은 이전되지 않습니다.</p>${v.estate.appointable ? button("현지 관리자 임명", "data-court-appoint") : ""}<h3>인물 명부</h3><form id="courtSearch"><label>이름 또는 ID <input id="courtQuery" value="${esc(query)}" maxlength="80"></label><button>검색</button></form><p>${fmt(v.directory.total)}명 · ${v.directory.page + 1} / ${v.directory.pages}쪽</p><div class="court-directory">${v.directory.people.map((p) => `<div class="peo-view">${portrait(p)}<small>${esc(p.rank)} · ${p.age}세</small></div>`).join("")}</div><div class="peo-actions">${button("이전", `data-court-page="${v.directory.page - 1}" ${v.directory.page ? "" : "disabled"}`)}${button("다음", `data-court-page="${v.directory.page + 1}" ${v.directory.page + 1 < v.directory.pages ? "" : "disabled"}`)}</div></div></section>`;
  }
  function estateView(v) {
    const s = v.estate;
    return `<section class="crt"><header class="crt-title"><span>호구와 공역</span><h2>${esc(s.name)}</h2></header><div class="crt-section"><label>관리 영지 <select id="courtEstate"><option value="${esc(s.id)}">${esc(s.name)}</option>${v.estates
      .filter((e) => e.id !== s.id)
      .map((e) => `<option value="${esc(e.id)}">${esc(e.name)}</option>`)
      .join(
        "",
      )}</select></label><p>${esc(s.nationName)} → ${esc(s.provinceName)} → ${esc(s.name)} → 소속 마을 ${s.villageIds.length}곳</p>${ledger(
      [
        ["영지 소유자", esc(s.owner?.name)],
        ["현지 관리자", esc(s.administrator?.name)],
        ["인구", fmt(s.population)],
        ["징병 가능 인구", fmt(s.manpower)],
        ["영지 금고", fmt(s.treasury) + "금"],
        ["소유자 개인 재산", fmt(s.ownerTreasury) + "금"],
        ["지난달 세입", fmt(s.monthlyTax) + "금"],
        ["민심", fmt(s.satisfaction)],
        ["개발 단계", fmt(s.development)],
        [
          "특산품",
          s.specialties
            .map((r) => RESOURCE_NAMES[r] || r)
            .map(esc)
            .join(" · ") || "없음",
        ],
      ],
    )}<h3>실제 영지 재고</h3>${ledger(Object.entries(s.stock).map(([r, n]) => [RESOURCE_NAMES[r] || r, fmt(n)]))}<h3>내정 명령</h3>${s.manageable ? `<div class="peo-actions">${button("구휼 · 개인 9금 → 영지", 'data-court-intent="relief"')}${button("추가 징수 · 곡물 8 → 금고 11금", 'data-court-intent="tax"')}${button("영지에 100금 입금", 'data-court-intent="deposit"')}${button("영지에서 100금 인출", 'data-court-intent="withdraw"')}${button("시설·건설·교역", 'data-court-legacy="estate"')}</div>` : "이 영지를 관리할 권한이 없습니다."}${s.appointable ? button("관리자 임명", "data-court-appoint") : ""}<p>${s.queue ? `공사: ${esc(s.queue.type)} · ${s.queue.remaining}개월 남음` : "진행 중인 공사 없음"}</p><p>마을 수치는 성·도시 총계에 포함됩니다. 소속 마을을 별도 자원으로 합산하지 않습니다.</p></div></section>`;
  }
  function politicsView(v) {
    return `<section class="crt"><header class="crt-title"><span>권리와 의무</span><h2>정치 장부</h2></header><div class="crt-section"><h3>선택 인물의 관직</h3><ol class="crt-roll">${v.person.offices.map((o) => `<li><div><strong>${esc(o.name)}</strong><small>${o.jurisdiction.map(esc).join(" · ")}</small></div></li>`).join("") || "관할 관직 없음"}</ol><h3>자국의 공개 파벌</h3><ol class="crt-roll">${v.factions.map((f) => `<li><div><strong>${esc(f.goal)}</strong><small>${f.members}명 · ${esc(f.id)}</small></div>${portrait(f.leader)}</li>`).join("") || "활동 중인 공개 파벌 없음"}</ol><div class="peo-actions">${button("국가 외교", 'data-court-legacy="diplomacy"')}${button("파벌·반란·가문 명령", 'data-court-legacy="court"')}</div></div></section>`;
  }
  function eventView(v) {
    return `<section class="crt"><header class="crt-title"><span>궁정 보고와 서신</span><h2>서신함</h2></header><div class="crt-event"><div class="crt-scene" style="--art:url('./assets/ui-council/art/event-1.webp')"></div><article class="crt-paper"><span class="crt-kicker">왕조의 연대기</span><h3>${v.pending ? esc(v.pending.title) : "현재 결정할 서신이 없습니다"}</h3><p>${v.pending ? esc(v.pending.scene) : "새로운 사건이 발생하면 시간이 멈추고 선택 창이 열립니다."}</p>${v.pending ? button("결정할 서신 열기", "data-court-pending") : ""}</article><div class="crt-section"><h3>확인 가능한 사건 기록 · ${v.journal.length}건</h3>${
      [...v.journal]
        .reverse()
        .map(
          (r) =>
            `<article class="court-journal"><h3>${esc(r.title)}</h3><p>${esc(r.text)}</p></article>`,
        )
        .join("") || "아직 기록된 사건이 없습니다."
    }</div></div></section>`;
  }
  function render() {
    if (!api.active()) {
      root.hidden = true;
      return;
    }
    root.hidden = false;
    view = snapshot();
    const v = view;
    windowEl.hidden = screen === "map";
    root.querySelector("#courtTitle").textContent = titles[screen] || "궁정";
    for (const b of root.querySelectorAll("#courtNav button"))
      b.classList.toggle("active", b.dataset.courtScreen === screen);
    root.querySelector("#courtLetters").textContent = v.pending
      ? "결정 대기 1건"
      : `기록 ${v.journal.length}건`;
    if (screen !== "map") {
      const scroll = content.scrollTop;
      content.innerHTML = (
        {
          person: personView,
          family: familyView,
          relations: relationsView,
          court: directory,
          estate: estateView,
          politics: politicsView,
          event: eventView,
        }[screen] || directory
      )(v);
      content.scrollTop = scroll;
      if (["estate", "court", "politics"].includes(screen))
        content.insertAdjacentHTML(
          "beforeend",
          governmentPanel(v.government, screen),
        );
      if (screen === "court")
        content.insertAdjacentHTML(
          "beforeend",
          v.privateCourt
            ? privateCourtPanel(v.privateCourt)
            : '<section class="crt-section"><h3>후속 모듈</h3><p>원본 저장을 백업한 뒤 실제 캠페인에 자율 AI·사적 궁정·성장 초상화·후속 전투를 연결합니다. 기존 진행 중인 전투는 변경하지 않습니다.</p><button data-enable-modules>세 모듈 적용</button></section>',
        );
      if (screen === "politics" && v.autonomy)
        content.insertAdjacentHTML(
          "beforeend",
          `<section class="crt-section"><h3>인물 자율 판단 · ${esc(v.autonomy.mode)}</h3><p>누적 ${fmt(v.autonomy.stats.decisions)}회 · 실행 ${fmt(v.autonomy.stats.accepted)} · 거절 ${fmt(v.autonomy.stats.rejected)}</p><p>목표와 판단은 본인에게 알려진 기록만 표시합니다.</p>${v.autonomy.self?.goal ? `<p>나의 목표: ${esc(v.autonomy.self.goal.label)}</p>` : ""}<ol>${v.autonomy.claims
            .slice(-12)
            .map(
              (c) =>
                `<li>${esc(c.id)} · 증거 ${c.evidence} · ${esc(c.status)} · 소유권은 별도</li>`,
            )
            .join("")}</ol></section>`,
        );
    }
    dock.hidden =
      !openedDock || screen !== "map" || api.legacyPanel() !== "map";
    root.querySelector("#courtDockToggle").hidden =
      !dock.hidden || screen !== "map" || api.legacyPanel() !== "map";
    root
      .querySelector("#courtDockToggle")
      .setAttribute("aria-expanded", String(!dock.hidden));
    stage.classList.toggle("court-dock-open", !dock.hidden);
    dock.innerHTML = `<header class="cd-header"><div><span>朝廷 · 관직 장부</span><h2>관직 관리</h2></div>${button("×", 'data-court-dock-close aria-label="관직 관리 접기"')}</header><div class="cd-sub"><span>${esc(v.estate.name)}</span><b>현재 관할</b></div><div class="cd-roster">${v.roles.map((o) => `<div class="cd-row">${o.holder ? button(`<img src="${o.holder.portrait}" alt="">`, `class="cd-portrait" data-court-person="${esc(o.holder.id)}" aria-label="${esc(o.holder.name)} 상세"`) : '<span class="cd-empty">空</span>'}${button(`<span><small>${o.name}</small><strong>${esc(o.holder?.name || "공석")}</strong></span><em>${o.holder ? `${o.holder.age}세 · ${esc(o.holder.rank)}` : "미임명"}</em>`, `class="cd-row-button" data-court-person="${esc(o.holder?.id || v.player.id)}"`)}</div>`).join("")}</div><section class="cd-detail"><h3>현지 관리</h3><p class="cd-desc">소유자 ${esc(v.estate.owner?.name)} · 지난달 세입 ${fmt(v.estate.monthlyTax)}금<br>영지 금고 ${fmt(v.estate.treasury)}금</p>${v.estate.appointable ? button("관리자 임명·교체", 'data-court-appoint class="cd-confirm"') : '<p class="cd-desc">관리자 임명은 국왕 또는 관할 지방 통치관의 권한입니다.</p>'}</section><footer>${button("궁정", 'data-court-screen="court"')}${button("영지 장부", 'data-court-screen="estate"')}</footer>`;
    if (v.government.enabled) governmentDock(v.government);
  }
  function navigate(next, id) {
    if (["army", "diplomacy", "records"].includes(next)) {
      screen = "map";
      api.legacy(next);
      render();
      return;
    }
    api.legacy("map");
    if (id) personId = id;
    screen = next;
    content.scrollTop = 0;
    render();
  }
  function propose(type, details = {}) {
    api.pause();
    const v = snapshot(),
      sequence = v.sequence + 1;
    pending = {
      type,
      ...details,
      estateId: v.estate.id,
      actorId: v.player.id,
      sequence,
      commandId: `court:${v.player.id}:${sequence}`,
      expectedRevision: revision,
    };
    const descriptions = {
      "enable-governance":
        "기존 재고와 개인 재산을 유지하고 이 캠페인 전체에 공공 국고·관직 업무·월간 식량 규칙을 적용합니다. 적용 전 저장을 별도 보관합니다.",
      "government-command":
        details.governmentSummary ||
        "현재 내정 명령의 자원·관할 조건을 검사한 뒤 실행합니다.",
      "private-court-command":
        details.privateSummary ||
        "개인 비용·고용 조건·실제 현지 관할을 확인하고 처리합니다.",
      "enable-modules":
        "현재 저장 원본을 별도 백업한 뒤 실제 인물 AI·사적 궁정·초상화·후속 전투를 활성화합니다.",
      relief: "개인 재산 9금을 영지 금고로 옮기고 민심을 5 높입니다.",
      tax: "현지 곡물 8을 소모해 영지 금고에 11금을 더합니다. 불만이 5 높아집니다.",
      "transfer-funds": `개인 재산과 영지 금고 사이에 ${Math.abs(details.amount || 0)}금을 ${details.amount > 0 ? "입금" : "인출"}합니다.`,
      "appoint-administrator":
        "현지 관리자를 교체합니다. 작위와 영지 소유권은 이전하지 않습니다.",
    };
    confirm.innerHTML = `<div class="modal-head"><h2>명령 확인</h2></div><p>${esc(v.estate.name)} · ${esc(descriptions[type])}</p><p id="courtCommandResult" role="status"></p>${button("확정", 'id="courtConfirmSubmit" class="primary"')}${button("취소", "data-court-cancel")}`;
    confirm.showModal();
  }
  function appointForm() {
    api.pause();
    const v = snapshot();
    confirm.innerHTML = `<div class="modal-head"><h2>${esc(v.estate.name)} 관리자 임명</h2></div><form id="courtCandidateSearch"><label>후보 이름 또는 ID <input id="courtCandidateQuery" value="${esc(candidateQuery)}" maxlength="80"></label><button>검색</button></form><p>자국 생존 성인 ${v.appointeeCount}명 중 최대 80명 표시. 이름 또는 ID로 전체 후보를 검색합니다.</p><label>후보<select id="courtAppointee">${v.appointees.map((c) => `<option value="${esc(c.id)}" ${c.id === v.estate.administratorId ? "selected" : ""}>${esc(c.name)} · 관리 ${c.stewardship} · ${esc(c.id)}</option>`).join("")}</select></label><p>소유권과 작위는 유지됩니다.</p>${button("임명안 확인", 'id="courtAppointReview"')}${button("취소", "data-court-cancel")}`;
    if (!confirm.open) confirm.showModal();
  }
  function governmentDock(g) {
    dock.innerHTML = `<header class="cd-header"><div><span>朝廷 · 실제 관직 장부</span><h2>국정 관리</h2></div>${button("×", 'data-court-dock-close aria-label="관직 관리 접기"')}</header><div class="cd-sub"><span>공공 국고</span><b>${fmt(g.cash)}금</b></div><div class="cd-roster">${g.offices.map((o) => `<div class="cd-row"><span class="cd-empty">${o.holder ? "卿" : "空"}</span>${button(`<span><small>${o.name}</small><strong>${esc(o.holder?.name || "공석")}</strong></span><i>${o.skillValue}</i><em>${esc(o.tasks.find((t) => t[0] === o.task)?.[1])} · 봉급 ${o.salary}%</em>`, g.canGovern ? `class="cd-row-button" data-gov-office="${o.id}"` : 'class="cd-row-button" disabled')}</div>`).join("")}</div><section class="cd-detail"><h3>월간 업무</h3><p class="cd-desc">실제 인물의 역량·성격·충성과 공공 자금에 따라 업무가 처리됩니다.</p></section><footer>${button("궁정", 'data-court-screen="court"')}${button("월간 영지 장부", 'data-court-screen="estate"')}</footer>`;
  }
  function governmentIntent(payload, summary) {
    const g = snapshot().government;
    propose("government-command", {
      payload,
      governmentRevision: g.revision,
      governmentSummary: summary,
    });
  }
  function privateIntent(payload, summary) {
    const v = snapshot().privateCourt;
    propose("private-court-command", {
      payload,
      privateRevision: v.revision,
      privateSequence: v.sequence + 1,
      privateSummary: summary,
    });
  }
  function governmentOfficeForm(id) {
    editingGovernmentOffice = id;
    api.pause();
    const g = snapshot().government,
      o = g.offices.find((o) => o.id === id);
    if (!o || !g.canGovern) return;
    const currentId = o.holder?.id || "";
    confirm.innerHTML = `<div class="modal-head"><h2>${o.name} · 업무와 봉급</h2></div><form id="govCandidateSearch"><label>전체 후보 이름·ID 검색<input id="govCandidateQuery" value="${esc(candidateQuery)}" maxlength="80"></label><button>검색</button></form><p>적격 후보 ${g.candidateCount}명 중 최대 80명 표시. 다른 관직과 소속을 확인합니다.</p><label>임명할 인물<select id="govAppointee"><option value="">공석</option>${o.holder ? `<option value="${esc(currentId)}" selected>${esc(o.holder.name)} · 현재 재임</option>` : ""}${g.candidates
      .filter((c) => c.id !== currentId)
      .map(
        (c) =>
          `<option value="${esc(c.id)}" ${g.offices.some((x) => x.id !== o.id && x.holder?.id === c.id) ? "disabled" : ""}>${esc(c.name)} · 역량 ${c.skills[id]} · ${esc(c.id)}</option>`,
      )
      .join(
        "",
      )}</select></label>${button("임명안 확인", 'id="govAppointReview"')}<label>업무<select id="govTask">${o.tasks.map(([id, name]) => `<option value="${id}" ${id === o.task ? "selected" : ""}>${name}</option>`).join("")}</select></label>${button("업무 배정 확인", 'id="govTaskReview"')}<label>봉급<select id="govSalary">${[50, 100, 150].map((n) => `<option value="${n}" ${o.salary === n ? "selected" : ""}>${n}% · 월 ${Math.round((o.pay * n) / 100)}금</option>`).join("")}</select></label>${button("봉급 확인", 'id="govSalaryReview"')}${button("취소", "data-court-cancel")}`;
    if (!confirm.open) confirm.showModal();
  }
  root.addEventListener("submit", (e) => {
    if (e.target.id === "privateSearch") {
      e.preventDefault();
      candidateQuery = root.querySelector("#privateQuery").value;
      render();
      return;
    }
    if (e.target.id === "courtSearch") {
      e.preventDefault();
      query = root.querySelector("#courtQuery").value;
      page = 0;
      render();
    }
  });
  root.addEventListener("change", (e) => {
    if (e.target.id === "courtEstate") {
      estateId = e.target.value;
      api.select(estateId);
      render();
    }
  });
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    if ("enableModules" in b.dataset) {
      propose("enable-modules");
      return;
    }
    if ("privateCall" in b.dataset) {
      privateIntent(
        { type: "call", role: root.querySelector("#privateRole").value },
        "개인 재산12금으로 다음 달부터 3개월간 공개 초빙합니다.",
      );
      return;
    }
    if ("privateCheat" in b.dataset) {
      privateIntent(
        { type: "cheat", enabled: !snapshot().privateCourt.cheat },
        "현재 궁정의 치트 편집 설정을 변경합니다.",
      );
      return;
    }
    if (b.dataset.privateInvite) {
      privateIntent(
        {
          type: "invite",
          personId: b.dataset.privateInvite,
          role: root.querySelector("#privateRole").value,
        },
        "개인 비용5금으로 실제 기존 인물에게 초청합니다. 거절·이동 대기가 있습니다.",
      );
      return;
    }
    if (b.dataset.privateDismiss) {
      privateIntent(
        { type: "dismiss", personId: b.dataset.privateDismiss },
        "이 궁정의 실제 사적 계약·방문을 종료합니다.",
      );
      return;
    }
    for (const type of ["recruit", "role", "edit"])
      if (b.dataset["private" + type[0].toUpperCase() + type.slice(1)]) {
        api.pause();
        confirm.innerHTML = privateCourtForm(
          snapshot().privateCourt,
          b.dataset["private" + type[0].toUpperCase() + type.slice(1)],
          type,
        );
        confirm.showModal();
        return;
      }
    const d = b.dataset;
    if ("govEnable" in d) propose("enable-governance");
    else if (d.govOffice) governmentOfficeForm(d.govOffice);
    else if (d.govType) {
      const g = snapshot().government,
        type = d.govType,
        payload = { type, estateId: g.estate.id };
      if (d.govAmount) payload.amount = Number(d.govAmount);
      if (type === "tax")
        payload.rate = Number(root.querySelector("#govTax").value);
      if (type === "policy")
        payload.policy = root.querySelector("#govPolicy").value;
      const names = {
        tax: "세율 설정",
        policy: "구휼 정책",
        relief: "공공 곡물 구휼",
        "buy-grain": "곡물 매입",
        "sell-grain": "곡물 판매",
        "fund-estate": "공공 국고에서 현지 금고에 배정",
        "transfer-private": "사재에서 공공 국고에 기여",
      };
      governmentIntent(
        payload,
        `${g.estate.name} · ${names[type]} ${payload.rate ? payload.rate + "%" : payload.amount || payload.policy || ""}`,
      );
    } else if (d.govBuild) {
      const g = snapshot().government,
        b = g.estate.buildings.find((b) => b.id === d.govBuild);
      governmentIntent(
        { type: "build", estateId: g.estate.id, building: d.govBuild },
        `${g.estate.name}: ${b.name} 공역 · ${b.cash * (b.level + 1)}금 · 목재 ${b.timber * (b.level + 1)}${b.id === "workshop" ? " · 철 80" : ""}`,
      );
    } else if (d.govRecover)
      governmentIntent(
        { type: "recover", evidenceId: d.govRecover },
        "관할 감사 증거에 따라 실제 개인 재산 내에서 한 번 환수합니다.",
      );
    else if (d.govChoice) {
      const g = snapshot().government;
      governmentIntent(
        {
          type: "political-choice",
          disputeId: g.politics.id,
          choiceId: d.govChoice,
        },
        g.politics.choices.find((ch) => ch.id === d.govChoice)?.label,
      );
    } else if (d.govTributeConfirm) {
      const rate = Number(
        [...root.querySelectorAll("[data-gov-tribute]")].find(
          (el) => el.dataset.govTribute === d.govTributeConfirm,
        ).value,
      );
      governmentIntent(
        { type: "tribute", estateId: d.govTributeConfirm, rate },
        `직속 봉신 공납 협정 ${rate}% · 인상은 봉신이 거절할 수 있습니다.`,
      );
    } else if (d.courtScreen) navigate(d.courtScreen);
    else if (d.courtPerson) {
      personId = d.courtPerson;
      navigate(["family", "relations"].includes(screen) ? screen : "person");
    } else if (d.courtLegacy) {
      screen = "map";
      api.inspect(personId || api.world().player);
      api.legacy(d.courtLegacy);
      render();
    } else if ("courtAppoint" in d) appointForm();
    else if ("courtPage" in d) {
      page = Number(d.courtPage);
      content.scrollTop = 0;
      render();
    } else if (d.courtIntent) {
      const type = d.courtIntent;
      propose(
        ["deposit", "withdraw"].includes(type) ? "transfer-funds" : type,
        type === "deposit"
          ? { amount: 100 }
          : type === "withdraw"
            ? { amount: -100 }
            : {},
      );
    } else if ("courtPending" in d) api.pending();
    else if ("courtDockClose" in d) {
      openedDock = false;
      render();
    } else if (b.id === "courtDockToggle") {
      openedDock = true;
      render();
    } else if (b.id === "courtClose") navigate("map");
  });
  confirm.addEventListener("submit", (e) => {
    if (e.target.id === "govCandidateSearch") {
      e.preventDefault();
      candidateQuery = confirm.querySelector("#govCandidateQuery").value;
      governmentOfficeForm(editingGovernmentOffice);
      return;
    }
    if (e.target.id === "courtCandidateSearch") {
      e.preventDefault();
      candidateQuery = confirm.querySelector("#courtCandidateQuery").value;
      appointForm();
    }
  });
  confirm.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.privateReview) {
      const payload = {
        type: b.dataset.privateReview,
        personId: b.dataset.privatePerson,
      };
      if (payload.type === "edit") {
        payload.skills = Object.fromEntries(
          [...confirm.querySelectorAll("[data-private-skill]")].map((e) => [
            e.dataset.privateSkill,
            Number(e.value),
          ]),
        );
        payload.traits = [
          ...confirm.querySelectorAll("[data-private-trait]:checked"),
        ].map((e) => e.dataset.privateTrait);
      } else {
        payload.role = confirm.querySelector("#privateOfferRole").value;
        payload.wage = Number(confirm.querySelector("#privateWage").value);
        if (payload.type === "recruit")
          payload.fee = Number(confirm.querySelector("#privateFee").value);
      }
      confirm.close();
      privateIntent(
        payload,
        "실제 개인 재산과 고용·편집 조건을 확인한 뒤 반영합니다.",
      );
      return;
    }
    if (
      ["govAppointReview", "govTaskReview", "govSalaryReview"].includes(b.id)
    ) {
      const o = snapshot().government.offices.find(
          (o) => o.id === editingGovernmentOffice,
        ),
        payload = { officeId: o.id };
      if (b.id === "govAppointReview") {
        payload.type = "appoint";
        payload.personId = confirm.querySelector("#govAppointee").value || null;
      } else if (b.id === "govTaskReview") {
        payload.type = "task";
        payload.taskId = confirm.querySelector("#govTask").value;
      } else {
        payload.type = "salary";
        payload.salary = Number(confirm.querySelector("#govSalary").value);
      }
      confirm.close();
      governmentIntent(
        payload,
        `${o.name} · ${payload.type === "appoint" ? "임명·해임" : payload.type === "task" ? "업무 배정" : "봉급 " + payload.salary + "%"} 확인`,
      );
    } else if ("courtCancel" in b.dataset) {
      pending = null;
      confirm.close();
    } else if (b.id === "courtAppointReview") {
      const id = confirm.querySelector("#courtAppointee").value;
      confirm.close();
      propose("appoint-administrator", { personId: id });
    } else if (b.id === "courtConfirmSubmit" && pending) {
      b.disabled = true;
      const proposal = pending;
      if (["enable-governance", "enable-modules"].includes(pending.type)) {
        try {
          if (pending.type === "enable-modules") await api.beforeModules();
          else await api.beforeGovernance();
        } catch {
          confirm.querySelector("#courtCommandResult").textContent =
            "적용 전 저장 백업에 실패해 기존 캠페인을 유지합니다.";
          return;
        }
        if (pending !== proposal || !confirm.open) return;
      }
      const result = executeCourtIntent(api.world(), pending, revision);
      pending = null;
      if (result.ok) {
        confirm.close();
        api.changed();
        api.toast("명령을 실제 캠페인에 반영했습니다.");
      } else {
        confirm.querySelector("#courtCommandResult").textContent = result.error;
        api.toast(result.error);
      }
      render();
    }
  });
  confirm.addEventListener("cancel", () => {
    pending = null;
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !document.querySelector("dialog[open]"))
      navigate("map");
  });
  return {
    refresh({ selected, nav }) {
      revision++;
      selection = selected;
      if (nav !== "map") screen = "map";
      if (estateId && selected !== estateId) estateId = selected;
      render();
    },
    replace() {
      screen = "map";
      query = "";
      candidateQuery = "";
      page = 0;
      personId = null;
      estateId = null;
      pending = null;
      if (confirm.open) confirm.close();
    },
    navigate,
  };
}
