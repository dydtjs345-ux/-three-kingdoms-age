import { AssetManager } from "./graphics/asset-manager.js?v=0.2-terrain-1";
import { slots } from "./graphics/catalog.js?v=0.2-terrain-1";
export const assets = new AssetManager({
  baseURL: new URL("../assets/", import.meta.url),
});
let initialized;
export function initializeAssets() {
  if (initialized) return initialized;
  initialized = (async () => {
    const abort = new AbortController(),
      timer = setTimeout(() => abort.abort(), 8000);
    try {
      const response = await fetch(
        new URL("../assets/manifest.json", import.meta.url),
        { signal: abort.signal, cache: "no-cache" },
      );
      if (!response.ok) throw new Error(`manifest HTTP ${response.status}`);
      assets.configure(await response.json());
      await assets.preload(
        Object.keys(assets.manifest.assets).filter(
          (id) => !["units", "effects"].includes(slots[id].group),
        ),
      );
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error.message };
    } finally {
      clearTimeout(timer);
    }
  })();
  return initialized;
}
const uiFallbacks = new WeakMap();
export function paintUIAssets(root = document) {
  for (const node of root.querySelectorAll("[data-asset]")) {
    const id = node.dataset.asset;
    if (!uiFallbacks.has(node)) uiFallbacks.set(node, node.innerHTML);
    if (!assets.ready(id)) {
      if (node.querySelector("canvas")) node.innerHTML = uiFallbacks.get(node);
      if (assets.resolve(id)) assets.request(id);
      continue;
    }
    let canvas = node.querySelector("canvas");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.width = 48;
      canvas.height = 48;
      canvas.style.cssText =
        "width:24px;height:24px;image-rendering:pixelated;vertical-align:middle";
      canvas.setAttribute("aria-hidden", "true");
      node.replaceChildren(canvas);
    }
    const g = canvas.getContext("2d");
    g.clearRect(0, 0, 48, 48);
    g.imageSmoothingEnabled = false;
    assets.draw(g, id, 0, 0, 48, 48);
  }
}
