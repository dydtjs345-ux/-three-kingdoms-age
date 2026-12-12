# 외부 그래픽 리소스 구조와 제작 규격

## v0.5 현재 아트 규격

최신 적용 결과와 메모리·테스트·한계는 [v0.5 아트 보고서](ART_DIRECTION_V05.md)를 우선한다. 아래 v0.2/v0.3 항목은 보존된 도입 기록이다. 게임은 실제 육각 스키마4이며 외형 변경으로 저장 구조를 바꾸지 않는다.

- 기본 원화: `terrain/world-atlas-v05.png`1536×1024(6×4), `terrain/field-atlas-v05.png`1024×1024(4×4). 모두256×256 투명 셀, 발/바닥 앵커는 항목별 manifest 설정.
- 수목: `terrain.tree.0`–`.5`; 암반: `terrain.ridge.0`–`.2`; 논/밭: `terrain.field.wet.0`–`.3`, `terrain.field.dry.0`–`.3`; 환경: `terrain.scrub/boulders/reeds/saplings/pasture/orchard/boundary/cart`.
- 건축 조각: `world.cottage/house/hall/granary/smithy/gate/mine/quarry/logging/wharf/wall/mountainFort`. 국가 전용 `world.<국가>.<조각>`을 먼저 찾고 공용 조각으로 대체한다. 128/256px 투명 정사각 PNG 권장. `settlement.<국가>.<capital/city/village/fort>`와 방어시설 전체 PNG 교체도 유지한다.
- 전략 `army.<국가>`는96×96. 현재 원화의 실제 발 위치에 맞춰 앵커 .5/.98을 쓴다. 전투 `unit.<국가>.<병종>`은40×40 그대로다. 전략 원본 시트와 필드 생성 원본은 보존하지만 자동 다운로드하지 않는다.
- 지도 장식은 실제 타일과 시설을 읽어 배치하고 게임 RNG를 사용하지 않는다. 새 기본 지표는 절차적 재질·벡터 수로다. 구형 Terrain Pack과 마름모/하천 연결 렌더 경로는 보존한다.
- 같은 src+revision은 **분류가 달라도 한 번만** 디코딩한다. 예: `world.house`에 `"sourceGroup":"terrain"`을 지정하면 실제 파일을 terrain/에 있는 공유 시트에서 읽는다. sourceGroup은 기존6개 디렉터리만 허용한다. 생략 시 해당 논리 분류의 디렉터리를 사용한다. 외부 URL·상위 경로·2048px 초과·예산 초과는 계속 거부한다.
- 새 기본 팩 계산상 디코딩 약10.38MiB, 합성 정착지 캐시 최대6.5MiB, 실패 대체 그림 최대1.5MiB. 이는 OS 실측이 아니다. 실제 iPhone FPS·메모리·발열은 미측정이다.

개별 PNG·시트의 frame/columns/rows/anchor/animations를 바꾸고 revision을 올리면 되며 게임 로직은 수정하지 않는다. UI 아이콘은32×32 셀, 지형·건축은 정적 idle을 사용한다. 방향별/계절별 시트 선택과 주민/날씨 애니메이션은 아직 없다.

> v0.4의 실제 육각 영토·고정4슬롯·이동 규칙은 [최신 보고서](HEX_TERRITORIES_V04.md)를 기준으로 합니다. 아래 v0.3 수치는 해당 버전 기록입니다.

게임 규칙·수치·저장 형식을 유지한 렌더링 분리 작업이다. `assets/manifest.json`만 수정하면 외부 PNG/스프라이트 시트를 적용한다. 현재 기본 manifest는 Terrain Pack v0.1과 국가별 전략 군단 PNG를 등록한다. [적용 및 이동 검증 보고서](TERRAIN_ARMIES.md)를 참고한다. `manifest.placeholders.json`의 빈 등록 목록을 사용하면 기존 합성 그래픽으로 복귀한다. 포함된 `*-example.png`는 기존 창작 임시 그래픽을 내보낸 교체 예제이며 완성 아트 팩이 아니다.


## v0.3 현재 규격 (아래 v0.2 분석보다 우선)

