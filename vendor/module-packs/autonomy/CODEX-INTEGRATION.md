# Age of Dynasties — 자율 인물 AI 통합 안내 (0.1)

## 0. 먼저 보호할 것
본게임의 기존 저장 스키마, 인물 ID, V3 3,000 분기와 V4 1,000 원고, 특성 171종, 그래픽·캠페인·전술 엔진을 덮어쓰지 않는다. 이 ZIP은 별도 실험판이다. 기존 인물/경제 데이터를 직접 이중 관리하지 말고, 승격된 캠페인 시스템을 유일한 원장으로 삼는 어댑터를 작성한다. 수정 전 회귀 테스트, 복제 세이브 및 기능 플래그가 필수.

- economy.mjs 및 governance.mjs는 governance-v02 원본과 바이트 동일. 기존 23개 테스트도 복사.
- traits.mjs 동일. frozen-v4-sha256.txt의 41개 파일은 원고/엔진 묶음의 변경 여부 확인용. V4 1,000 원고 카탈로그 크기를 테스트로 확인.
- world.mjs는 별도 복사본만 변경: 상한 6,000, 최소 30 가문, lifeOnly 훅, 일부 기존 helper export, 공개 계승 경쟁 기록 및 사망자 개인 재산 이전 보정. 본게임 파일은 건드리지 않았다.

## 1. 실제 제공 API
```js
import { createSociety, advanceSociety, stepSociety, executeAction,
         observation, inspectPerson, summary, verifySociety,
         factionStrength, registerClaim, historicalInvitation,
         answerHistoricalInvitation } from './dist/autonomy.mjs';

let state = createSociety({seed:400,population:3200,scenario:'world'});
advanceSociety(state, 12);
const view = observation(state, {observer:true});
const errors = verifySociety(state);
const profile = inspectPerson(state, state.realms.goguryeo.kingId, {observer:true});
```

state.autonomous.schema=1; 내정 원장은 state.autonomous.governments[realmId], 사회 원장은 state.people/estates/houses/ties/secrets, 인물 목표와 충성·야심·기억은 state.autonomous.people[id].
모든 상태를 JSON 직렬화할 수 있다. createSociety는 전용 5국 가상 fixture 생성 전용이므로 본게임 불러오기 함수로 쓰지 말 것.

### 호출 경계
- stepSociety: 한 달 라이프사이클, 과거 사건, 파벌·전쟁 소모, 5국 내정, AI 판단. 실제 내정은 govern()과 advanceGovernment(...,{mode:'player'})를 통한다. pending 정치 선택의 효용을 왕/섭정이 판단한다.
- executeAction(state, actorId, action): 같은 비용, 대기 시간, 성인/직책, 소유권, 실제 상태 검증을 NPC 및 미래 플레이어가 공유하도록 설계한 sandbox 경계. ok와 reason 반환. 일반 명령은 내부 상태를 mutate한다. 왕의 세율·건설·임명 등은 govern의 version/고유 ID 검증을 거치며 실패하면 적용하지 않는다.
- 실제 캠페인에서는 사용자 세션/행동 권한, expected world revision 및 commandId 멱등성, 원자적 commit/rollback을 상위 명령 라우터에 추가할 것. 이 실험 API는 인증 시스템이 아니며 임의 외부 JSON을 믿고 곧바로 실행하면 안 된다.
- 개인 금전은 실제 인물 gold. 관직 원장의 wealth는 월간 작업 직전/직후 인물 재정과 동기화한다. 전직·사망한 관리의 미발각 누락금/증거 채무자 기록을 유지하되 임명 후보에서는 제외한다.
- 각 나라의 6개 사회적 거주지 중 3개만 경제 원장에 대응한다. 실제 3개 관할 소유자만 현지 동원·세금 권한을 가진다. 수도 직할·두번째 직할의 국정 권한은 왕(미성년인 경우 섭정), 세번째 봉신은 자기 금고의 세율·건설·구휼을 기존 economicCommand의 동일 검증으로 수행한다. 나머지 거주지는 이번 판에서 독립된 생산 원장이 없다. 본게임에서는 모든 타일/영지 ID로 대체할 것.

