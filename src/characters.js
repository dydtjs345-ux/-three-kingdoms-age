import { faction } from "./data.js";
export function random(w) {
  let t = (w.rng += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  w.rng >>>= 0;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function relation(w, a, b, delta = 0) {
  const key = `${a}>${b}`;
  w.relations[key] = Math.max(
    -100,
    Math.min(100, (w.relations[key] || 0) + delta),
  );
  return w.relations[key];
}
export const stars = (c) =>
  Math.min(10, Math.floor(Math.sqrt(c.experience / 40)));
export function commander(w, id) {
  return w.characters.find((c) => c.id === id);
}
export function succession(w) {
  for (const c of [...w.characters]) {
    if (!c.alive) continue;
    if (w.month === 1) c.age++;
    if (c.age >= 80 && random(w) < 0.04) {
      c.alive = false;
      const heir =
        commander(w, c.children[0]) ||
        commander(w, c.liege) ||
        w.characters.find((x) => x.alive && x.faction === c.faction);
      if (!heir) continue;
      for (const s of w.settlements)
        if (s.owner === c.id) {
          s.owner = heir.id;
          for (const q of s.recruitQueue)
            if (q.owner === c.id) q.owner = heir.id;
        }
      for (const a of w.armies) {
        if (a.owner === c.id) a.owner = heir.id;
        if (a.commander === c.id) a.commander = heir.id;
      }
      heir.treasury += c.treasury;
      c.treasury = 0;
      heir.liege = c.liege === heir.id ? heir.liege : c.liege;
      heir.traditions = [...c.traditions];
      for (const v of w.characters)
        if (v.liege === c.id && v.id !== heir.id) v.liege = heir.id;
      for (const v of w.characters.filter((v) => v.liege === heir.id))
        relation(w, v.id, heir.id, -(faction(c.faction).instability || 0));
      if (w.player === c.id) w.player = heir.id;
      w.log.unshift(`${c.name} 사망. ${heir.name} 계승.`);
    }
  }
}
export function diplomacy(w, from, to, action) {
  const a = commander(w, from),
    b = commander(w, to);
  if (!a || !b || a.faction === b.faction)
    return { ok: false, error: "다른 세력의 영주를 선택하세요." };
  const key = [a.faction, b.faction].sort().join(":");
  if (action === "war") {
    w.wars[key] = true;
    relation(w, to, from, -30);
  } else {
    if (a.treasury < 200) return { ok: false, error: "선물금 200 필요" };
    a.treasury -= 200;
    relation(
      w,
      to,
      from,
      20 + Math.floor(a.charisma / 20) + (faction(a.faction).diplomacy || 0),
    );
    if ((w.relations[`${to}>${from}`] || 0) >= 15) w.wars[key] = false;
  }
  return { ok: true };
}
export const atWar = (w, a, b) => a !== b && !!w.wars[[a, b].sort().join(":")];