월드4800×4032, 지표 **96×48** 렌더링이다. 기존 Terrain Pack의64×32 마름모 PNG는 nearest-neighbor로1.5배 확대하며 파일 자체를 재가공하지 않는다. 새 팩은96×48 원본을 권장한다. 이동 규칙은 영지 그래프이며 시각 타일과 독립이다. [v0.3 전체 보고서](FOUNDATION_V03.md).

| 대상 | 권장 원본 / 앵커 | 현재 표시 |
|---|---|---|
| `terrain.grass`, `terrain.river.01`–`.0f` | **96×48**, .5/.5 | 월드96×48, 기존64×32도 지원 |
| 산/나무/농경지 | 96×80, .5/.85 | 산/숲96×80, 근접 농경45×31 |
| `settlement.<국가>.<capital/city/village/fort>` | 96×80 또는192×160, .5/.85 | 마을48–64 / 도시84–104 / 수도110 월드 폭, 선택 강조 별도 |
| `defense.<국가>.<wall/mountainFort/fortress/gate>` | **96×64**, .5/.85, `buildings/` | 민간 건축과 별도 레이어, 실제 성곽 레벨>0만 표시 |
| `army.<국가>` | **96×96**, .5/.9 | 실제 동원군만 대표1명, 병력 수만 상시 표시 |
| `unit.<국가>.<병종>` | **40×40**, .5/.9 | 기존 자동전투 전용, 전략 병사와 독립 |
| 건축/UI | 32×32 또는64×64 | 24 CSS px 기본 |

정착지 종류10개를 민간 규모+별도 군사 그림으로 조합한다. 전용 관문/항구/요새 완성 원화는 미제작이다. 방어 ID와 `building.irrigation`을 새로 지원한다. `assets/units/strategy/*.png`6종은 낮은 채도의 임시 그림으로 변경했으며 최종 아트가 아니다.

WebKit에서 확대 마름모의 투명 경계가 벌어지는 것을 `terrain-painter.js`의1픽셀 underpaint와 하천 연결선으로 보정한다. 다른 팔레트 팩을 넣을 때 manifest 각 지표/하천 항목의 선택값 **`"edgeColor":"#6c7045"`**(하천 예:`#6c8e97`)로 틈 보정색을 지정할 수 있다. 반드시6자리16진색이다. PNG/시트/애니메이션 설정과 기존 fallback은 유지한다. 정적 지형·마을은 idle 첫 프레임, 전투의4–8프레임6–10fps 권장/12fps상한은 그대로다.

현재 캐시는 지형 개요1024×861 +512px 청크 최대12장(LRU), 정치 오버레이1024×861이다. 전체4800×4032 배경 캔버스2장을 만들지 않는다. 지형 캐시 계산상 최대15.36MiB, 정치 오버레이 약3.36MiB이며 외부 PNG24MiB예산/DPR1.5/동시로딩2개는 별도다. 화면 밖 정착지·장식 생략, 확대 수준별 표시를 적용한다. **총 Safari 메모리/FPS는 미측정**이다.

현재 실행/검증 결과는 [v0.3 보고서](FOUNDATION_V03.md)를 기준으로 한다. 아래의64×32/1235×1029/60개 테스트/PR#2 수치는 이전 리소스 분리 시점의 기록이다.

## 보존된 v0.2 구조 분석과 도입 기록

## 경계와 파일

```text
src/world,economy,recruitment,campaign,characters,battle,orders,save,data,geography.js
    게임 상태 / 검증 / RNG / 10Hz 전투 (경제·모집·전투 규칙 유지)
src/movement.js          공유 이동 비용·예산·구간 진행도 / orders·campaign 연결
                         ↓ 읽기
src/presentation.js     mapView / battleView: 화면용 복사본, 계산된 병력·소속·이동 가능 거점
                         ↓
src/strategy-map.js     지도, 카메라, 터치, 클릭 대상
src/render.js           전투 표시와 부대 선택
src/atlas.js            기존 API 및 리소스 인식 지형·성읍 그리기
                         ↓
src/resources.js        manifest 시작 로딩 / UI 아이콘 연결
src/graphics/asset-manager.js  다운로드·검증·공유 캐시·프레임 그리기
src/graphics/asset-schema.js   manifest 형식·상한
src/graphics/catalog.js       시각 ID·기준 크기·앵커·색상·실루엣 (전투 수치 참조 없음)
src/graphics/{placeholders,unit-placeholders}.js  기존 합성 아트 fallback
                         ↓
assets/manifest.json + terrain/settlements/buildings/units/effects/ui/*.png
```

