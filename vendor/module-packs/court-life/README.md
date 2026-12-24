# 왕조의 땅: 성주와 궁정 0.1

3,200 NPC 자율 사회 복사본의 독립 궁정/초상화 실험판. 새 게임에서 국왕을 제외한 25개의 지방 영주 및 성주 중 실제 기존 인물을 고르거나 자신이 만든 인물로 교체한다. 다섯 나라의 나이별 초상화를 도감에서 확인할 수 있다. 초빙 공고, 개별 영입, 녹봉/해임, 가신과 방문객의 치트 편집, 월간 세계 진행, 로컬 저장/복원을 지원한다.

- 실행: `python3 -m http.server 8080 --directory dist`. URL http://127.0.0.1:8080
- 테스트: `npm test` (Node 24); 장기 테스트: `node tests/benchmark.mjs`.
- 실제 캠페인·GitHub PR·저장 파일 미변경. 이전 standalone governance/autonomy 원본에 대한 회귀 테스트 포함.
- Codex 통합은 CODEX-INTEGRATION.md를 참조. 시대별 복식은 PORTRAIT-ASSETS.md에 출처 및 한계 정리.

## 0.2
Existing 100 portraits retained; 100 new images added for 40 total identity sets (25 female, 15 male) in five realms. Portrait gallery filters by realm, sex and life stage. 52 tests pass. No gameplay or save schema changes.
