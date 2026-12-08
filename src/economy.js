import { BUILDINGS, PRICE, UNITS, faction } from "./data.js?v=0.2-terrain-1";
import { commander, atWar } from "./characters.js?v=0.2-terrain-1";
import { armyAt, availablePopulation, ownerFaction } from "./world.js?v=0.2-terrain-1";
export const fail = (error) => ({ ok: false, error });
export const directSource = (w, owner, r) =>
  w.settlements.some((s) => s.owner === owner && s.natural.includes(r));
export function build(w, owner, id, slot, type) {
  const s = w.settlements.find((s) => s.id === id),
    c = commander(w, owner),
    b = BUILDINGS[type];
  if (!s || s.owner !== owner || !b)
    return fail("직할령에서만 건설할 수 있습니다.");
  if (s.queue) return fail("이미 공사 중입니다.");
  if (!Number.isInteger(slot) || slot < 0 || slot >= 4)
    return fail("일반 건물은 정확히 네 칸입니다.");
  const prev = s.slots[slot];
  if (prev && prev.type !== type) return fail("기존 건물을 먼저 철거하세요.");
  const level = (prev?.level || 0) + 1;
  if (level > 5) return fail("최대 5단계입니다.");
  const source =
    prev?.resource ||
    b.deposits?.find((r) => s.natural.includes(r)) ||
    b.deposit;
  if (b.deposit && !s.natural.includes(source))
    return fail(`현지 ${b.deposit} 산지가 필요합니다.`);
  if (b.direct && !directSource(w, owner, b.direct))
    return fail(
      "직접 소유한 영지의 원천 자원이 필요합니다. 수입·봉신 자원은 불가합니다.",
    );
  if (b.coast && !s.coast)
    return fail("해안·가항 하천에만 건설할 수 있습니다.");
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
  if (!s || s.owner !== owner || s.queue || slot < 0 || slot > 3)
    return fail("공사 중이거나 권한이 없습니다.");
  s.slots[slot] = null;
  return { ok: true };
}
export function fortify(w, owner, id) {
  const s = w.settlements.find((s) => s.id === id),
    c = commander(w, owner);
  if (!s || s.owner !== owner || s.queue)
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
    s.owner !== owner ||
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
    (amount < 0 && s.stock[resource] < -amount)
  )
    return fail("금 또는 재고 부족");
  c.treasury -= money;
  s.stock[resource] += amount;
  return { ok: true };
}
export function incomePreview(w, s) {
  const c = commander(w, s.owner),
    f = faction(c.faction),
    market = s.slots.find((b) => b?.type === "market")?.level || 0,
    admin = s.slots.find((b) => b?.type === "administration")?.level || 0;
  return Math.floor(
    s.population * 0.018 + market * 40 * (f.trade || 1) + admin * 22,
  );
}
export function upkeep(w, owner) {
  let total = 0;
  const c = commander(w, owner),
    f = faction(c.faction);
  const wartime = w.characters.some(
    (other) => other.alive && atWar(w, c.faction, other.faction),
  );
  const price = (type, n, merc) =>
    (((UNITS[type].militia && !wartime ? 0 : UNITS[type].upkeep) * n) / 100) *
    ((UNITS[type].horses ? f.cavUpkeep : 1) || 1) *
    (merc ? f.mercUpkeep || 1 : 1);
  for (const a of w.armies.filter((a) => a.owner === owner))
    for (const u of a.units)
      total += price(u.type, u.strength + u.wounded, u.merc);
  for (const s of w.settlements.filter((s) => s.owner === owner)) {
    for (const q of s.recruitQueue) total += price(q.type, q.count, q.merc);
    for (const b of s.slots) if (b) total += BUILDINGS[b.type].upkeep * b.level;
  }
  return Math.ceil(total);
}
export function economyTurn(w) {
  const seasonal = [0.35, 0.4, 0.7, 1, 1.1, 1.2, 1.1, 1, 2.4, 2, 0.8, 0.4][
    w.month - 1
  ];
  for (const s of w.settlements) {
    const c = commander(w, s.owner),
      f = faction(c.faction);
    if (!c.alive) continue;
    const labor = Math.max(
      0.5,
      1 - ((Math.floor(s.population * 0.1) - s.manpower) / s.population) * 2,
    );
    const production = {
      grain: Math.floor(35 * seasonal * labor * (f.farm || 1)),
    };
    for (const b of s.slots) {
      if (!b) continue;
      const d = BUILDINGS[b.type];
      if (!d.produces) continue;
      const output = b.resource && d.deposits ? b.resource : d.produces;
      if (d.deposit && !s.natural.includes(b.resource || d.deposit)) continue;
      if (d.input) {
        const need = b.level * 5;
        if (s.stock[d.input] < need) continue;
        s.stock[d.input] -= need;
      }
      let amount = d.amount * b.level;
      if (d.produces === "grain") amount *= seasonal * labor * (f.farm || 1);
      if (output === "iron") amount *= f.iron || 1;
      if (output === "horses") amount *= f.horses || 1;
      production[output] = (production[output] || 0) + Math.floor(amount);
      if (b.type === "lumber")
        production.charcoal = (production.charcoal || 0) + 5 * b.level;
      if (b.type === "farm" && s.natural.includes("textile"))
        production.textile = (production.textile || 0) + 5 * b.level;
    }
    for (const [r, n] of Object.entries(production)) s.stock[r] += n;
    s.production = production;
    c.treasury += incomePreview(w, s);
    if (s.queue && --s.queue.remaining <= 0) {
      const q = s.queue;
      if (q.kind === "fort") s.fort.level = q.level;
      else
        s.slots[q.slot] = {
          type: q.type,
          level: q.level,
          resource: q.resource,
        };
      s.queue = null;
      w.log.unshift(`${s.name} 공사 완료`);
    }
    s.manpower = Math.min(s.manpower, availablePopulation(w, s));
  }
  for (const c of w.characters.filter((c) => c.alive)) {
    const pay = upkeep(w, c.id);
    if (c.treasury < pay) {
      c.arrears++;
      c.treasury = 0;
    } else {
      c.treasury -= pay;
      c.arrears = 0;
    }
    if (c.liege && c.treasury > 200) {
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
      s.owner === a.owner || ownerFaction(w, s.owner) === c.faction
        ? s
        : w.settlements.find(
            (h) =>
              h.id === a.units.find((u) => !u.merc)?.home &&
              h.owner === a.owner,
          );
    const short = !depot || depot.stock.grain < demand;
    if (depot) depot.stock.grain = Math.max(0, depot.stock.grain - demand);
    for (const u of a.units) {
      if (short || c.arrears) {
        const dead = Math.min(u.strength, Math.ceil(u.strength * 0.025));
        u.strength -= dead;
        if (!u.merc) {
          const home = w.settlements.find((s) => s.id === u.home);
          home.population = Math.max(0, home.population - dead);
        }
      }
      const recovery = Math.min(u.wounded, Math.ceil(8 * (f.recovery || 1)));
      u.wounded -= recovery;
      u.strength += recovery;
    }
    a.units = a.units.filter((u) => u.strength + u.wounded > 0);
  }
}