### 효용 판단과 상태
특성 171종의 실제 modifiers, 능력, 스트레스, 충성, 야망, 재산, 가족관계, 상대에 대한 방향성 호감, 최근 은혜/원한, 장기 목표, 공개 국가·영지 상태를 고려한다. 목표는 2~4년 간 유지되고 관련 행동에 가산점이 붙는다. 단기 목표는 직전 선택. 후보마다 기본 효용, 능력, 목표·상황 점수 및 작은 seeded tie-breaker를 합산한다. 최고점 선택도 실제 명령 권한/비용에서 거절될 수 있다. 휴식 가능, 같은 행동에는 cooldown을 둔다. 주기: 군주 매월, 주요 인물 3개월 단위 배치, 일반 인물 매월 생존자 1/10씩 라운드로빈(성인만), 출생·노화·사망은 월간 전원.
사교, 혼인, 교육, 재산, 임명, 세금, 건설, 공납 청원, 군사 임무, 명령 거절, 정략적 혼인 효과, 음모·발각/실패, 외교 교섭, 파벌 및 명분 심의가 실제 상태를 바꾼다. 비밀 계보는 원본 인물 시스템의 법적 부모와 구분한다. 혼인 동맹은 가문 쌍과 배우자를 기록하지만 자동 외교 조약·영지 소유권은 아니다.

### 지식 경계
- AI는 기본적으로 공개 상태와 자신의 기억·관계, 직접 가진 secret IDs 및 발각 정보로 후보를 만든다. 조사 행동은 이미 아는 대상의 평판/의심을 근거로 선택되고 실제 존재 여부는 비용 지불 후 세계 해석기가 확인한다.
- secret.knownBy로 비밀 전달·폭로·협박 권한을 검증한다. 역사 편지 수신자 확인, 타인 중복 응답 제한.
- observation(...,{observer:false,viewerId})는 공개/알려진 기록을 필터한다. inspectPerson(...,{viewerId})는 다른 사람의 목표/판단/사재/기억을 숨긴다. 개발자 화면은 명시적으로 observer:true.
- 브라우저의 전체 상태를 악의적 플레이어에게 보내지 않는 서버/캠페인 지식 투영 경계가 본게임에서 필수. 이번 판은 개발 관전 목적이며 보안 샌드박스가 아니다.

## 2. 정치/계승/군사 연동
- governance-v02 청원·조정·납부거부·내전은 기존 규칙. 고세율·기근·공납 문제로 생성되는 원장과 실제 지지/확정 납부 보존. 왕의 성격에 따라 수용/조정/거절/강경/휴전 선택.
- 새 자율 파벌은 별도 정치적 결사. 계승권, 정통성 부족, 야망, 재산, 실제 지지와 성공 가능성이 있어야 결성/선언한다. 개인적 친밀함과 증거 인정, 가입 및 실제 군수는 각각 별개. 지지자 재산에서 실제 차감; 실제 소유/권한 관할에서 인구 기반 동원 가능 병력, 최저 식량 비축과 이미 예약된 병력을 반영. 상대 정부 측 실제 자원도 차감, 중복 예약 금지. 전쟁 동안 잔여 물자가 소모; 휴전에 당사자 동의 필요. 소모/휴전 후 병력 예약 해제. 이 판은 전투 사망과 영토 이전을 조작하지 않는다.
- 인물 Lab의 기존 사망 시 작위 승계는 임시/사실상 후계자 배치로 남아 있다. 서로 경쟁하는 직계 후계자의 청구권, 지지·인정, 협상·파벌을 별도 기록한다. 현재 버전은 법적 소유권 변경과 정식 즉위 판정까지 완성한 것이 아니므로 이전 Person Lab의 정치/상속 규칙(title ≠ patrimony ≠ actual control)을 캠페인 권한 어댑터로 연결해야 한다.
- registerClaim(state,{id,claimantId,targetRealm,estateId,evidence,consent,kind}): 공개·검증된 명분 입력용. 배우자의 명분은 consent와 배우자 관계가 있어야 대리 명분으로 인정. 등기나 소유권을 이전하지 않음.
- executeAction(...,{type:'declare-war',claimId,targetRealm}): 국고, 공납 지역 충성·호감, 실제 가용 병력, 유효 협정·다른 전쟁, 곡물 최소량을 확인. 명분 없는 전쟁은 정치적 지지 감소와 왕권/충성 비용; 실제 지원 부족이면 명령 거절. warOrders에 회계 기록과 commanderProfile DTO 생성.
- inspectPerson().commander는 aod.commander.v1 + experience: 지휘력/공격성/주도권/규율/리더십/tacticalTendencies. 전술 엔진은 이 DTO와 동원 명령을 소비하고, battleResolved의 권한 검증된 결과를 캠페인에서 처리해야 한다. 이 판에는 실제 전투 시뮬레이터 호출·공성·점령·전투 사망·전쟁의 승자 확정이 없음.

