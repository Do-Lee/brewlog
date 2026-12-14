# BrewLog v2 단계별 테스트 계획

2026-12-14 · [구현 순서](../implementation/v2-rollout.md) · [A~K 상세 입력과 판정](renewal-v2.md)

| 단계 | 준비 및 실행 | 판정 |
| --- | --- | --- |
| 0 | 기존 [비교 기록](../../qa/runs/renewal-v2/run-note.md)을 기준선으로 사용 | 시안 회귀와 앱 검증을 구별한다 |
| 1 | Vitest로 6종 구간과 사용자 단계 보존 검사. 브라우저 가상 시계로 45·30·30·105초와 초과 대기, 재로드 및 기록 전환 | 210초, 완료 반복 없음, 직접 적용 전 공란 |
| 2 | 게스트 원두 등록, 다른 레시피와 초안, 새로고침, 재저장과 outbox 확인 | 첫 기록 재선택 없음, 잘못된 링크 자동 저장 없음, 동일 시도 한 건 |
| 3 | 향미만 선택, 직접 3, 잘못된 평점, 반복 수온 변경과 백업 복원 검사 | 미평가 null, 부모 불변, 입력과 복원 범위 일치 |
| 4 | 같은 날 같은 이름의 두 잔, 삭제된 부모, 지표별 0·1·4·5건, 비활성 원두와 읽기 실패 | 비교 1회, 유효 분모, 복구 경로 확인 |
| 5 | Chromium·WebKit에서 주요 화면, KO/EN, 확대, 키보드·axe·오프라인, 빌드와 doctor | 실패·미실행·실기기 보류를 구분하고 QA 기록에 남긴다 |

재현 명령은 npm run typecheck, npm run lint, npm test, npm run test:e2e, npm run test:a11y, npm run build, npm run test:preview, npx astryx doctor --built dist, git diff --check 순이다. 실사용자 J·E1과 iPhone Safari는 자동 테스트로 대체하지 않는다. Docker·서버는 제외한다.

[실제 앱 검증 결과와 화면 캡처](../../qa/runs/2026-12-14-v2-rollout/run-note.md)
