# Phase 2 - 디자인 기반·셸

선행: Phase 1 · 후속: Phase 3 · 관련: `DESIGN.md` §1-§7

## 목표

올리브 테마와 모바일 웹 베이스라인을 코드로 옮기고, 25개 화면을 담을 AppShell·라우터·i18n을 세운다.

## 체크리스트

- [x] `src/` 기준으로 `npx astryx theme add neutral` 재생성 후 `defineTheme({extends: neutralTheme, ...})`로 올리브 액센트·따뜻한 표면 토큰 확장 (빌드: `src/theme/brewlog.*`)
- [x] 액센트는 작은 면(버튼·링크·선택 상태·얇은 강조선)에만. `card--accent`는 중성 표면 유지
- [x] 전역 CSS 베이스라인: tap highlight 제거, `overscroll-behavior`, `:focus-visible` 링, `prefers-reduced-motion`, `dvh`, 입력 16px 이상 (hover 스타일은 아직 없음)
- [x] `AppShell` + `SideNav` (모바일 반응형은 AppShell이 처리. `MobileNav` 명시 컴포넌트는 미사용)
- [x] 라우터: 25개 화면 / 28개 라우트, 라우트 이동 시 제목 포커스. POP에서는 브라우저 스크롤 복원에 위임
- [x] i18n: 메시지 키(ko/en)와 `<html lang>` 동기화. `src/i18n/index.ts` 모듈로 구현 (JSON 분리는 필요 시)
- [ ] 다크 모드 시각 확인 (`mode="system"`은 배선됨, 스크린샷 미수행)
- [ ] 하단 내비 5탭 + 공통 헤더: 현재 SideNav만. 하단 탭 패턴은 Phase 4에서 결정
- [x] 빈 라우트 스텁 25개 생성: `docs/ui/v5/index.html`의 화면 id(물 브랜드 포함) 기준

## 테스트

- [x] 360 / 390 / 768 / 1280px에서 가로 스크롤 없음 (Playwright 자동 검사, chromium+webkit)
- [ ] 셸 스크린샷 수동 확인 (다크 모드·KO/EN 포함)
- [x] axe 스캔: serious/critical 0 (홈 화면)
- [ ] 키보드만으로 내비게이션·라우팅: 코드는 반영됐지만 수동 키보드 검사는 미수행
- [ ] 딥링크 새로고침·뒤로가기 수동 확인
- [ ] KO/EN 전환 시 레이아웃 확인 (전환 UI는 아직 없음)

## 종료 조건

셸·라우터·테마·i18n이 동작하고, 스텁 25개가 접근성 위반 없이 오가며, `astryx doctor --built`가 통과한다.

## 진행 기록 (2026-12-11)

- **리뉴얼:** 모바일(<768px)에서 SideNav 대신 자체 하단 탭 5개(`src/components/BottomNav.tsx`)와 모바일 헤더를 렌더한다(`useMediaQuery`). 데스크톱은 SideNav 유지. Astryx `MobileNav` 드로어는 채택하지 않는다(DESIGN.md §4에 근거 기록).
- Home을 숫자 중심 허브로 갱신: 다음 브루의 비율·물량·원두를 큰 tabular 숫자로 먼저 보여준다.
- **템플릿 프레임 적용(2026-12-11):** Astryx `settings` 템플릿 프레임을 Settings에, `Layout`(contentWidth 640) 프레임을 Home·Logs 목록·Quick Log에 적용. 템플릿은 임시 파일로 읽고 무거운 데모 의존성은 가져오지 않았다.
