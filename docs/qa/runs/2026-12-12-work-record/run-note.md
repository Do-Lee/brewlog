# Run note - 작업 기록 저장 (2026-12-12)

## 범위

- 현재 작업 트리의 검증 상태 스냅샷과 Phase 4B→4C→4D 작업 이력을 한 문서에 고정한다.
- Docker 없이 개발하기로 한 결정(2026-12-11, `AGENTS.md`·`docs/requirements.md`에 명시)에 따라
  검증 범위는 로컬 전용(IndexedDB·단위/e2e·빌드 게이트)이다.

## 실행

```bash
npm run typecheck
npm run lint
npm test
npm run build
npx astryx doctor --built dist
npm run test:e2e
```

## 결과 (2026-12-12 재실행)

| 항목 | 결과 |
|---|---|
| typecheck / lint | 통과 |
| unit (Vitest) | 48 passed · 13 files |
| build | 성공 |
| astryx doctor --built | pass 26 · warn 0 · fail 0 |
| test:e2e (Playwright) | 118 passed (chromium + webkit) |

포함된 검증: axe 전 라우트 serious/critical 0, 폭 매트릭스 320/360/390/768/1280 +
200% reflow 가로 스크롤 0, 스크롤 예산 OVER 없음, navigation·motion·adversarial
회귀 스펙, 폼 초안/수치 방어/가져오기 공격/타이머 경계/볼륨 시딩.

## 작업 이력 요약

- **Phase 4 (핵심 화면)**: 25개 화면 템플릿 적용 + 전체 스위트 검증 (`21be5bf`~`cf9402f` 대역).
- **Phase 4B (UI/UX 리메디에이션)**: 렌더링 리뷰 → 하단 탭 복원, Layout 단일화, 죽은 카피 제거,
  향미 카드/기록 카드 복원 (`0e23d9c`~`cb1f1e6`).
- **길이 교정**: 콘텐츠 캡 640→560, segmented hug, 터미널 버튼 360 캡 (`aee7563`, `88a7885`).
- **DESIGN.md 개정**: Astryx 철학 반영(모션 밴드·상태 표현 계약·현행 반응형 계약·요소 길이 규칙) (`153b1de`).
- **Phase 4C (디자인 리뉴얼)**: 모션 교정, 상태 표현 4종 적용, 계약 마감 (`42025d8`~`acfe630`).
- **Phase 4D (적대적 QA 반영)**: 개선+공격 10사이클 — 결함 3건 수정(폼 초안 소실, 수치 무가드,
  가져오기 메시지 소실), 라이브러리 ko-KR 카탈로그 배선, 회귀 스펙 16개 (`6a2e37d`~`bae376d`).

## 닫지 못한 항목

- Supabase 로컬 스택·RLS·Auth 런타임·네트워크 동기화: Docker 없이 개발하기로 결정해 보류.
  코드·마이그레이션은 작성됐고 실행 검증만 남았다 (Phase 5/6).
- iPhone Safari 실기기(한 손 도달·키보드 가림·safe-area), 스크린 리더 수동 검사: Phase 8 이월.
  Playwright WebKit은 iOS Safari가 아니다.
- CI 워크플로 없음 (Phase 9 잔여). 로컬 게이트(위 명령)로 대체 중이다.
- Banner 미설정 안내는 별도 포트 미설정 환경에서 스크린샷으로 검증 완료
  (`docs/qa/2026-12-11-adv/signin-banner-unconfigured.png`).
