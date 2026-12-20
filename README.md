# 왕조의 땅 v0.7 — 인물·가문·사건 실제 통합

**[게임 실행](https://dydtjs345-ux.github.io/-three-kingdoms-age/?v=0.7.0)** · [구현·저장·검증·미완성 보고서](docs/V07_CAMPAIGN_INTEGRATION.md)

실제 캠페인에 특성 171종, 원본 인카운터 1,000종, 혼인·출산·유전·교육·노화·사망·후계자 선택과 정치 권한을 연결한다. 기본 새 캠페인은 NPC 3,000명 규모이며 왕·영주·성주·마을 관리자·무장과 커스텀 생성기를 제공한다. 사건과 후계자 선택에서 시간이 멈춘다. 실험판의 별도 세계는 실행하지 않는다.

v1–v5 저장을 보존 이전한다. 기존 캠페인에 NPC를 대량 추가하지 않으며 큰 가계는 IndexedDB에 저장한다. 기존 그래픽과 명시적 병력 동원을 유지한다. 역사 사건은 실제 전제가 있을 때만 발생한다. 아래의 옛 버전 기록과 수치는 해당 시점의 구현을 설명한다.

---

# 왕조의 땅 v0.6 — 확장 월드와 영지 계층

새 캠페인: **7개 세력 · 지방 50개 · 성·도시 관할 200개 · 소속 마을 1,000개**. 한반도·만주·요동·요서·북방과 규슈/일본 서부를 포함한다. 기존 4개국 아트를 유지하고, 왕/지방 통치관/성주 시작과 국가 외교 권한 검사를 제공한다.

기존 저장은 스키마5로 보존 이전하며 **기존 지도를 유지**한다. 확장 월드를 사용하려면 새 캠페인을 선택한다. 첫 저장 갱신 전에 원본을 별도 백업한다. 역사적 확정/추정/가상 구분, 회계·권한·연동 API·미완성 항목은 [v0.6 구현 보고서](docs/WORLD_EXPANSION_V06.md)를 참고한다.

```sh
npm ci
npm start
npm test
npm run test:expansion
node scripts/validate-browsers.mjs
```

다음은 이전 버전의 기록이며 132개 영지·스키마4 수치는 기존 캠페인/과거 구현을 설명한다.

---

# 왕조의 땅 — Three Kingdoms: Age of Dynasties v0.5.1

**실제 육각 타일 기반 대전략 프로토타입.** v0.5는 거친 목재·석재·흙과 낮은 채도의 식생, 생활형 정착지, 실제 비율의 군단 대표 병사로 월드맵 아트를 개편한다. 인물별 소유권/관리권과 기존 경제·동원·이동·자동전투 규칙을 유지한다.

**v0.5.1 군사 수정:** 전시 AI의 자동 모집·동원·행군·침공을 중단했다. 처음 화면에서 국가를 선택하면 모든 국가의 군단/이동 명령0인 새 게임이다. **이어하기**는 과거 출정군 기록을 보존하지만 AI 명령은 취소한다. 새 게임 전 기존 저장은 별도 IndexedDB에 백업하고 설정에서 내보낼 수 있다. [원인·코드·검증 보고서](docs/PEACEFUL_START_V051.md).

**[게임 플레이](https://dydtjs345-ux.github.io/-three-kingdoms-age/?v=0.5.1)** · **[초기 군단 수정·검증 보고서](docs/PEACEFUL_START_V051.md)** · [v0.5 아트 기록](docs/ART_DIRECTION_V05.md) · [v0.4 육각 시스템 기록](docs/HEX_TERRITORIES_V04.md) · [외부 PNG 규격](docs/ASSETS.md)

![실제 게임 화면](docs/images/world-art-v05.png)

- 4800×4032 월드, 독립 육각3366개(육지2014/바다1352), 국가6/지방24/영지132.
- 육지1284칸은 영지 소속,730칸은 미점유. 영지마다 중심 거점과 인접 타일1–111개를 가진다.
- 한 변48px, 폭96px/높이약83.14px의 실제 육각 좌표를 소속·선택·이동·비용·저장에 사용한다.
- **일반 건설 슬롯은 영지 전체4개.** 마을→취락→소도시→도시→대도시로 발전하며 성곽은 별도다.
- 상비군/수비대는 내부에 보유하고 **동원했을 때만** 야전군이 지도에 등장한다.

기존 v0.1 `78d8383`부터의 이력을 유지한다. 이번 변경 전 복구 태그: `recovery/pre-world-art-2961769`. Autonomous Warfare 저장소는 수정하지 않았다. Canvas2D·ES모듈·정적 파일이며 외부 CDN/백엔드/지도 API가 필요 없다.

## 플레이

아이폰 가로 화면 권장. 왕·총독·성주·마을 관리자로 시작한다. 지도를 드래그하고 두 손가락으로 확대/축소하며, 국가·영지·지형·자원·군사 모드를 전환한다.

1. 육각 타일을 눌러 소속 국가/지방/영지, 소유자/관리자, 지형·자원·인구·식량·이동 비용을 확인한다. 바다와 미점유지도 선택된다.
2. **영지 관리** 또는 **이 타일에서 건설**을 선택한다. 위치 목록에서 자동/특정 타일을 지정한다. 산지·수원·지형·권한과 실제 금/재료 조건을 확인한다.
3. 투자·농업·시장·교역·인구 증가와 승격으로 평화롭게 발전시킨다. 슬롯은4개를 유지하고 기존 건물을 증축한다.
4. **군사→모집**에서25명 단위로 훈련한다. 완료 병력은 내부에 남는다. **군단 소집**에서 상비군/징집병 수와 장수·집결지를 고른다.
5. 군단을 선택하고 **목적지 지정**을 누른 뒤 육지 타일을 터치한다. 경로/예상 턴을 확인하고 출정한다. 턴 이동·목적지 변경·취소·자동전투·귀환/해산을 지원한다.
6. 다음 달 또는 세계 재생으로 진행한다. 새 캠페인은 정지 상태다. 저장/불러오기와 파일 내보내기/가져오기를 사용한다.

## 저장·그래픽

스키마4는 v1–v3을 이전한다. 병력·국고·시설·대기열과 전투를 보존하고 원본을 `age-of-dynasties-v1-pre-v4`에 백업한다. 구형4칸 초과 시설은 **보존 시설**로 계속 가동·증축/철거할 수 있지만 새 슬롯은 만들지 않는다. 구형 이동 위치는 가까운 육지 육각에 대응시키고 경로/ETA를 재산정하며 원래 명령도 보관한다. 이전 전에 파일 내보내기를 권장한다.

기존 Terrain Pack과 `assets/{terrain,settlements,buildings,units,effects,ui}` 교체 시스템을 유지한다. v0.5는 두 공유 아틀라스로 수목·암반·논/밭·건축·생산시설을 합성하며 국가별 건축 조각 또는 도시 전체 PNG로 교체할 수 있다. 전략 대표96×96 / 전투40×40은 독립 규격이다. 저장 스키마4를 유지하며 v0.4 저장은 별도 변환 없이 읽는다. 시대별 복식·도시 배치의 최종 고증 아트와 전체 전투 스프라이트 팩은 아직 완성하지 않았다.

## 실행·검사·배포

Node24 / Python3 권장. 별도 번들 빌드 단계가 없는 정적 앱이다.

```sh
npm ci
npm start                         # http://localhost:3000
npm test                          # 기존127 + 평시 군사8 = 135개 사례
npx playwright install --with-deps chromium webkit
npm run test:browser               # 세 화면·터치·전투·저장 회귀
npm run test:commands              # 실제 명령·비용·결과
npm run test:assets                # PNG/시트 교체·실패 대체
npm run test:terrain               # 기존 팩 연결·정렬·이동
npm run test:foundation            # 동원·해산·성장·이전
npm run test:hex                   # 실제 육각 선택/핀치/건설/이동/저장
npm run test:art                   # 실제 원화·동원·캐시·실패 대체·화면별 증거
npm run test:peace                 # 12개월 무동원·전시AI중단·직접동원·해산·백업
BROWSER=webkit npm run test:peace  # 나머지7스위트도 같은 방식
```

Actions는8종 브라우저 스위트를 두 엔진에서 병렬 실행한다. Pages는 **main / (root)** 정적 배포이고 모든 경로는 상대 경로다. 산출물은 Git에서 제외한 `artifacts/`에 생성한다.

고급 AI·정치·혼인/출산·관직 승진·미점유지 영지 창설 UI·해상 이동·시각 공성전은 미구현이다. 국경·지명·자원·행정 구역은 게임용 근사치다. **실제 iPhone Safari의 FPS·총 메모리·발열은 미측정**이다. 전체 상태·한계·변경 파일과 단계별 커밋은 [보고서](docs/HEX_TERRITORIES_V04.md)를 참고한다. [v0.3 당시 기록](docs/FOUNDATION_V03.md)도 보존한다.


## World art integration (Grounding v2 feature branch)

The campaign renderer uses the new original 128 × 64 art packs, adapted to the
existing flat-top hex geometry (96 × 83 logical pixels). No geography, territory,
muster, economy, turn progression or save schema changes. Four visual growth
stages map to the five existing development levels (0 and 1 share the hamlet).
The political map hides ordinary tile edges; Terrain/Holdings/Resources show
them for construction. Roads and rivers retain their actual existing geometry
and use the new materials; bridges display where road and river tiles overlap.
The new fortification set has not been produced; existing wall/gate assets and
defense levels remain. All 24 new civilian sprites are registered, with several
facility types selected by the existing build state. Existing unsupported
facility types keep the old art. Original textures remain in the repository.
The four Korean factions use swordsman idle, walking and siege sheets; camp
graphics are only shown on genuine siege records. Tactical swords and spears
also use their supplied sprites. Other faction/unit types retain prior art.
Animation is presentation-only; movement remains turn based.

New atlases are palette-compressed for mobile and include representative nature,
terrain, agriculture, bridge and grounding variants rather than every source
tile permutation. Connected courses and transition blending are rendered using
the current world geography. No real-device iPhone performance measurements.


### Mobile map appearance hotfix
Fortified settlements are drawn in two depth layers (palisade, low stone wall
and high stone wall) around the town art with scaled original gate artwork.
The pale legacy schematic defense fallback is no longer rendered over towns.
Political/military maps show national borders without internal estate/province
outlines; detailed map modes retain the real selectable tile hierarchy.
Grass and woodland samples are subtly greener, woodland fringes denser,
and riverbanks less stark. All adjustments are presentation-only; the wall
art is a stylized interim interpretation pending dedicated historical fortress
assets. Save schema and map coordinates remain unchanged.
