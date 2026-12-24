import { TRAITS } from "./people-rules.js?v=0.8.0";
import { createCampaign } from "./campaign-factory.js?v=0.8.0";
import { campaignStartOptions } from "./campaign-start.js?v=0.8.0";
import { tacticalWaiting } from "./tactical-engine.js?v=0.8.0";
import { PORTRAIT_BANK } from "./portraits.js?v=0.8.0";
import {
  livePeoplePanel,
  creatorPanel,
  readCreator,
  esc,
} from "./people-ui.js?v=0.8.0";
import { customizeCampaignPerson } from "./people-runtime.js?v=0.8.0";
import { person } from "./people-state.js?v=0.8.0";
import {
  marryPeople,
  designateHeir,
  appointGuardian,
  continueAsHeir,
  continueAsObserver,
} from "./people-life.js?v=0.8.0";
import { dispatchCampaignCommand } from "./people-politics.js?v=0.8.0";
import {
  visibleEncounter,
  resolveEncounter,
  visibleJournal,
} from "./campaign-encounters.js?v=0.8.0";
import {
  saveCampaign,
  loadCampaign,
  deserializeCampaign,
  backupCampaign,
  readIntegratedBackup,
  backupBeforeGovernance,
  backupBeforeModules,
} from "./save.js?v=0.8.0";
import { pendingGovernment } from "./governance-politics.js?v=0.8.0";
import { governanceCommand } from "./governance-commands.js?v=0.8.0";
const legacyHarness = new URLSearchParams(location.search).has("legacy");
const modulePacks =
  !legacyHarness && new URLSearchParams(location.search).get("modules") === "1";
let inspectedPersonId = null;
import { campaignPeoplePanel } from "./people-projection.js?v=0.8.0";
import {
  canGovernNation,
  sovereign,
  canAppointAdministrator,
  appointAdministrator,
} from "./hierarchy.js?v=0.8.0";
import { villageSnapshot } from "./integration.js?v=0.8.0";
import { tile } from "./hex.js?v=0.8.0";
import { tilePanel } from "./tile-ui.js?v=0.8.0";
import {
  TERRAIN_NAMES,
  placeName,
  syncTerritory,
} from "./territory.js?v=0.8.0";
import { estateBuildings, buildingAt } from "./settlements.js?v=0.8.0";
import {
  FACTIONS,
  faction,
  BUILDINGS,
  UNITS,
  RESOURCE_NAMES,
  RESOURCES,
  PRICE,
} from "./data.js?v=0.8.0";
import {
  createWorld,
  settlement,
  army,
  ownerFaction,
  strength,
} from "./world.js?v=0.8.0";
import {
  commander,
  stars,
  diplomacy,
  atWar,
  allied,
  treaty,
} from "./characters.js?v=0.8.0";
import {
  build,
  demolish,
  fortify,
  trade,
  incomePreview,
  transferEstateFunds,
  upkeep,
} from "./economy.js?v=0.8.0";
import {
  recruit,
  hireMercenary,
  replenish,
  disband,
} from "./recruitment.js?v=0.8.0";
import {
  assignCommander,
  detach,
  mergeArmies,
  cancelMarch,
  marchPlan,
} from "./orders.js?v=0.8.0";
import { nextTurn, move, findEngagement } from "./campaign.js?v=0.8.0";
import {
  stepBattle,
  finishBattle,
  applyBattle,
  STEP,
} from "./battle.js?v=0.8.0";
import {
  save,
  load,
  serialize,
  deserialize,
  backupBeforeNewCampaign,
  readCampaignBackup,
  readUpgradeBackup,
} from "./save.js?v=0.8.0";
import { stopAIMilitaryOrders } from "./military-policy.js?v=0.8.0";
import { createMapRenderer, createBattleRenderer } from "./render.js?v=0.8.0";
import { mapView, battleView } from "./presentation.js?v=0.8.0";
import {
  assets,
  initializeAssets,
  paintUIAssets,
} from "./resources.js?v=0.8.0";
import { buildingGlyphs, unitGlyph } from "./graphics/catalog.js?v=0.8.0";
import { canManage } from "./world.js?v=0.8.0";
import { muster, setGarrison, demobilizeArmy } from "./forces.js?v=0.8.0";
import { territoryForces, musterForm } from "./military-ui.js?v=0.8.0";
import {
  promoteSettlement,
  investSettlement,
  DEVELOPMENT,
  SETTLEMENT_TYPES,
  OFFICE_TYPES,
} from "./settlements.js?v=0.8.0";
const $ = (id) => document.getElementById(id),
  fmt = (n) => Math.floor(n).toLocaleString("ko-KR");
let world = createWorld(),
  campaignActive = false,
  startingCampaign = false,
  selected = "gungnae",
  selectedTileId = null,
  constructionTileId = null,
  tab = "estate",
  moving = null,
  spectating = false,
  nav = "map",
  selectedArmy = null,
  pendingDestination = null,
  selectedUnits = new Set(),
  speed = 1,
  paused = false,
  battleAccumulator = 0,
  lastTime = 0,
  lastBattleHUD = 0,
  lastBattleSave = 0,
  lastFinishedHUD = null,
  inspected = null,
  automaticResultId = null,
  automaticResultAt = 0;
const icons = Object.fromEntries(
  Object.entries(buildingGlyphs).map(([id, g]) => [
    id,
    `<span data-asset="building.${id}">${g}</span>`,
  ]),
);
const glyph = unitGlyph;
let mapScene, sceneArmy;
let courtShell = null;
function replaceWorld(next) {
  courtShell?.replace();
  if ($("battleDialog").open) $("battleDialog").close();
  $("battleBottom").dataset.view = "";
  paused = false;
  battleAccumulator = 0;
  lastFinishedHUD = null;
  inspected = null;
  automaticResultId = null;
  selectedTileId = null;
  constructionTileId = null;
  world = next;
  campaignActive = true;
  stopAIMilitaryOrders(world);
  mapScene = null;
  map.clearMotion();
}
function getMapScene() {
  if (!mapScene || sceneArmy !== selectedArmy) {
    mapScene = mapView(world, selectedArmy, {
      destination: pendingDestination,
      choosingDestination: !!moving,
    });
    sceneArmy = selectedArmy;
  }
  return mapScene;
}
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
    hold: "방어 대기",
    pursue: "추격",
  })[t] || t;
