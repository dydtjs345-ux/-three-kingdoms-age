import { CAPITALS } from "../geography.js?v=0.6.0";

// Cartographic hierarchy only; no settlement ownership, level or save changes.
const namedMajorForts = new Set(["hwando", "jolbon", "ungjin"]);
export function settlementDisplay(s, scale, chosen = false, mode = "political") {
  const capital = CAPITALS.includes(s.id) || s.mapKind === "capital";
  const major = capital || s.mapKind === "city" || namedMajorForts.has(s.id) ||
    s.stage >= 4 || s.fortLevel >= 3;
  const detail = major || s.siege || (chosen && scale >= 0.85);
  const baseSize = capital ? 110 : s.stage >= 4 ? 128 : s.stage >= 3 ? 104 :
    s.stage >= 2 ? 84 : s.site ? 72 : s.stage === 1 ? 64 : 48;
  const size = detail ? (chosen ? Math.max(baseSize, 22 / scale) : baseSize) :
    Math.max(8 / scale, s.stage >= 2 ? 33 : 26);
  const label = capital || chosen || !!s.siege ||
    (major && scale >= 0.25) ||
    (!major && (scale >= 1.35 || (mode === "holdings" && scale >= 0.8)));
  return { capital, major, compact: !detail, size, label,
    priority: chosen ? 0 : capital ? 1 : s.siege ? 2 : major ? 3 : 4 };
}