렌더러는 경제/모집/명령/전투 계산 모듈을 가져오지 않는다. 지도 지리 좌표·강·수도 목록은 기존 `geography.js`의 상수를 공유한다. `presentation.js`가 게임 규칙의 `routeTo`/`ownerFaction`/`strength`를 호출하고 결과를 넘긴다. 전투 복사본은 같은 전투·tick 동안 재사용하며 렌더링마다 부대 배열을 새로 만들지 않는다. 입력 콜백은 거점/군대 ID만 UI에 전달한다. 이미지·애니메이션·실루엣은 비용/전투 판정/RNG/저장 데이터에 들어가지 않는다.

## 기존 구조 분석 / 권장 제작 크기

Canvas 2D이며 고정 타일 격자의 게임이 아니다. 실제 해안선과 강은 벡터, 영토는 거점 기반 Voronoi 다각형이다. **64×32는 새 지표 텍스처와 쿼터뷰 제작 기준**이며, 이동/충돌 타일 크기가 아니다. 원화의 시점은 위에서 비스듬히 내려다보는 쿼터뷰로 통일한다.

| 종류                           | 현재 원본 / 화면 크기                                   | 권장 PNG 프레임                                         | 기준 앵커 (x,y) |
| ------------------------------ | ------------------------------------------------------- | ------------------------------------------------------- | --------------- |
| 지표·물 `terrain.ground/water` | 기존 단색·점/선 텍스처                                  | 64×32 반복 가능한 꽉 찬 사각 텍스처                     | 0,0             |
| 나무·산·밭                     | 캐시 96×80; 지도 나무 24×23, 산 48×40, 밭 45×31 논리 px | 96×80 투명 PNG                                          | .5,.85          |
| 수도·도시·마을·산성            | 캐시 96×80; 줌과 종류에 따라 크기 변화                  | 96×80, 필요하면 192×160 (동일 화면 크기로 축소)         | .5,.85          |
| 건물 아이콘                    | 기존 Unicode; 새 UI 슬롯 24 CSS px                      | 32×32 또는 64×64                                        | .5,.5           |
| 보병·궁병                      | 기존 캐시 셀 40×40; 실루엣 목표 16×24 / 중장 20×28      | 투명 여백 포함 **40×40 셀**                             | .5,.9           |
| 기병·개마                      | 같은 40×40; 목표 실루엣 32×32 / 40×36                   | 40×40; 창/장식이 넘치면 64×64로 제작하고 여백/앵커 검토 | .5,.9           |
| 화살 `effect.projectile`       | 기존 5px 선                                             | 16×8                                                    | .5,.5           |
| 돌격·패주·선택 효과            | 기존 패주 투명도/선택 타원; 돌격 추가 이미지는 없음     | 64×32, 4–8프레임                                        | .5,.5           |
| 메뉴·자원·군대 표식            | Unicode; 새 아이콘 24 CSS px, 내부 48×48 Canvas         | 메뉴 32×32/64×64, 자원·지도 표식 24×24/48×48            | .5,.5           |

병사 한 개의 전투 표시 상자는 `min(31, 화면 폭/27)` CSS px로 유지한다. 렌더러가 원본 프레임의 종횡비를 유지하며 이 상자에 넣는다. 큰 PNG를 넣어도 병력 수·범위·선택 반경은 늘어나지 않는다. 기본 앵커는 기존 상자 안의 기준점이며 PNG 안에서 발/건물 바닥 위치에 맞게 `anchor`를 조절한다. 세부 위치는 기존 fallback과 나란히 검수한다. 전투의 상대편은 같은 원화를 좌우 반전한다.

지표 texture는 화면에 64×32 사각형으로 반복하며 육지 폴리곤으로 clip한다. 투명한 마름모 하나만 넣으면 빈 곳에 기존 바닥색이 보인다. 나무/산/밭·건축물은 투명 배경의 개별 쿼터뷰 오브젝트가 적합하다. 강·해안선·국경선 자체는 벡터를 유지한다.

## 실제 교체 방법

