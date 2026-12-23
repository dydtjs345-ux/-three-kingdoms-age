# 성주와 궁정 0.1 검증

- Node v24.24.0: 자동 검사 50개 통과, 실패 0. 기존 내정·정치·자율 AI 37개 유지 + 신규 13개. 원본 economy.mjs, governance.mjs, traits.mjs SHA-256 일치.
- 실제 새 캠페인 25개 지방 영주/성주 시작, 안시성 가상 교체 시 원래 인물의 개인 재산·법적 가계·배우자 보존, 소유자 단일성 및 사람 참조 검증. 시작 시 3,200 NPC + 커스텀 1명.
- 초빙 공고 비용·대기, 개별 초청 수락/거절, 방문 지연, 영입비 실제 이전, 녹봉과 체불 이탈, 중복 모집·권한·치트 OFF/ON 검사. 가족 동행 시 가계와 출신 얼굴 유지. 플레이어는 일반 NPC 의사결정으로 자동 조작되지 않음. 같은 시드의 전체 상태 재현, JSON 직렬화와 복원 일치.
- 20년(240개월) 독립 NPC 세계: 초기 3,201명, 종료 3,388명, 출생 1,313명·사망 1,126명, AI 판단 78,248회, 궁정 방문 1,769회, 영입 269회, 거절 210회, 이탈 1,692회, 사망 기록 24회. 연간 verifyCourt 검사 오류 0. 클라우드 Node 실행 약 20.2초. 원문 tests/benchmark-results.json. 이는 게임용 가상 인구와 정치 수치이며 역사 통계가 아니다.
- Chrome: 안시성 자유 시작, 치트 활성화 후 지휘 70→100·용감 특성 적용, 상반/과다 성격 거절. 실제 영입비 50과 월 녹봉 15로 재산 100→35, 상대 소유 재산 이동 확인. 현재 궁정에 존재하는 사람만 편집 가능. IndexedDB 저장 후 새로고침/복원 확인. 390×844, 844×390 테스트 프레임에서 가로 넘침 없음. 실물 iPhone 성능은 미측정.
- 최종 초상화: 20 인물 ID × 5 연령 = 100 파일. 5개국별 남성 2·여성 2 인물, 256×256 WebP 전부 개별 디코딩과 규격 검사, WebP 파일 무게 합계 1,404,770 bytes(1.34 MiB). 평균 14.0 KB/장. 3,200명 × 5개의 고유 이미지로 늘리면 현 크기 기준 약 225 MB(214 MiB); 공유 뱅크와 개별 고정 ID로 초기 용량을 낮춤. 브라우저 도감에서 20세트·100장 연결 확인.
- 실제 본게임 v0.8 및 월드맵 7개국/200성 권한 통합은 아직 미완. 이 판 5개국/25자리, 공식 임명·토지 상속 및 V4 전체 직접 플레이는 본게임 어댑터 담당. 역사 자료는 400년경 및 비교 시기 물증을 참고한 게임 창작 초상화이며 실존 인물/고증 완성으로 주장하지 않는다.

## 0.2 Portrait expansion verification
- All original 100 files verified byte-for-byte by SHA-256. Added 100 new 256px WebPs, final 200 files, 40 complete five-stage sets, 5 female and 3 male identities per realm.
- 2,897,194 bytes aggregate (2.76 MiB). 52 automated tests passed, including original portrait hashes and preservation of old saved identity through aging.
- Browser gallery: total 40/200, women only + adult 25/25, Baekje women + adult 5/5. Existing selection and start path verified. User can access new portrait filters in the gallery. No new map, title or simulation mechanics in this revision.
