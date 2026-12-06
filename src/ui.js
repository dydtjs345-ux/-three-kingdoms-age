import {
  FACTIONS,
  faction,
  BUILDINGS,
  UNITS,
  RESOURCE_NAMES,
  RESOURCES,
  PRICE,
} from "./data.js";
import {
  createWorld,
  settlement,
  army,
  ownerFaction,
  strength,
} from "./world.js";
import { commander, stars, diplomacy, atWar } from "./characters.js";
import {
  build,
  demolish,
  fortify,
  trade,
  incomePreview,
  upkeep,
} from "./economy.js";
import { recruit, hireMercenary, replenish, disband } from "./recruitment.js";
import { nextTurn, move, findEngagement } from "./campaign.js";
import { stepBattle, finishBattle, applyBattle, STEP } from "./battle.js";
import { save, load, serialize, deserialize } from "./save.js";
import { createMapRenderer, createBattleRenderer } from "./render.js";
const $ = (id) => document.getElementById(id),
  fmt = (n) => Math.floor(n).toLocaleString("ko-KR");
let world = createWorld(),
  selected = "gungnae",
  tab = "estate",
  moving = null,
  spectating = false,
  speed = 1,
  paused = false,
  battleAccumulator = 0,
  lastTime = 0,
  lastBattleHUD = 0,
  lastBattleSave = 0,
  lastFinishedHUD = null,
  inspected = null;
const icons = {
  farm: "▧",
  pasture: "♧",
  stable: "♞",
  mine: "◆",
  smelter: "♨",
  smithy: "⚒",
  lumber: "♠",
  quarry: "▨",
  saltworks: "◈",
  port: "⚓",
  market: "▥",
  barracks: "⚑",
  administration: "▤",
};
const glyph = (t) =>
  UNITS[t].horses
    ? "♞"
    : UNITS[t].range
      ? "弓"
      : ["spear", "heavySpear"].includes(UNITS[t].role)
        ? "矛"
        : "盾";
const terrainName = (t) =>
  ({ plain: "평야", forest: "삼림", mountain: "산악" })[t];
const fortName = (t) =>
  ({ earthen: "토성", stone: "석성", mountain: "산성" })[t];
const stateName = (t) =>
  ({
    rout: "패주",
    reserve: "예비대",
    advance: "전진",
    flank: "측면 기동",
    fire: "사격",
    charge: "돌격",
    melee: "백병전",
    reform: "재편",
    pursue: "추격",
  })[t] || t;
