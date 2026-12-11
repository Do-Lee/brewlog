# Phase 9 - 문서·릴리스

선행: Phase 8 · 후속: 없음 · 관련: `AGENTS.md` 문서 규칙

## 목표

코드와 문서가 같은 상태를 말하게 하고, 로컬 실행 가이드와 증거를 남겨 다음 세션이 바로 이어서 일할 수 있게 한다.

## 체크리스트

- [ ] `README.md`: 현재 기능·스택·명령 현행화
- [ ] `DESIGN.md`: 구현 중 바뀐 화면군·불변조건 반영
- [ ] `AGENTS.md`: 구조·명령·금지 패턴 현행화 (Astryx 생성 블록은 수정하지 않음)
- [ ] `docs/requirements.md`: 완료/보류 상태 표시
- [ ] `docs/data-model.md`: 실제 마이그레이션과 일치 확인
- [ ] `docs/plans/implementation/*`: 체크리스트 최종 상태
- [ ] `docs/qa/runs/<date-run-id>/run-note.md`: 실행 명령, 결과, 스크린샷, 남은 caveat
- [ ] 로컬 실행 가이드: `npm install`, `npm run dev`, `supabase start`, `supabase db reset`, 테스트 명령
- [ ] 릴리스 정의: 버전 태그 + 로컬 실행 가이드. 기본은 로컬/셀프호스트이며 클라우드 배포는 별도 결정이다
- [ ] CI(선택): lint·typecheck·vitest·build 워크플로

## 테스트

- [ ] 문서에 적힌 모든 명령을 실제로 실행해 확인
- [ ] `npm run build` + `npx astryx doctor --built dist` 최종 통과
- [ ] 전체 테스트 스위트 마지막 1회 실행 기록

## 종료 조건

문서의 명령이 실제로 동작하고, run note가 최신이며, 새 세션이 문서만 읽고 개발을 재개할 수 있다.

## 진행 기록 (2026-12-11)

- **완료:** README·AGENTS 현행화(앱 스캐폴드, Supabase 부분 진행, 테스트 수치), 로컬 실행 가이드(실제 스크립트 기준), run note(`docs/qa/runs/2026-12-11-phase8/run-note.md`), 릴리스 정의(로컬/셀프호스트 + 버전 태그).
- **미완료:** `docs/requirements.md` 완료/보류 상태 표시, data-model과 실제 DB 일치 확인(Docker 필요), CI 워크플로, 최종 전체 테스트 1회 기록.
