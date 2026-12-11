# Run note - Phase 4C 디자인 리뉴얼 (2026-12-11)

## 범위

- 개정 DESIGN.md(§3 Motion 철학, State Presentation 계약, §4 현행 계약, 요소 길이 규칙) 이행 검증.
- R-1 모션 교정, R-2 상태 표현 적용, R-3 계약 정합성 마감.
- Supabase 실동작과 실기기 항목은 범위 밖(Phase 5-6 전제, Phase 8 이월).

## 실행

```bash
npm run typecheck
npm run lint
npm run build
npx astryx doctor --built dist
npm run test:e2e
```

## 결과

| 항목 | 결과 |
|---|---|
| typecheck / lint | 통과 |
| build | 성공 |
| astryx doctor --built | pass 26 · warn 0 · fail 0 |
| test:e2e | 80 passed (chromium + webkit) |

포함된 검증:

- axe 전 라우트 serious/critical 0
- 폭 매트릭스 320/360/390/768/1280 + 200% reflow, 가로 스크롤 0
- 스크롤 예산 OVER 없음 (스페이서 제외 측정)
- motion.spec: 프레스 스케일 실측, reduced-motion에서 transform 제거·색상 유지,
  향미 카드 키보드 열기+포커스 이동
- media.spec: reduced-motion 정책 갱신 검증(transform <50ms, 전체 전환 ≤200ms)
- navigation.spec: 슬롯별 내비 가드 + 모바일 폼 제출 도달(스페이서)
- 상태 표현: Skeleton(홈·목록 로딩), EmptyState(첫 실행 빈 상태), Collapsible 3곳,
  Banner(미설정 안내·데이터 오류) — 스크린샷 `docs/qa/2026-12-11-r2/`

## 정합성 대조 (개정 §4)

- `contentWidth={560}` 단일 소유자 (App) 확인
- 네이티브 `<details>` 0건, `layout="fill"` 0건
- 남은 `width="100%"`는 타이머 바 내부(320px 캡)와 검색 입력(행 채움)만
- `mobileNav={false}` + `BottomNav` CSS 전환 유지 (드로어 미채택)

## 닫지 못한 항목

- Banner 미설정 안내는 현재 개발 환경에서 Supabase가 설정돼 있어 화면에 나타나지 않음
  (타입·axe로만 검증). 미설정 환경 스크린샷은 별도 환경에서 보완 필요.
- 스크린 리더 수동 검사, iPhone Safari 실기기(한 손 도달·키보드 가림·safe-area): Phase 8.
- Playwright WebKit은 iOS Safari가 아님.
