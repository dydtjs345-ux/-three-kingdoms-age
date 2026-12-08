# 교체 가능한 그래픽

기본 `manifest.json`은 빈 등록 목록이며 기존 v0.2 그래픽을 유지한다. PNG를 해당 폴더에 넣고 manifest에 등록하면 된다. `manifest.example.json`은 6개 분류의 실제 PNG·시트 교체 예제다.

제작 크기, 시각 ID, 프레임/앵커/애니메이션, Safari 메모리 예산: [리소스 가이드](../docs/ASSETS.md).

파일만 추가해도 자동으로 읽히는 것은 아니다. **manifest 등록 후 revision을 변경**한다. 시각 변경은 게임/저장 로직과 무관하다.
