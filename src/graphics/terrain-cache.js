// Viewport chunks avoid two 4800x4032 backing stores on mobile Safari.
export function terrainCache(width, height, paint) {
  const overview = document.createElement("canvas"),
    chunkSize = 512,
    limit = 12,
    chunks = new Map();
  let revision = 0,
    hits = 0,
    misses = 0;
  function bakeOverview() {
    overview.width = 1024;
    overview.height = Math.ceil((height * 1024) / width);
    const g = overview.getContext("2d", { alpha: false });
    g.setTransform(1024 / width, 0, 0, 1024 / width, 0, 0);
    g.imageSmoothingEnabled = false;
    paint(g, { x: 0, y: 0, width, height });
  }
  function chunk(x, y) {
    const key = `${x}:${y}`,
      cached = chunks.get(key);
    if (cached) {
      chunks.delete(key);
      chunks.set(key, cached);
      hits++;
      return cached;
    }
    misses++;
    const c = document.createElement("canvas");
    c.width = Math.min(chunkSize, width - x);
    c.height = Math.min(chunkSize, height - y);
    const g = c.getContext("2d", { alpha: false });
    g.translate(-x, -y);
    g.imageSmoothingEnabled = false;
    paint(g, { x, y, width: c.width, height: c.height });
    chunks.set(key, c);
    while (chunks.size > limit) {
      const [old, c] = chunks.entries().next().value;
      chunks.delete(old);
      c.width = c.height = 0;
    }
    return c;
  }
  bakeOverview();
  return {
    draw(g, { scale, ox, oy }, viewWidth, viewHeight) {
      if (scale < 0.65) {
        g.drawImage(overview, 0, 0, width, height);
        return;
      }
      const left = Math.max(0, Math.floor(-ox / scale / chunkSize) * chunkSize),
        top = Math.max(0, Math.floor(-oy / scale / chunkSize) * chunkSize),
        right = Math.min(width, (viewWidth - ox) / scale),
        bottom = Math.min(height, (viewHeight - oy) / scale);
      for (let y = top; y < bottom; y += chunkSize)
        for (let x = left; x < right; x += chunkSize)
          g.drawImage(chunk(x, y), x, y);
    },
    invalidate() {
      for (const c of chunks.values()) c.width = c.height = 0;
      chunks.clear();
      revision++;
      bakeOverview();
    },
    stats() {
      return {
        revision,
        chunks: chunks.size,
        maxChunks: limit,
        hits,
        misses,
        bytes:
          overview.width * overview.height * 4 +
          [...chunks.values()].reduce((n, c) => n + c.width * c.height * 4, 0),
      };
    },
  };
}
