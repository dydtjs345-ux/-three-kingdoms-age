// Campaign commands shared by player UI and AI. No resource/population duplication.
import { army, settlement, ownerFaction, sameRealm } from "./world.js?v=0.2";
import { commander, atWar, allied } from "./characters.js?v=0.2";
const fail = (error) => ({ ok: false, error });
export function assignCommander(w, owner, id, characterId) {
  const a = army(w, id),
    c = commander(w, characterId);
  if (
    !a ||
    a.owner !== owner ||
    !c?.alive ||
    c.faction !== ownerFaction(w, owner) ||
    w.pendingBattle
  )
    return fail("소유한 군대와 같은 세력의 생존 지휘관이 필요합니다.");
  a.commander = characterId;
  return { ok: true };
}
export function detach(w, owner, id, unitIds) {
  const a = army(w, id),
    ids = new Set(unitIds);
  if (
    !a ||
    a.owner !== owner ||
    a.order ||
    w.pendingBattle ||
    !ids.size ||
    ids.size >= a.units.length ||
    [...ids].some((id) => !a.units.some((u) => u.id === id))
  )
    return fail(
      "정지한 군대에서 일부 부대를 선택하세요. 최소 한 부대는 남겨야 합니다.",
    );
  const other = {
    id: `a${w.nextId++}`,
    name: "분견대",
    owner,
    commander: a.commander,
    location: a.location,
    order: null,
    units: a.units.filter((u) => ids.has(u.id)),
  };
  a.units = a.units.filter((u) => !ids.has(u.id));
  w.armies.push(other);
  w.log.unshift(
    `${settlement(w, a.location).name}: ${other.units.length}개 부대 분리`,
  );
  return { ok: true, armyId: other.id };
}
export function mergeArmies(w, owner, from, to) {
  const a = army(w, from),
    b = army(w, to);
  if (
    !a ||
    !b ||
    a === b ||
    a.owner !== owner ||
    b.owner !== owner ||
    a.location !== b.location ||
    a.order ||
    b.order ||
    w.pendingBattle
  )
    return fail("같은 장소에서 정지한 직속 군대끼리만 합류할 수 있습니다.");
  b.units.push(...a.units);
  w.armies = w.armies.filter((x) => x !== a);
  w.log.unshift(`${settlement(w, b.location).name}: 군대 합류`);
  return { ok: true, armyId: b.id };
}
export function routeTo(w, owner, from, to) {
  if (!settlement(w, from) || !settlement(w, to) || from === to) return null;
  const f = ownerFaction(w, owner),
    queue = [[from]],
    seen = new Set([from]);
  for (let i = 0; i < queue.length; i++) {
    const path = queue[i],
      last = settlement(w, path.at(-1));
    for (const n of last.neighbors) {
      if (seen.has(n)) continue;
      const s = settlement(w, n),
        tf = ownerFaction(w, s.owner),
        friendly = sameRealm(w, owner, s.owner) || allied(w, f, tf);
      if (!friendly && !(n === to && atWar(w, f, tf))) continue;
      const next = [...path, n];
      if (n === to) return next.slice(1);
      seen.add(n);
      queue.push(next);
    }
  }
  return null;
}
export function cancelMarch(w, owner, id) {
  const a = army(w, id);
  if (!a || a.owner !== owner || w.pendingBattle)
    return fail("이동 명령 취소 불가");
  a.order = null;
  return { ok: true };
}
