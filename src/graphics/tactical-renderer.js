import "../tactical/vendor/renderer.js?v=0.5.1";
// Render snapshots only. No campaign, save, command, or simulation dependencies.
const root = new URL("../../assets/tactical/sasha/", import.meta.url);
let metadata;
const images = new Map();
const image = (name) => {
  if (!images.has(name))
    images.set(
      name,
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(Error(`전술 이미지 로드 실패: ${name}`));
        img.src = new URL(name, root).href;
      }),
    );
  return images.get(name);
};
function meta() {
  return (metadata ??= Promise.all(
    ["units.json", "fx.json"].map(async (name) => {
      const r = await fetch(new URL(name, root));
      if (!r.ok) throw Error(`전술 메타데이터 로드 실패: ${name}`);
      return r.json();
    }),
  ));
}
export function createTacticalRenderer(canvas) {
  let renderer,
    current,
    key,
    loading = Promise.resolve(),
    failure,
    disposed = false;
  let fitted = false,
    zoomed = false;
  let generation = 0,
    finishedAt = null;
  let lastPaintKey;
  const camera = { x: 1200, y: 700, zoom: 0.5 },
    pointers = new Map(),
    listeners = [];
  const on = (type, fn, opts) => {
    canvas.addEventListener(type, fn, opts);
    listeners.push([type, fn, opts]);
  };
  function fit() {
    camera.x = 1200;
    camera.y = 700;
    camera.zoom = Math.max(
      0.08,
      Math.min(canvas.clientWidth / 2460, canvas.clientHeight / 1460),
    );
    fitted = true;
    zoomed = false;
  }
  function zoom(amount) {
    camera.zoom = Math.max(0.08, Math.min(3.5, camera.zoom * amount));
    zoomed = true;
  }
  function focus() {
    const fs =
      current?.tactical.formations.filter(
        (f) => f.alive && !f.routed && !f.reserve,
      ) || [];
    const engaged = fs.filter((f) => f.inContact),
      group = engaged.length ? engaged : fs;
    if (group.length) {
      camera.x = group.reduce((n, f) => n + f.x, 0) / group.length;
      camera.y = group.reduce((n, f) => n + f.y, 0) / group.length;
    }
    camera.zoom = Math.max(
      0.3,
      Math.min(1.35, canvas.clientWidth / 900, canvas.clientHeight / 500),
    );
    zoomed = true;
  }
  on(
    "wheel",
    (e) => {
      e.preventDefault();
      zoom(Math.exp(-Math.max(-180, Math.min(180, e.deltaY)) * 0.002));
    },
    { passive: false },
  );
  on("pointerdown", (e) => {
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    canvas.setPointerCapture(e.pointerId);
  });
  on("pointermove", (e) => {
    if (!pointers.has(e.pointerId)) return;
    const before = pointers.get(e.pointerId),
      after = [e.clientX, e.clientY];
    if (pointers.size === 2) {
      const other = [...pointers].find(([id]) => id !== e.pointerId)[1];
      zoom(
        Math.hypot(after[0] - other[0], after[1] - other[1]) /
          Math.max(1, Math.hypot(before[0] - other[0], before[1] - other[1])),
      );
    } else {
      camera.x -= (after[0] - before[0]) / camera.zoom;
      camera.y -= (after[1] - before[1]) / camera.zoom;
      zoomed = true;
    }
    camera.x = Math.max(80, Math.min(2320, camera.x));
    camera.y = Math.max(70, Math.min(1330, camera.y));
    pointers.set(e.pointerId, after);
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    on(type, (e) => pointers.delete(e.pointerId));
  const observer = new ResizeObserver(() => {
    if (!zoomed) fit();
  });
  observer.observe(canvas);
  function draw(b) {
    if (disposed) return;
    current = b;
    if (key !== b.id) {
      key = b.id;
      finishedAt = null;
      lastPaintKey = null;
      fit();
    }
    const factions = [...new Set(b.tactical.formations.map((f) => f.faction))];
    if (!renderer || factions.some((f) => !renderer.atlas[f])) {
      if (!canvas.dataset.tacticalLoading) {
        canvas.dataset.tacticalLoading = "true";
        const requestGeneration = generation;
        loading = (async () => {
          const [units, fxMeta] = await meta(),
            atlas = {};
          await Promise.all(
            factions.map(async (f) => {
              atlas[f] = await image(units.images[f]);
            }),
          );
          const [terrain, fx] = await Promise.all([
            image("battlefield.webp"),
            image("fx-atlas.png"),
          ]);
          if (!disposed && generation === requestGeneration)
            renderer = new globalThis.BattleRenderer(canvas, {
              atlas,
              meta: units,
              terrain,
              fx,
              fxMeta,
            });
        })()
          .catch((e) => {
            failure = e;
          })
          .finally(() => {
            if (generation === requestGeneration)
              delete canvas.dataset.tacticalLoading;
          });
      }
      const c = canvas.getContext("2d");
      c.fillStyle = "#252c24";
      c.fillRect(0, 0, canvas.width, canvas.height);
      c.fillStyle = "#eee3ca";
      c.fillText(failure?.message || "전술 그래픽 로딩 중…", 12, 24);
      return;
    }
    if (!fitted) fit();
    // At 60Hz the fixed 30Hz model often produces the exact same picture twice.
    // Skip only identical pictures; retain every simulation/animation/camera change.
    const paintKey = [
      b.id,
      b.time,
      camera.x,
      camera.y,
      camera.zoom,
      canvas.clientWidth,
      canvas.clientHeight,
      globalThis.devicePixelRatio,
    ].join(":");
    if (!b.finished && paintKey === lastPaintKey) return;
    lastPaintKey = paintKey;
    let scene = b.tactical;
    if (b.finished) {
      finishedAt ??= performance.now();
      const elapsed = Math.min(1.2, (performance.now() - finishedAt) / 1000);
      scene = {
        ...scene,
        effects: scene.effects
          .map((e) => ({ ...e, age: e.age + elapsed }))
          .filter((e) => e.age < e.life),
        formations: scene.formations.map((f) => ({
          ...f,
          units: f.units.map((u) =>
            u.dead
              ? { ...u, age: u.age + elapsed }
              : u.dying && elapsed > u.hitUntil
                ? {
                    ...u,
                    dead: true,
                    dying: false,
                    state: "die",
                    age: elapsed - u.hitUntil,
                  }
                : { ...u, stateAge: u.stateAge + elapsed },
          ),
        })),
      };
    }
    renderer.draw(scene, camera, 1);
  }
  return {
    draw,
    fit,
    zoom,
    focus,
    release() {
      generation++;
      delete canvas.dataset.tacticalLoading;
      current = null;
      renderer = null;
      key = null;
      lastPaintKey = null;
      images.clear();
    },
    inspect(b, x, y) {
      const wx = camera.x + (x - canvas.clientWidth / 2) / camera.zoom,
        wy = camera.y + (y - canvas.clientHeight / 2) / camera.zoom;
      let selected,
        best = Infinity;
      for (const f of b.tactical.formations)
        for (const u of f.units) {
          if (u.dead || u.dying) continue;
          const d = (u.x - wx) ** 2 + (u.y - wy) ** 2;
          if (d < best) {
            best = d;
            selected = f.campaignUnit;
          }
        }
      return b.units.find((u) => u.id === selected);
    },
    get ready() {
      return loading;
    },
    dispose() {
      disposed = true;
      observer.disconnect();
      for (const args of listeners) canvas.removeEventListener(...args);
      pointers.clear();
      current = null;
      renderer = null;
    },
  };
}
