# 왕조의 땅 UI 전면 리뉴얼 · Codex 통합 명세

## 범위 / 보존 계약
이 릴리즈는 UI 전용 인터랙티브 프로토타입이다. 실제 캠페인, V3·V4 사건 원고/ID, 인물 생애·특성 규칙, 정치/상속 엔진, 전투 엔진, AI, 저장 파일/마이그레이션은 변경하지 않았다. 시연 장부 변경은 브라우저 메모리 안에서만 발생하며, 새로고침하면 초기화된다. 본게임 통합 때는 시연 데이터를 제거하고 실제 authoritative world를 연결한다. 기존 게임 UI를 복제하지 않는다.
지도는 보존된 캠페인 시각 자료를 사용한다. 체크아웃 37204a7(v0.5.1)의 3,366 헥스·132개 정착지·군단 미동원 시작 스냅숏 및 기존 도트와 Canvas 그리기 코드를 UI용으로 복사했다. 이것은 v0.7의 현재 캠페인 상태 또는 역사 사실 자체가 아니다. 맵 스냅숏은 연결용 예시이며, 원본 저장을 가져오지 않았다. 본게임의 최신 지도와 렌더러를 재사용하고 아래 UI 계약에만 맞춘다.

## 화면과 파일
| 화면 | 코드 | 통합 데이터 |
|---|---|---|
| 월드맵, HUD, 일시 정지, 배속 | shell.js, shell.css, map.js, map.css | 게임 clock, player, stocks, current date, map zoom and selections |
| 인물 기록, 가계도, 정치 관계 | people.js, people.css | person view snapshot, 공개 관계, 가문/세대/파벌/관직 |
| 인물 생성 | people.js, traits.mjs, assets/icons | 검증된 본게임 캐릭터 생성 명령, 171개 그대로의 trait IDs |
| 궁정, 영지, 정치, 인카운터 | court.js, court.css | office/settlement/claim/public event views, command intents |
| 초상 8장, 사건 삽화 3장 | assets/art | 독자 제작 가상 인물·상황 art; 역사 유물의 실측이나 실제 인물 용모로 간주하지 말 것 |
| 지도 아트와 렌더러 | assets/map | 제공된 자료는 복사본, 라이브 map data로 교체 |

## 연결 규약
- mountMap(host,{onSelect,onPerson,onZoom}) → {ready,destroy,zoomBy,reset,focus,select,setMode}; 기존 renderer를 직접 다시 작성하지 말고 최신 campaign renderer adapter를 사용. 선택 콜백의 id는 canonical ID, 이름은 표시용. 적군이 전쟁도 없이 생기는 초기화 금지.
- mountPeople(host,{screen,personId,onNavigate,onAction}) 및 mountCourt(host,{screen,selection,onNavigate,onAction})는 UI DOM만 관리하며 cleanup 함수를 반환. 실제 entity ID는 숫자형 예제 1~8 대신 기존 world의 ID. map person record는 지도 스냅숏에서 확인 가능한 이름과 영지만 표시한다.
- shell.js가 aod-ui-intent CustomEvent를 dispatch한다. 테스트용 명령은 서버/저장을 호출하지 않는다. 실제 연결 시 intent → validate/preview → explicit confirm → execute 기존 engine command → authoritative snapshot refresh. 임명/건설/혼인/전쟁은 UI가 직접 상태를 수정하지 않는다.
- 예: {type:"appoint",officeIndex,personId}, {type:"build",estateId,buildingIndex,cost}, {type:"reply",letterIndex,optionIndex}, {type:"creator-preview",draft}, {type:"person-action",label,personId}. 실제 계약에는 index 대신 stable IDs와 commandId, expectedRevision을 사용. 비용, 적격성, 선택 효과는 엔진에서 검증. UI의 예상 효과를 권위 데이터로 받아들이지 말 것.
- 게임 이벤트는 기존 식별자와 함께 현재 플레이어에게 알려진 공개 이벤트 DTO만 전달. 비밀 연인·혈통·밀서 배후·미발각 음모는 CSS로 숨기는 대신 view data 자체를 필터링. 선택 중 기존 게임 clock 정지, 중복 답신 금지, 재로드 복원. 이 체험판 3개의 편지는 UI 예제일 뿐 기존 1000종 사건 대체 아님.
- 혼인은 자동 소유권 이전이 아니며, 가산 청구권자, 위임 조력자, 공식 직위 보유자, 실제 통제자, 증거 인정, 지지, 약속한 자원과 실제 지급 자원을 각기 다른 엔진 필드로 표현. 기존 정치 실험판 규칙/데이터 흐름의 캠페인 연결은 별도 작업.
- NPC 최대 성격 3개 및 상반 특성 금지. 커스텀 플레이어 수 제한 없음; 일반 포인트 한도 120, 치트에서 포인트/개수 제한 해제. 원본 traits.mjs ID와 효과 변경 금지. 카테고리·검색·trait badge SVG 파일명은 ID와 1:1.