1. PNG를 알맞은 디렉터리에 넣는다. 영문·숫자·밑줄·하이픈 파일명을 사용한다. PNG만 허용하며 외부 URL, SVG, data URL, `..` 경로는 거부한다.
2. `assets/manifest.json`의 `assets`에 시각 ID와 파일/프레임을 등록한다. 등록하지 않은 ID는 기존 그림을 사용한다.
3. 이미지 변경마다 `revision` 값을 바꾸고 게시한다. 브라우저 새로고침으로 적용한다. 저장 파일 이전이나 게임 코드 수정은 필요 없다.
4. 6개 분류가 연결된 실행 예제는 `manifest.example.json`이다. 이를 manifest.json으로 복사하면 예제 PNG가 활성화된다. 기본 배포에서는 비활성이다.

```json
{
  "schemaVersion": 1,
  "revision": "my-art-2026-12-01",
  "assets": {
    "unit.goguryeo.light": {
      "src": "units/goguryeo/light-example.png",
      "frame": { "width": 40, "height": 40 },
      "columns": 2,
      "rows": 1,
      "anchor": [0.5, 0.9],
      "animations": {
        "idle": { "frames": [0], "fps": 1 },
        "advance": { "frames": [0, 1], "fps": 8 }
      }
    }
  }
}
```

`src`는 **assets 디렉터리 기준**이다. 예: 게임이 `/repository/`에서 실행되면 `/repository/assets/units/...png?rev=...`를 읽는다. 루트 경로를 하드코딩하지 않아 GitHub Pages 프로젝트 경로를 지원한다. PNG 수집은 manifest 기준이며 디렉터리 전체를 자동 다운로드하지 않는다.

## 사용 가능한 시각 ID

전체 목록·기준 크기는 `src/graphics/catalog.js`의 `slots`가 기준이다.

- 지형: `terrain.tree.0`, `.1`, `.2`, `terrain.mountain`, `terrain.farm`, `terrain.ground`, `terrain.water`, `terrain.grass`, `terrain.river.01`–`.0f`. grass와 river는 64×32 마름모 격자로 연결한다.
- 전략 군단: `army.<국가>`, 96×96, anchor [.5,.9]. 실제 전투의 `unit.<국가>.<병종>` 40×40과 독립된 리소스다.
- 성읍: `settlement.<국가>.<capital|city|village|fort>`.
- 병종: `unit.<국가>.<병종>` 또는 `unit.shared.<병종>`. 국가별 ID를 먼저 찾고 등록이 없으면 shared ID를 찾는다. 등록된 국가별 PNG가 실패하면 기존 국가별 합성 아트로 복귀한다.
- 국가: `goguryeo`, `baekje`, `silla`, `gaya`, `yan`, `tribes`, `wa` (왜 용병).
- 병종: `militia`, `light`, `spear`, `sword`, `archer`, `heavy`, `lightCav`, `mediumCav`, `armoredCav`, `horseArcher`, `gaema`, `hwarang`, `eliteBow`, `ironSpear`, `xianbei`, `forest`.
- 건물: `building.<farm|pasture|stable|mine|smelter|smithy|lumber|quarry|saltworks|port|market|barracks|administration>`.
- 효과: `effect.projectile`, `effect.charge`, `effect.rout`, `effect.selection`.
- UI: `ui.menu.<map|estate|army|court|diplomacy|records>`, `ui.resource.<gold|grain|manpower|army>`, `ui.map.army`.

건물 슬롯과 건설 선택 창의 아이콘을 교체한다. 전략 지도에 개별 시설 배치를 추가하는 기능은 아니다. 새 종류의 장식/카메라 동작이 필요하면 렌더링 코드를 확장하며 게임 규칙 수정은 필요 없다.

## 스프라이트 시트 / 애니메이션

