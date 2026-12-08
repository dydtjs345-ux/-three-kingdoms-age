# Terrain Pack v0.1

첨부 팩의 PNG 20개를 원본 그대로 보존한다. 기본 manifest는 grass_tile.png, forest.png, mountain.png, river_01.png–river_0f.png를 사용한다. grass.png와 river_reference.png는 비연속 참고 이미지이므로 등록하지 않는다.

- `terrain.grass`: 64×32 마름모. 중심 간격 (±32, ±16)으로 반복한다.
- `terrain.river.01`–`.0f`: 64×32. 비트 1=NE, 2=SE, 4=SW, 8=NW, 서로 반대 변끼리 연결한다.
- `terrain.tree.0/1/2`: 같은 forest.png를 공유하며 96×80, anchor [.5,1].
- `terrain.mountain`: 96×80, anchor [.5,1]. 숲/산은 화면 발밑 y로 정렬한다.

[원본 README](../../docs/TERRAIN_PACK_SOURCE.md) · [적용·검증 보고서](../../docs/TERRAIN_ARMIES.md).
