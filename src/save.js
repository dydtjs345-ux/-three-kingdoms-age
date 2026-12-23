import { initializePeople, validatePeople } from "./people-state.js?v=0.7.0";
import { initializeHierarchy, validateHierarchy } from "./hierarchy.js?v=0.7.0";
import { nearestLand, tile } from "./hex.js?v=0.7.0";
import { migrateHexOrders } from "./hex-movement.js?v=0.7.0";
import { initializeTerritory, validateTerritory } from "./territory.js?v=0.7.0";
import { applyGeography } from "./geography.js?v=0.7.0";
import { normalizeMarch, marchPosition } from "./movement.js?v=0.7.0";
import { createWorld, allUnits } from "./world.js?v=0.7.0";
import { foundationFields, slotCapacity } from "./settlements.js?v=0.7.0";
import { stopAIMilitaryOrders } from "./military-policy.js?v=0.7.0";
export const SAVE_KEY = "age-of-dynasties-v1";
export const serialize = (w) => JSON.stringify(w);
// Table encoding removes repeated tile keys in browser storage; exports stay plain JSON.
export function storageSerialize(w) {
  if (!w.tiles?.length) return serialize(w);
  const keys = [...new Set(w.tiles.flatMap((t) => Object.keys(t)))];
  const stored = {};
  for (const [k, v] of Object.entries(w))
    stored[k] = k === "tiles" ? { tableEncoded: true } : v;
  stored.tileTable = {
    keys,
    rows: w.tiles.map((t) => keys.map((k) => t[k] ?? null)),
  };
  return JSON.stringify(stored);
}
function unpackStorage(w) {
  if (w.tileTable) {
    const { keys, rows } = w.tileTable;
    if (
      !Array.isArray(keys) ||
      !Array.isArray(rows) ||
      keys.some((k) => ["__proto__", "constructor", "prototype"].includes(k))
    )
      throw Error("손상된 타일 표");
    const tiles = rows.map((row) =>
      Object.fromEntries(keys.map((k, i) => [k, row[i]])),
    );
    // Restore the original world key order too: legacy export comparisons use JSON strings.
    const restored = {};
    for (const [k, v] of Object.entries(w)) {
      if (k !== "tileTable") restored[k] = k === "tiles" ? tiles : v;
    }
    if (!restored.tiles) restored.tiles = tiles;
    return restored;
  }
  return w;
}
export function migrate(w) {
  const oldVersion = w.version;
  if (oldVersion >= 3) return w;
  const base = createWorld(w.player, 400, { expanded: false });
  w.treaties ??= {};
  w.regions = base.regions;
  w.dynasties = base.dynasties;
  w.offices = base.offices;
  w.titles = base.titles;
  w.demography ??= { migrationPool: 25000 };
  w.settings ??= { demography: true };
  w.roads ??= {};
  for (const c of base.characters)
    if (!w.characters.some((o) => o.id === c.id)) w.characters.push(c);
  for (const c of w.characters) {
    const template = base.characters.find((t) => t.id === c.id);
    c.officeType ??= template?.officeType || "administrator";
    c.officeId ??= `office:${c.id}`;
    c.dynastyId ??= template?.dynastyId || `house:${c.faction}:administrator`;
    c.influence ??= 0;
    c.spouses ??= [];
  }
  const oldCount = w.settlements.length;
  for (const s of w.settlements) foundationFields(s);
  for (const s of base.settlements)
    if (!w.settlements.some((o) => o.id === s.id)) {
      s.forces = { reserve: [], garrison: [], convalescent: [], prisoners: [] };
      s.manpower = Math.floor(s.population * 0.1);
      w.settlements.push(s);
    }
  for (const s of w.settlements) {
    const template = base.settlements.find((t) => t.id === s.id);
    s.geo ??= template?.geo;
    s.neighbors = [
      ...new Set([...s.neighbors, ...(template?.neighbors || [])]),
    ];
    s.tradeRoutes ??= template?.tradeRoutes || [];
    for (const n of s.tradeRoutes)
      w.roads[[s.id, n].sort().join(":")] ??= { kind: "track", quality: 1 };
  }
  const involved = new Set(
      w.pendingBattle?.sides.flatMap((s) => s.armyIds) || [],
    ),
    retained = [];
  let returned = 0;
  for (const a of w.armies) {
    for (const u of a.units) u.owner ??= a.owner;
    if (
      a.order ||
      involved.has(a.id) ||
      a.name ||
      a.units.some((u) => u.home !== a.location) ||
      a.retreatUntil >= w.turn
    ) {
      a.mobilized = true;
      a.source ??= a.units[0]?.home || a.location;
      a.readyTurn ??= w.turn;
      a.createdTurn ??= w.turn;
      retained.push(a);
    } else
      for (const u of a.units) {
        w.settlements.find((s) => s.id === u.home).forces.reserve.push(u);
        returned += u.strength + u.wounded;
      }
  }
  w.armies = retained;
  applyGeography(w);
  for (const a of w.armies) if (a.order) a.order = normalizeMarch(w, a);
  for (const t of w.titles) {
    const s = w.settlements.find((s) => s.id === t.settlement);
    t.holder = s.owner;
    t.administrator = s.administrator;
  }
  w.version = 3;
  w.mapRevision = 3;
  w.ended = false;
  w.migration = {
    fromVersion: oldVersion,
    returnedTroops: returned,
    retainedArmies: retained.length,
    addedSettlements: w.settlements.length - oldCount,
    note: "이동·명명·전투 중 군단은 유지, 본거지의 초기 정지 군단은 미동원 상비군으로 전환",
  };
  return w;
}
export function deserialize(raw) {
  const w = unpackStorage(JSON.parse(raw));
  if (
    ![1, 2, 3, 4, 5, 6].includes(w.version) ||
    !Array.isArray(w.settlements) ||
    !Number.isFinite(w.rng) ||
    w.settlements.some((s) => !Array.isArray(s.slots) || s.slots.length < 4)
  )
    throw Error("지원하지 않거나 손상된 저장 파일");
  migrate(w);
  if (w.version < 4) {
    const positions = w.armies
      .filter((a) => a.order)
      .map((a) => ({ id: a.id, position: marchPosition(w, a) }));
    initializeTerritory(w);
    for (const entry of positions) {
      const a = w.armies.find((a) => a.id === entry.id),
        t = nearestLand(w, entry.position.x, entry.position.y);
      a.tileId = t.id;
      if (t.estateId) a.location = t.estateId;
    }
    if (w.pendingBattle) {
      const s = w.settlements.find((s) => s.id === w.pendingBattle.location);
      w.pendingBattle.tileId = s.centerTileId;
      for (const id of w.pendingBattle.sides.flatMap((s) => s.armyIds)) {
        const a = w.armies.find((a) => a.id === id);
        if (a) {
          a.tileId = s.centerTileId;
          a.location = s.id;
        }
      }
    }

    w.version = 4;
    migrateHexOrders(w);
    w.hexMigration = {
      fromVersion: JSON.parse(raw).version,
      note: "육각 영토로 이전. 기존 추가 시설 유지. 이동 중 위치는 가까운 육지 타일로 옮기고 경로/예상 턴 재산정",
    };
  }
  for (const s of w.settlements) {
    foundationFields(s);
    if (s.slots.length > slotCapacity(s) && w.version >= 4)
      throw Error("발전 단계와 건축 슬롯이 맞지 않는 저장 파일");
  }
  if (w.territory) validateTerritory(w);
  const ids = allUnits(w).map((u) => u.id);
  if (new Set(ids).size !== ids.length)
    throw Error("병력 ID가 중복된 저장 파일");
  initializeHierarchy(w);
  validateHierarchy(w);
  if (w.people) {
    w.version = 6;
    validatePeople(w);
  }
  return w;
}
export function save(w, storage = localStorage, backedUp = false) {
  const previous = storage.getItem(SAVE_KEY);
  if (previous && !backedUp) {
    let old;
    try {
      old = JSON.parse(previous);
    } catch {
      if (!storage.getItem(`${SAVE_KEY}-unreadable-backup`))
        storage.setItem(`${SAVE_KEY}-unreadable-backup`, previous);
    }
    if (old?.version < 5 && globalThis.indexedDB) {
      return campaignBackup("readwrite", (store) =>
        store.put(previous, "before-v5-upgrade"),
      ).then(() => save(w, storage, true));
    }
    if (old?.version < 5 && !storage.getItem(`${SAVE_KEY}-pre-v5`))
      storage.setItem(
        `${SAVE_KEY}-pre-v5`,
        storageSerialize(unpackStorage(JSON.parse(previous))),
      );
    if (old?.version < 4 && !storage.getItem(`${SAVE_KEY}-pre-v4`))
      storage.setItem(`${SAVE_KEY}-pre-v4`, previous);
    if (old?.version < 3 && !storage.getItem(`${SAVE_KEY}-pre-v3`))
      storage.setItem(`${SAVE_KEY}-pre-v3`, previous);
    if (old?.version === 1 && !storage.getItem(`${SAVE_KEY}-backup`))
      storage.setItem(`${SAVE_KEY}-backup`, previous);
  }
  storage.setItem(SAVE_KEY, storageSerialize(w));
}
export function load(storage = localStorage) {
  const raw = storage.getItem(SAVE_KEY);
  if (!raw) return null;
  const w = deserialize(raw);
  stopAIMilitaryOrders(w);
  return w;
}
function campaignBackup(mode, operation) {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open("dynasties-campaign-backups", 1);
    opening.onupgradeneeded = () =>
      opening.result.createObjectStore("campaigns");
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result,
        tx = db.transaction("campaigns", mode);
      const request = operation(tx.objectStore("campaigns"));
      let value;
      request.onsuccess = () => {
        value = request.result;
      };
      tx.oncomplete = () => {
        db.close();
        resolve(value);
      };
      tx.onerror = tx.onabort = () => {
        db.close();
        reject(tx.error || new Error("캠페인 백업 실패"));
      };
    };
  });
}
export async function backupBeforeNewCampaign(storage = localStorage) {
  const raw = storage.getItem(SAVE_KEY);
  if (!raw) return;
  // Two full hex-world JSON strings can exceed Safari's localStorage quota.
  // A separate IndexedDB transaction completes before the active save changes.
  if (globalThis.indexedDB)
    await campaignBackup("readwrite", (store) =>
      store.put(raw, "before-new-campaign"),
    );
  else storage.setItem(`${SAVE_KEY}-before-new-campaign`, raw);
}
export async function readCampaignBackup(storage = localStorage) {
  if (globalThis.indexedDB)
    return (
      (await campaignBackup("readonly", (store) =>
        store.get("before-new-campaign"),
      )) || storage.getItem(`${SAVE_KEY}-before-new-campaign`)
    );
  return storage.getItem(`${SAVE_KEY}-before-new-campaign`);
}

