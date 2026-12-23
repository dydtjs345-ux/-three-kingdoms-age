# PR #18 후속 모듈 통합

기준은 미병합 PR #18의 `add8cf0`이다. governance-v02를 다시 덮어쓰거나
독립 세계를 호출하지 않는다. 원본과 통합 지침·검사 보고서는
`vendor/module-packs`에 보존한다. 세 번째 ZIP은 별도 TEST-REPORT가 없으며
CODEX-INTEGRATION.md의 V10–V20 보고와 실행 가능한 원본 검사를 사용한다.

순서는 자율 인물 AI → 자유 시작·사적 궁정·성장 초상화 → 전술 V20이다.
모든 새 상태는 실제 캠페인의 부가 필드이며 저장 스키마는6을 유지한다.
기존 저장은 읽기만으로 기능을 활성화하지 않는다. 새 게임 검증 플래그는
`?ui=council&governance=1&modules=1`, 읽기 전용 AI 비교는 `ai=shadow`다.

원본 모듈의 createSociety/createCourtWorld/stepSociety/advanceCourt를 본게임에서
호출하지 않는다. 생애·원고 사건·경제·월간 시계는 기존 처리만 한 번 실행한다.
군사 AI의 자동 모집·동원·이동·선전포고 금지는 유지한다. 미지원 제안은
기록하고 거절하며 병력·승패·영토를 만들어내지 않는다.

통합 결과와 실제 검사 수치는 검증 후 이 문서에 기록한다. 현재 PR은 초안이다.
