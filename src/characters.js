import { effectiveStat } from "./people-rules.js?v=0.7.0";
import { canGovernNation } from "./hierarchy.js?v=0.7.0";
import { faction } from "./data.js?v=0.7.0";
import { OFFICE_TYPES } from "./regions.js?v=0.7.0";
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
        w.characters.find(
          (x) => x.id === c.children[0] && x.alive && x.faction === c.faction,
        ) ||
        w.characters.find(
          (x) => x.id === c.liege && x.alive && x.faction === c.faction,
        ) ||
        w.characters.find((x) => x.alive && x.faction === c.faction);
      if (!heir) continue;
      for (const s of w.settlements)
        if (s.owner === c.id) {
          s.owner = heir.id;
          for (const q of s.recruitQueue)
            if (q.owner === c.id) q.owner = heir.id;
        }
      for (const s of w.settlements) {
        if (s.administrator === c.id) s.administrator = heir.id;
        for (const q of s.recruitQueue) if (q.owner === c.id) q.owner = heir.id;
        for (const list of Object.values(s.forces || {}))
          if (Array.isArray(list))
            for (const u of list) if (u.owner === c.id) u.owner = heir.id;
      }
      for (const p of w.regions || [])
        if (p.governor === c.id) p.governor = heir.id;
      for (const s of w.settlements)
        if (s.castellanId === c.id) s.castellanId = heir.id;
      for (const o of w.offices || [])
        if (o.holder === c.id) o.holder = heir.id;
      for (const t of w.titles || []) {
        if (t.holder === c.id) t.holder = heir.id;
        if (t.administrator === c.id) t.administrator = heir.id;
      }
      for (const a of w.armies) {
        if (a.owner === c.id) {
          a.owner = heir.id;
          for (const u of a.units) u.owner = heir.id;
        }
        if (a.commander === c.id) a.commander = heir.id;
      }
      if (
        (OFFICE_TYPES[c.officeType]?.rank || 0) >
        (OFFICE_TYPES[heir.officeType]?.rank || 0)
      ) {
        heir.officeType = c.officeType;
        heir.officeId = c.officeId;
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
export const treatyKey = (a, b) => [a, b].sort().join(":");
export const treaty = (w, a, b) => w.treaties?.[treatyKey(a, b)];
export const allied = (w, a, b) =>
  a !== b && treaty(w, a, b)?.kind === "alliance";
export const atWar = (w, a, b) => a !== b && !!w.wars[treatyKey(a, b)];
export function diplomacy(w, from, to, action) {
  const a = commander(w, from),
    b = commander(w, to);
  if (!a?.alive || !b?.alive || a.faction === b.faction)
    return { ok: false, error: "다른 세력의 생존 영주를 선택하세요." };
  if (!["war", "gift", "truce", "alliance"].includes(action))
    return { ok: false, error: "지원하지 않는 외교 행동" };
  if (
    action !== "gift" &&
    (!canGovernNation(w, from, a.faction) || !canGovernNation(w, to, b.faction))
  )
    return {
      ok: false,
      error: "국가 외교는 양국의 재위 군주만 수행할 수 있습니다.",
    };
  const key = treatyKey(a.faction, b.faction),
    old = w.treaties?.[key],
    rel = w.relations[`${to}>${from}`] || 0;
  if (action === "war" && old?.kind === "truce" && old.until > w.turn)
    return { ok: false, error: `휴전 ${old.until - w.turn}개월 남음` };
  if (action === "alliance" && (atWar(w, a.faction, b.faction) || rel < 20))
    return { ok: false, error: "평화 상태와 상대 관계 +20 이상이 필요합니다." };
  if (action === "alliance" && allied(w, a.faction, b.faction))
    return { ok: false, error: "이미 동맹 관계입니다." };
  const cost = ["gift", "alliance"].includes(action) ? 200 : 0;
  if (a.treasury < cost) return { ok: false, error: "사절 비용 200금 필요" };
  // A simple, inspectable acceptance rule; both humans and AI use it.
  if (action === "truce" && rel < 0)
    return {
      ok: false,
      error: "상대 관계가 음수입니다. 먼저 관계를 개선하세요.",
    };
  a.treasury -= cost;
  w.treaties ??= {};
  if (action === "war") {
    w.wars[key] = true;
    delete w.treaties[key];
    relation(w, to, from, -30);
  }
  if (action === "gift") {
    relation(
      w,
      to,
      from,
      20 +
        Math.floor(effectiveStat(w, a, "charisma") / 20) +
        (faction(a.faction).diplomacy || 0),
    );
    if (
      canGovernNation(w, from, a.faction) &&
      canGovernNation(w, to, b.faction) &&
      w.relations[`${to}>${from}`] >= 15 &&
      atWar(w, a.faction, b.faction)
    ) {
      w.wars[key] = false;
      w.treaties[key] = { kind: "truce", until: w.turn + 6 };
    }
  }
  if (action === "truce") {
    w.wars[key] = false;
    w.treaties[key] = { kind: "truce", until: w.turn + 6 };
    relation(w, to, from, 5);
  }
  if (action === "alliance") {
    w.wars[key] = false;
    w.treaties[key] = { kind: "alliance", since: w.turn };
    relation(w, to, from, 10);
  }
  if (!atWar(w, a.faction, b.faction)) {
    for (const army of w.armies) {
      if (![a.faction, b.faction].includes(commander(w, army.owner).faction))
        continue;
      const target = w.settlements.find((s) => s.id === army.order?.to);
      if (
        target &&
        commander(w, target.owner).faction !==
          commander(w, army.owner).faction &&
        !allied(
          w,
          commander(w, army.owner).faction,
          commander(w, target.owner).faction,
        )
      )
        army.order = null;
    }
    for (const s of w.settlements)
      if (
        s.siege &&
        treatyKey(
          commander(w, s.owner).faction,
          commander(w, s.siege.owner).faction,
        ) === key
      )
        s.siege = null;
  }
  w.log.unshift(
    `${a.name} → ${b.name}: ${{ war: "선전포고", gift: "관계 개선", truce: "6개월 휴전", alliance: "동맹 체결" }[action]}`,
  );
  return { ok: true };
}
