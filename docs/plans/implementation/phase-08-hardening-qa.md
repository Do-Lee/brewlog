# Phase 8 - 경화·QA

선행: Phase 7 · 후속: Phase 9 · 관련: `docs/plans/testing/test-plan.md`

## 목표

기능이 아니라 품질을 닫는다: 접근성, 폭 매트릭스, 실기기, 성능, 스크롤 예산, 남은 caveat.

## 체크리스트

- [ ] 폭 매트릭스: 360 / 390-430 / 768 / 1280px + 320px·200% 텍스트 확대 reflow
- [ ] 키보드만으로 모든 핵심 여정, 포커스 순서·복원, `aria-live`(타이머·토스트)
- [ ] 스크린 리더로 제목·랜드마크·목록 구조 확인
- [ ] reduced motion / 다크 모드 / 대비(향미 카드 휠 색 포함) 확인
- [ ] 실기기 iPhone Safari(확정): 키보드 가림, safe area, 타이머 백그라운드 복귀, 터치 피드백, hover 고착 없음. Android Chrome은 기기 확보 시 추가
- [ ] Playwright WebKit 결과를 iOS Safari로 간주하지 않는다: Safari 실제 동작은 실기기에서만 확인한다
- [ ] 보안 점검: CSP 적용, 번들에 `service_role` 없음, anon 키만 노출
- [ ] 오프라인: 기록·타이머 동작, 동기화 대기 표시
- [x] 1.5 viewport 초과 화면은 실패: 접기·단계화·분리로 수정한다. 예외는 DESIGN.md에 근거를 남긴다 (실측 최대 1.44x, 초과 없음)
- [ ] Lighthouse 모바일: 잠정 예산 = Performance ≥ 90, LCP < 2.5s, INP < 200ms, CLS < 0.1, 초기 JS < 200KB gzip. 첫 측정값을 기준선으로 기록하고 같은 예산 대비 재실행으로 판정한다(측정값을 그대로 통과 예산으로 삼지 않는다)
- [x] axe: 모든 라우트 serious/critical 0 (18개 라우트, chromium+webkit)
- [ ] `npx astryx build` 산출물에 `astryx doctor --built dist` 실패 0
- [ ] 남은 caveat을 run note에 명시(닫지 못한 항목)

## 테스트

- [ ] 전체 Playwright 스위트(매트릭스 포함)
- [ ] 전체 Vitest
- [ ] RLS·동기화 통합 스위트
- [ ] 실기기 수동 체크리스트(테스트 계획 §3-§5)
- [ ] 성능 측정 기록

## 종료 조건

폭 매트릭스와 실기기 체크리스트가 통과하고, axe·doctor가 통과하며, 미해결 caveat이 문서화되어 있다. 에뮬레이션으로 닫은 터치·키보드·타이머 항목은 없어야 한다.

## 진행 기록 (2026-12-11)

- **완료:** 전 라우트 axe(18개 라우트, chromium+webkit, serious/critical 0), 폭 매트릭스 320/360/390/768/1280px + 200% 텍스트 reflow 자동화, 스크롤 예산 실측(최대 Quick Log 1.44x), 다크 모드 전 라우트 렌더, reduced motion 무애니메이션 확인, 오프라인 로컬 기록, 키보드 스킵 링크·내비게이션·딥링크/뒤로가기 테스트, Lighthouse 모바일 기준선(Performance 100 · Accessibility 100 · LCP 1.1s · TBT 0ms · CLS 0.001), `astryx doctor --built dist` 통과.
- **미완료:** 스크린 리더 수동 검사.
- **추가 완료:** 시드 데이터 e2e에서 렌더된 향미 카드 9개의 텍스트/틴트 대비를 계산해 AA(4.5) 이상 확인.
- **차단:** iPhone Safari 실기기 확인(실기기 필요). Playwright WebKit은 Safari가 아니라는 경계를 테스트 주석과 테스트 계획에 명시했다.
- **e2e 전체:** 59 passed (chromium+webkit, 2026-12-11).