- 모든 셀은 같은 크기. `columns`/`rows` 기본값 1. 왼쪽 위 0부터 행 우선 번호: 0,1,2… 다음 행.
- `margin`은 전체 시트 바깥 여백, `spacing`은 셀 사이 간격이며 각각 0–16px, 기본 0. 권장 여백/간격 1–2px, RGBA PNG, 투명 배경. 셀마다 trim/회전 포장은 사용하지 않는다.
- `animations` 생략 시 프레임0의 idle을 생성한다. 지정한다면 idle 필수. 알 수 없는 상태는 idle로 표시한다. `frames` 배열 순서대로 반복하며 `loop:false`는 마지막 프레임에 멈춘다.
- 전투 상태: `advance`, `flank`, `reserve`, `fire`, `charge`, `melee`, `reform`, `rout`, `pursue`. idle 1프레임, 이동/근접 4–6프레임 6–8fps, 사격/돌격 4–8프레임 8–10fps 권장. 최대 12fps, 시트당 최대 256셀. 시뮬레이션은 기존 10Hz이므로 효과적으로 6–10fps가 적합하다.
- 예: 40×40, 8열×4행 = 320×160, RGBA 0.195MiB. 보병 16×24가 셀 내부에 들어간다. 한 국가 병종 여러 개가 한 PNG를 참조하고 서로 다른 프레임 배열을 쓰면 디코딩은 한 번이다.
- 애니메이션 시간은 `battle.time`을 읽는다. 전투 정지/배속에 맞추며 데미지 타이밍은 원래 계산 그대로다. 지형·성읍·UI는 정적 캐시에 idle 첫 프레임만 사용한다. 비반복 효과도 상태 중 전투 시간으로 프레임을 계산하며 별도의 일회성 이벤트 타임라인은 없다.
- 8방향 원화 선택, 이동 방향별 행 자동 선택, 이벤트별 효과 시작/종료, 프레임별 충돌 상자, TexturePacker trim/rotation, WebP/AVIF, 오디오, WebGL 압축 텍스처는 구현하지 않았다.

## iPhone Safari 성능·메모리

메모리 계산은 압축 PNG 파일 크기가 아니라 **폭 × 높이 × 4 바이트**다. 1024²는 4MiB, 2048²는 16MiB, 4096²는 64MiB다. 큰 4K 통합 아틀라스는 사용하지 않는다. 국가/장면별 256–1024px 시트로 나누고 **동시 상주 외부 이미지 16MiB 이하**를 권장한다. 도구의 절대 상한은 파일당 2048px/4,194,304픽셀, 다운로드 8MiB, 상주 디코딩 캐시 24MiB다. PNG 헤더를 디코딩 전에 검사한다.

- 같은 src+revision은 공유하고 중복 요청을 합친다. 동시에 2개만 가져오고 다운로드/디코딩 제한 시간은 8초다. 지형·성읍·건물·UI는 시작 시 준비하고 병종·효과는 처음 보일 때 준비한다. 로딩 중에도 기존 아트로 플레이한다.
- LRU가 오래된 외부 이미지의 참조를 제거하고, ImageBitmap이면 close한다. HTMLImageElement의 실제 해제 시점은 Safari GC가 결정한다. 파일 실패는 한 세대에서 한 번만 기록하며 프레임마다 재시도하지 않는다. revision/manifest 재설정으로 재시도한다. 용량 초과로 밀려난 소스는 10초간 재요청을 막고 기존 그림을 사용해 프레임별 디코딩 반복을 피한다. 이후 화면 갱신 때 다시 요청할 수 있다. 작업집합이 24MiB를 넘으면 재로딩과 대체 그림이 발생하므로 아트 팩을 줄여야 한다.
- 지형 배경/영토는 각각 1235×1029 RGBA, 약 4.85MiB, 두 장 약 9.70MiB. 원본 합성 지형/성읍은 장당30KiB, 병사는 장당6.25KiB이며 종류별 재사용한다. 병사별 DOM을 만들지 않는다.
- 표시 Canvas는 DPR 1.5 상한. 844×300 지도는 약2.17MiB, 844×195 전투는 약1.41MiB + 같은 크기 배경 약1.41MiB. 실제 높이는 UI/회전에 따라 다르다. UI 그림은 48×48 Canvas로 제한한다.
- 화면 밖 거점은 생략하고, 지도는 입력/상태/리소스 변경 시만 그린다. 지형 리소스 변경에만 지형 캐시를 다시 굽는다. 전투 장식 병사 ≤6/부대·총≤480을 유지한다. 개별 프레임을 별도 Canvas로 펼치지 않고 원본 시트에서 바로 잘라 그린다.
- 24MiB는 **외부 이미지 캐시의 계산상 상주 예산**이며 Safari 전체 메모리 상한이 아니다. 동시 디코딩 2개의 임시 비트맵(최대 약32MiB), 다운로드 버퍼·Blob, GPU 복사·더블 버퍼·기존 캔버스·JS/GC는 별도다. `assets.stats()`는 관리 중인 이미지 바이트와 피크/요청/실패를 보고하며 OS 실제 메모리를 측정하지 않는다.
- Pixel art는 기본 1배 셀로 제작하고 smoothing을 끈다. 모든 원화를 무조건 Retina 3배로 만들지 않는다. 실기 Safari의 발열·총 메모리·지속 FPS·배터리 사용량은 미측정이다.