export async function readUpgradeBackup() {
  return globalThis.indexedDB
    ? campaignBackup("readonly", (store) => store.get("before-v5-upgrade"))
    : localStorage.getItem(`${SAVE_KEY}-pre-v5`);
}

// v0.7 campaign persistence: IndexedDB holds large genealogies; old local saves remain recoverable.
function campaignStore(mode, operation) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("dynasties-campaign-v07", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("campaigns");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result,
        tx = db.transaction("campaigns", mode);
      const r = operation(tx.objectStore("campaigns"));
      let value;
      r.onsuccess = () => (value = r.result);
      tx.oncomplete = () => {
        db.close();
        resolve(value);
      };
      tx.onerror = tx.onabort = () => {
        db.close();
        reject(tx.error || Error("캠페인 저장 실패"));
      };
    };
  });
}
export function deserializeCampaign(raw) {
  const w = deserialize(raw);
  initializePeople(w);
  return w;
}
let writeQueue = Promise.resolve();
export function saveCampaign(w) {
  if (!w.people || !globalThis.indexedDB) return save(w);
  const raw = serialize(w);
  writeQueue = writeQueue
    .catch(() => {})
    .then(async () => {
      const old = localStorage.getItem(SAVE_KEY);
      if (old && !(await campaignStore("readonly", (s) => s.get("before-v07"))))
        await campaignStore("readwrite", (s) => s.put(old, "before-v07"));
      await campaignStore("readwrite", (s) => s.put(raw, "active"));
    });
  return writeQueue;
}
export async function loadCampaign() {
  await writeQueue;
  if (globalThis.indexedDB) {
    const raw = await campaignStore("readonly", (s) => s.get("active"));
    if (raw) {
      const w = deserializeCampaign(raw);
      stopAIMilitaryOrders(w);
      return w;
    }
  }
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return null;
  const w = deserializeCampaign(raw);
  stopAIMilitaryOrders(w);
  return w;
}
export async function backupCampaign() {
  await writeQueue;
  if (globalThis.indexedDB) {
    const raw =
      (await campaignStore("readonly", (s) => s.get("active"))) ||
      localStorage.getItem(SAVE_KEY);
    if (raw) await campaignStore("readwrite", (s) => s.put(raw, "before-new"));
  } else await backupBeforeNewCampaign();
}
export async function readIntegratedBackup(key = "before-new") {
  return globalThis.indexedDB
    ? campaignStore("readonly", (s) => s.get(key))
    : ["before-governance", "before-modules"].includes(key)
      ? localStorage.getItem(SAVE_KEY + "-" + key)
      : null;
}
export const backupBeforeModules = (w) =>
  backupBeforeGovernance(w, "before-modules");
export async function backupBeforeGovernance(w, key = "before-governance") {
  if (!["before-governance", "before-modules"].includes(key))
    throw Error("잘못된 보호 백업 키");
  await writeQueue;
  const raw = serialize(w);
  if (globalThis.indexedDB)
    await campaignStore("readwrite", (s) => s.put(raw, key));
  else localStorage.setItem(SAVE_KEY + "-" + key, raw);
}
