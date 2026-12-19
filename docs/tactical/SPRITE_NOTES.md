# Tactical soldier art: artist and renderer notes

Five transparent original pixel-art atlases are provided. The pixels are drawn by `build_units.py`; the previous campaign art served as the reference for faction color, armor, and silhouette, not as cut-up source sprites. No external files or image services are needed to regenerate. The atlas and demo are separate from the campaign.

| Faction | Tactical reading | Elite |
|---|---|---|
| Goguryeo | brick-red cloth, pointed helmet, layered iron and split armored skirt, tall oval shield | red pennant guard; separate barded cataphract |
| Baekje | deep-indigo long coat, ochre border, low rounded helmet, pointed ochre-marked shield | indigo court guard with long split hem |
| Silla | light headband tails and bare topknot, narrow olive tunic, ivory collar and small round shield | Hwarang-inspired noble spearman: prolonged spear silhouette, white textile tie, light rib armor |
| Gaya | charcoal and cold iron, rigid vertical iron plate seams, heavier helmet/neck silhouette and high rectangular shield | pronounced iron shoulder flanges and reinforced shield |
| Xianbei | warm tawny coat, pale fur-band conical cap with ear flaps, short wrapped riding coat, small buckler, longer-tailed dun horses | steppe guard; light cavalry has a mounted bow pose, armored cavalry partly barded |

These are game-design interpretations around 400 CE, not claims that one uniform, shield marking, or troop class was worn by everyone in any kingdom. Silla's headband is a carryover from our Hwarang-inspired campaign design; the game does not claim a formal Hwarang unit in 400 CE.

The Lamadong/Beipiao find informs the possible armored rider/horse silhouette ([restoration study](https://pubmed.ncbi.nlm.nih.gov/40925564/)); it does not mean every Xianbei rider had horse armor. [Henan Museum's Northern Qi ceramic reference](https://www.chnmus.net/sitesources/hnbwy/page_pc/Collections/Pottery/articleb2895bd8d86b4f9392c0b6bca034146f.html) and [Princeton's Northern Wei tomb figures](https://artmuseum.princeton.edu/art/collections/objects/29319) are later sources, treated as comparative visual inspiration only. The particular tawny palette, cap trim, and buckler design are fictional game identifiers.

## Metadata and simulation boundary

`assets/units.json` maps faction → role → pose. Each record specifies native `w,h` and an integer `anchor:[x,y]` relative to the upper-left of its source cell. Canvas screen space uses east = +x, south = +y. Clipping a shadow or body to the cell is not needed; draw the complete rect. There is no terrain or shadow baked into the soldier atlases.

* `light,sword,spear,archer,archerDagger`: 16×24, anchor (8,22).
* `heavy,elite`: 20×28, anchor (10,25).
* `lightcav,armored`: 32×32, anchor (16,28).
* Goguryeo `cataphract`: 40×36, anchor (20,32).

For each role, `states[state].dirs[dir]` contains each frame's source upper-left pixel coordinate. Rect height/width are stable and stored once per role. Target coordinates subtract the native anchor from the individual slot's draw position. Keep pixel smoothing off and depth-sort by world foot/hoof location (not projected frame bounds). Do not use PNG alpha, displayed density or a visible casualty pose to decide damage or morale; the battle simulation remains authoritative.

The states' frame counts are: idle 3; march 8; run 8; attack 6; defend 4; hit 4; charge 8; retreat 8; die 7. The atlas supplies all eight screen compass directions for all 46 faction/role entries. Independent phase offsets are applied by the renderer. `hit` and `die` do not loop; on the last die pose, hold the corpse or remove it via a separate visual budget. For other animations read the clip's specified FPS. An infantry charge request gets a fast gait, not a bespoke extra weapon move; attack, hit and death are efficient raster poses, not anatomical simulation. All palette variants share a rig, and the art intentionally sacrifices fine armor and face detail at native 16–40px widths. `tactical-roster.png` is a presentation-only contact sheet shown enlarged at nearest-neighbor and is not an atlas.

## Close-combat archer visual variant

`archerDagger` is a sprite key, not another recruitable unit. It shares the normal archer's 16×24 footprint, (8,22) anchor, facings and clip lengths. When the battle snapshot reports an archer holding a dagger, use the close-range art with a short blade and stowed bow while retaining its normal unit ID, faction and state. Select the original `archer` art again when it switches back to bow. The tactical simulation governs the weapon switch, not the sprite.

## Rebuild and verify

Run `python build_units.py` and `python verify_units.py` (Pillow, Python 3). The tests check format, source-rect bounds, transparent gutters, frame alpha, direction coverage, loop flags, and visually distinct frame pixels within every clip. Browser performance is assessed separately by the demo.

### Cataphract visual revision
The Goguryeo cataphract alone was redrawn following the owner’s two visual references: the reconstruction informs the ribbed conical iron helmet and red tassel, with red cloth under layered rider armor; the mural reference informs the full hanging lamellar barding with red edging, armored neck and faceplate and long riding lance. The illustrations are treated as visual references, not proof of an exact uniform. All 448 cataphract frames were revised without changing slot dimensions (40 × 36), compass facings, anchor [20,32], timings, battle stats, or other soldier art.

### Baekje Court Guard visual revision
The Baekje elite slot is now labeled 궁정 호위대 in the formation panel. Its grounded game design uses a long split indigo coat, low iron helmet with a muted bronze brow band, broad ochre-edged shoulders, and a tall diagonally marked wooden shield with an iron-colored rim. The ring-pommel sword and raised shield keep the guard distinguishable while moving. This is a fictional Baekje-inspired unit, not an assertion of a documented uniform or named formation. Only the 448 Baekje elite frames changed; the 20 × 28 frame dimensions, [10,25] anchor, timings, other sprites and combat model are preserved.
