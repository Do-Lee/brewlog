# Run note - Phase 8 automated checks (2026-12-11)

## 범위

- Phase 8의 Docker 없이 가능한 항목: 전 라우트 axe, 폭 매트릭스, 키보드/딥링크, 스크롤 예산, 빌드 게이트.
- Phase 5의 Supabase 스택·RLS는 Docker 미설치로 제외.

## 실행

```bash
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
npx astryx doctor --built dist
```

## 결과

| 명령 | 결과 |
|---|---|
| typecheck | 통과 |
| lint | 통과 |
| test (Vitest) | 46 passed · 12 files |
| test:e2e (Playwright) | 54 passed · chromium + webkit |
| build | 성공 |
| astryx doctor --built | pass 26 · warn 0 · fail 0 |

e2e에 포함된 것:
- axe 접근성: 18개 라우트 × chromium/webkit, serious/critical 0
- 폭 매트릭스: 18개 라우트 × 360/390/768/1280px, 가로 스크롤 0 (chromium)
- 스크롤 예산: 최대 `Quick Log` 1.44x (예산 1.5), 나머지 1.00-1.12x
- 키보드: 스킵 링크 첫 탭 스톱, 내비게이션 Enter 이동, 딥링크/뒤로가기/새로고침
- 기능 흐름: Beans CRUD, Quick Log 저장→테이스팅, Timer, Recipes

## 닫지 못한 항목

- 320px · 200% 텍스트 reflow: 미수행
- 스크린 리더 수동 검사: 미수행
- 다크 모드 · reduced motion · 향미 카드 대비 실측: 미수행
- 오프라인 동작: 미수행
- Lighthouse 예산 판정: 미수행
- iPhone Safari 실기기: 미수행 (실기기 필요)
- Supabase 로컬 스택 · RLS A/B · 동기화: Docker 미설치로 차단

## 변경 파일

- `tests/e2e/routes.ts`, `a11y.spec.ts`, `width-matrix.spec.ts`, `keyboard.spec.ts`, `scroll-budget.spec.ts`, `home.spec.ts`, `logs.spec.ts`
- `docs/plans/implementation/phase-08-hardening-qa.md`
