# BrewLog 구현 계획 (단계별)

Status: Draft (2026-12-10)
상위 문서: `docs/plans/2026-12-10-implementation-plan.md` (요약·아키텍처 결정)
테스트 계획: `docs/plans/testing/test-plan.md`
요구 사항: `docs/requirements.md` · 데이터 모델: `docs/data-model.md` · 디자인: `DESIGN.md`

## 제품 리뉴얼

[UI 통일성 검토와 단계별 개선](ui-consistency.md) · [단계별 검증](../testing/ui-consistency.md) · 2026-12-14 제안

[복합 맛 평가 개선 계획](taste-profile.md) · 2026-12-14 제안. 빠른 기록에서 만족도와 맛의 강도를 구분하고 향미와 다음 추출 비교로 연결한다.

[v2 테스트 계획과 출시 판정](../testing/renewal-v2.md)

[BrewLog v2 UI/UX 개선 계획](renewal-v2.md) · 2026-12-14 제안. 첫 기록, 레시피와 타이머 연결, 평가의 정확성, 반복 비교 순으로 진행한다. 기존 단계별 이력과 구분한다.

## 사용 규칙

- 각 단계는 자기 파일의 **종료 조건**을 모두 통과해야 다음 단계로 간다.
- 체크리스트는 진행하면서 갱신한다. 완료한 항목은 증거(명령, 테스트, 스크린샷 경로)를 함께 남긴다.
- 실행 증거는 `docs/qa/` run note에 남긴다. 아직 `docs/qa/`가 없으면 만들 때 같이 만든다.
- "계획"과 "완료"는 구분한다. 코드가 생기기 전 문서의 체크박스는 전부 미완료다.
- 스택 결정: React 19 + Vite SPA, Supabase, Prisma 미도입. 현재 로컬 개발은 Docker 없이 진행한다. Supabase 실행이 필요한 과거 단계는 보류한다.

## 단계 목록

| # | 단계 | 목표 | 파일 |
|---|---|---|---|
| 0 | 결정 확정 | 남은 도구·설정 결정을 문서에 고정 | [phase-00-decisions.md](phase-00-decisions.md) |
| 1 | 프론트 스캐폴드 | Vite + React 19 + TS + Astryx 배선 | [phase-01-frontend-scaffold.md](phase-01-frontend-scaffold.md) |
| 2 | 디자인 기반·셸 | 올리브 테마, 모바일 베이스라인, AppShell, 라우터, i18n | [phase-02-design-shell.md](phase-02-design-shell.md) |
| 3 | 도메인 모델·로컬 저장소 | 모델 9종, IndexedDB, repositories, services, 향미 카탈로그, 시드 6종 | [phase-03-domain-local-storage.md](phase-03-domain-local-storage.md) |
| 4 | 핵심 화면 | 로컬 우선 화면(타이머·기록·레시피·원두·통계·장비·물 브랜드·설정)을 Astryx 템플릿으로 구현. Supabase 의존 화면은 5-7 | [phase-04-core-screens.md](phase-04-core-screens.md) |
| 4B | UI/UX 개선 | 렌더링 리뷰 기반 재설계: 모바일 하단 탭 복원, Layout 단일화, 홈/목록/타이머/설정 문법 통일 | [phase-04b-ui-ux-remediation.md](phase-04b-ui-ux-remediation.md) |
| 4C | 디자인 리뉴얼 | 개정 DESIGN.md 이행: 모션 교정(reduced-motion·프레스 피드백), 상태 표현 4종 적용, 계약 정합성 마감 | [phase-04c-design-renewal.md](phase-04c-design-renewal.md) |
| 4D | 적대적 QA 반영 수정 | 적대 프로브 결과 반영: 수치 마감(TDS), 가져오기 적대 입력, 타이머 경계, 확대 전수, Banner 미검증 해소 | [phase-04d-adversarial-qa-fixes.md](phase-04d-adversarial-qa-fixes.md) |
| 5 | Supabase 기반 | 로컬 Supabase, 마이그레이션·RLS, Auth UI | [phase-05-supabase.md](phase-05-supabase.md) |
| 6 | 동기화·마이그레이션 | outbox, 충돌, tombstone, 게스트 데이터 이전 | [phase-06-sync-migration.md](phase-06-sync-migration.md) |
| 7 | 데이터 관리·계정 | 내보내기/가져오기, 세션 만료, 계정 삭제 | [phase-07-data-lifecycle.md](phase-07-data-lifecycle.md) |
| 8 | 경화·QA | 접근성, 폭 매트릭스, 실기기, 성능 | [phase-08-hardening-qa.md](phase-08-hardening-qa.md) |
| 9 | 문서·릴리스 | 문서 동기화, run note, 로컬 실행 가이드 | [phase-09-docs-release.md](phase-09-docs-release.md) |

[v2 단계별 구현](../implementation/v2-rollout.md) · [v2 단계별 테스트](../testing/v2-rollout.md)

[v2 페이지별 구현](../implementation/v2-pages.md) · [페이지별 테스트 및 체크리스트](../testing/v2-pages.md)
