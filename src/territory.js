import {
  HEX_SIZE,
  HEX_HEIGHT,
  HEX_DIRECTIONS,
  hexId,
  hexCenter,
  tile,
  nearestLand,
  MinHeap,
} from "./hex.js?v=0.6.0";
import {
  MAP_W,
  MAP_H,
  landContains,
  unproject,
  RIVERS,
  project,
} from "./geography.js?v=0.6.0";
import { FACTIONS, BUILDINGS } from "./data.js?v=0.6.0";
const ownerNation = (w, s) =>
  w.characters.find((c) => c.id === s.owner)?.faction || null;
const noise = (q, r) =>
  (Math.imul(q + 100, 7919) ^ Math.imul(r + 100, 104729)) >>> 0;
const lines = RIVERS.flatMap((r) =>
  r.points
    .map(project)
    .slice(1)
    .map((b, i) => [project(r.points[i]), b]),
);
const nearRiver = (x, y) =>
  lines.some(([a, b]) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      f = Math.max(
        0,
        Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)),
      );
    return Math.hypot(x - a[0] - f * dx, y - a[1] - f * dy) < 24;
  });
export const TERRAIN_NAMES = {
  plain: "평야",
  forest: "삼림",
  mountain: "산악",
  river: "하천",
  coast: "해안",
  farmland: "농경지",
  water: "바다",
};
export const TERRAIN_COST = {
  plain: 1,
  farmland: 1,
  forest: 1.4,
  mountain: 2.4,
  river: 2,
  coast: 1.2,
  water: null,
};
export function initializeTerritory(w) {
  w.mapRevision = 4;
  w.tiles = [];
  w.territory = { version: 1, size: HEX_SIZE, revision: 0 };
  for (let q = -1; q <= Math.ceil(MAP_W / (1.5 * HEX_SIZE)); q++)
    for (
      let r = -Math.ceil(q / 2) - 1;
      r <= Math.ceil(MAP_H / HEX_HEIGHT) - Math.floor(q / 2) + 1;
      r++
    ) {
      const { x, y } = hexCenter(q, r);
      if (
        x + HEX_SIZE < 0 ||
        x - HEX_SIZE > MAP_W ||
        y + HEX_HEIGHT / 2 < 0 ||
        y - HEX_HEIGHT / 2 > MAP_H
      )
        continue;
      const land = landContains(x, y),
        [lon, lat] = unproject([x, y]),
        n = noise(q, r),
        river = land && nearRiver(x, y);
      const ridge =
        (Math.abs(lon - (128.5 - (lat - 38) * 0.06)) < 0.32 &&
          lat > 35.8 &&
          lat < 43.5) ||
        (Math.abs(lat - (35.3 + (lon - 127.4) * 0.7)) < 0.22 &&
          lon > 127.2 &&
          lon < 128.9) ||
        (Math.abs(lat - (42.5 + (lon - 125) * 0.2)) < 0.25 &&
          lon > 123 &&
          lon < 130);
      const terrain = !land
        ? "water"
        : river
          ? "river"
          : ridge
            ? "mountain"
            : n % 100 < 32
              ? "forest"
              : "plain";
      w.tiles.push({
        id: hexId(q, r),
        q,
        r,
        x,
        y,
        neighbors: [],
        land,
        terrain,
        natural: land
          ? terrain === "forest"
            ? ["timber"]
            : terrain === "river"
              ? ["fish"]
              : terrain === "mountain"
                ? n % 3 === 0
                  ? ["iron"]
                  : ["stone"]
                : ["grain"]
          : ["fish"],
        population: 0,
        development: 0,
        foodProduction: 0,
        moveCost: TERRAIN_COST[terrain],
        buildable: land && terrain !== "mountain",
        nationId: null,
        provinceId: null,
        estateId: null,
        occupation: { state: land ? "unclaimed" : "water", by: null },
        road: false,
        waterAccess: river,
      });
    }
  for (const t of w.tiles) {
    t.neighbors = HEX_DIRECTIONS.map(([dq, dr]) =>
      hexId(t.q + dq, t.r + dr),
    ).filter((id) => tile(w, id));
    if (t.land && t.neighbors.some((id) => !tile(w, id).land)) {
      if (t.terrain === "plain") t.terrain = "coast";
      t.waterAccess = true;
      t.moveCost = TERRAIN_COST[t.terrain];
    }
  }
  // Distinct city seeds followed by a multi-source flood: every estate remains
  // connected to its own seed. Remote land is explicitly unclaimed.
  const used = new Set(),
    heap = new MinHeap(),
    best = new Map();
  for (const s of w.settlements) {
    const t = nearestLand(w, s.x, s.y, (t) => !used.has(t.id));
    if (!t) throw Error("영지 중심 육각형 부족");
    used.add(t.id);
    s.mapPositionBeforeHex ??= { x: s.x, y: s.y };
    s.x = t.x;
    s.y = t.y;
    s.centerTileId = t.id;
    s.tileIds = [];
    t.estateId = s.id;
    best.set(t.id, 0);
    heap.push({ id: t.id, estateId: s.id, cost: 0 });
    s.legacyBuildings ??= s.slots.slice(4);
    s.slots = s.slots.slice(0, 4);
    while (s.slots.length < 4) s.slots.push(null);
  }
  const settled = new Set();
  while (heap.length) {
    const p = heap.pop();
    if (settled.has(p.id) || p.cost > best.get(p.id)) continue;
    const t = tile(w, p.id);
    settled.add(t.id);
    t.estateId = p.estateId;
    for (const id of t.neighbors) {
      const n = tile(w, id);
      if (!n.land || settled.has(id) || used.has(id)) continue;
      const cost =
        p.cost + HEX_SIZE * 1.5 * (n.terrain === "mountain" ? 1.35 : 1);
      if (cost > 720 || cost >= (best.get(id) ?? Infinity)) continue;
      best.set(id, cost);
      heap.push({ id, estateId: p.estateId, cost });
    }
  }
  for (const t of w.tiles)
    if (t.estateId)
      w.settlements.find((s) => s.id === t.estateId).tileIds.push(t.id);
  // Provinces are geographic groups inside countries, independent of managers.
  for (const f of FACTIONS) {
    const estates = w.settlements.filter((s) => ownerNation(w, s) === f.id),
      seeds = [];
    if (!estates.length) continue;
    seeds.push(estates[0]);
    while (seeds.length < Math.min(4, estates.length)) {
      seeds.push(
        estates
          .filter((s) => !seeds.includes(s))
          .sort(
            (a, b) =>
              Math.min(...seeds.map((s) => Math.hypot(b.x - s.x, b.y - s.y))) -
              Math.min(...seeds.map((s) => Math.hypot(a.x - s.x, a.y - s.y))),
          )[0],
      );
    }
    for (const s of estates) {
      const i = seeds.reduce(
        (best, p, j) =>
          Math.hypot(p.x - s.x, p.y - s.y) <
          Math.hypot(seeds[best].x - s.x, seeds[best].y - s.y)
            ? j
            : best,
        0,
      );
      s.regionId = `region:${f.id}:${i}`;
    }
  }
  for (const s of w.settlements) {
    const own = s.tileIds.map((id) => tile(w, id));
    for (let i = 0; i < s.natural.length; i++) {
      const t = own[i % own.length];
      t.natural = [...new Set([...t.natural, s.natural[i]])];
    }
    for (const t of own) {
      if (t.terrain === "plain" && Math.hypot(t.x - s.x, t.y - s.y) < 180)
        t.terrain = "farmland";
      t.road = Math.hypot(t.x - s.x, t.y - s.y) < 150;
      t.moveCost = TERRAIN_COST[t.terrain];
    }
    s.natural = [...new Set(own.flatMap((t) => t.natural))];
    s.waterAccess = own.some((t) => t.waterAccess);
    for (const b of [...s.slots, ...s.legacyBuildings].filter(Boolean))
      if (!b.tileId) b.tileId = buildSite(w, s, b.type)?.id || s.centerTileId;
    if (s.queue?.kind === "building" && !s.queue.tileId)
      s.queue.tileId = buildSite(w, s, s.queue.type)?.id || s.centerTileId;
  }
  for (const a of w.armies) {
    const s = w.settlements.find((s) => s.id === a.location);
    a.tileId ??= s?.centerTileId;
  }
  syncTerritory(w);
  return w;
}
export function syncTerritory(w) {
  if (!w.territory) return;
  for (const s of w.settlements) {
    const f = ownerNation(w, s);
    if (w.regions.find((p) => p.id === s.regionId)?.faction !== f)
      s.regionId = `region:${f}:3`;
  }
  for (const t of w.tiles) {
    if (!t.estateId) {
      t.occupation = { state: t.land ? "unclaimed" : "water", by: null };
      continue;
    }
    const s = w.settlements.find((s) => s.id === t.estateId);
    if (!s) continue;
    t.nationId = ownerNation(w, s);
    t.provinceId = s.regionId;
    t.development =
      s.development.stage +
      [...s.slots, ...(s.legacyBuildings || [])]
        .filter((b) => b?.tileId === t.id)
        .reduce((n, b) => n + b.level, 0) /
        10;
    t.occupation = { state: "owned", by: s.owner };
  }
  for (const s of w.settlements) {
    const own = s.tileIds.map((id) => tile(w, id)),
      weights = own.map((t) =>
        t.terrain === "farmland" ? 4 : t.terrain === "mountain" ? 1 : 2,
      ),
      sum = weights.reduce((a, b) => a + b, 0);
    let remaining = s.population,
      food = s.production?.grain || 0;
    own.forEach((t, i) => {
      t.population =
        i === own.length - 1
          ? remaining
          : Math.floor((s.population * weights[i]) / sum);
      remaining -= t.population;
      t.foodProduction =
        i === own.length - 1
          ? food
          : Math.floor(((s.production?.grain || 0) * weights[i]) / sum);
      food -= t.foodProduction;
    });
  }
  for (const a of w.armies) {
    const t = tile(w, a.tileId);
    if (t && t.nationId !== w.characters.find((c) => c.id === a.owner)?.faction)
      t.occupation = { state: "occupied", by: a.owner };
  }
  for (const p of w.regions) {
    p.kind = "province";
    p.countryId = p.faction;
    p.estateIds = w.settlements
      .filter((s) => s.regionId === p.id)
      .map((s) => s.id);
  }
  w.countries = FACTIONS.map((f) => ({
    id: f.id,
    name: f.name,
    provinceIds: w.regions
      .filter((p) => p.countryId === f.id && p.estateIds.length)
      .map((p) => p.id),
  }));
  w.territory.revision++;
}
export function estateResources(w, s) {
  return w.territory
    ? [...new Set(s.tileIds.flatMap((id) => tile(w, id)?.natural || []))]
    : s.natural;
}
export function buildSite(w, s, type, requested) {
  if (!w.territory) return null;
  const own = s.tileIds.map((id) => tile(w, id));
  const d = BUILDINGS[type];
  const valid = (t) =>
    t?.estateId === s.id &&
    t.land &&
    (!d?.deposit ||
      (d.deposits || [d.deposit]).some((r) => t.natural.includes(r))) &&
    (!d?.coast || t.waterAccess) &&
    (t.buildable || ["mine", "quarry"].includes(type)) &&
    (!["farm", "irrigation", "pasture"].includes(type) ||
      !["mountain", "forest"].includes(t.terrain)) &&
    (type !== "irrigation" ||
      t.waterAccess ||
      t.neighbors.some((id) => tile(w, id)?.waterAccess));
  return requested
    ? valid(tile(w, requested))
      ? tile(w, requested)
      : null
    : own.find((t) => t.id === s.centerTileId && valid(t)) || own.find(valid);
}
export const placeName = (w, id) =>
  w.settlements.find((s) => s.id === id)?.name ||
  (tile(w, id)
    ? `${w.settlements.find((s) => s.id === tile(w, id).estateId)?.name || "미점유"} (${tile(w, id).q},${tile(w, id).r})`
    : "알 수 없는 위치");
