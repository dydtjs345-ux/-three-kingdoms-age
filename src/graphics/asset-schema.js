import { slots } from "./catalog.js?v=0.5.1";
export const LIMITS = Object.freeze({
  maxDimension: 2048,
  maxPixels: 2048 * 2048,
  maxFrames: 256,
  maxEntries: 256,
  maxFps: 12,
  maxConcurrent: 2,
  decodedBytes: 24 * 1024 * 1024,
  timeoutMs: 8000,
});
const integer = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
export function validateManifest(input) {
  if (
    !input ||
    input.schemaVersion !== 1 ||
    typeof input.revision !== "string" ||
    input.revision.length > 80 ||
    !input.assets ||
    typeof input.assets !== "object" ||
    Array.isArray(input.assets)
  )
    throw new Error("Invalid asset manifest header");
  const entries = Object.entries(input.assets);
  if (entries.length > LIMITS.maxEntries)
    throw new Error("Too many asset entries");
  const result = { schemaVersion: 1, revision: input.revision, assets: {} };
  for (const [id, d] of entries) {
    const slot = slots[id];
    if (!slot || !d || typeof d !== "object")
      throw new Error(`Unknown asset ID: ${id}`);
    // Logical category controls loading; physical category permits a shared atlas
    // without three copies of the same decoded PNG on iPhone.
    const sourceGroup = d.sourceGroup ?? slot.group;
    if (
      ![
        "terrain",
        "settlements",
        "buildings",
        "units",
        "effects",
        "ui",
      ].includes(sourceGroup)
    )
      throw new Error(`Invalid atlas source group: ${id}`);
    if (
      typeof d.src !== "string" ||
      !new RegExp(`^${sourceGroup}/[A-Za-z0-9_./-]+\\.png$`, "i").test(d.src) ||
      d.src.split("/").some((s) => s === "." || s === ".." || !s)
    )
      throw new Error(`Use a local ${slot.group}/ PNG path: ${id}`);
    if (d.edgeColor !== undefined && !/^#[0-9a-f]{6}$/i.test(d.edgeColor))
      throw new Error(`Invalid seam color: ${id}`);
    const frame = d.frame;
    if (
      !frame ||
      !integer(frame.width, 1, LIMITS.maxDimension) ||
      !integer(frame.height, 1, LIMITS.maxDimension)
    )
      throw new Error(`Invalid frame: ${id}`);
    const columns = d.columns ?? 1,
      rows = d.rows ?? 1,
      margin = d.margin ?? 0,
      spacing = d.spacing ?? 0;
    if (
      !integer(columns, 1, 256) ||
      !integer(rows, 1, 256) ||
      columns * rows > LIMITS.maxFrames ||
      !integer(margin, 0, 16) ||
      !integer(spacing, 0, 16)
    )
      throw new Error(`Invalid sheet grid: ${id}`);
    const width = 2 * margin + columns * frame.width + (columns - 1) * spacing,
      height = 2 * margin + rows * frame.height + (rows - 1) * spacing;
    if (
      width > LIMITS.maxDimension ||
      height > LIMITS.maxDimension ||
      width * height > LIMITS.maxPixels
    )
      throw new Error(`Sheet exceeds mobile budget: ${id}`);
    const anchor = d.anchor ?? slot.anchor;
    if (
      !Array.isArray(anchor) ||
      anchor.length !== 2 ||
      anchor.some((v) => !Number.isFinite(v) || v < 0 || v > 1)
    )
      throw new Error(`Invalid normalized anchor: ${id}`);
    const animations = {};
    for (const [state, a] of Object.entries(
      d.animations ?? { idle: { frames: [0], fps: 1 } },
    )) {
      if (
        !/^[a-zA-Z]+$/.test(state) ||
        !a ||
        !Array.isArray(a.frames) ||
        !a.frames.length ||
        a.frames.length > 256 ||
        a.frames.some((n) => !integer(n, 0, columns * rows - 1)) ||
        !Number.isFinite(a.fps) ||
        a.fps <= 0 ||
        a.fps > LIMITS.maxFps
      )
        throw new Error(`Invalid animation: ${id}/${state}`);
      animations[state] = {
        frames: [...a.frames],
        fps: a.fps,
        loop: a.loop !== false,
      };
    }
    if (!animations.idle) throw new Error(`Missing idle animation: ${id}`);
    result.assets[id] = {
      src: d.src,
      sourceGroup,
      edgeColor: d.edgeColor || null,
      frame: { ...frame },
      columns,
      rows,
      margin,
      spacing,
      anchor: [...anchor],
      animations,
      width,
      height,
      group: slot.group,
    };
  }
  return result;
}
export function animationFrame(entry, state = "idle", seconds = 0) {
  const a = entry.animations[state] || entry.animations.idle;
  const tick = Math.floor(
      Math.max(0, Number.isFinite(seconds) ? seconds : 0) * a.fps,
    ),
    index = a.loop
      ? tick % a.frames.length
      : Math.min(tick, a.frames.length - 1),
    frame = a.frames[index];
  return {
    x:
      entry.margin +
      (frame % entry.columns) * (entry.frame.width + entry.spacing),
    y:
      entry.margin +
      Math.floor(frame / entry.columns) * (entry.frame.height + entry.spacing),
    width: entry.frame.width,
    height: entry.frame.height,
    index: frame,
  };
}