## 3. V4 연동
원본 1,000종은 frozen catalogue로 모두 읽기 가능하며 기존 ID/원고를 변경하지 않는다. encounter-bridge.mjs가 당사자·지식·조건·선택을 검사하여 proposal을 반환한다. 일반 NPC 사이에서 검증 가능한 행동 일부(혼인·교제·친구·경쟁·교육·음모)에만 실제 상태 명령을 매핑하며 미연결 효과는 실행하지 않는다. V4의 1,000종 전체 원고별 effect/chain runtime을 모두 옮긴 것이 아니다. 현재 V4 원본 엔진의 choiceId, follow-up, cooldown/idempotency를 실제 캠페인 명령 라우터에 연결하는 것이 필요하다. 알 수 없는 조건은 거부한다.

historicalInvitation(state, namedActorId, recipientId,'yeon-letter')는 원본 조건에 따라 642년, 실제 살아 있는 역사 ID 연개소문, 영향력, 고구려, 조정 위기 사실, 정통성 상황과 상대 역할을 검사한다. 400년 세상에서 가짜 연개소문을 생성하지 않는다. 역사 배우 roster/facts는 캠페인이 공급한다. 편지의 수신자만 answerHistoricalInvitation(state,letter.id,recipientId,choiceId) 가능. 동참/조건/보고/보류는 관계와 기록/실제 파벌 지원 조건에 반영하며 쿠데타 결과 강제 없음. 자동 관전 NPC는 편지 후보를 효용으로 선택한다. 다른 역사 사건의 실제 효과는 원본 엔진으로 연결해야 한다.

## 4. 통합 순서
1. 읽기 전용 shadow run: 현실 저장 복제본으로 상태 DTO 어댑터; AI intent만 기록. 기존 엔진 이중 tick 금지.
2. 실제 유효 명령을 하나씩 활성화: 사교/교육 → 혼인 → 관직/내정 → 상속/정치 → 동원/전쟁. 인물별 권한과 경제 검증에 기존 주체 ID 사용.
3. 정치/동원/경제 로그, 플레이어 알림의 지식 필터를 검증. NPC만 비밀에 접근하도록 별도 권한 부여하지 않는다.
4. 자동 장군 전술은 별도 전술 엔진과 DTO를 연결한 뒤 테스트. 결과 이벤트가 없으면 기본값으로 영토를 이전하지 않는다.
5. 시드 재현, 기존 저장 파일 마이그레이션, 플레이어 입력 vs NPC 명령 비교, 모바일 성능 및 경제 밸런스 검수 후 병합.

## 5. 현재 한계
- 게임 규칙의 가상 수치. 내정 v02의 장기 국고 축적/인구 한도는 밸런스 검토 대상.
- 외교는 양국 긴장, 제한된 협정과 전쟁·휴전 모델. 모든 외교 조약/인질/영토의 본게임 데이터는 연결 영역.
- 파벌의 실제 승패나 의회/찬탈의 정식 작위 처리, 전술 결과를 구현했다고 주장하지 않는다.
- 개발자가 비밀까지 보는 모드와 실제 플레이어 지식 모드는 분리. 관전 UI에서 비밀 공개 체크는 개발자 편의 기능이다.
- Web Worker가 브라우저를 막지 않도록 12개월 단위 진행. 실제 iPhone 발열/메모리/속도 미측정.
- 전체 누적 판단 건수는 보존하지만 성능을 위해 상세 전역 판단 로그는 최근 900건, 사건 로그 최근 1,600건, 개인 기억 최근 18건만 유지한다. 개인 마지막 판단은 따로 보존. 장기 감사 목적이면 본게임에서 이벤트/판단 텔레메트리 별도 저장 필요.
