# v0.5 atlas source notes

Original project artwork generated in December 2026; no Kingdom Come assets, screenshots, branding or European buildings are included. The reference is restrained material/lighting direction. These are game interpretations pending period-specific historical review.

`world-atlas-v05.png`: original1536×1024 RGBA, 6×4 cells of256×256. Row-major frames:

| Row | Frames left to right |
|---|---|
| 0 | oak, pine, birch, old bent tree, pine grove, mixed broadleaf grove |
| 1 | granite ridge, shale ridge, rocky pass, wet field, dry field, pasture |
| 2 | cottage, tile-roof house, hall, raised granary, smithy, fortified gate |
| 3 | mine, quarry, logging site, wharf, wall/tower, mountain fort |

`source-fields-v05.png`: retained1254×1254 generated source. `scripts/build-landscape-art.mjs` only normalizes its canvas size to1024×1024, preserving the 4×4 grid in `field-atlas-v05.png`. It does not recolor or repaint it. Row-major frames:

| Row | Frames left to right |
|---|---|
| 0 | curved grain strips, harvested stubble, mixed millet/soil, barley/garden |
| 1 | rice terraces, long paddy/inlet, curved paddy, small divided paddies |
| 2 | bracken/scrub, mossy boulders, reeds/branch, conifer saplings |
| 3 | horse pasture, orchard, overgrown boundary, cart/firewood |

The runtime fetches only manifest sources. It never loads the retained field source or the retained512px army source cells. Existing Terrain Pack v0.1 files stay unchanged. Canvas sampling uses nearest-neighbor; feet/bases use per-entry normalized anchors in the manifest. Add transparent padding and keep a consistent projected ground plane when supplying a replacement pack.

See [current resource specification](../../docs/ASSETS.md) and [implementation/results](../../docs/ART_DIRECTION_V05.md). World/town art is independent from simulation and from40px battle soldiers.