## 검증

`npm test`에 manifest 검증, 애니메이션 번호/좌표, 경로/용량/그리드 상한, 공유 소스 중복 제거, LRU, 동시2개, 실패 fallback, 세대 교체, 화면 복사본 비변경 검사를 추가했다. `npm run test:assets`는 실제 브라우저에서 선택 예제 팩, PNG 디코딩, 2프레임 빨강/파랑 픽셀, 캐시 지도 갱신, 아이콘 복귀, 거대 PNG 헤더 차단, 상태/RNG 보존을 검사한다. 실제 테스트 결과와 배포 확인은 작업 완료 시 아래에 기록한다.

### 2026-12-08 로컬 실행 결과

| 검사                              | 실제 결과                                                                                                                      |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 기존 시뮬레이션 34 + v0.2 규칙 12 | 46/46 통과                                                                                                                     |
| 새 리소스·화면 경계 검사          | 14/14 통과, 총60                                                                                                               |
| Chromium / WebKit 기존 브라우저   | 각각 1440×1000, 390×844, 844×390 통과, 예외0                                                                                   |
| Chromium / WebKit 명령 통합       | 각각 건설·모집 비용/기간·편성·외교·터치 이동·자동전투·저장·무입력 AI 진행 통과                                                 |
| Chromium / WebKit PNG 통합        | 6분류 예제 팩, 실제 PNG/프레임 픽셀, 공유 소스, 누락 fallback, 캐시 지도 갱신, 아이콘 복귀, 거대 헤더 차단, 상태/RNG 보존 통과 |
| 예제 팩 계산상 상주 메모리        | 두 엔진 모두 6소스, 98,816바이트(약96.5KiB), 로딩 실패0                                                                        |
| 게임 규칙 변경 비교               | 기준 `3b6b942`와 10개 규칙/저장/지리 모듈 diff 없음; v0.1 `78d8383` 이력 유지                                                  |

실기 iPhone Safari 성능·총 메모리는 위 엔진 검사로 대체하지 않는다. 새 원화 팩 제작, 방향별 애니메이션과 효과 이벤트 타임라인은 이번 작업에 포함하지 않았다.

### GitHub CI / 공개 배포 확인

- 구현 커밋: `3ba845a19ea31042dc51836122a4ee5f71923da0`, [PR #2](https://github.com/dydtjs345-ux/-three-kingdoms-age/pull/2). [PR CI](https://github.com/dydtjs345-ux/-three-kingdoms-age/actions/runs/47968785161)에서 Node 검사와 Chromium/WebKit의 기존 화면·명령·새 리소스 통합 검사가 모두 통과했다.
- 병합 커밋 `8ff630ff13217cf22579ecebeeb9024d75dbbf35`의 기본 Pages 정적 배포가 2026-12-08 02:15:43 UTC에 `built`가 됐고 오류 메시지는 없었다. 공개 manifest 응답에서 `v02-placeholders-1`과 빈 assets 등록 목록을 확인했다.
- [공개 게임](https://dydtjs345-ux.github.io/-three-kingdoms-age/?v=0.2-assets-1)에서 모바일 크기 WebKit으로 `test:commands`와 `test:assets`를 실제 실행해 모두 통과했다. 비용 차감/완료·군대 편성·외교·터치 이동·전투 결과·저장/불러오기·무입력 AI 진행과 6분류 PNG 교체·픽셀 프레임·실패 복귀·2048px 헤더 상한·상태/RNG 보존을 확인했다. 두 검사 모두 페이지 예외0, 예제 PNG 로딩 실패0이었다. 의도적으로 요청한 누락 PNG의 HTTP404는 fallback 검증 사례다.
- `/artifacts/static-subpath/`의 로컬 하위 경로에서도 Chromium/WebKit 리소스 검사가 통과했다. 빌드 단계나 외부 CDN·백엔드 없이 기존 main 루트 GitHub Pages 설정을 유지한다.
