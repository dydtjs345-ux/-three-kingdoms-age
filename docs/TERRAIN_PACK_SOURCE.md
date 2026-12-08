# Terrain Pack v0.1 (prototype)
PNG RGBA, nearest-neighbor rendering.
- grass_tile.png: 64x32 diamond, flat repeatable base.
- grass.png, river_reference.png: 64x32 concept-derived reference variants; not seamless.
- forest.png, mountain.png: 96x80 overlays; suggested anchor bottom center, with final alignment to be tested in engine.
- river_01.png through river_0f.png: 64x32 prototype connection tiles. Bit mask: 1 NE, 2 SE, 4 SW, 8 NW (screen diamond edges); sum connected edges. Adjacent tiles must use opposite edges. These simplified rivers are programmatically drawn and not identical to the concept art.
- Actual game asset keys and draw offsets have not been verified.

## Campaign army proposal
One large representative soldier per army, separate from 40x40 tactical soldiers. Suggested 80x80 or 96x96 transparent sprite with bottom-center anchor; army banner and strength label rendered separately. Select army, choose target, show path and estimated turns. On turn resolution move according to movement budget and terrain cost; render a short interpolation between old and new positions. Resolve encounters using existing battle logic. Save location, remaining path and movement budget. Keep AI and player under same rules. Suggested initial base movement: one normal tile per turn, configurable after playtesting.
