# Codex 인수인계 · 전술 엔진 호환성 시험

**먼저 호환성만 시험. 본게임 통합, 저장 변경, 출시 배포 금지.** 새 엔진 폴더를 독립 시험 브랜치/경로로 옮긴다. 이 패키지는 의존성 설치 없이 실행된다. 기존 전략맵 렌더러가 있다면 파일을 덮어쓰지 말고 별도 전술 화면에 import하거나 iframe으로 검토한다.

## 실행·검증 순서
1. 소스 ZIP 해제 후 `node --test next/*.test.cjs`, `python3 -m http.server 8000`, `/engine.html?show=orders`.
2. 두 진영과 200/500/1,000 규모를 각각 시험. 직접 지휘에서 양측 정지 → 아무 피해/자동 승자 없음. 공격 명령, 실제 피해 발생, 방어·사기, 좌우 우회, 두 부대 포위, 예비대, 후퇴→재정렬, 기병 돌격→이탈, 패주 상대 추격을 각각 확인한다. 움직임에 따라 교전이 성립하지 않는 경우도 정상이다.
3. `/engine.html?show=archer`에서 앞줄 궁병은 단검, 위협이 닿지 않는 줄은 활. 실제 플레이에서 위협이 멀어지면 다시 활로 복귀하는지 검증. 쓰러짐 전후 지면 좌표 보존과 여러 프레임의 몸통 점유를 비교한다.
4. Safari iPhone 실기기로 30/60Hz, 일시정지, 회전, 백그라운드 복귀, 줌·핀치, 낮은 표시 밀도, 2,000명 최대 장기 플레이·열 상태를 확인. 클라우드 결과를 실기기 보증으로 쓰지 않는다.
5. 월드맵, 캠페인 사기, 동원/보충, 저장 포맷이나 진영 밸런스와 **호환성 결론을 먼저 보고**. 검토가 끝날 때까지 전투 결과를 캠페인에 기록하지 않는다.

## Adapter
Node:
```js
const BattleEngine = require('./next/engine.js');
const battle = new BattleEngine({ count: 200, left: 'silla', right: 'baekje',
  seed: 8817, auto: false });
const initial = battle.observe(0);             // detached structure, no render objects
const left = initial.formations.find(f => f.side === 0 && f.role === 'spear');
const right = initial.formations.find(f => f.side === 1 && f.role === 'spear');
battle.issue(left.id, { type: 'defend' });
battle.commander(1, { id: right.id, type: 'assault', target: left.id });
battle.step(1/30);
```

- `step(dtSeconds)`에 실제 지나간 시간을 공급하되 시뮬레이션 내부는 30Hz. 재생 배속은 입력 시간에만 곱한다. 렌더 프레임으로 피해를 적용하지 않는다.
- 브라우저 classic script 의존성 순서는 `engine.html` 기준: formation → position → actor → orders → morale → commander → resolution → engine → renderer → UI. `next/engine.js`는 CommonJS에서도 로드된다.
- `battle.issue(formationId,{type,x?,y?,target?})`, `battle.commander(side,{type,id?|ids?,x?,y?,target?})` 반환을 확인한다. 유효하지 않은 목표/역할은 실패 이유가 온다. 양쪽 포위는 `commander`에 같은 진영 두 부대 ID를 보낸다. UI는 붙어 있지 않아도 엔진 명령을 직접 사용할 수 있다.
- 자리는 월드 픽셀 2400×1400. 카메라와 몸 위치·피해 데이터를 분리. `terrainAt(x,y)`는 지면 이동 배율을 공급하는 선택 인터페이스. 자동 지시를 끄거나 수동 주문을 검증할 때는 `auto:false`. 내장 시범의 발령 규칙을 장군 캐릭터 모델로 간주하지 않는다.
- Canvas 소비자는 `formations[].units[]`, `effects`, `time`, `summary()`를 읽기 전용으로 사용한다. 별도 디스플레이 밀도를 권위 상태에서 빼지 않는다. `unit.weapon === 'dagger'`인 궁병엔 `meta.units[faction].archerDagger`를 쓰고, 다른 경우 `archer` 유지. 시체는 사망 순간 좌표를 그대로 사용한다.
- 다른 코드에는 `observe(side)`의 분리된 전황 데이터와 stable ID를 권장. 현대적인 안개/시야 정책은 아직 없으므로 적 화면 정보를 그대로 미래 AI에 다 주기 전에 필터 설계를 검토한다. 전황과 별도로 `setCommander(side, {id,name,traits,personality,leadership,experience,preferences:{aggression,risk,preferredOrders,preferredRoles}})`. 그 프로필은 독립 데이터로 validate하지만 **지금은 판단 가중치로 사용하지 않는다**. 미래 정책은 원하는 결정을 위 command API 결과로 검증하고, 시뮬레이션 결과나 부대 위치를 직접 쓰지 않는다.
- 전술 화면을 닫을 때 디스플레이 루프를 분리한다. 기존 게임으로 돌려줄 데이터, 승패·남은 병력의 ID 매핑과 재개 규칙은 후속 호환성 설계에서 결정해야 한다.

### Codex에 보낼 작업 지시문
> 첨부한 독립 전술 엔진을 별도 호환성 브랜치의 실험 화면에서만 실행해 줘. 현재 게임의 전투/캠페인 코드를 덮어쓰지 말고 월드맵·경제·동원·저장 시스템을 변경하지 마. CODEX-INTEGRATION.md 순서대로 명령, 브라우저, 터치, 프레임, 동일 시드 재현과 세이브 데이터 무변경을 확인해 줘. 연동 전에 필요한 파일과 충돌하는 인터페이스를 정리해 보고하고, 내 승인 전에는 본게임 통합이나 공개 배포를 하지 마.
