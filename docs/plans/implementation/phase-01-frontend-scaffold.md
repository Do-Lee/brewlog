# Phase 1 - 프론트 스캐폴드

선행: Phase 0 · 후속: Phase 2 · 스택: React 19 + Vite + TypeScript

## 목표

Vite + React 19 + TS SPA를 세우고 Astryx CSS와 테마를 배선해 `astryx doctor --built` 게이트를 통과시킨다.

## 체크리스트

- [x] `react`/`react-dom` >= 19, `vite`, `typescript`, `@vitejs/plugin-react`, `@types/react`, `@types/react-dom` 설치
- [x] `react-router-dom`, `idb` 설치
- [x] `tsconfig.json`: `strict`, `@/` path alias
- [x] `vite.config.ts`: React 플러그인, `@` → `src` alias, `server: { host: true }`(실기기 접속)
- [x] `index.html`: `lang="ko"`, DESIGN §5의 viewport 문자열 전체(`viewport-fit=cover`, `interactive-widget=resizes-content`; zoom 비활성화 속성 없음), 스킴별 `theme-color`, `#app` 마운트
- [x] `src/main.tsx`: `@astryxdesign/core/reset.css` → `astryx.css` → `<Theme theme={themes[defaultThemeSlug]}>` 순서로 배선
- [x] 테스트·품질 도구: `vitest`(+DOM 환경), `@playwright/test`, `@axe-core/playwright`, ESLint + 설정, Lighthouse 실행 방법
- [x] `npx playwright install`(chromium, webkit) 완료
- [x] `vitest.config.ts`, `playwright.config.ts`(프로젝트: chromium, webkit)
- [x] `package.json` 스크립트: `dev`, `build`, `preview`, `typecheck`, `lint`, `test`, `test:e2e`, `test:a11y`
- [x] `git init` + 첫 커밋
- [x] 최소 앱 셸(`AppShell`)과 첫 화면 1개 렌더
- [x] `.gitignore`에 `node_modules/`, `dist/`, `.env.local` 포함

## 테스트

- [x] `npm run dev`가 기동하고 첫 화면이 렌더된다 (HTTP 200 확인)
- [x] `npm run build` 성공
- [x] `npx astryx doctor --built dist` 실패 0 (pass 26 / warn 0 / fail 0)
- [x] `npm run typecheck`, `npm run lint`, `npm test` 통과
- [x] 360px 폭에서 가로 스크롤이 없다 (Playwright 360px 뷰포트 자동 검사 통과)
- [ ] `http://<LAN IP>:5173`로 실제 폰에서 열린다(같은 네트워크) - iPhone Safari 실기기 확인

## 종료 조건

빌드 산출물에 대한 `astryx doctor --built`가 실패 없이 통과하고, 개발 서버에서 첫 화면이 보인다.

## 리스크

- Astryx 테마 모듈 경로(`astryx-themes`)가 `src/` 생성 전후로 달라질 수 있다. Phase 2에서 `theme add`로 재생성한다.
- 초기 번들에 Astryx 전체가 들어가지 않도록 컴포넌트는 개별 엔트리로 import한다.
