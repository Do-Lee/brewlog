# BrewLog 테스트 계획

Status: Draft (2026-12-10)
관련: `docs/requirements.md`, `docs/data-model.md`, `docs/plans/implementation/README.md`

[v2 테스트 계획과 출시 판정](../testing/renewal-v2.md)

[UI 통일성 개선 단계별 테스트](ui-consistency.md)

## 1. 목표와 원칙

- 요구 사항(FR/DR/SR)을 관찰 가능한 검증으로 번역한다.
- 에뮬레이션은 레이아웃·로직을 검증하고, 터치·키보드·safe area·타이머·카메라 같은 항목은 실기기로 닫는다.
- 한 단계의 테스트가 통과하기 전 다음 단계를 "완료"로 선언하지 않는다.
- 실패·스킵은 숨기지 않고 이유와 함께 남긴다.
- 테스트 데이터는 일회용이다. 실제 사용자 자격 증명·개인 데이터를 저장소에 커밋하지 않는다.

## 2. 테스트 레벨

| 레벨 | 도구 | 대상 | 실행 시점 |
|---|---|---|---|
| 단위 | Vitest | 서비스·유틸·모델 규칙·snapshot diff | Phase 3부터 매 변경 |
| 통합 | Vitest + 로컬 Supabase | RLS, 동기화, 마이그레이션, Auth | Docker 확보 후 (현재는 Docker 없이 개발하기로 결정, 2026-12-11) |
| e2e / 브라우저 | Playwright + axe | 라우팅, 핵심 여정, 폭 매트릭스, 접근성 | Phase 4부터 |
| 수동 실기기 | iPhone Safari (확정) · Android Chrome (선택) | 터치·키보드·safe area·타이머·hover | Phase 8 |
| 수동 디자인 리뷰 | 사람이 화면 확인 | DESIGN.md 불변조건, 1.5 viewport | Phase 4, 8 |

도구는 Phase 1에서 설치한다(`vitest`, `@playwright/test`, `@axe-core/playwright`). Supabase 통합 테스트는 Phase 5의 로컬 인스턴스를 사용한다.

## 3. 폭 매트릭스

| 폭 | 대표 기기 | 필수 확인 |
|---|---|---|
| 360px | Android 소형 | first meaningful viewport, CTA, 가로 스크롤 없음 |
| 390-430px | iPhone | safe area, 소프트 키보드 가림 |
| 768px | 태블릿 세로 | 2영역 계약 |
| 1280px | 데스크톱 | SideNav, contentWidth 캡, 밀도 상승 없음 |
| 320px + 200% | 확대/reflow | CTA 도달, 텍스트 잘림 없음 |

## 4. 핵심 여정 시나리오

1. 첫 방문(게스트) → 온보딩 레시피 6종 보기 → Quick Log → Logs 목록 → 상세
2. 타이머: 시작/일시정지/완료. 탭을 30초 이상 떠난 뒤 복귀하면 남은 시간이 실제 경과를 반영한다(감소 카운터 금지).
3. 원두 등록(수동, 로스터/내 평가 향미 분리) → 원두 상세 → 연결 기록
4. 레시피 작성(단계별 수온 포함) → 타이머 → 기록
5. 이전 기록 반복 → 변수 1개 변경 → 저장 → 부모 수정 → 과거 로그 불변
6. 가입 → 게스트 마이그레이션(미리보기·확인) → 다른 기기 로그인 → 동기화
7. 오프라인 기록 → 온라인 복귀 → 동기화
8. 두 클라이언트(브라우저 프로필 분리 또는 2기기) 충돌 → 충돌 해결 선택 → 반영
9. 내보내기 → 가져오기 왕복. outbox·meta는 내보내기에 포함되지 않는다
10. 계정 삭제(내보내기 제안 → 확인) → 로그인 화면
11. 세션 만료 중 폼 작성 → 재로그인 → 입력 보존 (DESIGN 실패 기준: 입력이 사라지면 실패)
12. RLS: A로 각 테이블에 insert한 뒤 B 세션에서 select/update 시도 → 0건 또는 거부

각 시나리오의 기대 결과와 실패 증거(스크린샷, 콘솔, 네트워크)를 run note에 남긴다.

## 5. 접근성 테스트

- axe 자동: 모든 라우트 serious/critical 0.
- 수동: 키보드만으로 모든 여정, 포커스 순서·복원, 라벨/이름, `aria-live`(타이머·토스트), reduced motion, 200% 확대, 색상 비의존(향미 카드).
- 향미 카드의 휠 색 위 텍스트 대비(WCAG AA)는 색상값 확정 후 실측한다.
- Playwright의 WebKit은 iOS Safari가 아니다: Safari 실제 동작은 실기기에서만 판정한다.
- 보안 체크: CSP 적용, 번들에 `service_role` 없음, anon 키만 노출.

## 6. 성능 테스트

- Lighthouse 모바일: 측정 후 예산을 확정한다(추측 금지). 최소한 초기 번들 크기와 주요 상호작용 시간을 기록한다.
- 스크롤 예산: 화면별 높이/뷰포트 비를 측정해 표로 남긴다(1.5 초과 화면 목록화).

## 7. 단계별 게이트

| Phase | 필수 테스트 | 통과 기준 |
|---|---|---|
| 0 | 문서 상호 검토 | 결정 간 모순 없음 |
| 1 | dev / build / doctor | `astryx doctor --built` 실패 0 |
| 2 | 셸·라우터·axe | axe serious 0, 키보드 라우팅 |
| 3 | 단위·마이그레이션 | Vitest green, 불변조건 테스트 |
| 4 | 화면 e2e | 핵심 여정 1-5, 화면별 axe |
| 5 | Supabase 통합 | 2계정 RLS, `db reset` 재현 |
| 6 | 동기화 | 충돌·오프라인·마이그레이션 시나리오 |
| 7 | 데이터 수명주기 | 왕복·삭제·세션 보존 |
| 8 | 경화 | 폭 매트릭스 + 실기기, 남은 caveat |
| 9 | 문서·릴리스 | 문서의 명령 실제 실행 확인 |

## 8. 픽스처와 데이터

- 로컬 Supabase 일회용 인스턴스, 테스트 계정 A/B.
- 시드 레시피 6종과 데모 원두·로그.
- 다중 클라이언트 테스트는 브라우저 프로필을 분리하거나 2기기를 쓴다(같은 브라우저의 두 탭은 저장소를 공유한다).
- 실제 자격 증명·개인 데이터는 커밋하지 않는다.

## 9. 증거 기록

`docs/qa/runs/<date-run-id>/run-note.md`에 명령, 결과(통과/실패/스킵), 스크린샷, 남은 caveat을 적는다. 에뮬레이션 스크린샷만으로 터치·키보드·타이머를 닫지 않았다는 사실도 함께 적는다.

## 10. 미결 사항

- Lighthouse 수치 예산: 잠정 확정 (Performance ≥ 90, LCP < 2.5s, INP < 200ms, CLS < 0.1, 초기 JS < 200KB gzip). 첫 측정으로 기준선을 기록하고 재실행으로 판정.
- 실기기: iPhone Safari로 확정. Android Chrome은 기기 확보 시 추가.
- 향미 휠 색상값: 공식 자료에서 추출된 hue를 사용한다. 남은 일은 텍스트 대비 AA 실측(Phase 3에서 자동 검사).

[v2 단계별 구현](../implementation/v2-rollout.md) · [v2 단계별 테스트](../testing/v2-rollout.md)

[v2 페이지별 구현](../implementation/v2-pages.md) · [페이지별 테스트 및 체크리스트](../testing/v2-pages.md)
