# v0.1 공개 배포·검증 결과

> 이전 버전 당시 기록입니다. 현재 구현·수치·배포 결과는 [v0.3 보고서](FOUNDATION_V03.md)를 참고하세요.

2026-12-07 UTC 기준. 신규 기능은 추가하지 않았다.

## 공개 주소

- 게임: https://dydtjs345-ux.github.io/-three-kingdoms-age/
- 저장소: https://github.com/dydtjs345-ux/-three-kingdoms-age
- 이름 앞 하이픈은 사용자가 생성한 실제 저장소 이름이다.
- GitHub Pages 설정: **Deploy from a branch → main → /(root)**.
- 공개·HTTPS 강제 적용 확인. Pages API 빌드 `built`, 오류 없음. 외부 HTTPS GET 200 및 공개 HTML과 원본 HTML의 SHA-256 일치를 확인했다.
- 최초 검증된 Pages 게시 커밋: `2cd29c77c7aa3fde0044ba39a0d99368259313af`.

Cloud 미리보기는 임시 실행 환경과 인증에 의존한다. 공개 플레이 주소는 위 GitHub Pages이며 환경 실행 여부와 무관하게 접속할 수 있다. 저장은 브라우저/사이트 주소별 localStorage를 사용한다.

## 코드와 저장소 보존

원본 `78d8383dd86ccb109dbc3994d210f97a117c9cc1`을 이력에 보존했다. `3e29adf`는 WebKit 입력 검사에서 발견한 전투 HUD 버튼 재생성 오류의 최소 수정이다. 이후에는 게임 파일을 변경하지 않았다.

`git diff 3e29adf HEAD -- src index.html style.css favicon.svg`가 비어 있음을 확인했다. 배포 과정에서는 CI의 Ubuntu 버전을 고정하고 호스팅 설정·문서만 수정했다. Autonomous Warfare 저장소는 수정하지 않았다.

## 실제 공개 사이트 검사

`TEST_URL=https://dydtjs345-ux.github.io/-three-kingdoms-age node tests/browser.mjs` 및 동일 공개 주소의 WebKit 실행으로 확인했다.

| 엔진        | 1440×1000 | 390×844 | 844×390 | JavaScript·콘솔 오류 |
| ----------- | --------- | ------- | ------- | -------------------- |
| Chromium    | 통과      | 통과    | 통과    | 0                    |
| WebKit 26.0 | 통과      | 통과    | 통과    | 0                    |

검증 내용:

- 세력 선택, 실제 모집 명령, 월 처리와 모집 완료.
- 저장·페이지 재로드·날짜와 캠페인 복원.
- 실제 캠페인 군대를 현도로 이동시킨 전투 생성.
- 완전 자동전투 시간 진행, 일시정지/재개, 4배속, 부대 상태 조사, 결과 반영과 재로드 후 결과 중복 없음.
- HUD 갱신 중 버튼 DOM 유지.
- 모바일 가로 배치와 가로 넘침 없음.
- Chromium 모바일: 단일 터치 이동·다중 터치 핀치 확대·거점 탭.
- WebKit 모바일: 실제 터치 탭으로 거점 선택.
- 6세력/대표 7종 역할 스프라이트 구분.

규칙 테스트 `npm test` 34개도 통과했다. 최초 GitHub 실행의 규칙·Chromium·WebKit 검사와 정적 빌드가 통과했으며, 공개 게시 후 두 엔진에서 다시 플레이 검사를 수행했다.

**실제 아이폰 하드웨어의 Safari·발열·FPS·배터리 사용량은 미측정**이다. Linux WebKit와 아이폰 크기 화면 검사를 실기 측정으로 표현하지 않는다. WebKit 임시 라이브러리는 공식 Debian 패키지의 SHA-256 확인 후 `/tmp`에만 풀었으며, 게임 배포 파일에는 포함하지 않았다.

로컬 검증 증거: `artifacts/chromium-results.json`, `artifacts/webkit-results.json`, `artifacts/*-battle.png`, `artifacts/troop-atlas.png`. `artifacts/`는 Git에서 제외한다.

## 배포 방식 변경 이유

초기 미리보기에는 서버 프로세스가 없어 재시작했다. 내부 응답 200을 확인했으나 외부 Cloud 경로는 인증 응답 401이었으므로 공개 게임 접속 성공으로 보고하지 않았다.

GitHub 연결 앱에는 저장소 생성·이름 변경·Pages 초기 설정 권한이 없어 소유자가 신규 저장소와 Pages 설정을 만들었다. 최초 사용자 정의 Actions 배포는 Pages 활성화 전 404로 실패했고, 재실행·수동 실행은 GitHub 내부 시작 오류/대기 문제를 보였다. 기본 Pages main/root 게시로 전환한 뒤 첫 커밋 push에서 빌드와 공개 게시가 성공했다.

`.github/workflows/pages.yml`은 현재 검증 전용이다. Markdown 문서만 바뀐 push는 게임 검사를 생략한다. 실제 호스팅은 Pages의 main/root 자동 게시가 수행한다.