function toast(msg) {
  $("toast").textContent = msg;
  $("toast").classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => $("toast").classList.remove("show"), 3500);
}
function persist() {
  try {
    save(world);
  } catch {
    toast(
      "브라우저 저장 공간을 사용할 수 없습니다. 파일 내보내기를 이용하세요.",
    );
  }
}
function action(result, msg = "명령을 접수했습니다.") {
  if (result.ok) {
    persist();
    refresh();
    toast(msg);
  } else toast(result.error);
}
function closeModal() {
  if ($("modal").open) $("modal").close();
}
function modal(title, body) {
  $("modalContent").innerHTML =
    `<div class="modal-head"><h2>${title}</h2><button data-action="close" aria-label="닫기">×</button></div>${body}`;
  if (!$("modal").open) $("modal").showModal();
}
const map = createMapRenderer(
  $("map"),
  () => world,
  (id) => {
    if (moving) {
      const a = army(world, moving);
      action(
        move(world, world.player, moving, id),
        `${settlement(world, id).name} 이동 명령 · 다음 달부터 진행`,
      );
      moving = null;
    }
    selected = id;
    refresh();
  },
);
const battleRenderer = createBattleRenderer($("battleCanvas"));
function ownHoldings() {
  return world.settlements.filter((s) => s.owner === world.player);
}
function refresh() {
  const c = commander(world, world.player),
    f = faction(c.faction),
    s = settlement(world, selected),
    owner = commander(world, s.owner),
    sf = faction(owner.faction),
    own = s.owner === world.player,
    holdings = ownHoldings();
  $("realmBadge").innerHTML =
    `<b style="color:${f.color}">${f.name} · ${c.name}</b><small>${c.liege ? "봉신 영주" : "군주"} · 직할령 ${holdings.length} · 봉신 ${world.characters.filter((x) => x.liege === c.id && world.settlements.some((s) => s.owner === x.id)).length}</small>`;
  const season =
    world.month >= 3 && world.month <= 5
      ? "봄"
      : world.month <= 8 && world.month >= 6
        ? "여름"
        : world.month <= 11 && world.month >= 9
          ? "가을"
          : "겨울";
  $("season").textContent = `${season} · 제 ${world.turn + 1}월차`;
  $("date").textContent = `${world.year}년 ${world.month}월`;
  const food = holdings.reduce((n, s) => n + s.stock.grain, 0),
    men = holdings.reduce((n, s) => n + s.manpower, 0),
    soldiers = world.armies
      .filter((a) => a.owner === c.id)
      .reduce((n, a) => n + strength(a), 0),
    net =
      holdings.reduce((n, s) => n + incomePreview(world, s), 0) -
      upkeep(world, c.id);
  $("resources").innerHTML = [
    ["◈", "개인 국고", fmt(c.treasury), `${net >= 0 ? "+" : ""}${net} / 월`],
    ["♧", "직할 군량", fmt(food), ""],
    ["♟", "가용 인구", fmt(men), ""],
    ["⚑", "직속 병력", fmt(soldiers), ""],
  ]
    .map(
      ([symbol, label, value, delta]) =>
        `<div class="resource"><span class="symbol">${symbol}</span><div><small>${label}</small><strong>${value}</strong><em>${delta}</em></div></div>`,
    )
    .join("");
  $("settlementHeader").innerHTML =
    `<div class="settlement-kicker"><i class="dot" style="background:${sf.color}"></i>${sf.name} ${own ? "직할령" : owner.liege === c.id ? "봉신령" : "영지"} <span style="margin-left:auto">${String(world.settlements.indexOf(s) + 1).padStart(2, "0")} / 24</span></div><h2>${s.name} <span style="font:12px system-ui;color:#98a188">${s.id === world.settlements.find((s) => s.owner === owner.id)?.id ? "本" : ""}</span></h2><div class="sub">${owner.name}의 영지 · ${terrainName(s.terrain)}${s.coast ? " · 수운 접근" : ""}</div><div class="tags">${s.natural.map((r) => `<span class="tag">${RESOURCE_NAMES[r]} 산지</span>`).join("")}</div>`;
  $("tabs")
    .querySelectorAll("button")
    .forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  $("mapNotice").textContent = moving
    ? "이동할 인접 거점을 지도에서 선택하세요"
    : `${f.name}의 시대 · 거점 선택 / 드래그 이동 / 두 손가락 확대`;
  $("latestLog").textContent = world.log[0];
  $("turnBtn").disabled = !!world.pendingBattle;
  $("spectateBtn").textContent = spectating ? "관전 중 ■" : "관전";
  $("panel").innerHTML =
    tab === "estate"
      ? estatePanel(s, own)
      : tab === "recruit"
        ? recruitPanel(s, own, c)
        : tab === "army"
          ? armyPanel(s, own)
          : courtPanel(c);
  map.update(selected);
}
function estatePanel(s, own) {
  return `<div class="stats-grid"><div class="stat"><small>영지 인구</small><b>${fmt(s.population)}</b></div><div class="stat"><small>가용 인구</small><b>${fmt(s.manpower)}</b><em>10% 한도</em></div><div class="stat"><small>월 세입</small><b>${incomePreview(world, s)}</b><em>금</em></div><div class="stat"><small>군량 비축</small><b>${fmt(s.stock.grain)}</b></div></div>
 <div class="section-title">영지 시설 <small>일반 건물 ${s.slots.filter(Boolean).length} / 4</small></div><div class="slots">${s.slots.map((b, i) => (b ? `<button class="slot" data-action="slot" data-index="${i}" ${own ? "" : "disabled"}><span class="building-icon">${icons[b.type]}</span><b>${BUILDINGS[b.type].name}</b><small>Lv. ${b.level}</small></button>` : `<button class="slot empty" data-action="slot" data-index="${i}" ${own ? "" : "disabled"}><span>＋</span><b>빈 건설 부지</b></button>`)).join("")}</div>
 <div class="fort-card"><span class="fort-icon">▥</span><div><b>${fortName(s.fort.type)} · ${s.fort.level}단계</b><small>일반 건설 부지와 별도 · 수비군은 실제 병력</small></div>${own ? '<button data-action="fort">증축</button>' : ""}</div>
 ${s.queue ? `<div class="queue">⚒ ${s.queue.kind === "fort" ? "성곽" : BUILDINGS[s.queue.type].name} ${s.queue.level}단계 공사 중 · ${s.queue.remaining}개월 남음</div>` : ""}${s.siege ? `<div class="queue">⚔ ${commander(world, s.siege.owner).name} 포위 중 · ${s.siege.progress}/${s.siege.required}개월<br>실제 군량이 공급되어야 공성 진행</div>` : ""}
 <div class="section-title" style="margin-top:22px">창고와 물자 <small>이 영지의 실제 재고</small></div><div class="stock-list">${RESOURCES.filter(
   (r) => r !== "grain",
 )
   .map(
     (r) =>
       `<div>${RESOURCE_NAMES[r]}<b>${fmt(s.stock[r])}${s.production?.[r] ? ` <small>+${s.production[r]}</small>` : ""}</b></div>`,
   )
   .join("")}</div>
 ${own ? '<button class="wide" data-action="trade">물자 교역 ↗</button>' : '<p class="rule-note">다른 영주의 영지는 직접 관리할 수 없습니다. 봉신의 자원도 개인 소유로 취급하지 않습니다.</p>'}<p class="rule-note">봄·겨울에는 수확량이 줄고, 가을에 증가합니다. 훈련 중인 병사도 유지비를 받습니다.</p>`;
}
function recruitPanel(s, own, c) {
  if (!own)
    return '<div class="empty-state">직할령을 선택해야<br>병력을 모집할 수 있습니다.</div>';
  const bl = s.slots.find((b) => b?.type === "barracks")?.level || 0;
  return `<div class="section-title">병력 모집 <small>100명 단위 · 훈련 ${s.recruitQueue.filter((q) => !q.merc).length} / ${bl}</small></div>${s.recruitQueue.length ? `<div class="queue">${s.recruitQueue.map((q) => `${UNITS[q.type].name}${q.merc ? " (용병)" : ""} · ${q.remaining}개월`).join("<br>")}</div>` : ""}
 ${Object.entries(UNITS)
   .filter(([id, d]) => !d.tradition || c.traditions.includes(d.tradition))
   .map(
     ([id, d]) =>
       `<div class="unit-card ${d.tradition ? "unique" : ""}"><span class="glyph">${glyph(id)}</span><div><b>${d.name}</b>${d.tradition ? '<span class="tag">고유</span>' : ""}<small>${d.militia ? Math.max(1, 2 + (faction(c.faction).mobilize || 0)) : d.turns}개월 · ${Math.round(d.cost * (faction(c.faction).equipment || 1))}금 · 유지 ${d.upkeep}/월</small></div><button data-action="recruit" data-type="${id}">모집</button></div>`,
   )
   .join("")}
 <div class="section-title" style="margin-top:24px">용병 계약 <small>2개월 뒤 도착 · 8개월 계약</small></div>${["regional", ...(["baekje", "gaya"].includes(c.faction) ? ["wa"] : [])].map((pool) => `<div class="unit-card"><div><b>${pool === "wa" ? "왜 무사" : "지역 용병"}</b><small>공유 풀 ${world.mercPools[pool]}명 · ${Math.round(600 * (pool === "wa" ? faction(c.faction).mercCost || 1 : 1))}금</small></div><button data-action="merc" data-pool="${pool}" data-type="${pool === "wa" ? "sword" : "light"}">계약</button>${pool === "wa" ? '<button data-action="merc" data-pool="wa" data-type="archer">궁병</button>' : ""}</div>`).join("")}<p class="rule-note">기병은 마구간과 실제 말 재고, 중장보병은 대장간이 필요합니다. 향병은 동원 중에만 급료를 받습니다. 화랑 기병은 의도된 시대 혼합 설정입니다.</p>`;
}
function armyPanel(s, own) {
  const armies = world.armies.filter(
    (a) => a.location === s.id && a.units.length,
  );
  return `<div class="section-title">주둔 군세 <small>향병도 상주군도 실제 부대</small></div>${
    armies.length
      ? armies
          .map((a) => {
            const c = commander(world, a.commander),
              mine = a.owner === world.player;
            return `<div class="army-card"><b style="color:${faction(ownerFaction(world, a.owner)).color}">${c.name}의 군세 · ${fmt(strength(a))}명</b><p>지휘 ${c.command} · 전술 ${c.tactics} · 무력 ${c.martial}<br>전공 ${"★".repeat(stars(c))}${"☆".repeat(10 - stars(c))}${a.order ? `<br>→ ${settlement(world, a.order.to).name} · ${a.order.remaining}개월` : ""}</p>${
              mine
                ? `<select data-commander="${a.id}" aria-label="지휘관 선택">${world.characters
                    .filter(
                      (c) =>
                        c.alive &&
                        c.faction === ownerFaction(world, world.player),
                    )
                    .map(
                      (c) =>
                        `<option value="${c.id}" ${a.commander === c.id ? "selected" : ""}>${c.name} · 지휘 ${c.command} / 전술 ${c.tactics}</option>`,
                    )
                    .join(
                      "",
                    )}</select><div class="buttons"><button class="primary" data-action="march" data-army="${a.id}">출정 · 인접 거점 선택</button></div>`
                : ""
            }${a.units.map((u) => `<div class="mini-unit"><span>${glyph(u.type)} ${UNITS[u.type].name} ${u.strength}<small> / 부상 ${u.wounded}${u.merc ? ` · 계약 ${u.merc.months}월` : ""}</small></span>${mine ? `<button data-action="replenish" data-army="${a.id}" data-unit="${u.id}">보충</button><button data-action="disband" data-army="${a.id}" data-unit="${u.id}">해산</button>` : ""}</div>`).join("")}</div>`;
          })
          .join("")
      : '<div class="empty-state">이 거점에는 주둔군이 없습니다.<br>병력을 모집하여 국경을 지키세요.</div>'
  }<p class="rule-note">출정은 다음 월 처리에 반영됩니다. 인접 거점의 적군과 충돌하면 자동전투가 열립니다. 병사가 없는 성도 포위 후 항복해야 점령됩니다.</p>`;
}
function courtPanel(c) {
  const f = faction(c.faction);
  return `<div class="section-title">${c.name}의 궁정 <small>${c.liege ? "봉신 영주" : "왕국 군주"}</small></div><div class="character-card"><b>${c.name} · ${c.age}세 · ${c.personality}</b><p>무력 ${c.martial} / 지휘 ${c.command} / 전술 ${c.tactics}<br>군수 ${c.logistics} / 매력 ${c.charisma} / 경험 ${c.experience}<br>후계: ${commander(world, c.children[0])?.name || "지정 없음"}<br>군사 전통: ${c.traditions.map((t) => faction(t)?.name || t).join(", ")}</p></div><p class="rule-note">${f.bonus}</p><div class="section-title" style="margin-top:20px">봉신과 혈족</div>${
    world.characters
      .filter((x) => x.alive && (x.liege === c.id || x.parent === c.id))
      .map(
        (x) =>
          `<div class="character-card"><b>${x.name}</b><p>${x.age}세 · ${x.parent ? "혈족" : "봉신"} · 관계 ${world.relations[`${x.id}>${c.id}`] || f.vassal || 0} · 개인 국고 ${fmt(x.treasury)}금</p></div>`,
      )
      .join("") || '<p class="rule-note">직속 봉신 없음</p>'
  }<div class="section-title" style="margin-top:20px">세력 외교 <small>선물 200금 · 관계 +20</small></div>${FACTIONS.filter(
    (f) => f.id !== c.faction,
  )
    .map((f) => {
      const other = world.characters.find(
        (x) => x.faction === f.id && x.alive && !x.liege,
      );
      if (!other) return "";
      return `<div class="character-card"><b style="color:${f.color}">${f.name} · ${other.name}</b><p>${atWar(world, c.faction, f.id) ? "교전 중" : "평화"} · 상대의 관계 ${world.relations[`${other.id}>${c.id}`] || 0}</p><div class="buttons"><button data-action="gift" data-to="${other.id}">선물·화친 제안</button><button data-action="war" data-to="${other.id}" class="danger">선전포고</button></div></div>`;
    })
    .join(
      "",
    )}<p class="rule-note">성인 후계자의 기본 상속이 작동합니다. 혼인·가문 협상은 미구현입니다. 봉신은 별도 국고와 군대를 가지며 매월 공납합니다.</p>`;
}
function openStart() {
  modal(
    "왕조의 첫 장을 쓰다",
    `<span class="eyebrow">THREE KINGDOMS · AGE OF DYNASTIES</span><p class="modal-sub">서기 400년, 한반도와 요동. 영지를 가꾸고 군세를 길러<br>스스로 판단하는 지휘관과 함께 새로운 역사를 여세요.</p><label class="sub">플레이 신분<select class="mode-select" id="rulerMode"><option value="r">군주 · 세 직할령과 봉신</option><option value="v">봉신 영주 · 한 영지에서 시작</option></select></label><div class="ruler-grid">${FACTIONS.map((f, i) => `<button class="ruler-choice" data-action="start" data-faction="${i}" style="--faction:${f.color}"><span class="banner">${["高", "百", "新", "伽", "燕", "北"][i]}</span><b>${f.name}</b><small>${f.ruler} · ${["강철의 기마 군단", "바다를 잇는 교역국", "황금빛 불굴의 왕국", "철과 불의 연맹", "북방의 유목 왕조", "숲의 자유로운 전사들"][i]}</small><small>${f.bonus}</small></button>`).join("")}</div><p class="rule-note">24개 거점 · 한 달 단위 전략 · 완전 자동전투<br>가상 역사 프로토타입. 경계·지명·성곽은 근사치이며 역사 고증을 보장하지 않습니다.</p>`,
  );
}
function openHelp() {
  modal(
    "왕조를 다스리는 법",
    `<ol class="help-list"><li>지도에서 직할령을 선택하고 네 칸의 시설을 관리하세요. 성곽은 별도입니다.</li><li>「모집」에서 100명 단위로 명령을 내리고 「다음 달」을 눌러 훈련을 진행하세요. 훈련 중에도 급료를 받습니다.</li><li>「군세」에서 지휘관을 고른 뒤 출정을 누르고 인접 거점을 선택하세요.</li><li>충돌하면 지휘관이 전투를 자동 진행합니다. 부대를 누르면 사기·피로·결속·탄약을 볼 수 있습니다.</li><li>성곽은 전투 승리 후에도 군량을 보급하며 포위해야 항복합니다.</li><li>아이폰에서는 지도를 드래그하고 두 손가락으로 확대하세요. 가로 방향을 권장합니다.</li><li>자동 저장됩니다. 별도 저장과 파일 내보내기로 보관할 수도 있습니다.</li></ol><p class="rule-note">승리 목표: 소속 세력으로 24개 거점 통일. 모든 영주는 동일한 건설·모집·이동 규칙을 사용합니다. 관전은 본인 명령 없이 매월 진행하며 전투에서 멈춥니다.</p><button class="wide" data-action="export">저장 파일 내보내기</button><label class="sub" style="display:block;margin-top:12px">저장 파일 가져오기 <input type="file" id="importFile" accept="application/json"></label>`,
  );
}
$("tabs").addEventListener("click", (e) => {
  const t = e.target.closest("[data-tab]");
  if (t) {
    tab = t.dataset.tab;
    refresh();
  }
});
$("sidebar").addEventListener("change", (e) => {
  if (e.target.dataset.commander) {
    const a = army(world, e.target.dataset.commander);
    if (a.owner === world.player) {
      a.commander = e.target.value;
      persist();
      refresh();
    }
  }
});
document.addEventListener("click", (e) => {
  const button = e.target.closest("[data-action]");
  if (!button) return;
  const d = button.dataset,
    s = settlement(world, selected),
    owner = world.player;
  switch (d.action) {
    case "close":
      closeModal();
      break;
    case "start": {
      const mode = $("rulerMode")?.value || "r";
      world = createWorld(`${mode}${d.faction}`);
      selected = world.settlements.find((s) => s.owner === world.player).id;
      tab = "estate";
      moving = null;
      spectating = false;
      closeModal();
      persist();
      map.reset();
      map.focus(selected);
      refresh();
      toast("새 캠페인이 시작되었습니다.");
      break;
    }
    case "slot": {
      const i = +d.index,
        b = s.slots[i];
      if (b)
        modal(
          `${BUILDINGS[b.type].name} · ${b.level}단계`,
          `<p class="modal-sub">증축 비용 ${Math.round(BUILDINGS[b.type].cost * (b.level + 1) * (faction(ownerFaction(world, owner)).development || 1) * (b.type === "administration" ? faction(ownerFaction(world, owner)).admin || 1 : 1))}금 · 목재 ${(b.level + 1) * 15} · 석재 ${(b.level + 1) * 10}<br>유지비 ${BUILDINGS[b.type].upkeep * b.level}금/월</p><button class="primary" data-action="build" data-type="${b.type}" data-index="${i}">다음 단계 증축</button> <button class="danger" data-action="demolish" data-index="${i}">철거 (환불 없음)</button>`,
        );
      else
        modal(
          "새로운 시설 건설",
          `<p class="modal-sub">한 영지에 일반 건물은 정확히 네 칸. 현지 산지와 직할 자원 조건을 확인하세요.</p><div class="modal-buildings">${Object.entries(
            BUILDINGS,
          )
            .map(
              ([id, b]) =>
                `<button data-action="build" data-index="${i}" data-type="${id}">${icons[id]} ${b.name}<small>${Math.round(b.cost * (faction(ownerFaction(world, owner)).development || 1) * (id === "administration" ? faction(ownerFaction(world, owner)).admin || 1 : 1))}금 · ${b.turns}개월 · 월 유지 ${b.upkeep}<br>목재 15 · 석재 10${b.deposit ? ` · 현지 ${(b.deposits || [b.deposit]).map((r) => RESOURCE_NAMES[r]).join("·")} 중 하나 필요` : b.direct ? ` · 직할 ${RESOURCE_NAMES[b.direct]} 산지 필요` : b.coast ? " · 해안/수운 필요" : ""}</small></button>`,
            )
            .join("")}</div>`,
        );
      break;
    }
    case "build": {
      const result = build(world, owner, selected, +d.index, d.type);
      if (result.ok) closeModal();
      action(result, "공사를 시작했습니다.");
      break;
    }
    case "demolish":
      action(demolish(world, owner, selected, +d.index), "철거했습니다.");
      closeModal();
      break;
    case "fort":
      modal(
        "성곽 증축",
        `<p class="modal-sub">${fortName(s.fort.type)} ${s.fort.level} → ${s.fort.level + 1}단계<br>${(s.fort.level + 1) * 400}금 · 석재 ${(s.fort.level + 1) * 25} · 목재 ${(s.fort.level + 1) * 20}<br>완공까지 ${s.fort.level + 3}개월. 일반 건물 부지를 사용하지 않습니다.</p><button class="primary" data-action="confirmFort">증축 시작</button>`,
      );
      break;
    case "confirmFort": {
      const result = fortify(world, owner, selected);
      if (result.ok) closeModal();
      action(result);
      break;
    }
    case "recruit":
      action(
        recruit(world, owner, selected, d.type),
        "모집 명령 완료 · 다음 달부터 훈련이 진행됩니다.",
      );
      break;
    case "merc":
      action(
        hireMercenary(world, owner, selected, d.pool, d.type),
        "용병 계약 완료 · 2개월 후 도착합니다.",
      );
      break;
    case "march":
      moving = d.army;
      refresh();
      toast("지도에서 이동할 인접 거점을 선택하세요.");
      break;
    case "replenish":
      action(
        replenish(world, owner, d.army, d.unit),
        "생존 병력 보충 · 부대 경험치가 희석됩니다.",
      );
      break;
    case "disband":
      action(
        disband(world, owner, d.army, d.unit),
        "생존자와 부상자가 인구 풀로 복귀했습니다.",
      );
      break;
    case "trade":
      modal(
        "물자 교역",
        `<p class="modal-sub">재고는 이 영지에 도착합니다. 수입한 자원은 건설 권한을 해제하지 않습니다.</p>${RESOURCES.map((r) => `<div class="trade-row"><span>${RESOURCE_NAMES[r]} <small>${s.stock[r]}</small></span><button data-action="buy" data-resource="${r}">+20 구매 ${Math.ceil(PRICE[r] * 20 * 1.35)}금</button><button data-action="sell" data-resource="${r}">−20 판매</button></div>`).join("")}`,
      );
      break;
    case "buy":
    case "sell": {
      const result = trade(
        world,
        owner,
        selected,
        d.resource,
        d.action === "buy" ? 20 : -20,
      );
      action(result, "교역 완료");
      if (result.ok) closeModal();
      break;
    }
    case "gift":
    case "war":
      action(
        diplomacy(world, owner, d.to, d.action === "gift" ? "gift" : "war"),
        "외교 명령을 전달했습니다.",
      );
      break;
    case "export": {
      const blob = new Blob([serialize(world)], { type: "application/json" }),
        url = URL.createObjectURL(blob),
        a = document.createElement("a");
      a.href = url;
      a.download = `dynasties-${world.year}-${world.month}.json`;
      a.click();
      URL.revokeObjectURL(url);
      break;
    }
    case "resolveBattle":
      finishBattle(world.pendingBattle);
      battleHUD();
      break;
    case "acceptBattle": {
      const b = world.pendingBattle;
      applyBattle(world, b);
      $("battleDialog").close();
      persist();
      refresh();
      findEngagement(world);
      handleBattles();
      break;
    }
  }
});
document.addEventListener("change", async (e) => {
  if (e.target.id !== "importFile" || !e.target.files[0]) return;
  try {
    world = deserialize(await e.target.files[0].text());
    selected =
      world.settlements.find((s) => s.owner === world.player)?.id ||
      world.settlements[0].id;
    closeModal();
    persist();
    refresh();
    handleBattles();
    toast("저장 파일을 가져왔습니다.");
  } catch {
    toast("파일을 불러오지 못했습니다.");
  }
});
$("turnBtn").onclick = () => {
  action(nextTurn(world), "한 달이 지났습니다.");
  handleBattles();
};
$("saveBtn").onclick = () => {
  persist();
  toast("현재 캠페인을 저장했습니다.");
};
$("loadBtn").onclick = () => {
  try {
    const saved = load();
    if (!saved) return toast("저장된 캠페인이 없습니다.");
    world = saved;
    selected =
      world.settlements.find((s) => s.owner === world.player)?.id || "gungnae";
    refresh();
    handleBattles();
    toast("저장한 캠페인을 불러왔습니다.");
  } catch {
    toast("저장을 읽을 수 없습니다.");
  }
};
$("newBtn").onclick = () =>
  modal(
    "새 캠페인을 시작할까요?",
    `<p class="modal-sub">현재 자동 저장을 새 캠페인으로 교체합니다. 보관하려면 먼저 파일로 내보내세요.</p><button data-action="export">현재 캠페인 내보내기</button> <button id="openNew" class="primary">세력 선택</button>`,
  );
