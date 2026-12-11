# Phase 5 - Supabase 기반

선행: Phase 3 (모델 확정) · 후속: Phase 6 · 관련: `docs/data-model.md`, `AGENTS.md` Supabase 규칙

## 목표

로컬 Supabase를 띄우고, 데이터 모델을 마이그레이션·RLS로 구현하며, 이메일+비밀번호 Auth 화면을 실제로 연결한다.

## 체크리스트

- [ ] Supabase CLI 설치(`brew install supabase/tap/supabase` 또는 npm) 후 Docker 실행 확인 (`supabase --version`, Docker daemon)
- [ ] `supabase init` → `supabase start` (로컬 Postgres·Auth·Studio·Inbucket)
- [ ] `supabase/config.toml`: 비밀번호 최소 길이, 이메일 확인, 로그인 rate limit 등 Auth 설정 커밋
- [ ] `supabase/migrations/`: 9개 테이블(`beans`, `equipment`, `water_brands`, `recipes`, `recipe_steps`, `brew_logs`, `brew_log_events`, `tastings`, `flavor_notes`) + 감사 컬럼
- [ ] `touch_row()` 트리거(모든 테이블)로 `updated_at`/`version` 서버 관리
- [ ] 모든 테이블 RLS 활성화 + `user_id = auth.uid()` 정책(select/insert/update/delete), `user_id` 기본값 `auth.uid()`
- [ ] 인덱스: 동기화용 `(user_id, updated_at)`, 주요 조회, `pg_trgm` GIN, 부분 유니크
- [ ] `delete_own_account()` security definer RPC (authenticated만 실행)
- [ ] `@supabase/supabase-js` 공유 클라이언트: `src/services/supabase/client.ts` (env만 사용)
- [ ] `.env.local`: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (커밋 금지)
- [ ] Auth UI 연결: 가입·로그인·로그아웃·비밀번호 재설정, 이메일 확인 재전송
- [ ] 세션은 supabase-js 관리. 브라우저 저장 예외와 완화책(CSP, XSS 방지)을 문서에 명시
- [ ] `service_role`은 코드·번들에 없다
- [ ] CSP(meta 또는 정적 호스팅 헤더) 적용, `dangerouslySetInnerHTML` 미사용

## 테스트

- [ ] **두 계정 RLS**: A는 B의 행을 읽거나 수정하지 못한다 (각 테이블)
- [ ] **anon 거부**: anon 클라이언트의 select/insert/update/delete가 각 테이블에서 거부된다
- [ ] **owner spoofing**: A 세션에서 B의 `user_id`로 insert를 시도하면 `with check`가 막는다
- [ ] `supabase db reset`으로 스키마 재현
- [ ] Auth: 가입 → Inbucket 확인 → 로그인 → 로그아웃 → 재설정
- [ ] 오류 문구가 계정 존재 여부를 숨긴다
- [ ] 번들에서 `service_role` 검색 결과 0
- [ ] 깨끗한 상태에서 `supabase db reset`을 두 번 수행해 동일 스키마가 나온다 (마이그레이션 SQL 멱등성은 별도 규칙 없이 가정하지 않는다)

## 종료 조건

로컬 Supabase에서 가입·로그인·로그아웃·재설정이 실제로 동작하고, 두 계정 RLS 테스트가 통과하며, `supabase db reset`이 깨끗하게 재현된다.