function toast(msg) {
  $("toast").textContent = msg;
  $("toast").classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => $("toast").classList.remove("show"), 3500);
}
async function persist() {
  // Merely opening/closing the start screen must not overwrite an old save.
  if (!campaignActive) return;
  try {
    world.view = { selected, mode: map.mode };
    await (world.people ? saveCampaign(world) : save(world));
    return true;
  } catch {
    toast(
      "브라우저 저장 공간을 사용할 수 없습니다. 파일 내보내기를 이용하세요.",
    );
  }
}
function action(result, msg = "명령을 접수했습니다.") {
  if (result.ok) {
    syncTerritory(world);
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
  paintUIAssets($("modalContent"));
  if (!$("modal").open) $("modal").showModal();
}
function setPanel(section) {
  if (nav !== section) $("panel").scrollTop = 0;
  nav = section;
  document.body.classList.toggle("panel-open", section !== "map");
  $("sidebar").setAttribute("aria-hidden", String(section === "map"));
  $("sidebar").inert = section === "map";
  if (["estate", "army", "court"].includes(section)) tab = section;
  refresh();
}
function resetCommands() {
  automaticResultId = null;
  automaticResultAt = 0;
  moving = null;
  pendingDestination = null;
  selectedArmy = null;
  selectedUnits.clear();
  map.setArmy(null);
}
function pickArmy(id) {
  const a = army(world, id);
  if (!a || a.owner !== world.player) return;
  selectedArmy = id;
  moving = id;
  pendingDestination = null;
  selected = a.location;
  selectedUnits.clear();
  map.setMode("military");
  map.setArmy(id);
  setPanel("map");
}
const map = createMapRenderer(
  $("map"),
  getMapScene,
  chooseMapTarget,
  pickArmy,
  pickTile,
);
function chooseMapTarget(id) {
  selected = tile(world, id)?.estateId || (tile(world, id) ? selected : id);
  if (moving) {
    const a = army(world, moving),
      plan = marchPlan(world, world.player, a.id, id),
      path = plan.path;
    if (!plan.ok) {
      toast(
        "육각 경로가 없습니다. 바다는 통과할 수 없으며 중립국 통행에는 동맹이 필요합니다.",
      );
      refresh();
      return;
    }
    pendingDestination = id;
    modal(
      "행군 명령 확인",
      `<p class="modal-sub">${placeName(world, a.tileId || a.location)} → ${placeName(world, id)}<br>경로 ${path.length}칸<br><b>예상 ${plan.totalTurns}턴 (한 턴 = 1개월)</b>${a.order?.elapsed > 0 ? "<br>진행 중인 구간의 남은 이동을 유지합니다." : ""}<br>적 목적지에서 기존 자동전투·포위가 진행됩니다.</p><button class="primary" data-action="confirmMarch">행군 시작</button>`,
    );
    refresh();
    return;
  }
  selectedArmy = null;
  map.setArmy(null);
  setPanel("estate");
}
function pickTile(id) {
  selectedTileId = id;
  map.setTile(id);
  if (moving) return chooseMapTarget(id);
  const t = tile(world, id);
  if (t?.estateId) selected = t.estateId;
  setPanel("tile");
}
const battleRenderer = createBattleRenderer($("battleCanvas"));
function preferredHolding(w) {
  return (
    w.settlements.find((s) => s.id === w.view?.selected)?.id ||
    w.settlements.find((s) => canManage(w, w.player, s))?.id ||
    w.settlements[0].id
  );
}
function ownHoldings() {
  return world.settlements.filter((s) => canManage(world, world.player, s));
}
function refresh() {
  mapScene = null;
  const c = commander(world, world.player),
    f = faction(c.faction),
    s = settlement(world, selected),
    owner = commander(world, s.owner),
    sf = faction(owner.faction),
    own = canManage(world, world.player, s),
    holdings = ownHoldings();
  $("realmBadge").innerHTML =
    `<b style="color:${f.color}">${f.name} · ${c.name}</b><small>${OFFICE_TYPES[c.officeType]?.name || "인물"} · 직할령 ${holdings.length} · 봉신 ${world.characters.filter((x) => x.liege === c.id && world.settlements.some((s) => s.owner === x.id)).length}</small>`;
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
      (world.governance
        ? Object.values(world.governance.courts).reduce(
            (n, court) =>
              n +
              (court.last?.salaries || [])
                .filter((s) => s.personId === c.id)
                .reduce((n, s) => n + s.paid, 0),
            0,
          ) +
          world.settlements
            .filter((s) => s.administrator === c.id)
            .reduce(
              (n, s) => n + (s.governance.last?.administratorSalary || 0),
              0,
            )
        : holdings.reduce((n, s) => n + incomePreview(world, s), 0)) -
      Math.max(
        0,
        upkeep(world, c.id) -
          (world.governance?.courts[c.id]?.last?.legacyMaintenance || 0),
      );
  $("resources").innerHTML = [
    [
      "◈",
      world.governance ? "개인 재산" : "개인 국고",
      fmt(c.treasury),
      `${net >= 0 ? "+" : ""}${net} / 월`,
    ],
    ["♧", "직할 군량", fmt(food), ""],
    ["♟", "가용 인구", fmt(men), ""],
    ["⚑", "출정 병력", fmt(soldiers), ""],
  ]
    .map(
      ([symbol, label, value, delta], index) =>
        `<div class="resource"><span class="symbol" data-asset="ui.resource.${["gold", "grain", "manpower", "army"][index]}">${symbol}</span><div><small>${label}</small><strong>${value}</strong><em>${delta}</em></div></div>`,
    )
    .join("");
  $("settlementHeader").innerHTML =
    `<div class="settlement-kicker"><i class="dot" style="background:${sf.color}"></i>${sf.name} ${own ? "직할령" : owner.liege === c.id ? "봉신령" : "영지"} <span style="margin-left:auto">${String(world.settlements.indexOf(s) + 1).padStart(2, "0")} / ${world.settlements.length}</span></div><h2>${s.name} <span style="font:12px system-ui;color:#98a188">${s.id === world.settlements.find((s) => s.owner === owner.id)?.id ? "本" : ""}</span></h2><div class="sub">${owner.name} 소유 · ${commander(world, s.administrator)?.name || owner.name} 관리 · ${SETTLEMENT_TYPES[s.settlementType]} / ${DEVELOPMENT[s.development.stage].name} · ${s.history.kind === "fictional" ? "가상 취락" : s.history.kind === "geographic-reference" ? "지리참조·시대명 미확인" : "역사 거점·근사치"} · ${terrainName(s.terrain)}${s.coast ? " · 수운 접근" : ""}</div><div class="tags">${s.natural.map((r) => `<span class="tag">${RESOURCE_NAMES[r]} 산지</span>`).join("")}</div>`;
  $("tabs")
    .querySelectorAll("button")
    .forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  $("mapNotice").textContent = moving
    ? "이동할 목적지를 지도에서 선택하세요"
    : `${s.name} · 거점 관리 / 대표 병사로 군단 선택 / 두 손가락 확대`;
  $("latestLog").textContent = world.log[0];
  $("turnBtn").disabled = !!world.pendingBattle;
  $("spectateBtn").textContent = spectating ? "세계 정지 Ⅱ" : "세계 재생 ▶";
  $("spectateBtn").classList.toggle("running", spectating);
  $("holdingSelect").innerHTML = holdings
    .map(
      (h) =>
        `<option value="${h.id}" ${h.id === selected ? "selected" : ""}>${h.name} · 직할령</option>`,
    )
    .join("");
  $("holdingSelect").hidden = !["estate", "army"].includes(nav);
  $("tabs").hidden = ["tile", "diplomacy", "records", "court"].includes(nav);
  $("gameNav")
    .querySelectorAll("[data-nav]")
    .forEach((b) => b.classList.toggle("active", b.dataset.nav === nav));
  document
    .querySelectorAll("[data-mode]")
    .forEach((b) => b.classList.toggle("active", b.dataset.mode === map.mode));
  $("modeHint").textContent = {
    political:
      "국가 경계 · 영지 모드에서 지방/성 경계 · 확대하면 소속 마을 표시",
    holdings: "영지별 관리자 · 금색: 소유/관리 영지",
    resources: "산지 표시는 건설 권한 · 수입은 권한 미해제",
    terrain: "실제 해안선 · 산맥/하천은 개략 배치",
    military: "실제 주둔군 · 군단 병사 터치 → 목적지 지정",
  }[map.mode];
  const active = army(world, selectedArmy),
    activeView = getMapScene().armies.find((a) => a.id === selectedArmy);
  $("armyCommand").hidden = !active || nav !== "map";
  if (active)
    $("armyCommand").innerHTML =
      `<div><b>${activeView?.name} · ${strength(active)}명</b><small>${placeName(world, active.tileId || active.location)}${active.readyTurn > world.turn ? ` · 집결 ${active.readyTurn - world.turn}턴` : ""}${active.order ? ` → ${placeName(world, active.order.destination || active.order.to)} · 남은 ${activeView.eta}턴 (현재 구간 ${active.order.remaining}턴)` : ""}</small></div><button class="primary" data-action="march" data-army="${active.id}" ${active.readyTurn > world.turn ? "disabled" : ""}>${moving ? "목적지 선택 중" : active.order ? "목적지 변경" : "목적지 지정"}</button>${active.order ? `<button data-action="cancelMarch" data-army="${active.id}">${active.order.elapsed > 0 ? "이후 행군 취소" : "명령 취소"}</button>` : ""}<button data-action="armyManage" data-army="${active.id}">편성</button><button data-action="clearArmy" aria-label="군대 선택 해제">×</button>`;

  if (nav === "diplomacy")
    $("settlementHeader").innerHTML =
      '<div class="eyebrow">DIPLOMACY</div><h2>왕조의 외교</h2><div class="sub">실제 관계·전쟁·동맹·휴전</div>';
  if (nav === "records")
    $("settlementHeader").innerHTML =
      '<div class="eyebrow">CHRONICLE</div><h2>왕조의 기록</h2><div class="sub">명령과 세계의 변화를 기록합니다</div>';
  if (nav === "court")
    $("settlementHeader").innerHTML =
      '<div class="eyebrow">CHARACTERS</div><h2>인물과 궁정</h2><div class="sub">혈족 · 봉신 · 지휘관 능력</div>';
  $("panel").dataset.view = nav;
  $("panel").innerHTML =
    nav === "tile"
      ? tilePanel(
          world,
          tile(world, selectedTileId),
          own && tile(world, selectedTileId)?.estateId === selected,
        )
      : nav === "diplomacy"
        ? diplomacyPanel(c)
        : nav === "records"
          ? recordsPanel()
          : tab === "estate"
            ? estatePanel(s, own)
            : tab === "recruit"
              ? recruitPanel(s, own, c)
              : tab === "army"
                ? armyPanel(s, own) + armyOverview()
                : courtPanel(c);
  if (nav === "tile") {
    const t = tile(world, selectedTileId);
    $("settlementHeader").innerHTML =
      `<div class="eyebrow">HEX TERRITORY</div><h2>${t ? TERRAIN_NAMES[t.terrain] : "육각 타일"}</h2><div class="sub">${t?.id || ""}</div>`;
  }
  map.update(selected);
  handlePeoplePause();
  paintUIAssets();
  courtShell?.refresh({ selected, nav });
}
function hierarchyPanel(s) {
  const p = world.regions.find((p) => p.id === s.regionId),
    f = faction(ownerFaction(world, s.owner));
  const cities = world.settlements.filter((t) => t.regionId === s.regionId);
  return `<div class="world-summary"><b>${f.name} → ${p?.name || s.regionId} → ${s.name}</b><br>
    지방 통치관: ${commander(world, p?.governor)?.name || "없음"} · 성주: ${commander(world, s.castellanId)?.name || "없음"}<br>
    소유자: ${commander(world, s.owner)?.name} · 관리자: ${commander(world, s.administrator)?.name}<br>
    민심 ${s.satisfaction} · 개발도 ${s.development.stage} · 특산품 ${(s.specialties || []).map((r) => RESOURCE_NAMES[r]).join(" / ") || "없음"}<br>
    지방 인구 ${fmt(cities.reduce((n, t) => n + t.population, 0))} · 지방 가용 인구 ${fmt(cities.reduce((n, t) => n + t.manpower, 0))}</div>
    ${
      canAppointAdministrator(world, world.player, s.id)
        ? `<label class="build-site">관리자 임명<select id="officialTarget">${world.characters
            .filter(
              (c) =>
                c.alive &&
                c.faction === f.id &&
                (c.liege === world.player ||
                  c.id === world.player ||
                  c.id === s.administrator),
            )
            .map(
              (c) =>
                `<option value="${c.id}" ${c.id === s.administrator ? "selected" : ""}>${c.name}</option>`,
            )
            .join(
              "",
            )}</select></label><button data-action="appointOfficial">임명 · 소유권 유지</button>`
        : ""
    }
    <p class="rule-note">영지 금고 ${fmt(s.treasury || 0)}금 · 월 세입의 10% 적립 (확장 캠페인). 개인 재산과 별도입니다.</p>
    <details><summary>지방 관할 성·도시 ${cities.length}개</summary><div class="estate-list">${cities.map((t) => `<button data-action="tileEstate" data-estate="${t.id}">${t.name}</button>`).join("")}</div></details>
    <details><summary>소속 마을 ${(s.villageIds || []).length}개 · 가상 취락</summary><p class="rule-note">인구·물자는 영지 총계의 배분값이며 중복 합산하지 않습니다. 마을의 건설·모집은 부모 성에서 관리합니다.</p>
    ${(s.villageIds || [])
      .map((id) => {
        const v = villageSnapshot(world, id);
        return `<p class="rule-note">${v.name}<br>인구 ${fmt(v.population)} · 가용 ${v.manpower} · 곡물 ${v.stock.grain} · 철 ${v.stock.iron} · 목재 ${v.stock.timber} · 민심 ${v.satisfaction}</p>`;
      })
      .join("")}</details>
    <p class="rule-note">${s.history.note} · 경계/정치 소속: 역사적 추정. 작위·관직·소유권은 별개입니다.</p>`;
}
function estatePanel(s, own) {
  if (constructionTileId && tile(world, constructionTileId)?.estateId !== s.id)
    constructionTileId = null;
  return (
    hierarchyPanel(s) +
    (own
      ? `<div class="buttons"><button data-action="fundEstate" data-amount="100">개인 → 영지 100금</button><button data-action="fundEstate" data-amount="-100">영지 → 개인 100금</button></div>`
      : "") +
    `<div class="stats-grid"><div class="stat"><small>영지 인구</small><b>${fmt(s.population)}</b></div><div class="stat"><small>가용 인구</small><b>${fmt(s.manpower)}</b><em>10% 한도</em></div><div class="stat"><small>월 세입</small><b>${incomePreview(world, s)}</b><em>금</em></div><div class="stat"><small>군량 비축</small><b>${fmt(s.stock.grain)}</b></div></div>
 ${
   own && world.territory
     ? `<label class="build-site">건설 위치<select id="buildSiteSelect"><option value="">조건에 맞는 영지 타일 자동 선택</option>${s.tileIds
         .map((id) => {
           const t = tile(world, id);
           return `<option value="${id}" ${id === constructionTileId ? "selected" : ""}>${t.q},${t.r} · ${TERRAIN_NAMES[t.terrain]} · ${t.natural.map((r) => RESOURCE_NAMES[r]).join("/")}</option>`;
         })
         .join("")}</select></label>`
     : ""
 }
 <div class="section-title">영지 시설 <small>일반 건물 ${s.slots.filter(Boolean).length} / ${s.slots.length}</small></div><div class="slots">${s.slots.map((b, i) => (b ? `<button class="slot" data-action="slot" data-index="${i}" ${own ? "" : "disabled"}><span class="building-icon">${icons[b.type]}</span><b>${BUILDINGS[b.type].name}</b><small>Lv. ${b.level}</small></button>` : `<button class="slot empty" data-action="slot" data-index="${i}" ${own ? "" : "disabled"}><span>＋</span><b>빈 건설 부지</b></button>`)).join("")}</div>
 ${(s.legacyBuildings || []).some(Boolean) ? `<div class="section-title">이전 저장의 보존 시설 <small>신규 슬롯 아님 · 생산/유지비 유지</small></div><div class="slots">${s.legacyBuildings.map((b, i) => (b ? `<button class="slot" data-action="slot" data-index="${i + 4}" ${own ? "" : "disabled"}><b>${BUILDINGS[b.type].name}</b><small>Lv.${b.level} · 보존</small></button>` : "")).join("")}</div>` : ""}
 ${own ? `<div class="development-actions"><button data-action="invest">민생 투자 · 250금 / 이주75명</button><button data-action="promote" ${s.development.stage >= DEVELOPMENT.length - 1 ? "disabled" : ""}>${s.development.stage >= DEVELOPMENT.length - 1 ? "대도시 단계" : DEVELOPMENT[s.development.stage + 1].name + " 승격 · " + DEVELOPMENT[s.development.stage + 1].cost + "금"}</button><small>만족도 ${s.satisfaction} · 치안 ${s.security} · 가문 영향력 ${commander(world, world.player).influence || 0}</small></div>` : ""}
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
 ${own ? '<button class="wide" data-action="trade">물자 교역 ↗</button>' : '<p class="rule-note">다른 영주의 영지는 직접 관리할 수 없습니다. 봉신의 자원도 개인 소유로 취급하지 않습니다.</p>'}<p class="rule-note">봄·겨울에는 수확량이 줄고, 가을에 증가합니다. 훈련 중인 병사도 유지비를 받습니다.</p>`
  );
}
function recruitPanel(s, own, c) {
  if (!own)
    return '<div class="empty-state">직할령을 선택해야<br>병력을 모집할 수 있습니다.</div>';
  const bl = estateBuildings(s).find((b) => b?.type === "barracks")?.level || 0;
  return `<label class="training-count">모집 인원 <input id="trainCount" type="number" min="25" max="500" step="25" value="100"></label><div class="section-title">병력 모집 <small>100명 기준 비용 · 훈련 ${s.recruitQueue.filter((q) => !q.merc).length} / ${bl}</small></div>${s.recruitQueue.length ? `<div class="queue">${s.recruitQueue.map((q) => `${UNITS[q.type].name}${q.merc ? " (용병)" : ""} · ${q.remaining}개월`).join("<br>")}</div>` : ""}
 ${Object.entries(UNITS)
   .filter(
     ([id, d]) =>
       !d.militia && (!d.tradition || c.traditions.includes(d.tradition)),
   )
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
  return (
    territoryForces(world, s, world.player, own) +
    `<div class="section-title">출정 군단 <small>향병도 상주군도 실제 부대</small></div>${
      armies.length
        ? armies
            .map((a) => {
              const c = commander(world, a.commander),
                mine = a.owner === world.player;
              return `<div class="army-card"><b style="color:${faction(ownerFaction(world, a.owner)).color}">${c.name}의 군세 · ${fmt(strength(a))}명</b><p>상태 ${a.readyTurn > world.turn ? "집결 " + (a.readyTurn - world.turn) + "턴" : a.order ? "행군 중" : "대기"} · 지휘 ${c.command} · 전술 ${c.tactics} · 가문 ${world.dynasties.find((d) => d.id === c.dynastyId)?.name || c.dynastyId} · 영향력 ${c.influence || 0}<br>무력 ${c.martial}<br>전공 ${"★".repeat(stars(c))}${"☆".repeat(10 - stars(c))}${a.order ? `<br>→ ${placeName(world, a.order.to)} · ${a.order.remaining}개월` : ""}</p>${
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
                      )}</select><div class="buttons"><button class="primary" data-action="march" data-army="${a.id}">목적지 선택</button><button data-action="standDown" data-army="${a.id}">군단 해산</button><button data-action="returnHome" data-army="${a.id}">본거지 복귀</button><button data-action="splitArmy" data-army="${a.id}">분리</button><button data-action="mergeArmy" data-army="${a.id}">합류</button>${a.order ? `<button data-action="cancelMarch" data-army="${a.id}">명령 취소</button>` : ""}</div>`
                  : ""
              }${a.units.map((u) => `<div class="mini-unit"><span>${mine ? `<input type="checkbox" data-select-unit="${u.id}" data-army="${a.id}" aria-label="${UNITS[u.type].name} 편성 선택" ${selectedUnits.has(u.id) ? "checked" : ""}>` : ""}${glyph(u.type)} ${UNITS[u.type].name} ${u.strength}<small> / 부상 ${u.wounded}${u.merc ? ` · 계약 ${u.merc.months}월` : ""}</small></span>${mine ? `<button data-action="replenish" data-army="${a.id}" data-unit="${u.id}">보충</button><button data-action="disband" data-army="${a.id}" data-unit="${u.id}">복무 해제</button>` : ""}</div>`).join("")}</div>`;
            })
            .join("")
        : '<div class="empty-state">이 영지에는 출정 군단이 없습니다.<br>내부 병력을 선택해 소집하세요.</div>'
    }${armies.some((a) => a.owner === world.player) ? '<p class="rule-note">분리할 부대를 체크한 뒤 해당 군대의 분리 버튼을 누르세요. 인구·장비·경험을 가진 부대가 그대로 이동합니다.</p>' : ""}<p class="rule-note">출정은 다음 월 처리에 반영됩니다. 같은 육각 타일에서 적군과 조우하면 자동전투가 열립니다. 병사가 없는 성도 포위 후 항복해야 점령됩니다.</p>`
  );
}
function armyOverview() {
  const armies = world.armies.filter(
    (a) => a.owner === world.player && a.units.length,
  );
  return `<div class="world-summary"><b>직속 군대 ${armies.length}개 · ${armies.reduce((n, a) => n + strength(a), 0)}명</b><br>군대 선택 → 지도 목적지 지정 · 선택 부대 분리/합류</div><div class="estate-list">${armies.map((a) => `<button data-action="selectArmy" data-army="${a.id}">⚑ ${settlement(world, a.location).name} ${strength(a)}명</button>`).join("")}</div><div class="section-tools"><button data-action="demobilize">소집 향병 전체 해산</button></div>`;
}
function diplomacyPanel(c) {
  return `<div class="world-summary">${canGovernNation(world, c.id, c.faction) ? "국가 외교 권한 보유" : "일반 영주: 개인 선물만 가능, 국가 동맹·전쟁·휴전 권한 없음"}<br>${world.historicalContext?.note || "기존 캠페인 외교 상태 보존"}<br>전쟁: 적 목적지 진입 가능 · 동맹: 상호 영지 통과<br>휴전: 6개월 재선전포고 금지 · 동맹은 관계 +20 이상과 평화 필요<br>선물/동맹 사절: 200금 · 휴전 조건: 상대 관계 0 이상</div>${FACTIONS.filter(
    (f) => f.id !== c.faction,
  )
    .map((f) => {
      const o = world.characters.find((x) => x.id === sovereign(world, f.id));
      if (!o) return "";
      const t = treaty(world, c.faction, f.id),
        war = atWar(world, c.faction, f.id),
        status = war
          ? "전쟁 중"
          : allied(world, c.faction, f.id)
            ? "동맹"
            : t?.kind === "truce" && t.until > world.turn
              ? `휴전 ${t.until - world.turn}개월`
              : "평화";
      return `<article class="character-card"><b style="color:${f.color}">${f.name} · ${o.name}</b><span class="diplo-state">${status}</span><p>상대 관계 ${world.relations[`${o.id}>${c.id}`] || 0} · 전통 ${f.name}</p><div class="buttons"><button data-action="gift" data-to="${o.id}">관계 개선 · 200금</button><button data-action="truce" ${canGovernNation(world, c.id, c.faction) ? "" : "disabled"} data-to="${o.id}">휴전</button><button data-action="alliance" ${canGovernNation(world, c.id, c.faction) ? "" : "disabled"} data-to="${o.id}">동맹 · 200금</button><button data-action="war" ${canGovernNation(world, c.id, c.faction) ? "" : "disabled"} data-to="${o.id}" class="danger">선전포고</button></div></article>`;
    })
    .join(
      "",
    )}<p class="rule-note">AI도 같은 비용과 수락 조건을 사용합니다. 동맹은 통행권이며 자동 참전·군대 공동 지휘는 아직 지원하지 않습니다.</p>`;
}
function recordsPanel() {
  return `${world.courtLife ? '<button class="wide" data-action="exportModulesBackup">최근 세 모듈 적용 이전 원본 내보내기</button>' : ""}${world.governance ? '<button class="wide" data-action="exportGovernmentBackup">최근 내정 적용 이전 원본 내보내기</button>' : ""}<button class="wide" data-action="exportUpgrade">통합 이전 원본 저장 내보내기</button><div class="world-summary">${world.year}년 ${world.month}월 · ${world.turn}개월 경과<br>자동 저장 · v0.7 · v1–v5 보존 이전${world.migration ? `<br>이전 병력 ${world.migration.returnedTroops}명 미동원 전환 / 출정 ${world.migration.retainedArmies}군단 유지` : ""} · 전투 결과 중복 방지</div><div class="section-tools"><button data-action="storeNow">저장</button><button data-action="restoreNow">불러오기</button><button data-action="export">파일 내보내기</button></div>${
    world.people
      ? visibleJournal(world)
          .slice(-40)
          .reverse()
          .map(
            (r) =>
              `<div class="log-entry"><b>${esc(r.title)}</b><p>${esc(r.text)}</p></div>`,
          )
          .join("")
      : ""
  }${world.log.map((l) => `<div class="log-entry">${esc(l)}</div>`).join("")}`;
}

function courtPanel(c) {
  const f = faction(c.faction);
  if (world.people) return livePeoplePanel(world, inspectedPersonId || c.id);
  return `<div class="section-title">${c.name}의 궁정 <small>${OFFICE_TYPES[c.officeType]?.name || "인물"}</small></div><div class="character-card"><b>${c.name} · ${c.age}세 · ${c.personality}</b><p>가문 ${world.dynasties.find((d) => d.id === c.dynastyId)?.name || c.dynastyId} · 영향력 ${c.influence || 0}<br>무력 ${c.martial} / 지휘 ${c.command} / 전술 ${c.tactics}<br>군수 ${c.logistics} / 매력 ${c.charisma} / 경험 ${c.experience}<br>후계: ${commander(world, c.children[0])?.name || "지정 없음"}<br>군사 전통: ${c.traditions.map((t) => faction(t)?.name || t).join(", ")}</p></div><p class="rule-note">${f.bonus}</p>${campaignPeoplePanel(world, c.id)}<div class="section-title" style="margin-top:20px">봉신과 혈족</div>${
    world.characters
      .filter((x) => x.alive && (x.liege === c.id || x.parent === c.id))
      .map(
        (x) =>
          `<div class="character-card"><b>${x.name}</b><p>${x.age}세 · ${x.parent ? "혈족" : "봉신"} · 관계 ${world.relations[`${x.id}>${c.id}`] || f.vassal || 0} · 개인 국고 ${fmt(x.treasury)}금</p></div>`,
      )
      .join("") || '<p class="rule-note">직속 봉신 없음</p>'
  }<button class="wide" data-action="openDiplomacy">세력 외교 열기</button><p class="rule-note">후계자 상속·봉신 국고·공납이 적용됩니다. 혼인과 가문 협상은 미구현입니다.</p>`;
}
async function openStart() {
  spectating = false;
  let saved = null,
    saveError = "";
  try {
    saved = legacyHarness ? load() : await loadCampaign();
  } catch (error) {
    saveError = error.message;
  }
  const resume = saved
    ? `<button class="wide" data-action="continueCampaign">저장한 캠페인 이어하기 · ${saved.year}년 ${saved.month}월 · 출정 군단 ${saved.armies.length}개</button><p class="rule-note">이어하기는 과거 병력과 전쟁 기록을 유지합니다. 아래 세력을 선택하면 군단0개인 완전히 새로운 캠페인을 시작합니다. 기존 자동 저장은 별도 백업합니다.</p>`
    : saveError
      ? `<p class="rule-note">저장을 읽지 못했습니다. 원본은 유지합니다: ${saveError}</p>`
      : "";
  let seatPanel = "";
  if (modulePacks) {
    const seats = campaignStartOptions(
      createCampaign("r0", 400, { population: 0 }),
    );
    seatPanel = `<details class="v07-creator" open><summary>실제 성·지방 자리에서 시작</summary><p>성주 관직200개·지방 통치관50개·소유권200개를 구분합니다. 커스텀은 선택한 자리만 넘겨받고 전임자의 가족·사유 재산은 보존합니다.</p><label>실제 자리<select id="freeSeat">${seats.map((s) => `<option value="${esc(s.id)}">${esc(FACTIONS.find((f) => f.id === s.nationId)?.name)} · ${esc(s.name)} · ${{ castellan: "성주 관직", governor: "지방 통치관", ownership: "영지 소유권" }[s.kind]} · ${esc(s.holderId)}</option>`).join("")}</select></label><label>커스텀 초상<select id="customPortrait"><option value="">자동 · 고정된 얼굴</option>${PORTRAIT_BANK.map((id) => `<option value="${id}">${id}</option>`).join("")}</select></label><button class="wide" data-action="startFreeSeat">선택한 실제 자리에서 시작</button></details>`;
  }
  modal(
    "왕조의 첫 장을 쓰다",
    `${resume}<span class="eyebrow">THREE KINGDOMS · AGE OF DYNASTIES</span><p class="modal-sub">새 캠페인 · 서기400년, 군단과 이동 명령0개.<br>병력을 훈련해도 직접 동원할 때까지 영지 내부에 머뭅니다.</p><label class="sub">플레이 신분<select class="mode-select" id="rulerMode"><option value="r">왕 · 가문과 광역 영지</option><option value="v">지방 총독 · 지역 관할</option><option value="l">성주 · 성과 주변 영지</option><option value="m">마을 관리자 · 작은 마을에서 시작</option><option value="g">무장 · 영지 소유권 없는 지휘관</option></select></label>${legacyHarness ? "" : creatorPanel()}${seatPanel}<div class="ruler-grid">${FACTIONS.map((f, i) => `<button class="ruler-choice" data-action="start" data-faction="${i}" style="--faction:${f.color}"><span class="banner">${["高", "百", "新", "伽", "燕", "北", "倭"][i]}</span><b>${f.name}</b><small>${f.ruler} · ${["강철의 기마 군단", "바다를 잇는 교역국", "황금빛 불굴의 왕국", "철과 불의 연맹", "북방의 유목 왕조", "숲의 자유로운 전사들", "서부 열도의 연합 세력"][i]}</small><small>${f.bonus}</small></button>`).join("")}</div><p class="rule-note">50개 지방 · 200개 성·도시 관할 · 소속 마을 1,000개 · NPC 약3,000명 · 다섯 신분 · 평화로운 영지 성장 · 완전 자동전투<br>현재 군사AI의 모집·동원·행군·침공·선전포고는 중단되어 있습니다. 내정AI와 경제·인구는 진행합니다.<br>가상 역사 프로토타입. 경계·지명·성곽은 근사치이며 역사 고증을 보장하지 않습니다.</p>`,
  );
  if (!campaignActive)
    $("modalContent").querySelector('[data-action="close"]').disabled = true;
}
function openHelp() {
  modal(
    "왕조를 다스리는 법",
    `<ol class="help-list"><li>지도에서 직할령을 선택하고 발전 단계에 따른 시설을 관리하세요. 성곽은 별도입니다.</li><li>하단 「군사」의 「모집」에서 100명 단위로 명령을 내리고 「다음 달」을 눌러 훈련을 진행하세요. 훈련 중에도 급료를 받습니다.</li><li>「군대」에서 훈련 병력을 보관하고 필요한 병력만 군단으로 소집한 뒤 목적지를 선택하세요. 중간 거점은 같은 세력이나 동맹 소유여야 합니다.</li><li>충돌하면 지휘관이 전투를 자동 진행합니다. 부대를 누르면 사기·피로·결속·탄약을 볼 수 있습니다.</li><li>성곽은 전투 승리 후에도 군량을 보급하며 포위해야 항복합니다.</li><li>아이폰에서는 지도를 드래그하고 두 손가락으로 확대하세요. 가로 방향을 권장합니다.</li><li>자동 저장됩니다. 별도 저장과 파일 내보내기로 보관할 수도 있습니다.</li></ol><p class="rule-note">전쟁 없이 민생 투자·도시 승격·가문 계승을 이어갈 수 있습니다. 영토 통일은 선택 가능한 기록입니다. 모든 영주는 동일한 건설·모집·이동 규칙을 사용합니다. 새 캠페인은 정지 상태로 시작합니다. 「세계 재생」을 선택하면6초마다 한 달 진행하며, 군사AI는 중단된 상태입니다. 창을 닫거나 다른 탭으로 전환하면 자동 월 진행은 멈춥니다. 세계 재생 중 전투 결과는 3초 후 자동 반영됩니다. 전투 일시정지는 자동 복귀도 멈춥니다.</p><button id="settingsNew" class="wide" data-action="newCampaign">새 캠페인 (자동 저장 교체)</button><button class="wide" data-action="export">저장 파일 내보내기</button><button class="wide" data-action="exportPrevious">이전 캠페인 백업 내보내기</button><label class="sub" style="display:block;margin-top:12px">저장 파일 가져오기 <input type="file" id="importFile" accept="application/json"></label>`,
  );
}
$("tabs").addEventListener("click", (e) => {
  const t = e.target.closest("[data-tab]");
  if (t) {
    tab = t.dataset.tab;
    nav = tab === "court" ? "court" : tab === "estate" ? "estate" : "army";
    refresh();
  }
});
$("sidebar").addEventListener("change", (e) => {
  if (e.target.dataset.commander) {
    const a = army(world, e.target.dataset.commander);
    if (a.owner === world.player) {
      action(
        assignCommander(world, world.player, a.id, e.target.value),
        "지휘관을 임명했습니다.",
      );
    }
  }
});
document.addEventListener("click", async (e) => {
  const button = e.target.closest("[data-action]");
  if (!button) return;
  const d = button.dataset,
    s = settlement(world, selected),
    owner = world.player;
  switch (d.action) {
    case "inspectPerson":
      inspectedPersonId = d.person;
      setPanel("court");
      break;
    case "peopleMarry":
      action(
        marryPeople(world, owner, $("marriageTarget").value),
        "혼인 제안 결과를 기록했습니다.",
      );
      break;
    case "peopleHeir":
      action(
        designateHeir(world, owner, $("heirTarget").value),
        "후계자를 지정했습니다.",
      );
      break;
    case "peopleEducate":
      action(
        appointGuardian(world, owner, $("wardTarget").value, owner),
        "교육을 담당합니다.",
      );
      break;
    case "peopleJoinFaction":
      action(
        dispatchCampaignCommand(world, {
          type: "joinFaction",
          actorId: owner,
          factionId: $("politicalFactionTarget").value,
        }),
        "정치 파벌에 가입했습니다.",
      );
      break;
    case "peopleFaction":
      action(
        dispatchCampaignCommand(world, {
          type: "createFaction",
          actorId: owner,
        }),
        "파벌을 결성했습니다.",
      );
      break;
    case "peopleRebel":
      action(
        dispatchCampaignCommand(world, {
          type: "openRebellion",
          actorId: owner,
          otherId: person(world, owner).liege,
        }),
        "반란 요구를 기록했습니다.",
      );
      break;
    case "chooseHeir":
      action(continueAsHeir(world, d.person), "후계자로 이어갑니다.");
      inspectedPersonId = null;
      $("encounterDialog").close();
      handlePeoplePause();
      break;
    case "observeHeir":
      continueAsObserver(world);
      $("encounterDialog").close();
      refresh();
      persist();
      break;
    case "resolveEncounter": {
      const result = resolveEncounter(world, d.encounter, d.choice);
      if (!result.ok) {
        toast(result.error);
        handlePeoplePause();
        break;
      }
      persist();
      $("encounterDialog").close();
      refresh();
      if (result.result)
        modal(
          result.result.title,
          `<p>${esc(result.result.text)}</p><p class="rule-note">선택 결과는 현재 캠페인에 한 번만 반영되었습니다.</p>`,
        );
      break;
    }
    case "resolveGovernment": {
      const result = governanceCommand(world, {
        id: d.commandId,
        expectedRevision: Number(d.governmentRevision),
        actorId: world.player,
        type: "political-choice",
        disputeId: d.dispute,
        choiceId: d.choice,
      });
      if (!result.ok) {
        toast(result.error);
        handlePeoplePause();
        break;
      }
      $("encounterDialog").close();
      persist();
      refresh();
      break;
    }
    case "fundEstate":
      action(
        transferEstateFunds(world, owner, selected, Number(d.amount)),
        "영지 금고와 개인 재산 사이에 이체했습니다.",
      );
      break;
    case "appointOfficial":
      action(
        appointAdministrator(world, owner, selected, $("officialTarget").value),
        "관리자를 임명했습니다.",
      );
      break;
    case "invest":
      action(
        investSettlement(world, owner, selected),
        "이주민이 정착했습니다.",
      );
      break;
    case "promote":
      action(
        promoteSettlement(world, owner, selected),
        "정착지가 발전했습니다. 일반 건설 슬롯4개를 유지합니다.",
      );
      break;
    case "openMuster":
      modal("군단 소집", musterForm(world, s, owner));
      break;
    case "confirmMuster": {
      const standing = Object.fromEntries(
        [...document.querySelectorAll("[data-force-count]")].map((n) => [
          n.dataset.forceCount,
          +n.value,
        ]),
      );
      const result = muster(world, owner, {
        source: d.source,
        rally: $("musterRally").value,
        commander: $("musterCommander").value,
        standing,
        levies: +$("musterLevies").value,
      });
      if (result.ok) {
        closeModal();
        selectedArmy = result.armyId;
        moving = null;
        map.setArmy(result.armyId);
        setPanel("map");
        map.focus(d.source);
      }
      action(result, "군단을 소집했습니다.");
      break;
    }
    case "garrison":
    case "ungarrison":
      action(
        setGarrison(
          world,
          owner,
          selected,
          d.type,
          +d.count,
          d.action === "garrison",
        ),
      );
      break;
    case "standDown": {
      const result = demobilizeArmy(world, owner, d.army);
      if (result.ok) resetCommands();
      action(result, "군단이 해산되고 생존 병력이 영지로 복귀했습니다.");
      break;
    }
    case "returnHome": {
      const a = army(world, d.army),
        homes = [...new Set(a.units.map((u) => u.home))];
      action(
        homes.length === 1
          ? move(world, owner, a.id, homes[0])
          : {
              ok: false,
              error: "본거지가 다른 부대는 분리해 각각 복귀하세요.",
            },
        "본거지로 복귀합니다. 도착 후 군단 해산을 선택하세요.",
      );
      break;
    }

    case "storeNow":
      $("saveBtn").onclick();
      break;
    case "restoreNow":
      $("loadBtn").onclick();
      break;
    case "newCampaign":
      openStart();
      break;
    case "close":
      if (!campaignActive) return;
      pendingDestination = null;
      closeModal();
      refresh();
      break;
    case "startFreeSeat":
    case "start": {
      if (startingCampaign) return;
      startingCampaign = true;
      const mode = $("rulerMode")?.value || "r";
      try {
        await backupBeforeNewCampaign();
        if (!legacyHarness) await backupCampaign();
      } catch {
        startingCampaign = false;
        toast(
          "이전 저장 백업에 실패했습니다. 원본을 유지합니다. 이어하기에서 파일로 내보내세요.",
        );
        return;
      }
      try {
        replaceWorld(
          legacyHarness
            ? createWorld(`${mode}${d.faction}`)
            : createCampaign(`${mode}${d.faction ?? 0}`, 400, {
                custom: readCreator(document),
                seat:
                  d.action === "startFreeSeat"
                    ? { id: $("freeSeat").value }
                    : null,
                modules: modulePacks,
                autonomy:
                  modulePacks &&
                  new URLSearchParams(location.search).get("ai") === "shadow"
                    ? { mode: "shadow" }
                    : false,
                governance:
                  new URLSearchParams(location.search).get("governance") ===
                  "1",
              }),
        );
      } catch (error) {
        startingCampaign = false;
        toast(error.message);
        return;
      }
      selected =
        world.settlements.find((s) => canManage(world, world.player, s))?.id ||
        person(world, world.player)?.homeEstateId ||
        world.settlements[0].id;
      tab = "estate";
      moving = null;
      spectating = false;
      resetCommands();
      map.setMode("political");
      closeModal();
      persist();
      map.reset();
      map.focus(selected);
      setPanel("map");
      toast("새 캠페인이 시작되었습니다.");
      startingCampaign = false;
      break;
    }
    case "exportModulesBackup":
    case "exportGovernmentBackup":
    case "exportUpgrade":
    case "exportPrevious": {
      try {
        const raw = world.people
          ? await readIntegratedBackup(
              d.action === "exportModulesBackup"
                ? "before-modules"
                : d.action === "exportGovernmentBackup"
                  ? "before-governance"
                  : d.action === "exportUpgrade"
                    ? "before-v07"
                    : "before-new",
            )
          : d.action === "exportUpgrade"
            ? await readUpgradeBackup()
            : await readCampaignBackup();
        if (!raw) return toast("이전 캠페인 백업이 없습니다.");
        const url = URL.createObjectURL(
          new Blob([raw], { type: "application/json" }),
        );
        const link = document.createElement("a");
        link.href = url;
        link.download =
          d.action === "exportModulesBackup"
            ? "dynasties-before-modules.json"
            : d.action === "exportGovernmentBackup"
              ? "dynasties-before-governance.json"
              : d.action === "exportUpgrade"
                ? "dynasties-before-v5.json"
                : "dynasties-before-new-campaign.json";
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch {
        toast("이전 캠페인 백업을 읽지 못했습니다.");
      }
      break;
    }
    case "continueCampaign":
      if (await $("loadBtn").onclick()) {
        closeModal();
        map.focus(selected);
      }
      break;
    case "selectTile":
      map.focus(d.tile);
      pickTile(d.tile);
      break;
    case "tileEstate":
      selected = d.estate;
      constructionTileId = null;
      setPanel("estate");
      break;
    case "buildHere": {
      const t = tile(world, d.tile);
      selected = t.estateId;
      constructionTileId = t.id;
      setPanel("estate");
      break;
    }
    case "slot": {
      const i = +d.index,
        b = buildingAt(s, i);
      if (b && BUILDINGS[b.type].governmentOnly) {
        modal(
          `${BUILDINGS[b.type].name} · ${b.level}단계`,
          `<p>공공 시설의 증축은 영지의 내정 공역에서 진행합니다. 월 유지비 ${BUILDINGS[b.type].upkeep * b.level}금.</p><button class="danger" data-action="demolish" data-index="${i}">철거 (환불 없음)</button>`,
        );
        break;
      }
      if (b)
        modal(
          `${BUILDINGS[b.type].name} · ${b.level}단계`,
          `<p class="modal-sub">증축 비용 ${Math.round(BUILDINGS[b.type].cost * (b.level + 1) * (faction(ownerFaction(world, owner)).development || 1) * (b.type === "administration" ? faction(ownerFaction(world, owner)).admin || 1 : 1))}금 · 목재 ${(b.level + 1) * 15} · 석재 ${(b.level + 1) * 10}<br>유지비 ${BUILDINGS[b.type].upkeep * b.level}금/월</p>${BUILDINGS[b.type].governmentOnly ? "<p>공공 시설의 증축은 영지의 내정 공역에서 진행합니다.</p>" : `<button class="primary" data-action="build" data-type="${b.type}" data-index="${i}">다음 단계 증축</button>`} <button class="danger" data-action="demolish" data-index="${i}">철거 (환불 없음)</button>`,
        );
      else
        modal(
          "새로운 시설 건설",
          `<p class="modal-sub">일반 건설 슬롯은 발전 단계와 관계없이 영지 전체 네 칸입니다. 실제 육각 타일의 지형·산지와 직할 자원 조건을 확인하세요.</p><div class="modal-buildings">${Object.entries(
            BUILDINGS,
          )
            .filter(([, b]) => !b.governmentOnly)
            .map(
              ([id, b]) =>
                `<button data-action="build" data-index="${i}" data-type="${id}">${icons[id]} ${b.name}<small>${Math.round(b.cost * (faction(ownerFaction(world, owner)).development || 1) * (id === "administration" ? faction(ownerFaction(world, owner)).admin || 1 : 1))}금 · ${b.turns}개월 · 월 유지 ${b.upkeep}<br>목재 15 · 석재 10${b.deposit ? ` · 현지 ${(b.deposits || [b.deposit]).map((r) => RESOURCE_NAMES[r]).join("·")} 중 하나 필요` : b.direct ? ` · 직할 ${RESOURCE_NAMES[b.direct]} 산지 필요` : b.coast ? " · 해안/수운 필요" : ""}</small></button>`,
            )
            .join("")}</div>`,
        );
      break;
    }
    case "build": {
      const result = build(
        world,
        owner,
        selected,
        +d.index,
        d.type,
        constructionTileId,
      );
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
        recruit(
          world,
          owner,
          selected,
          d.type,
          +($("trainCount")?.value || 100),
        ),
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
      pendingDestination = null;
      selectedArmy = d.army;
      map.setArmy(d.army);
      map.setMode("military");
      setPanel("map");
      toast(
        "지도에서 목적지를 선택하세요. 같은 세력·동맹 영지를 거쳐 이동할 수 있습니다.",
      );
      break;
    case "confirmMarch": {
      const result = move(world, owner, moving, pendingDestination);
      if (result.ok) {
        moving = null;
        pendingDestination = null;
        closeModal();
      }
      action(result, "행군 명령을 내렸습니다. 다음 달부터 이동합니다.");
      break;
    }
    case "clearArmy":
      moving = null;
      selectedArmy = null;
      map.setArmy(null);
      refresh();
      break;
    case "armyManage":
      selected = army(world, d.army).location;
      selectedArmy = d.army;
      setPanel("army");
      break;
    case "selectArmy":
      pickArmy(d.army);
      map.focus(selected);
      break;
    case "splitArmy": {
      const result = detach(world, owner, d.army, [...selectedUnits]);
      selectedUnits.clear();
      action(result, "부대를 분리했습니다.");
      break;
    }
    case "mergeArmy": {
      const a = army(world, d.army),
        targets = world.armies.filter(
          (b) =>
            b.id !== a.id &&
            b.owner === owner &&
            b.location === a.location &&
            !b.order &&
            b.units.length,
        );
      modal(
        "군대 합류",
        targets.length
          ? targets
              .map(
                (b) =>
                  `<button class="wide" data-action="confirmMerge" data-from="${a.id}" data-to="${b.id}">${commander(world, b.commander).name}의 군대 ${strength(b)}명에 합류</button>`,
              )
              .join("")
          : '<p class="modal-sub">같은 장소에 정지한 다른 직속 군대가 없습니다. 먼저 일부 부대를 분리하거나 다른 군대를 이동시키세요.</p>',
      );
      break;
    }
    case "confirmMerge": {
      const result = mergeArmies(world, owner, d.from, d.to);
      if (result.ok) closeModal();
      action(result, "군대가 합류했습니다.");
      break;
    }
    case "cancelMarch":
      {
        const result = cancelMarch(world, owner, d.army);
        pendingDestination = null;
        moving = null;
        action(
          result,
          result.finishingLeg
            ? "현재 구간 도착 후 정지합니다. 이후 행군을 취소했습니다."
            : "이동 명령을 취소했습니다.",
        );
      }
      break;
    case "openDiplomacy":
      setPanel("diplomacy");
      break;
    case "demobilize": {
      for (const a of world.armies.filter((a) => a.owner === owner))
        for (const u of [...a.units])
          if (u.type === "militia") disband(world, owner, a.id, u.id);
      action({ ok: true }, "소집된 향병을 해산했습니다.");
      break;
    }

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
    case "truce":
    case "alliance":
      action(
        diplomacy(world, owner, d.to, d.action),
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
    case "continueBattleMonth": {
      if (!tacticalWaiting(world.pendingBattle)) break;
      const result = nextTurn(world);
      if (!result.ok) toast(result.error);
      persist();
      refresh();
      handlePeoplePause();
      battleHUD();
      break;
    }
    case "tacticalZoomIn":
      battleRenderer.tactical.zoom(1.3);
      break;
    case "tacticalZoomOut":
      battleRenderer.tactical.zoom(1 / 1.3);
      break;
    case "tacticalSound": {
      const enabled = await battleRenderer.tactical.toggleSound(
        world.pendingBattle,
      );
      $("tacticalSound").textContent = enabled ? "소리 끄기" : "소리 켜기";
      if (battleRenderer.tactical.status.audio.error)
        toast(battleRenderer.tactical.status.audio.error);
      break;
    }
    case "acceptBattle":
      acceptResult();
      break;
  }
});
document.addEventListener("change", async (e) => {
  if (e.target.dataset.selectUnit) {
    if (e.target.checked) selectedUnits.add(e.target.dataset.selectUnit);
    else selectedUnits.delete(e.target.dataset.selectUnit);
    return;
  }
  if (e.target.id === "buildSiteSelect") {
    constructionTileId = e.target.value || null;
    return;
  }
  if (e.target.id !== "importFile" || !e.target.files[0]) return;
  try {
    replaceWorld(
      legacyHarness
        ? deserialize(await e.target.files[0].text())
        : deserializeCampaign(await e.target.files[0].text()),
    );
    spectating = false;
    resetCommands();
    selected = preferredHolding(world);
    closeModal();
    persist();
    refresh();
    handleBattles();
    toast("저장 파일을 가져왔습니다.");
  } catch (error) {
    toast(`파일 이전 실패: ${error.message}`);
  }
});
$("turnBtn").onclick = () => {
  action(nextTurn(world), "한 달이 지났습니다.");
  handleBattles();
};
$("saveBtn").onclick = async () => {
  if (await persist()) toast("현재 캠페인을 저장했습니다.");
};
$("loadBtn").onclick = async () => {
  try {
    const saved = legacyHarness ? load() : await loadCampaign();
    if (!saved) return toast("저장된 캠페인이 없습니다.");
    replaceWorld(saved);
    spectating = false;
    resetCommands();
    selected = preferredHolding(world);
    map.setMode(world.view?.mode || "political");
    refresh();
    handleBattles();
    toast("저장한 캠페인을 불러왔습니다.");
    return true;
  } catch (error) {
    toast(`저장 이전 실패: ${error.message}`);
    return false;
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
$("homeFocus").onclick = () => map.focus(ownHoldings()[0]?.id || selected);
$("panelClose").onclick = () => setPanel("map");
$("holdingSelect").onchange = (e) => {
  selected = e.target.value;
  selectedUnits.clear();
  map.focus(selected);
  refresh();
};
$("gameNav").onclick = (e) => {
  const b = e.target.closest("[data-nav]");
  if (b) setPanel(b.dataset.nav);
};
document.querySelectorAll("[data-mode]").forEach(
  (b) =>
    (b.onclick = () => {
      map.setMode(b.dataset.mode);
      refresh();
    }),
);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("modal").open && !$("battleDialog").open)
    setPanel("map");
});
$("spectateBtn").onclick = () => {
  spectating = !spectating;
  refresh();
};
setInterval(() => {
  if (
    campaignActive &&
    spectating &&
    !document.hidden &&
    !world.pendingBattle &&
    !$("modal").open
  ) {
    nextTurn(world);
    persist();
    refresh();
    handleBattles();
  }
}, 6000);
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
    if (!b.finished) {
      persist();
      refresh();
      return;
    }
    applyBattle(world, b);
    findEngagement(world);
  }
  persist();
  refresh();
}
function acceptResult() {
  const b = world.pendingBattle;
  if (!b?.finished) return;
  applyBattle(world, b);
  $("battleDialog").close();
  persist();
  refresh();
  findEngagement(world);
  handleBattles();
}
function inspectText(u) {
  return `${UNITS[u.type].name} · ${u.strength}명 · ${stateName(u.state)} | 사기 ${Math.floor(u.morale)} · 피로 ${Math.floor(u.fatigue)} · 결속 ${Math.floor(u.cohesion)} · 탄약 ${u.ammo} · 경험 ${Math.floor(u.experience)}`;
}
function battleHUD() {
  const b = world.pendingBattle;
  if (!b) return;
  $("tacticalControls").hidden = !b.tactical;
  const waiting = tacticalWaiting(b);
  const s = settlement(world, b.location);
  $("battleTitle").textContent = `${s.name}의 전투 · ${terrainName(b.terrain)}`;
  const totals = [0, 1].map((side) =>
    b.units.filter((u) => u.side === side).reduce((n, u) => n + u.strength, 0),
  );
  $("battleScore").innerHTML =
    `<b style="color:${faction(b.sides[0].faction).color}">${faction(b.sides[0].faction).name} · ${b.sides[0].commander.name} ${fmt(totals[0])}명</b><span>${b.time.toFixed(1)}초 ${b.tactical ? `· 전투 ${b.tactical.turn.index}월차${waiting ? " · 양군 교전 지속" : ""}` : "/ 150초"}</span><b style="color:${faction(b.sides[1].faction).color}">${fmt(totals[1])}명 ${b.sides[1].commander.name} · ${faction(b.sides[1].faction).name}</b>`;
  const bottom = $("battleBottom");
  const view = `${b.id}:${b.finished ? "finished" : waiting ? "waiting" : "active"}`;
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
        )}</div></div><button class="primary" data-action="acceptBattle">${spectating ? "3초 후 자동 복귀 · 즉시 반영" : "결과 반영 · 복귀"}</button>`;
  } else if (waiting) {
    if (bottom.dataset.view !== view)
      bottom.innerHTML =
        '<span>양군이 남아 있어 승패 미정입니다. 실제 캠페인의 경제·생애를 한 달 진행한 뒤 같은 전투를 이어갑니다.</span><button data-action="continueBattleMonth">다음 달 전투 계속</button>';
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
  const u = battleRenderer.inspect(battleView(b), e.offsetX, e.offsetY);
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
    if (
      !paused &&
      !b.finished &&
      !world.encounters?.pending &&
      !world.people?.heirChoices &&
      !pendingGovernment(world)
    ) {
      battleAccumulator += dt * speed;
      while (battleAccumulator >= STEP) {
        stepBattle(b);
        battleAccumulator -= STEP;
      }
    }
    battleRenderer.draw(battleView(b));
    battleRenderer.tactical.soundUpdate(b, {
      speed,
      paused:
        paused ||
        b.finished ||
        !!world.encounters?.pending ||
        !!world.people?.heirChoices ||
        !!pendingGovernment(world),
      hidden: document.hidden,
    });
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
  } else
    battleRenderer.tactical.soundUpdate(b, {
      speed,
      paused: true,
      hidden: true,
    });
  if (b?.finished && $("battleDialog").open && spectating && !paused) {
    if (automaticResultId !== b.id) {
      automaticResultId = b.id;
      automaticResultAt = now;
    } else if (now - automaticResultAt >= 3000) acceptResult();
  }
  requestAnimationFrame(frame);
}
// Visibility suspension prevents background catch-up bursts on mobile Safari.
document.addEventListener("visibilitychange", () => {
  lastTime = performance.now();
  battleAccumulator = 0;
  automaticResultAt = performance.now();
  persist();
});
$("modal").addEventListener("cancel", (e) => {
  if (!campaignActive) e.preventDefault();
});
assets.onChange(() => paintUIAssets());
initializeAssets();
if (
  new URLSearchParams(location.search).get("ui") === "council" &&
  !legacyHarness
) {
  const { mountCourtShell } = await import("./court-shell.js?v=0.8.0");
  courtShell = mountCourtShell({
    world: () => world,
    active: () => campaignActive,
    legacyPanel: () => nav,
    legacy: setPanel,
    select(id) {
      selected = id;
      map.focus(id);
      refresh();
    },
    inspect(id) {
      inspectedPersonId = id;
    },
    pause() {
      spectating = false;
      refresh();
    },
    pending: handlePeoplePause,
    beforeGovernance: () => backupBeforeGovernance(world),
    beforeModules: () => backupBeforeModules(world),
    changed() {
      syncTerritory(world);
      persist();
      refresh();
    },
    toast,
  });
  $("realmBadge").setAttribute("role", "button");
  $("realmBadge").setAttribute("tabindex", "0");
  $("realmBadge").setAttribute("aria-label", "플레이어 인물 상세");
  $("realmBadge").onclick = () => courtShell.navigate("person", world.player);
  $("realmBadge").onkeydown = (e) => {
    if (["Enter", " "].includes(e.key)) {
      e.preventDefault();
      courtShell.navigate("person", world.player);
    }
  };
}
setPanel("map");
requestAnimationFrame(frame);
// Boot always offers New / Continue. A stored war is never silently activated
// as if it were the initial state of a new campaign.
openStart();
if (new URLSearchParams(location.search).has("test"))
  window.__game = {
    get world() {
      return world;
    },
    setWorld(w) {
      replaceWorld(w);
      selected = preferredHolding(w);
      refresh();
    },
    select(id) {
      selected = id;
      refresh();
    },
    setPanel,
    pauseWorld() {
      spectating = false;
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
    get tacticalStatus() {
      return battleRenderer.tactical.status;
    },
  };

$("modeToggle").onclick = () => {
  const el = document.querySelector(".map-modes");
  el.classList.toggle("collapsed");
  $("modeToggle").setAttribute(
    "aria-expanded",
    String(!el.classList.contains("collapsed")),
  );
};

function handlePeoplePause() {
  if (!world.people || !campaignActive) return;
  const heir = world.people.heirChoices,
    event = visibleEncounter(world),
    government = pendingGovernment(world),
    dialog = $("encounterDialog");
  if (!heir && !event && !government) return;
  spectating = false;
  if (heir) {
    $("encounterContent").innerHTML =
      `<h2>가문의 다음 장</h2><p>사망과 재산·관직 상속은 이미 실제 세계에 반영되었습니다. 이어갈 인물을 선택하세요.</p>${heir.options
        .filter((id) => person(world, id)?.alive)
        .map(
          (id) =>
            `<button data-action="chooseHeir" data-person="${id}">${esc(person(world, id).name)}</button>`,
        )
        .join("")}<button data-action="observeHeir">관찰자로 계속</button>`;
  } else if (event)
    $("encounterContent").innerHTML =
      `<h2>${esc(event.title)}</h2><p>${esc(event.scene)}</p>${event.source ? `<p class="rule-note">역사 기반 원고 · ${esc(event.source.fact)} <a href="${esc(event.source.url)}" target="_blank" rel="noopener">출처</a></p>` : ""}${event.choices.map((ch) => `<button data-action="resolveEncounter" data-encounter="${event.id}" data-choice="${ch.id}" ${ch.available ? "" : "disabled"}>${esc(ch.label)}${ch.error ? `<small>${esc(ch.error)}</small>` : ""}${ch.followUp ? "<small>후속 사건 있음</small>" : ""}</button>`).join("")}`;
  if (!heir && !event && government) {
    const revision = world.governance.revision,
      d = government.dispute;
    $("encounterContent").innerHTML =
      `<h2>내정 청원 · ${esc(settlement(world, d.estateId)?.name)}</h2><p>${d.reasons.map(esc).join(" / ")}</p><p>선택 전에는 월이 진행되지 않습니다.</p>${government.choices.map((ch) => `<button data-action="resolveGovernment" data-dispute="${esc(d.id)}" data-choice="${ch.id}" data-government-revision="${revision}" data-command-id="government-decision:${esc(world.player)}:${revision}:${ch.id}">${esc(ch.label)}</button>`).join("")}`;
  }
  if (!dialog.open) dialog.showModal();
}
$("encounterDialog").addEventListener("cancel", (e) => e.preventDefault());
document.addEventListener("input", (e) => {
  if (e.target.id === "tacticalVolume")
    battleRenderer.tactical.setVolume(Number(e.target.value) / 100);
  if (e.target.id === "tacticalEffects")
    battleRenderer.tactical.effects(Number(e.target.value));
  if (e.target.id === "traitSearch") {
    const q = e.target.value.toLowerCase();
    document
      .querySelectorAll("[data-trait-row]")
      .forEach(
        (row) => (row.hidden = !row.dataset.traitRow.toLowerCase().includes(q)),
      );
  }
  if (
    e.target.matches("[data-custom-trait],[data-custom-skill],#customCheat")
  ) {
    const data = readCreator(document);
    const total =
      (data?.traits || []).reduce(
        (n, id) => n + (TRAITS.find((t) => t.id === id)?.cost || 0),
        0,
      ) +
      Object.values(data?.skills || {}).reduce(
        (n, v) => n + Math.max(0, v - 40),
        0,
      );
    if ($("creatorCost"))
      $("creatorCost").textContent =
        `${total} / 100 포인트 · 특성 ${data?.traits.length || 0}개 · ${data?.cheat ? "치트 ON" : "치트 OFF"}`;
  }
});
