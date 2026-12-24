import { effectiveStat } from "./people-rules.js?v=0.7.0";
import {
  beginGovernmentMonth,
  governmentProductionFactor,
  governmentEstateMonth,
  consumeGovernmentGrain,
  finishGovernmentMonth,
  storeGovernmentGrain,
} from "./governance-economy.js?v=0.7.0";
import { tile } from "./hex.js?v=0.7.0";
import { estateResources, buildSite } from "./territory.js?v=0.7.0";
import { BUILDINGS, PRICE, UNITS, faction } from "./data.js?v=0.7.0";
import { commander, atWar } from "./characters.js?v=0.7.0";
import {
  armyAt,
  availablePopulation,
  ownerFaction,
  canManage,
} from "./world.js?v=0.7.0";
import { militaryUpkeep } from "./forces.js?v=0.7.0";
import {
  slotCapacity,
  estateBuildings,
  buildingAt,
  putBuilding,
} from "./settlements.js?v=0.7.0";
export const fail = (error) => ({ ok: false, error });
export const directSource = (w, owner, r) =>
  w.settlements.some(
    (s) => canManage(w, owner, s) && estateResources(w, s).includes(r),
  );
export function build(w, owner, id, slot, type, requestedTile = null) {
  const s = w.settlements.find((s) => s.id === id),
    c = commander(w, owner),
    b = BUILDINGS[type];
  if (!s || !canManage(w, owner, s) || !b)
    return fail("직할령에서만 건설할 수 있습니다.");
  if (b.governmentOnly)
    return fail("공공 곡창·농기구 공방은 내정 공역 화면에서 건설·증축합니다.");
  if (s.queue) return fail("이미 공사 중입니다.");
  if (
    !Number.isInteger(slot) ||
    slot < 0 ||
    (slot >= slotCapacity(s) && !buildingAt(s, slot))
  )
    return fail("발전 단계의 건축 슬롯 범위를 벗어났습니다.");
  const prev = buildingAt(s, slot);
  const site =
    buildSite(w, s, type, prev?.tileId || requestedTile) ||
    (prev && w.territory ? tile(w, prev.tileId || s.centerTileId) : null);
  if (w.territory && !site)
    return fail("영지 안에 조건을 충족하는 건설 타일이 없습니다.");
  if (prev && prev.type !== type) return fail("기존 건물을 먼저 철거하세요.");
  const level = (prev?.level || 0) + 1;
  if (level > 5) return fail("최대 5단계입니다.");
  const source =
    prev?.resource ||
    b.deposits?.find((r) => estateResources(w, s).includes(r)) ||
    b.deposit;
  if (b.deposit && !estateResources(w, s).includes(source))
    return fail(`현지 ${b.deposit} 산지가 필요합니다.`);
  if (b.direct && !directSource(w, owner, b.direct))
    return fail(
      "직접 소유한 영지의 원천 자원이 필요합니다. 수입·봉신 자원은 불가합니다.",
    );
  if (b.coast && !(w.territory ? site?.waterAccess : s.coast))
    return fail("해안·가항 하천에만 건설할 수 있습니다.");
  if (
    type === "smelter" &&
    !prev &&
    !["charcoal", "timber"].some((r) => directSource(w, owner, r))
  )
    return fail("제련소 신축에는 직할 철과 목재/연료 원천이 필요합니다.");
  if (
    type === "irrigation" &&
    (!(s.coast || s.waterAccess) || s.terrain === "mountain")
  )
    return fail("관개시설은 평야·삼림과 수원이 필요합니다.");
  const gold = Math.round(
    b.cost *
      level *
      (faction(c.faction).development || 1) *
      (type === "administration" ? faction(c.faction).admin || 1 : 1),
  );
  const materials = { timber: 15 * level, stone: 10 * level };
  if (
    c.treasury < gold ||
    Object.entries(materials).some(([r, n]) => s.stock[r] < n)
  )
    return fail("금 또는 목재·석재가 부족합니다.");
  c.treasury -= gold;
  for (const [r, n] of Object.entries(materials)) s.stock[r] -= n;
  s.queue = {
    tileId: site?.id || null,
    kind: "building",
    slot,
    type,
    level,
    resource: source || null,
    remaining: b.turns + level - 1,
  };
  return { ok: true };
}
export function demolish(w, owner, id, slot) {
  const s = w.settlements.find((s) => s.id === id);
  if (
    !s ||
    !canManage(w, owner, s) ||
    s.queue ||
    slot < 0 ||
    (slot >= slotCapacity(s) && !buildingAt(s, slot))
  )
    return fail("공사 중이거나 권한이 없습니다.");
  putBuilding(s, slot, null);
  storeGovernmentGrain(s);
  return { ok: true };
}
export function fortify(w, owner, id) {
  const s = w.settlements.find((s) => s.id === id),
    c = commander(w, owner);
  if (!s || !canManage(w, owner, s) || s.queue)
    return fail("직할령의 공사 대기열이 비어 있어야 합니다.");
  const l = s.fort.level + 1,
    cost = l * 400;
  if (l > 5) return fail("성곽 최대 5단계");
  if (c.treasury < cost || s.stock.stone < l * 25 || s.stock.timber < l * 20)
    return fail("금·석재·목재 부족");
  c.treasury -= cost;
  s.stock.stone -= l * 25;
  s.stock.timber -= l * 20;
  s.queue = { kind: "fort", level: l, remaining: 2 + l };
  return { ok: true };
}
export function trade(w, owner, id, resource, amount) {
  const s = w.settlements.find((s) => s.id === id),
    c = commander(w, owner);
  if (
    !s ||
    !canManage(w, owner, s) ||
    !PRICE[resource] ||
    !Number.isInteger(amount) ||
    !amount
  )
    return fail("거래 불가");
  const mult = faction(c.faction).trade || 1,
    metal = ["iron", "copper", "gold"].includes(resource)
      ? faction(c.faction).metalTrade || 1
      : 1;
  const money =
    amount > 0
      ? Math.ceil(PRICE[resource] * amount * 1.35)
      : Math.floor(PRICE[resource] * amount * mult * metal * 0.75);
  if (
    (amount > 0 && c.treasury < money) ||
    (amount < 0 &&
      s.stock[resource] -
        (resource === "grain" ? s.governance?.reserve || 0 : 0) <
        -amount)
  )
    return fail("금 또는 재고 부족");
  c.treasury -= money;
  if (resource === "grain" && amount > 0) storeGovernmentGrain(s, amount);
  else s.stock[resource] += amount;
  return { ok: true };
}
export function incomePreview(w, s) {
  const c = commander(w, s.owner),
    f = faction(c.faction),
    market = estateBuildings(s).find((b) => b?.type === "market")?.level || 0,
    admin =
      estateBuildings(s).find((b) => b?.type === "administration")?.level || 0;
  return Math.floor(
    (s.population * 0.018 + market * 40 * (f.trade || 1) + admin * 22) *
      (1 + (s.development?.stage || 0) * 0.15) *
      (w.people ? 0.8 + effectiveStat(w, c, "stewardship") / 200 : 1) *
      (s.rebelWithholding ? 0.5 : 1),
  );
}
export function upkeepBreakdown(w, owner) {
  const result = militaryUpkeep(w, owner);
  for (const s of w.settlements.filter((s) => s.owner === owner))
    for (const b of estateBuildings(s))
      if (b) result.buildings += BUILDINGS[b.type].upkeep * b.level;
  result.total = Math.ceil(Object.values(result).reduce((n, v) => n + v, 0));
  return result;
}
export function upkeep(w, owner) {
  return upkeepBreakdown(w, owner).total;
}
export function economyTurn(w) {
  const engagedUnits = new Set(
    w.pendingBattle?.tactical ? w.pendingBattle.units.map((u) => u.id) : [],
  );
  beginGovernmentMonth(w);
  const seasonal = [0.35, 0.4, 0.7, 1, 1.1, 1.2, 1.1, 1, 2.4, 2, 0.8, 0.4][
    w.month - 1
  ];
  for (const s of w.settlements) {
    const c = commander(w, s.owner),
      f = faction(c.faction);
    if (!c.alive) continue;
    const labor = Math.max(
      0.5,
      1 -
        (w.armies
          .flatMap((a) => a.units)
          .filter((u) => u.home === s.id && u.type === "militia")
          .reduce((n, u) => n + u.strength + u.wounded, 0) /
          s.population) *
          2,
    );
    const inputs = {};
    const production = {
      grain: Math.floor(
        35 *
          seasonal *
          labor *
          (f.farm || 1) *
          (w.worldEdition === "expanded-400-v1"
            ? Math.max(0.5, s.population / 4000) *
              (s.natural.includes("grain") ? 1.2 : 0.6)
            : 1),
      ),
    };
    for (const b of estateBuildings(s)) {
      if (!b) continue;
      const d = BUILDINGS[b.type];
      if (!d.produces) continue;
      const output = b.resource && d.deposits ? b.resource : d.produces;
      if (d.deposit && !s.natural.includes(b.resource || d.deposit)) continue;
      if (d.input) {
        const need = b.level * 5;
        if (s.stock[d.input] < need) continue;
        s.stock[d.input] -= need;
        inputs[d.input] = (inputs[d.input] || 0) + need;
      }
      let amount = d.amount * b.level;
      if (w.worldEdition === "expanded-400-v1")
        amount *=
          Math.min(1.5, Math.max(0.5, s.population / 4000)) *
          (1 + (s.development?.stage || 0) * 0.05);
      if (d.produces === "grain") amount *= seasonal * labor * (f.farm || 1);
      if (output === "iron") amount *= f.iron || 1;
      if (output === "horses") amount *= f.horses || 1;
      production[output] = (production[output] || 0) + Math.floor(amount);
      if (b.type === "lumber")
        production.charcoal = (production.charcoal || 0) + 5 * b.level;
      if (b.type === "farm" && s.natural.includes("textile"))
        production.textile = (production.textile || 0) + 5 * b.level;
    }
    if (s.governance) {
      const factor = governmentProductionFactor(w, s);
      for (const r of Object.keys(production))
        production[r] = Math.floor(production[r] * factor);
      governmentEstateMonth(w, s, production, incomePreview(w, s), inputs);
    } else {
      for (const [r, n] of Object.entries(production)) s.stock[r] += n;
      s.production = production;
      const tax = incomePreview(w, s),
        administrator = commander(w, s.administrator);
      s.economy.tax = tax;
      s.economy.food = production.grain || 0;
      const localBudget =
        w.worldEdition === "expanded-400-v1" ? Math.floor(tax * 0.1) : 0;
      s.treasury = (s.treasury || 0) + localBudget;
      if (administrator && administrator.id !== c.id) {
        const salary = Math.floor(tax * 0.25);
        administrator.treasury += salary;
        c.treasury += tax - salary - localBudget;
      } else c.treasury += tax - localBudget;
    }
    if (s.queue && --s.queue.remaining <= 0) {
      const q = s.queue;
      if (q.kind === "fort") {
        s.fort.level = q.level;
        s.defenses.wallLevel = q.level;
      } else
        putBuilding(s, q.slot, {
          tileId: q.tileId || null,
          type: q.type,
          level: q.level,
          resource: q.resource ?? null,
        });
      s.queue = null;
      w.log.unshift(`${s.name} 공사 완료`);
    }
    s.manpower = Math.min(s.manpower, availablePopulation(w, s));
  }
  for (const c of w.characters.filter((c) => c.alive)) {
    let pay = upkeep(w, c.id);
    const publicAccount = w.governance?.courts[c.id];
    if (publicAccount) {
      const paid = Math.min(publicAccount.cash, pay);
      publicAccount.cash -= paid;
      pay -= paid;
      w.governance.month.courts[c.id].legacyMaintenance =
        (w.governance.month.courts[c.id].legacyMaintenance || 0) + paid;
    }
    if (publicAccount)
      w.governance.month.courts[c.id].privateMaintenance = Math.min(
        c.treasury,
        pay,
      );
    if (c.treasury < pay) {
      c.arrears++;
      c.treasury = 0;
    } else {
      c.treasury -= pay;
      c.arrears = 0;
    }
    if (!w.governance && c.liege && c.treasury > 200) {
      const tribute = Math.floor(c.treasury * 0.015);
      c.treasury -= tribute;
      commander(w, c.liege).treasury += tribute;
    }
  }
  for (const a of w.armies) {
    const s = w.settlements.find((s) => s.id === a.location),
      c = commander(w, a.owner),
      f = faction(c.faction);
    const demand = Math.ceil(
      a.units.reduce((n, u) => n + u.strength + u.wounded, 0) *
        0.1 *
        (1.15 - c.logistics / 400) *
        (w.month <= 2 || w.month === 12 ? f.winter || 1 : 1) *
        (s.siege ? 1.3 : 1),
    );
    const depot =
      canManage(w, a.owner, s) || ownerFaction(w, s.owner) === c.faction
        ? s
        : w.settlements.find(
            (h) =>
              h.id === a.units.find((u) => !u.merc)?.home &&
              h.owner === a.owner,
          );
    const short = !depot || depot.stock.grain < demand;
    if (depot) consumeGovernmentGrain(depot, demand, true);
    for (const u of a.units) {
      if (short || c.arrears) {
        const dead = Math.min(u.strength, Math.ceil(u.strength * 0.025));
        u.strength -= dead;
        if (!u.merc) {
          const home = w.settlements.find((s) => s.id === u.home);
          home.population = Math.max(0, home.population - dead);
        }
      }
      const recovery = engagedUnits.has(u.id)
        ? 0
        : Math.min(u.wounded, Math.ceil(8 * (f.recovery || 1)));
      u.wounded -= recovery;
      u.strength += recovery;
    }
    a.units = a.units.filter((u) => u.strength + u.wounded > 0);
  }
  for (const s of w.settlements)
    for (const list of [s.forces.reserve, s.forces.garrison]) {
      for (const u of list) {
        const c = commander(w, u.owner),
          demand = Math.ceil((u.strength + u.wounded) * 0.025),
          short = s.stock.grain < demand;
        consumeGovernmentGrain(s, demand, true);
        if (short || c?.arrears >= 2) {
          const dead = Math.min(u.strength, Math.ceil(u.strength * 0.025));
          u.strength -= dead;
          if (!u.merc)
            settlementHome(w, u.home).population = Math.max(
              0,
              settlementHome(w, u.home).population - dead,
            );
        }
        const recovery = engagedUnits.has(u.id) ? 0 : Math.min(u.wounded, 8);
        u.wounded -= recovery;
        u.strength += recovery;
      }
      for (let i = list.length - 1; i >= 0; i--)
        if (list[i].strength + list[i].wounded <= 0) list.splice(i, 1);
    }
  finishGovernmentMonth(w);
}

function settlementHome(w, id) {
  return w.settlements.find((s) => s.id === id);
}

// Positive: personal money -> estate budget; negative: estate -> personal.
export function transferEstateFunds(w, actor, id, amount) {
  const s = w.settlements.find((s) => s.id === id),
    c = commander(w, actor);
  if (
    !canManage(w, actor, s) ||
    !Number.isInteger(amount) ||
    !amount ||
    (amount > 0 ? c.treasury < amount : (s.treasury || 0) < -amount)
  )
    return fail("관리 권한 또는 이체 금액이 부족합니다.");
  c.treasury -= amount;
  s.treasury = (s.treasury || 0) + amount;
  return { ok: true };
}
