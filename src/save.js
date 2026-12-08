import { applyGeography } from "./geography.js?v=0.2-terrain-1";
import { normalizeMarch } from "./movement.js?v=0.2-terrain-1";
export const SAVE_KEY = "age-of-dynasties-v1";
export function serialize(w) {
  return JSON.stringify(w);
}
export function deserialize(raw) {
  const w = JSON.parse(raw);
  if (
    ![1, 2].includes(w.version) ||
    !Array.isArray(w.settlements) ||
    !Number.isFinite(w.rng) ||
    w.settlements.some((s) => s.slots?.length !== 4)
  )
    throw new Error("지원하지 않거나 손상된 저장 파일");
  if (w.version === 1) {
    w.version = 2;
    w.treaties ??= {};
    applyGeography(w);
  }
  for (const a of w.armies || []) if (a.order) a.order = normalizeMarch(w, a);
  return w;
}
export function save(w, storage = localStorage) {
  const previous = storage.getItem(SAVE_KEY);
  if (previous && !storage.getItem(`${SAVE_KEY}-backup`)) {
    try {
      if (JSON.parse(previous).version === 1)
        storage.setItem(`${SAVE_KEY}-backup`, previous);
    } catch {}
  }
  storage.setItem(SAVE_KEY, serialize(w));
}
export function load(storage = localStorage) {
  const raw = storage.getItem(SAVE_KEY);
  return raw ? deserialize(raw) : null;
}
