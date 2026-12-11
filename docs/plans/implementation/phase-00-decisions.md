# Phase 0 - 결정 확정

선행: 없음 · 후속: Phase 1 · 관련: `docs/plans/2026-12-10-implementation-plan.md` §2

## 목표

스캐폴드 전에 남은 도구·설정 결정을 문서에 고정해, 이후 단계가 선택지를 다시 열지 않게 한다.

## 체크리스트

- [x] 라우터: React Router (URL 주소 지정·뒤로가기·중첩 라우트, Astryx `LinkProvider` 연동)
- [x] IndexedDB 래퍼: `idb` 라이브러리
- [x] 테스트 도구: Vitest(단위) + Playwright(브라우저) + `@axe-core/playwright`(접근성)
- [x] 동기화 트리거: 앱 시작, 포커스 복귀, 온라인 복귀, 수동 재시도
- [x] 로컬 이메일 인증: Inbucket 확인 흐름으로 고정
- [x] 브랜드 테마: Astryx Neutral 확장, 올리브 액센트(`#4a5a3a` 계열), 따뜻한 종이 표면
- [x] 환경 변수 이름: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (`.env.local`, 커밋 금지)
- [x] 실기기 접근성: iPhone Safari 실기기로 확정(2026-12-11). Android Chrome은 기기 확보 시 추가하고, 없으면 run note에 미수행으로 남긴다
- [x] Liquid Glass 도입: shadcn@4.24.1 + Tailwind v4로 `GlassActionButton` 설치(Data Management의 내보내기 액션). `src/components/liquid-glass/` 수정 금지
- [x] 결정 사항을 상위 계획서 §2와 이 파일에 기록

## 테스트

문서 단계이므로 실행 코드 테스트는 없다. 대신:

- [x] 각 결정이 `DESIGN.md`, `docs/requirements.md`, `docs/data-model.md`와 모순되지 않는지 상호 검토
- [x] 이후 단계 파일이 같은 결정을 다른 값으로 반복하지 않는지 확인

## 종료 조건

- 위 체크리스트의 결정이 모두 문서에 적혀 있다.
- 미결 항목이 남으면 "왜 지금 결정하지 않아도 되는지"를 이 파일에 적는다.
