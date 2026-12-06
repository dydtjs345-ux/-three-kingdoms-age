export const SAVE_KEY = "age-of-dynasties-v1";
export function serialize(w) {
  return JSON.stringify(w);
}
export function deserialize(raw) {
  const w = JSON.parse(raw);
  if (
    w.version !== 1 ||
    !Array.isArray(w.settlements) ||
    !Number.isFinite(w.rng) ||
    w.settlements.some((s) => s.slots?.length !== 4)
  )
    throw new Error("지원하지 않거나 손상된 저장 파일");
  return w;
}
export function save(w, storage = localStorage) {
  storage.setItem(SAVE_KEY, serialize(w));
}
export function load(storage = localStorage) {
  const raw = storage.getItem(SAVE_KEY);
  return raw ? deserialize(raw) : null;
}
