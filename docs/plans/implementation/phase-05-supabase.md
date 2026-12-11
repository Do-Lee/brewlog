# Phase 5 - Supabase 기반

선행: Phase 3 (모델 확정) · 후속: Phase 6 · 관련: `docs/data-model.md`, `AGENTS.md` Supabase 규칙

## 목표

로컬 Supabase를 띄우고, 데이터 모델을 마이그레이션·RLS로 구현하며, 이메일+비밀번호 Auth 화면을 실제로 연결한다.

## 체크리스트

- [x] Supabase CLI 설치(npm devDependency, v3.6.0)
- [ ] Docker 실행 확인 - **미설치로 차단됨**
- [x] `supabase init` → `supabase/config.jsonc` 생성 (CLI 3.x는 TOML이 아니라 JSONC를 쓴다)
- [ ] `supabase start` (로컬 Postgres·Auth·Studio·Inbucket) - Docker 필요
- [ ] `supabase/config.jsonc`: 비밀번호 최소 길이, 이메일 확인, 로그인 rate limit 등 Auth 설정 커밋
- [x] `supabase/migrations/20261211022936_init.sql`: 9개 테이블 + 감사 컬럼 (작성 완료, DB 적용은 미검증)
- [x] `touch_row()` 트리거(모든 테이블)로 `updated_at`/`version` 서버 관리
- [x] 모든 테이블 RLS 활성화 + `user_id = auth.uid()` 정책(select/insert/update/delete), `user_id` 기본값 `auth.uid()`
- [x] 인덱스: 동기화용 `(user_id, updated_at)`, 주요 조회, `pg_trgm` GIN, 부분 유니크
- [x] `delete_own_account()` security definer RPC (authenticated만 실행)
- [x] `@supabase/supabase-js` 공유 클라이언트: `src/services/supabase/client.ts` (env만 사용)
- [x] `.env.example` 추가. `.env.local`은 커밋 금지
- [x] Auth UI: 로그인·가입·비밀번호 재설정 화면 연결 (로그아웃·이메일 재전송은 미구현)
- [ ] 세션은 supabase-js 관리. 브라우저 저장 예외와 완화책(CSP, XSS 방지)을 문서에 명시
- [x] `service_role`은 코드·번들에 없다

## 차단 사항 (2026-12-11)

- **개발 결정 (2026-12-11):** Docker를 설치하지 않고 개발한다. 이 계획의 실행 검증 항목(`start`/`db reset`/RLS/Auth)은 Docker 확보 전까지 보류이며, 코드·마이그레이션 작성까지만 진행한 것으로 본다. Docker 설치를 전제로 한 작업을 먼저 요구하지 않는다.

- **Docker 미설치**: `supabase start`, `db reset`, 두 계정 RLS 테스트를 실행할 수 없다. Docker Desktop(또는 호환 런타임) 설치가 필요하며, 이는 사용자만 할 수 있는 조치다.
- CLI 버전 차이: 3.6.0은 `supabase/config.toml` 대신 `config.jsonc`를 만든다. 문서의 TOML 언급은 JSONC로 읽는다.
- Docker가 준비되면: `npx supabase start` → `npx supabase db reset`(마이그레이션 적용) → RLS 테스트(A/B 계정) → Auth 설정 → `.env.local` 키 설정.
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
