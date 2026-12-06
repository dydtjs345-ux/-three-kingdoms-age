import { faction, UNITS, BUILDINGS } from "./data.js";
import {
  random,
  commander,
  atWar,
  relation,
  succession,
} from "./characters.js";
import {
  army,
  settlement,
  ownerFaction,
  strength,
  sameRealm,
  availablePopulation,
} from "./world.js";
import { economyTurn, build, fortify, fail, trade } from "./economy.js";
import { recruit, recruitmentTurn, hireMercenary } from "./recruitment.js";
import { createBattle } from "./battle.js";
export function move(w, owner, armyId, to) {
  const a = army(w, armyId),
    s = a && settlement(w, a.location),
    target = settlement(w, to);
  if (
    !a ||
    a.owner !== owner ||
    !strength(a) ||
    !s.neighbors.includes(to) ||
    w.pendingBattle
  )
    return fail("인접한 거점으로만 이동 가능합니다.");
  if (a.retreatUntil >= w.turn) return fail("패전 후 재편 중입니다.");
  if (
    !sameRealm(w, owner, target.owner) &&
    !atWar(w, ownerFaction(w, owner), ownerFaction(w, target.owner))
  )
    return fail("먼저 전쟁을 선포하세요.");
  const distance = Math.hypot(s.x - target.x, s.y - target.y),
    f = faction(ownerFaction(w, owner));
  a.order = {
    to,
    remaining: Math.max(1, Math.ceil(distance / (175 * (f.movement || 1)))),
  };
  return { ok: true };
}
export function capture(w, s, owner) {
  const previous = s.owner;
  s.owner = owner;
  s.siege = null;
  s.unrest = 25;
  w.log.unshift(`${commander(w, owner).name}: ${s.name} 점령`);
  relation(w, previous, owner, -15);
}
export function findEngagement(w) {
  if (w.pendingBattle) return w.pendingBattle;
  for (const s of w.settlements) {
    const all = w.armies.filter(
      (a) =>
        a.location === s.id && strength(a) > 0 && !(a.retreatUntil >= w.turn),
    );
    const attacker = all.find(
      (a) =>
        !sameRealm(w, a.owner, s.owner) &&
        atWar(w, ownerFaction(w, a.owner), ownerFaction(w, s.owner)),
    );
    if (!attacker) continue;
    const af = ownerFaction(w, attacker.owner),
      attackers = all.filter((a) => ownerFaction(w, a.owner) === af),
      defenders = all.filter((a) => atWar(w, af, ownerFaction(w, a.owner)));
    if (defenders.length) {
      w.pendingBattle = createBattle(w, attackers, defenders, s.id);
      return w.pendingBattle;
    }
    if (s.fort.level > 0) {
      if (!s.siege || s.siege.owner !== attacker.owner) {
        s.siege = {
          owner: attacker.owner,
          progress: 0,
          required: s.fort.level * 2 + 1,
        };
        w.log.unshift(`${s.name} 포위 시작: 성곽은 즉시 함락되지 않습니다.`);
      }
    } else capture(w, s, attacker.owner);
  }
  return null;
}
function siegeTurn(w) {
  for (const s of w.settlements.filter((s) => s.siege)) {
    const besiegers = w.armies.filter(
      (a) =>
        a.location === s.id && a.owner === s.siege.owner && strength(a) > 0,
    );
    if (!besiegers.length) {
      s.siege = null;
      continue;
    }
    const n = besiegers.reduce((n, a) => n + strength(a), 0),
      cost = Math.ceil(n * 0.15);
    const supply =
      settlement(w, besiegers[0].units.find((u) => !u.merc)?.home) || s;
    if (supply.owner !== s.siege.owner || supply.stock.grain < cost) {
      w.log.unshift(`${s.name} 포위군 보급 부족`);
      continue;
    }
    supply.stock.grain -= cost;
    s.siege.progress += n >= 100 ? 1 : 0;
    if (s.siege.progress >= s.siege.required) capture(w, s, s.siege.owner);
  }
}
export function aiTurn(w) {
  for (const c of w.characters.filter(
    (c) =>
      c.alive &&
      c.id !== w.player &&
      w.settlements.some((s) => s.owner === c.id),
  )) {
    const own = w.settlements.filter((s) => s.owner === c.id);
    for (const s of own) {
      const a = w.armies.find(
          (a) => a.owner === c.id && a.location === s.id && strength(a) > 0,
        ),
        threat = s.neighbors.some(
          (n) => !sameRealm(w, settlement(w, n).owner, c.id),
        );
      const needs = s.stock.grain < 250;
      if (needs && c.treasury > 600) trade(w, c.id, s.id, "grain", 200);
      if (
        c.treasury > 1800 &&
        s.manpower >= 100 &&
        (!a || strength(a) < (threat ? 500 : 300))
      ) {
        const unique = Object.keys(UNITS).find(
          (t) => UNITS[t].tradition === c.traditions[0],
        );
        const candidates = [
          unique,
          s.natural.includes("horses") ? "lightCav" : "spear",
          "archer",
          "light",
        ].filter(Boolean);
        for (const t of candidates) if (recruit(w, c.id, s.id, t).ok) break;
      }
      if (!s.queue && c.treasury > 2500) {
        const empty = s.slots.findIndex((b) => !b);
        if (empty >= 0) {
          const candidates = needs
            ? ["farm"]
            : s.natural.includes("iron")
              ? ["mine", "market"]
              : s.natural.includes("horses")
                ? ["pasture", "market"]
                : ["lumber", "market"];
          for (const b of candidates)
            if (build(w, c.id, s.id, empty, b).ok) break;
        } else if (threat && s.fort.level < 2) fortify(w, c.id, s.id);
      }
    }
    for (const a of w.armies.filter(
      (a) => a.owner === c.id && strength(a) >= 200 && !a.order,
    )) {
      const s = settlement(w, a.location);
      if (s.siege?.owner === c.id) continue;
      const targets = s.neighbors
        .map((n) => settlement(w, n))
        .filter(
          (t) =>
            !sameRealm(w, c.id, t.owner) &&
            atWar(w, c.faction, ownerFaction(w, t.owner)),
        );
      targets.sort((x, y) => {
        const power = (t) =>
          w.armies
            .filter((z) => z.location === t.id && !sameRealm(w, z.owner, c.id))
            .reduce((n, z) => n + strength(z), 0) +
          t.fort.level * 65;
        return power(x) - power(y);
      });
      const t = targets[0],
        def = t
          ? w.armies
              .filter(
                (z) => z.location === t.id && !sameRealm(w, z.owner, c.id),
              )
              .reduce((n, z) => n + strength(z), 0)
          : Infinity;
      if (
        t &&
        strength(a) > def * (c.personality === "대담" ? 0.85 : 1.2) &&
        random(w) < 0.6
      )
        move(w, c.id, a.id, t.id);
      // Consolidate reserves toward a border if no local target.
      if (!t && random(w) < 0.2) {
        const friendly = s.neighbors
          .map((n) => settlement(w, n))
          .find(
            (t) =>
              t.owner === c.id &&
              t.neighbors.some(
                (n) => !sameRealm(w, settlement(w, n).owner, c.id),
              ),
          );
        if (friendly) move(w, c.id, a.id, friendly.id);
      }
    }
    // An actual rebellion hook: low directional liege relation + unrest can break allegiance.
    if (
      c.liege &&
      (w.relations[`${c.id}>${c.liege}`] || 0) < -60 &&
      own.some((s) => s.unrest > 50)
    ) {
      c.liege = null;
      w.log.unshift(`${c.name}: 봉신 계약 파기 (독립 영주)`);
    }
  }
}
export function nextTurn(w, { ai = true } = {}) {
  if (w.pendingBattle) return fail("전투를 먼저 마쳐야 합니다.");
  if (ai) aiTurn(w);
  w.turn++;
  w.month++;
  if (w.month > 12) {
    w.month = 1;
    w.year++;
  }
  economyTurn(w);
  recruitmentTurn(w);
  succession(w);
  for (const a of w.armies)
    if (a.order && --a.order.remaining <= 0) {
      a.previousLocation = a.location;
      a.location = a.order.to;
      a.order = null;
    }
  siegeTurn(w);
  findEngagement(w);
  for (const s of w.settlements) {
    s.unrest = Math.max(0, s.unrest - 1);
    s.manpower = Math.min(s.manpower, availablePopulation(w, s));
  }
  w.log = w.log.slice(0, 80);
  const holdings = w.settlements.filter(
    (s) => ownerFaction(w, s.owner) === ownerFaction(w, w.player),
  ).length;
  if (holdings === 24 && !w.ended) {
    w.ended = true;
    w.log.unshift(
      "모든 거점 통일! 왕조의 새 시대가 열렸습니다. 계속 플레이할 수 있습니다.",
    );
  }
  return { ok: true };
}
