import { tacticalSimulation } from "./tactical-engine.js?v=0.8.0";
import "./tactical-v20/renderer.js?v=0.8.0";
import "./tactical-v20/battle-sound.js?v=0.8.0";
const root = "./assets/tactical-v20/";
const json = async (name) => {
  const r = await fetch(root + name);
  if (!r.ok) throw Error(`전장 자료 ${name} 오류`);
  return r.json();
};
const image = (name) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(Error(`전장 이미지 ${name} 오류`));
    img.src = root + name;
  });
async function load(factions) {
  const [meta, fxMeta] = await Promise.all([
      json("units.json"),
      json("fx.json"),
    ]),
    atlas = {},
    combatAtlas = {};
  const [terrain, fx, bloodAtlas, atmosphereAtlas] = await Promise.all([
    image("battlefield.webp"),
    image("fx-atlas.png"),
    image("blood-decals.png"),
    image("atmosphere.png"),
    ...factions.map(async (f) => {
      atlas[f] = await image(meta.images[f]);
      combatAtlas[f] = await image(meta.combatImages[f]);
    }),
  ]);
  return {
    meta,
    fxMeta,
    atlas,
    combatAtlas,
    terrain,
    fx,
    bloodAtlas,
    atmosphereAtlas,
  };
}
export function createTacticalRenderer(canvas) {
  let renderer = null,
    loading = false,
    key = "",
    failed = false,
    current = null,
    viewBattle = null,
    zoomFactor = 1;
  const camera = { x: 1200, y: 710, zoom: 0.3 },
    pointers = new Map(),
    sound = new globalThis.BattleSound.BattleSound({ assetRoot: root });
  let lastPointer = null,
    pinch = 0;
  canvas.addEventListener("pointerdown", (e) => {
    if (!current) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    lastPointer = { x: e.clientX, y: e.clientY };
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!current || !pointers.has(e.pointerId)) return;
    const p = { x: e.clientX, y: e.clientY };
    pointers.set(e.pointerId, p);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()],
        d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch > 0)
        zoomFactor = Math.max(0.6, Math.min(7, (zoomFactor * d) / pinch));
      pinch = d;
    } else if (lastPointer) {
      camera.x -= (p.x - lastPointer.x) / camera.zoom;
      camera.y -= (p.y - lastPointer.y) / camera.zoom;
    }
    lastPointer = p;
  });
  for (const name of ["pointerup", "pointercancel"])
    canvas.addEventListener(name, (e) => {
      pointers.delete(e.pointerId);
      lastPointer = null;
      pinch = 0;
    });
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!current) return;
      e.preventDefault();
      zoomFactor = Math.max(
        0.6,
        Math.min(7, zoomFactor * Math.exp(-e.deltaY * 0.001)),
      );
    },
    { passive: false },
  );
  return {
    draw(b) {
      current = null;
      viewBattle = b;
      if (!b.tacticalBattle) return false;
      const actual = b.tacticalBattle,
        sim = tacticalSimulation(actual),
        factions = [...new Set(b.sides.map((s) => s.faction))];
      // These nations have no supplied V20 uniform. Keep their existing graphics.
      if (
        factions.some(
          (f) => !["goguryeo", "baekje", "silla", "gaya"].includes(f),
        )
      )
        return false;
      const next = factions.slice().sort().join("|");
      if (next !== key) {
        key = next;
        renderer = null;
        failed = false;
        loading = false;
        camera.x = 1200;
        camera.y = 710;
        zoomFactor = 1;
      }
      if (!renderer && !loading && !failed) {
        loading = true;
        const wanted = key;
        load(factions)
          .then((assets) => {
            if (key === wanted)
              renderer = new globalThis.BattleRenderer(canvas, assets);
          })
          .catch(() => {
            if (key === wanted) failed = true;
          })
          .finally(() => {
            if (key === wanted) loading = false;
          });
      }
      if (!renderer) return false;
      current = sim;
      camera.zoom = Math.max(
        0.14,
        Math.min(canvas.clientWidth / 1800, canvas.clientHeight / 850) *
          zoomFactor,
      );
      renderer.draw(sim, camera, 0.75);
      return true;
    },
    inspect(b, x, y) {
      if (!current) return null;
      const wx = camera.x + (x - canvas.clientWidth / 2) / camera.zoom,
        wy = camera.y + (y - canvas.clientHeight / 2) / camera.zoom;
      const actor = current.actors
        .filter((a) => !a.dead && !a.dying)
        .sort(
          (a, b) =>
            Math.hypot(a.x - wx, a.y - wy) - Math.hypot(b.x - wx, b.y - wy),
        )[0];
      return actor
        ? b.units.find(
            (u) => u.id === current.formations[actor.formation].campaignUnitId,
          )
        : null;
    },
    async toggleSound(b) {
      if (sound.enabled) {
        sound.disable();
        return false;
      }
      return sound.enable(tacticalSimulation(b));
    },
    soundUpdate(b, { speed = 1, paused = true, hidden = false } = {}) {
      if (!b?.tactical) {
        sound.disable();
        return;
      }
      sound.update(
        tacticalSimulation(b),
        camera,
        speed,
        paused,
        canvas.clientWidth,
        canvas.clientHeight,
        hidden,
      );
    },
    setVolume(value) {
      sound.setVolume(value);
    },
    effects(value) {
      if (renderer) {
        renderer.bloodLevel = value;
        renderer.atmosphereLevel = value;
      }
    },
    zoom(value) {
      zoomFactor = Math.max(0.6, Math.min(7, zoomFactor * value));
    },
    get status() {
      return {
        ready: !!current && !!renderer && !failed,
        loading,
        error: failed,
        drawn: renderer?.last?.drawn || 0,
        camera: { ...camera },
        audio: sound.status(),
      };
    },
  };
}
