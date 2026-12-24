# AOD traditional portrait atlas — design note

Original fictional persons, approximately AD 400 Korean/NE Asian strategy setting, drawn in a consistent traditional ink-and-mineral-pigment-on-hanji inspired style. Generated with built-in ImageGen; WebP files are lossily compressed at quality 83, mechanically cropped from image sheets and resized to 256 × 256 pixels. No color swap or programmatic face overlay is used.

File pattern: `{realm}-{identity}-{stage}.webp`.
Stages: 0 childhood; 1 youth; 2 adulthood; 3 middle age; 4 old age.
Identity IDs: m01, f01; each complete identity retains its appearance and progresses only by age. Two male and two female identities per realm (m01/m02 and f01/f02), 20 complete five-stage series. All 100 WebP files decode at 256 × 256; combined asset payload 1,404,770 bytes (1.34 MiB).

Historical visual directions are inspired by evidence, not asserted as exact reconstruction of AD 400 clothing:
- Goguryeo: tomb murals, angular/soft caps, crossed layered jacket, rank-dependent ornament.
- Baekje: narrow cloth cap, restrained silver flower emblem for elite adults, broad contrasting collar and dark muted rank robes.
- Silla: simple low/fitted cloth headwear or hair band, restrained bronze/gold ornaments, earth-tone fabric; no later Hwarang costume.
- Gaya: archaeological gilt bronze, blue-green glass bead and textile references; modest practical garments and soft cap.
- Later Yan: Murong/Xianbei riding-culture inspired rounded/pointed felt caps, fitted wool layers and restrained gilt leaf motif, with late dating of some archaeological examples acknowledged.

Variation: this is a compact starting pool of fictional individual identities, not a population-wide face database or model of ethnicity. Faces and features are not fixed biological categories by birthplace. Expand with diverse overlapping facial variations across regional banks.

Visual historical source leads:
- Goguryeo, National Museum of Korea: https://www.museum.go.kr/MUSEUM/contents/M0202030000.do?exhiSpThemId=4101&listType=list&menuId=past&schM=view
- Goguryeo tomb mural context: https://encykorea.aks.ac.kr/Article/E0004831
- Baekje, NMK gold diadem (Muryeong, 501–523, later comparative evidence): https://www.museum.go.kr/MUSEUM/contents/M0501000000.do?relicRecommendId=16892&schM=view
- Silla, NMK comparative material: https://www.museum.go.kr/MUSEUM/contents/M0501000000.do?pageSize=10&relicRecommendCategory=&relicRecommendId=418984&sc=&schM=view&sv=
- Gaya, Gimhae Museum: https://gimhae.museum.go.kr/kr/html/sub02/020105.html
- Later Yan, Xianbei material comparison (Feng Sufu 415 evidence is slightly later): https://libmma.contentdm.oclc.org/digital/api/collection/p15324coll10/id/56425/download

Final initial pool: 20 identities (2 male + 2 female per realm × 5 realms), 100 WebPs, total 1404770 bytes, all 256×256 and verified decoded.

## Portrait pool expansion v0.2
The original 100 WebPs are preserved byte-for-byte; The new bank adds four identities per realm (f03, f04, f05, m03), giving 40 identities total, 25 female and 15 male, all with five age stages. 100 new faces/stages generated as original traditional portrait atlases with three female and one male identity per realm. The adult women emphasize varied elegant, clear-featured, smiling, and warm appearances without modern cosmetics or photographic glamour; clothing and the natural aging sequence are preserved. All 200 files are 256 × 256 WebP, aggregate 2,897,194 bytes (2.76 MiB). Each retained original ID remains legal and must not be changed when loading an existing saved person.
