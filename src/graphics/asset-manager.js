import {
  validateManifest,
  animationFrame,
  LIMITS,
} from "./asset-schema.js?v=0.2-terrain-1";
import { slots, aliases } from "./catalog.js?v=0.2-terrain-1";
// Read the PNG header before decoding: a tiny manifest frame cannot hide a huge bitmap.
export async function browserImage(url, timeoutMs) {
  const controller = new AbortController();
  let image, objectURL;
  const timer = setTimeout(() => {
    controller.abort();
    if (image) {
      image.src = "";
      image.onerror?.();
    }
  }, timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`PNG HTTP ${response.status}`);
    const maxBytes = 8 * 1024 * 1024;
    let parts = [],
      total = 0;
    if (response.body) {
      const reader = response.body.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          total += value.byteLength;
          if (total > maxBytes)
            throw new Error("PNG exceeds 8 MiB download limit");
          parts.push(value);
        }
      } catch (error) {
        await reader.cancel();
        throw error;
      }
    } else {
      const buffer = await response.arrayBuffer();
      if (buffer.byteLength > maxBytes)
        throw new Error("PNG exceeds 8 MiB download limit");
      parts = [buffer];
    }
    const blob = new Blob(parts, { type: "image/png" }),
      header = new Uint8Array(await blob.slice(0, 24).arrayBuffer()),
      view = new DataView(header.buffer);
    if (
      header.length < 24 ||
      view.getUint32(0) !== 0x89504e47 ||
      view.getUint32(4) !== 0x0d0a1a0a ||
      view.getUint32(12) !== 0x49484452
    )
      throw new Error("Invalid PNG header");
    const width = view.getUint32(16),
      height = view.getUint32(20);
    if (
      !width ||
      !height ||
      width > LIMITS.maxDimension ||
      height > LIMITS.maxDimension ||
      width * height > LIMITS.maxPixels
    )
      throw new Error("PNG header exceeds mobile dimensions");
    if (controller.signal.aborted) throw new Error("PNG load timeout");
    objectURL = URL.createObjectURL(blob);
    image = new Image();
    image.decoding = "async";
    return await new Promise((resolve, reject) => {
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("PNG decode failed or timed out"));
      image.src = objectURL;
    });
  } finally {
    clearTimeout(timer);
    if (image) image.onload = image.onerror = null;
    if (objectURL) URL.revokeObjectURL(objectURL);
  }
}
export class AssetManager {
  constructor({
    baseURL,
    loader = browserImage,
    budgetBytes = LIMITS.decodedBytes,
    concurrency = LIMITS.maxConcurrent,
    timeoutMs = LIMITS.timeoutMs,
  } = {}) {
    this.baseURL = new URL(baseURL || "https://invalid.local/assets/");
    this.loader = loader;
    this.budgetBytes = Math.max(1, Math.min(budgetBytes, LIMITS.decodedBytes));
    this.concurrency = Math.max(1, Math.min(concurrency, 2));
    this.timeoutMs = timeoutMs;
    this.manifest = validateManifest({
      schemaVersion: 1,
      revision: "placeholder",
      assets: {},
    });
    this.images = new Map();
    this.failures = new Map();
    this.retryAfter = new Map();
    this.inflight = new Map();
    this.queue = [];
    this.active = 0;
    this.bytes = 0;
    this.peakBytes = 0;
    this.revision = 0;
    this.generation = 0;
    this.listeners = new Set();
    this.clock = 0;
  }
  onChange(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  notify() {
    this.revision++;
    for (const fn of this.listeners) fn();
  }
  configure(input) {
    const next = validateManifest(input);
    this.generation++;
    for (const j of this.queue) j.resolve(false);
    this.queue = [];
    this.inflight.clear();
    this.clearImages();
    this.manifest = next;
    this.failures.clear();
    this.retryAfter.clear();
    this.notify();
    return next;
  }
  clearImages() {
    for (const r of this.images.values()) r.image.close?.();
    this.images.clear();
    this.bytes = 0;
  }
  resolve(id) {
    const key = aliases(id).find((k) => this.manifest.assets[k]);
    return key ? this.manifest.assets[key] : null;
  }
  url(entry) {
    const u = new URL(entry.src, this.baseURL);
    if (this.manifest.revision)
      u.searchParams.set("rev", this.manifest.revision);
    return u.href;
  }
  trim(need = 0) {
    while (this.bytes + need > this.budgetBytes && this.images.size) {
      const [key, r] = [...this.images].sort(
        (a, b) => a[1].used - b[1].used,
      )[0];
      this.images.delete(key);
      // Oversized working sets must not cause decode/reload loops every frame.
      this.retryAfter.set(key, Date.now() + 10000);
      this.bytes -= r.bytes;
      r.image.close?.();
    }
  }
  request(id) {
    const e = this.resolve(id);
    if (!e) return Promise.resolve(false);
    const url = this.url(e),
      cached = this.images.get(url);
    if (cached) {
      cached.used = ++this.clock;
      return Promise.resolve(true);
    }
    if (this.failures.has(url) || (this.retryAfter.get(url) || 0) > Date.now())
      return Promise.resolve(false);
    this.retryAfter.delete(url);
    if (this.inflight.has(url)) return this.inflight.get(url);
    const gen = this.generation;
    let resolve;
    const promise = new Promise((r) => (resolve = r));
    this.inflight.set(url, promise);
    this.queue.push({ url, gen, resolve });
    this.pump();
    return promise;
  }
  pump() {
    while (this.active < this.concurrency && this.queue.length) {
      const job = this.queue.shift();
      if (job.gen !== this.generation) {
        job.resolve(false);
        continue;
      }
      this.active++;
      Promise.resolve()
        .then(() => this.loader(job.url, this.timeoutMs))
        .then((image) => {
          const width = image.naturalWidth ?? image.width,
            height = image.naturalHeight ?? image.height;
          if (job.gen !== this.generation) {
            image.close?.();
            return false;
          }
          if (
            !Number.isInteger(width) ||
            !Number.isInteger(height) ||
            width < 1 ||
            height < 1 ||
            width > 2048 ||
            height > 2048 ||
            width * height > LIMITS.maxPixels
          ) {
            image.close?.();
            throw new Error("Decoded image exceeds dimension limit");
          }
          // Validate every slice referencing this shared source before allowing it to draw.
          for (const entry of Object.values(this.manifest.assets).filter(
            (e) => this.url(e) === job.url,
          ))
            if (entry.width > width || entry.height > height) {
              image.close?.();
              throw new Error("Sheet grid extends beyond PNG");
            }
          const bytes = width * height * 4;
          if (bytes > this.budgetBytes) {
            image.close?.();
            throw new Error("PNG exceeds decoded budget");
          }
          this.trim(bytes);
          this.images.set(job.url, { image, bytes, used: ++this.clock });
          this.bytes += bytes;
          this.peakBytes = Math.max(this.peakBytes, this.bytes);
          this.notify();
          return true;
        })
        .catch((error) => {
          if (job.gen === this.generation) {
            this.failures.set(job.url, error.message);
            this.notify();
          }
          return false;
        })
        .then((ok) => {
          this.active--;
          if (this.inflight.get(job.url) === job.promise)
            this.inflight.delete(job.url);
          job.resolve(ok);
          this.pump();
        });
      job.promise = this.inflight.get(job.url);
    }
  }
  async preload(ids) {
    return Promise.all([...new Set(ids)].map((id) => this.request(id)));
  }
  ready(id) {
    const e = this.resolve(id);
    return !!e && this.images.has(this.url(e));
  }
  draw(
    ctx,
    id,
    x,
    y,
    width,
    height,
    { state = "idle", time = 0, fallback = null } = {},
  ) {
    const e = this.resolve(id),
      record = e && this.images.get(this.url(e));
    if (!record) {
      if (e) this.request(id);
      if (fallback) {
        const image = typeof fallback === "function" ? fallback() : fallback;
        ctx.drawImage(image, x, y, width, height);
        return true;
      }
      return false;
    }
    record.used = ++this.clock;
    const f = animationFrame(e, state, time),
      scale = Math.min(width / f.width, height / f.height),
      dw = f.width * scale,
      dh = f.height * scale,
      slot = slots[id];
    const ax = slot?.anchor[0] ?? 0.5,
      ay = slot?.anchor[1] ?? 0.85;
    ctx.drawImage(
      record.image,
      f.x,
      f.y,
      f.width,
      f.height,
      x + width * ax - dw * e.anchor[0],
      y + height * ay - dh * e.anchor[1],
      dw,
      dh,
    );
    return true;
  }
  tile(ctx, id, x, y, width, height, { tileWidth = 64, tileHeight = 32 } = {}) {
    if (!this.ready(id)) {
      this.request(id);
      return false;
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, width, height);
    ctx.clip();
    for (let py = y; py < y + height; py += tileHeight)
      for (let px = x; px < x + width; px += tileWidth)
        this.draw(ctx, id, px, py, tileWidth, tileHeight);
    ctx.restore();
    return true;
  }
  stats() {
    return {
      revision: this.revision,
      decodedBytes: this.bytes,
      peakDecodedBytes: this.peakBytes,
      budgetBytes: this.budgetBytes,
      sources: this.images.size,
      loading: this.active,
      coolingSources: [...this.retryAfter.values()].filter(
        (t) => t > Date.now(),
      ).length,
      queued: this.queue.length,
      failures: Object.fromEntries(this.failures),
    };
  }
  dispose() {
    this.generation++;
    this.clearImages();
    for (const j of this.queue) j.resolve(false);
    this.queue = [];
    this.inflight.clear();
    this.retryAfter.clear();
    this.listeners.clear();
  }
}