export function validateTerritory(w) {
  const ids = new Set(w.tiles.map((t) => t.id));
  if (ids.size !== w.tiles.length) throw Error("육각 타일 ID 중복");
  for (const t of w.tiles) {
    const p = hexCenter(t.q, t.r);
    if (
      !Number.isInteger(t.q) ||
      !Number.isInteger(t.r) ||
      t.id !== hexId(t.q, t.r) ||
      Math.abs(t.x - p.x) > 0.001 ||
      Math.abs(t.y - p.y) > 0.001 ||
      !Array.isArray(t.neighbors) ||
      new Set(t.neighbors).size !== t.neighbors.length
    )
      throw Error("손상된 육각 좌표");
    for (const id of t.neighbors)
      if (!tile(w, id)?.neighbors.includes(t.id))
        throw Error("손상된 육각 인접 관계");
    if (t.land && (!(t.moveCost > 0) || !Number.isFinite(t.moveCost)))
      throw Error("손상된 타일 이동 비용");
  }
  for (const s of w.settlements)
    if (
      !s.tileIds?.length ||
      tile(w, s.centerTileId)?.estateId !== s.id ||
      s.tileIds.some((id) => tile(w, id)?.estateId !== s.id)
    )
      throw Error("손상된 영지 육각 소속");
}