$("modalContent").addEventListener("click", (e) => {
  if (e.target.id === "openNew") openStart();
});
$("helpBtn").onclick = openHelp;
$("logBtn").onclick = () =>
  modal(
    "왕조 연대기",
    `<p class="sub">${world.year}년 ${world.month}월 · 최근 기록</p><ol class="log-list">${world.log.map((l) => `<li>${l}</li>`).join("")}</ol>`,
  );
$("zoomIn").onclick = () => map.zoom(1.2);
$("zoomOut").onclick = () => map.zoom(0.83);
$("mapReset").onclick = () => map.reset();
$("spectateBtn").onclick = () => {
  spectating = !spectating;
  refresh();
};
setInterval(() => {
  if (spectating && !world.pendingBattle && !$("modal").open) {
    nextTurn(world);
    persist();
    refresh();
    handleBattles();
  }
}, 3000);
$("legend").innerHTML = FACTIONS.map(
  (f) => `<span><i style="background:${f.color}"></i>${f.name}</span>`,
).join("");
function handleBattles() {
  let safety = 0;
  while (world.pendingBattle && safety++ < 50) {
    const b = world.pendingBattle;
    const playerFaction = ownerFaction(world, world.player);
    if (b.sides.some((s) => s.faction === playerFaction)) {
      paused = false;
      speed = 1;
      battleAccumulator = 0;
      inspected = null;
      if (!$("battleDialog").open) $("battleDialog").showModal();
      battleHUD();
      return;
    }
    finishBattle(b);
    applyBattle(world, b);
    findEngagement(world);
  }
  persist();
  refresh();
}
function inspectText(u) {
  return `${UNITS[u.type].name} · ${u.strength}명 · ${stateName(u.state)} | 사기 ${Math.floor(u.morale)} · 피로 ${Math.floor(u.fatigue)} · 결속 ${Math.floor(u.cohesion)} · 탄약 ${u.ammo} · 경험 ${Math.floor(u.experience)}`;
}
function battleHUD() {
  const b = world.pendingBattle;
  if (!b) return;
  const s = settlement(world, b.location);
  $("battleTitle").textContent = `${s.name}의 전투 · ${terrainName(b.terrain)}`;
  const totals = [0, 1].map((side) =>
    b.units.filter((u) => u.side === side).reduce((n, u) => n + u.strength, 0),
  );
  $("battleScore").innerHTML =
    `<b style="color:${faction(b.sides[0].faction).color}">${faction(b.sides[0].faction).name} · ${b.sides[0].commander.name} ${fmt(totals[0])}명</b><span>${b.time.toFixed(1)}초 / 150초</span><b style="color:${faction(b.sides[1].faction).color}">${fmt(totals[1])}명 ${b.sides[1].commander.name} · ${faction(b.sides[1].faction).name}</b>`;
  const bottom = $("battleBottom");
  const view = `${b.id}:${b.finished ? "finished" : "active"}`;
  if (b.finished && bottom.dataset.view !== view) {
    const winner =
      b.winner === null
        ? "양측 철수 · 무승부"
        : `${faction(b.sides[b.winner].faction).name} 승리`;
    $("battleBottom").innerHTML =
      `<div><div class="result">${winner}</div><div class="result-stats">${[
        0, 1,
      ]
        .map((side) => {
          const us = b.units.filter((u) => u.side === side);
          return `<span>${faction(b.sides[side].faction).name}: 전사 ${us.reduce((n, u) => n + u.dead, 0)} · 부상 ${us.reduce((n, u) => n + u.battleWounded, 0)} · 생존 ${totals[side]}</span>`;
        })
        .join(
          "",
        )}</div></div><button class="primary" data-action="acceptBattle">결과 반영 · 복귀</button>`;
  } else if (!b.finished) {
    if (bottom.dataset.view !== view)
      bottom.innerHTML =
        '<span data-battle-event></span><button data-action="resolveBattle">결과까지 진행 →</button>';
    bottom.querySelector("[data-battle-event]").textContent =
      b.events[0] ||
      "보병 전열 · 궁병 후방 · 기병 측면 · 지휘관이 스스로 판단합니다.";
  }
  bottom.dataset.view = view;
  if (inspected) {
    const u = b.units.find((u) => u.id === inspected);
    if (u) $("unitInspect").textContent = inspectText(u);
  }
  $("pauseBattle").textContent = paused ? "계속" : "일시정지";
  document
    .querySelectorAll("[data-speed]")
    .forEach((x) => x.classList.toggle("active", +x.dataset.speed === speed));
}
$("pauseBattle").onclick = () => {
  paused = !paused;
  battleHUD();
};
document.querySelectorAll("[data-speed]").forEach(
  (btn) =>
    (btn.onclick = () => {
      speed = +btn.dataset.speed;
      battleHUD();
    }),
);
$("battleDialog").addEventListener("cancel", (e) => e.preventDefault());
$("battleCanvas").onclick = (e) => {
  const b = world.pendingBattle;
  if (!b) return;
  const u = battleRenderer.inspect(b, e.offsetX, e.offsetY);
  if (u) {
    inspected = u.id;
    $("unitInspect").textContent = inspectText(u);
  }
};
function frame(now) {
  const dt = Math.min(0.25, (now - lastTime) / 1000 || 0);
  lastTime = now;
  const b = world.pendingBattle;
  if (b && $("battleDialog").open && !document.hidden) {
    if (!paused && !b.finished) {
      battleAccumulator += dt * speed;
      while (battleAccumulator >= STEP) {
        stepBattle(b);
        battleAccumulator -= STEP;
      }
    }
    battleRenderer.draw(b);
    if (
      now - lastBattleHUD > 200 &&
      (!b.finished || lastFinishedHUD !== b.id)
    ) {
      battleHUD();
      lastBattleHUD = now;
      if (b.finished) lastFinishedHUD = b.id;
    }
    if (now - lastBattleSave > 2000) {
      persist();
      lastBattleSave = now;
    }
  }
  requestAnimationFrame(frame);
}
// Visibility suspension prevents background catch-up bursts on mobile Safari.
document.addEventListener("visibilitychange", () => {
  lastTime = performance.now();
  battleAccumulator = 0;
  persist();
});
refresh();
requestAnimationFrame(frame);
try {
  const saved = load();
  if (saved) {
    world = saved;
    selected =
      world.settlements.find((s) => s.owner === world.player)?.id || "gungnae";
    refresh();
    handleBattles();
  } else openStart();
} catch {
  openStart();
}
if (new URLSearchParams(location.search).has("test"))
  window.__game = {
    get world() {
      return world;
    },
    setWorld(w) {
      world = w;
      selected =
        w.settlements.find((s) => s.owner === w.player)?.id || "gungnae";
      refresh();
    },
    select(id) {
      selected = id;
      refresh();
    },
    map,
    handleBattles,
    advance() {
      nextTurn(world);
      refresh();
      handleBattles();
    },
    get spriteCount() {
      return battleRenderer.spriteCount;
    },
  };
