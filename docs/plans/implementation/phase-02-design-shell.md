# Phase 2 - 디자인 기반·셸

선행: Phase 1 · 후속: Phase 3 · 관련: `DESIGN.md` §1-§7

## 목표

올리브 테마와 모바일 웹 베이스라인을 코드로 옮기고, 25개 화면을 담을 AppShell·라우터·i18n을 세운다.

## 체크리스트

- [ ] `src/` 기준으로 `npx astryx theme add neutral` 재생성 후 `defineTheme({extends: neutralTheme, ...})`로 올리브 액센트·따뜻한 표면 토큰 확장
- [ ] 액센트는 작은 면(버튼·링크·선택 상태·얇은 강조선)에만. `card--accent`는 중성 표면 유지
- [ ] 전역 CSS 베이스라인: tap highlight 제거, `overscroll-behavior`, `:active` 피드백, `:focus-visible` 링, `prefers-reduced-motion`, safe-area, `dvh`/`svh`, 입력 16px 이상, `:hover` 게이팅
- [ ] `AppShell` + `SideNav`/`MobileNav` (`mobileNav` breakpoint `"md"`)
- [ ] 라우터: 목록·상세·폼 라우트(딥링크 가능), 라우트 이동 시 제목 포커스, 뒤로가기 시 스크롤 복원
- [ ] i18n: `ko.json`/`en.json` 메시지 키, `<html lang>` 동기화, 하드코딩 카피 금지
- [ ] 다크 모드(시스템 추종) 확인
- [ ] 하단 내비 5탭(Home·Beans·Recipes·Logs·Equipment) + 공통 헤더(동기화 상태·Settings)
- [ ] 빈 라우트 스텁 25개 생성: `docs/ui/v5/index.html`의 화면 id(물 브랜드 포함)를 기준으로 하며, 각 화면은 Phase 4-7에서 채운다

## 테스트

- [ ] 360 / 768 / 1280px에서 셸 스크린샷(가로 스크롤 없음)
- [ ] 키보드만으로 내비게이션·라우팅 가능, 포커스가 화면 제목으로 이동
- [ ] `prefers-reduced-motion`에서 모션 의미 손실 없음
- [ ] axe 스캔: serious/critical 0
- [ ] 딥링크 새로고침·뒤로가기 동작
- [ ] KO/EN 전환 시 레이아웃 깨짐 없음

## 종료 조건

셸·라우터·테마·i18n이 동작하고, 스텁 25개가 접근성 위반 없이 오가며, `astryx doctor --built`가 통과한다.