## 스타일 시스템
전체 화면: 어두운 목재·철·청동, 금빛 문장, 검은 바탕 위 밝은 한지/서찰. 공통 CSS 변수 --bg --ink --paper --gold --line --muted. 본문 대비 및 최소 44px 터치 목표를 유지한다. 지도는 항상 뒤에 살아 있고 패널은 오버레이 된다. 좁은 기기에서 내비게이션은 하단 스크롤, 창은 내부 스크롤; 가로 500px 이하 높이에서 왼쪽 스크롤 메뉴. 실제 Safari의 safe-area 및 동적 주소창 확인은 통합 QA에서 수행.
새 에셋은 모두 자체 제공, 외부 이미지 요청 없음. CSS/SVG 문장과 SVG 아이콘 및 프로젝트 제공 기존 자산 사용. 이미지 파일 크기 WebP 최적화.

## 통합 순서
1. 최신 campaign branch를 별도 feature branch로 가져오기. 로컬 기존 회귀 테스트 실행.
2. 기존 화면을 제거하기 전에 feature flag 아래 새 shell을 붙인다. 화면 상태, 지도 입력 및 렌더러 연결을 먼저 완료한다.
3. 실저장 읽기 전용 projection으로 HUD, 영지, 인물, 가족, 파벌 표시를 확인. 존재하지 않는 정보는 — 처리.
4. 캐릭터 생성, 인카운터 선택, 관직 임명, 기존 건설 명령을 개별 연결하고 중복 클릭·취소·오래된 revision·예산 초과 검증.
5. 시연 fixture와 두 시범 장부를 제거하고 불러오기/저장/이전 버전 마이그레이션 회귀 확인. 이전 저장에서 자산·사건 ID·명분·군대의 원래 값 보존.
6. 기존 Chromium·WebKit·100년 tests + iPhone 기기 실측; 화면 크기 390×844, 가로 844×390 및 desktop. 스크롤/탭/터치/확대·축소/팝업 닫기, 비밀 필터, 이벤트 중 time pause, 초상 클릭, 선택지 리스크(알려진 정보만) 확인. 통과 후에만 기본 UI 전환.

## 실행
Node 20+ 및 로컬 HTTP 서버 필요. 외부 의존성 설치 필요 없음.

    npm test
    python3 -m http.server 8080 --directory dist

docs/에는 실제 Chrome 캡처. TEST-REPORT.md 결과와 잔여 한계를 확인.

## 0.2 — 월드맵 우측 국정 관리
- dist/council.js, dist/council.css: 우측 고정 관리판(작은 화면에서는 접이식). 관직별 인물 초상/이름, 관련 능력치, 현재 배정 업무; 임명·교체·해임 및 업무 변경.
- dist/council-state.mjs: 시연용 공유 상태. 궁정 전면 화면과 우측 창, 인물의 현재 관직은 동일한 슬롯을 읽는다. localStorage에는 UI 시연 관직과 담당 업무만 보존한다. 이 저장 키를 실제 캠페인 저장과 혼용하지 않는다.
- OFFICES에는 4개 stable office ID와 12개 업무 ID가 있다. 실제 게임에서는 군주의 권한/관직의 적격성/공석/실제 임명 및 업무 효과를 기존 엔진에서 판정한다. 프런트의 예시 문구는 효능 보장이 아니라 업무 목적 설명이다. 기존 이벤트/정치/재무/전투 엔진은 수정하지 않았다.
- 추가 intent: {type:"assign-office-task", officeId, taskId, personId}; 임명 의도에는 officeId도 넣고 personId:null은 해임. 명령 실행 전 기존 승인 및 저장 검증을 적용한다.
