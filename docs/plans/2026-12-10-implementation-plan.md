# BrewLog 구현 계획 (2026-12-10)

Status: Active (planning)
Owner: Implementer
Supersedes: 같은 날짜의 자체 API(Hono + Postgres) 기반 계획 초안. 백엔드가 Supabase로 바뀌면서 이 문서로 대체한다.
Related: `DESIGN.md`(UI 기준), `AGENTS.md`(작업 규칙), `README.md`(제품 범위·현황)
상세 단계별 체크리스트: `docs/plans/implementation/README.md`
테스트 계획: `docs/plans/testing/test-plan.md`

## 1. 확정된 결정

- **플랫폼:** 반응형 모바일 우선 웹. React 19 + TypeScript + Vite.
- **프레임워크:** React 19 + Vite SPA. Next.js는 채택하지 않는다(SSR·서버 런타임·SEO 요구가 없고 정적 호스팅 + History API 라우팅으로 충분). 공개 SEO 페이지나 서버 액션이 제품 요구가 될 때만 재검토한다.
- **DB 접근:** `@supabase/supabase-js` 공유 클라이언트 직접 사용. **Prisma 미도입** (브라우저에서 실행 불가, service role 연결로 RLS 경계를 우회할 위험, 스키마 원본은 `supabase/migrations`). 타입은 `supabase gen types typescript`로 생성하고, Node 서버가 생겨 자체 권한 모델을 가질 때만 서버 측 ORM을 재검토한다.
- **디자인 시스템:** Astryx 0.7.22 (`@astryxdesign/core`, `@stylexjs/stylex`, `@astryxdesign/theme-neutral`, `@astryxdesign/cli`). Neutral 테마에서 `defineTheme({extends})`로 파생.
- **백엔드:** Supabase (Postgres + Auth + Studio + Inbucket). 로컬 개발은 Supabase CLI + Docker. 호스팅 전환은 환경 변수 교체로 가능하게 유지하되, 배포는 별도 결정.
- **인증:** 이메일 + 비밀번호 (Supabase Auth). 소셜 로그인·magic link는 후속.
- **저장 모델:** IndexedDB 로컬 우선 작업 저장소 + 로그인 시 Supabase 동기화. 오프라인 쓰기 유지.
- **가입 흐름:** 게스트 우선 사용. 가입/로그인 시 로컬 데이터 마이그레이션은 미리보기 + 명시적 확인 후, 멱등적으로.
- **세션:** Supabase Auth가 소유. 브라우저 SPA이므로 supabase-js 기본 저장 방식을 수용하되 CSP·XSS 방어와 RLS 권한 경계로 보완(AGENTS.md 불변조건 참조).
- **데이터 모델 원칙:** 클라이언트 생성 ID(UUID), `user_id`, `version`(낙관적 동시성), `updated_at`, `deleted_at`(tombstone).

## 2. 스캐폴드 전에 남은 결정

| 결정 | 기본 제안 | 이유 |
|---|---|---|
| 라우터 | React Router | URL 주소 지정·뒤로가기·중첩 라우트 요구를 직접 구현하지 않는다. Astryx `LinkProvider`로 연동. |
| IndexedDB 래퍼 | `idb` 라이브러리 | 작고 타입 안전. 직접 래퍼를 만들 만한 특수 요구가 아직 없다. |
| 테스트 도구 | Vitest + Playwright | 서비스 단위 테스트와 폭 매트릭스 e2e를 분리. |
| 동기화 트리거 | 앱 시작, 포커스 복귀, 온라인 복귀, 수동 재시도 | Realtime은 MVP에서 쓰지 않는다. |
| 로컬 이메일 인증 | 개발 중 확인 메일은 Inbucket으로만 확인 | 로컬 흐름을 실제 이메일 발송에 의존시키지 않는다. |
| 브랜드 테마 | Neutral 확장 (따뜻한 종이 + 올리브 액센트) | 팔레트는 테마 변경으로만, 페이지별 수정 금지. |

## 3. 설계 형태 비교 (선택: A)

**형태 A — 로컬 앱 먼저, Supabase와 동기화는 나중 (선택)**
- 순서: 프론트 스캐폴드 → 디자인 셸 → 도메인 모델/로컬 저장소 → 핵심 화면 → Supabase(스키마·RLS·Auth) → 동기화 → QA.
- 처음부터 동기화 준비형 스키마(ID·version·updated_at·tombstone)를 쓴다.
- 장점: 백엔드 없이도 쓸 수 있는 제품이 일찍 나오고, 동기화를 검증된 도메인 모델 위에 설계한다. 브루 기록·타이머가 핵심 가치라 리스크가 가장 낮다.
- 단점: "영구 저장"은 후반부에 완성된다(로컬 저장은 초기부터 영구적).

**형태 B — Supabase/Auth 먼저**
- 장점: 계정·영구 저장이 초기에 보장된다.
- 단점: UI 작업이 백엔드에 막히고, 검증되지 않은 도메인 모델에 스키마를 먼저 굳힐 위험이 크다.

**상태 소유권 (형태 A):** 저장 = repositories, 도메인 규칙 = services, 동기화 큐·충돌 = sync engine, 세션 = Supabase client(services 경유), 화면 = 표시만. 같은 상태를 두 곳이 소유하지 않는다.

## 4. 단계별 계획과 종료 조건

| # | 단계 | 범위 | 종료 조건 (관찰 가능한 증거) |
|---|---|---|---|
| 0 | 결정 확정 | §2의 결정을 문서에 기록 | 이 문서 §2 갱신 |
| 1 | 프론트 스캐폴드 | `react`/`react-dom`(>=19), `vite`, `typescript`, `@vitejs/plugin-react`, `index.html`(viewport·theme-color·lang), `src/main.tsx` (reset → astryx.css → `<Theme>`) | `npm run dev` 기동, `npm run build` 후 `npx astryx doctor --built dist` 통과 |
| 2 | 디자인 기반·셸 | BrewLog 테마 확장, 전역 CSS 베이스라인(tap highlight, overscroll, `:active`, focus-visible, reduced motion, safe area), `AppShell` + 내비게이션, 라우터, i18n(ko/en) | 360/768/1280 폭 셸 스크린샷, 키보드 탭 순서, reduced-motion 확인 |
| 3 | 도메인 모델·로컬 저장소 | `Bean`, `Recipe`, `RecipeStep`, `BrewLog`, `Tasting`, `Equipment`, grinder/water 타입. 향미 노트 `source`(로스터 표기/내 평가), 반복 로그 `parentId` + `changedVariable` + 상속 스냅샷, V60 온보딩 레시피 시드 6종(핫 3·아이스 3, 출처 표기). IndexedDB 스키마 v1 + 버전 마이그레이션. repositories + `ParameterService`/`RecipeService`/`LogService`/`OverridesService`/`StatsPipeline` | Vitest 통과, 새로고침 후 데이터 유지, 빈 DB → v1 마이그레이션 테스트, 부모 수정 후 과거 로그 불변 테스트, 로스터/내 평가 출처 혼합 방지 테스트 |
| 4 | 핵심 화면 (수직 슬라이스) | 우선순위: Home → Logs/Quick Log + Timer → Recipes → Beans → Stats → Equipment → Settings. 향미 피커(카테고리 카드 → 세부 향미, 내 평가만), 변수 1개 반복 기록, 온보딩 레시피 6종. Astryx 템플릿에서 시작, 프레임 유지 | 화면별 `astryx doctor --built` 통과, Playwright 반응형·a11y 검사, quick log 저장 동작, 향미 출처 분리·변수 diff 기록 e2e |
| 5 | Supabase 기반 | `supabase init`, `supabase start`, `supabase/migrations`에 테이블·인덱스·RLS 정책(`user_id = auth.uid()`, insert 기본값 `auth.uid()`), Auth UI(가입/로그인/로그아웃/재설정), `@supabase/supabase-js` 공유 클라이언트 | 두 계정 RLS 테스트(A는 B의 행을 읽지 못함), `supabase db reset` 재현성, 재설정 메일 Inbucket 확인, `service_role`이 클라이언트 번들에 없음 |
| 6 | 동기화·게스트 마이그레이션 | 클라이언트 outbox, push(upsert)/pull(`updated_at > cursor`), `version` 기반 충돌 감지, tombstone, 충돌 표면화 UI, 가입 시 미리보기·확인·멱등 마이그레이션 | 2기기 충돌 시나리오, 오프라인 쓰기 후 복귀 동기화, 마이그레이션 실패 시 로컬 보존, 중복 업로드 없음 |
| 7 | 데이터 관리·계정 수명주기 | JSON 내보내기/가져오기(덮어쓰기 전 확인), 로그아웃, 세션 만료 UX, 계정 삭제(내보내기 제안 + 확인 + `security definer` RPC로 `auth.users` 삭제) | 내보내기→가져오기 왕복, 삭제 후 서버·로컬 잔여 데이터 없음, 세션 만료 시 입력 보존 |
| 8 | 경화·QA | 키보드·스크린 리더, 320px·200% reflow, 실기기(iOS Safari/Android Chrome), safe area, 타이머 백그라운드, 오프라인, 성능 점검 | 폭 매트릭스 + 실기기 체크리스트, doctor fail 0, 남은 caveat 명시 |
| 9 | 문서·릴리스 | README/DESIGN/AGENTS 현행화, `docs/qa/` run note, 로컬 실행 가이드 | 문서와 실제 명령 일치, 실행 증거 기록 |

**의존 관계:** 1 → 2 → 3 → 4가 뼈대. 5는 3 완료 후 4와 병행 가능. 6은 5와 4(저장 경로) 완료 후. 7은 6 이후. 8–9는 마지막.

## 5. Supabase 보안·권한 체크리스트

- 모든 사용자 데이터 테이블에 RLS를 켜고 기본 거부로 시작한다. select/insert/update/delete 각각 정책을 둔다.
- `user_id`는 컬럼 기본값 `auth.uid()`로 채우고, 클라이언트가 보낸 소유자 값을 신뢰하지 않는다.
- RLS는 반드시 **두 계정**으로 검증한다: A가 B의 행을 읽거나 수정하지 못하고, 정책 누락이 "빈 결과"로 조용히 지나가지 않도록 한다.
- 브라우저에는 anon(publishable) 키만 둔다. `.env.local`의 `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY`는 커밋하지 않는다. `service_role`은 클라이언트 코드에 절대 넣지 않는다.
- 계정 삭제처럼 관리자 권한이 필요한 작업은 `security definer` 함수(RPC) 또는 Edge Function으로 서버 측에서만 수행한다.
- 이미지(원두 봉투 사진 등)를 나중에 추가할 경우 버킷 정책도 사용자 단위로 제한하고, 업로드 전에 압축·리사이즈한다.
- Auth 설정(비밀번호 최소 길이, 이메일 확인, 로그인 rate limit)은 `supabase/config.toml`에 명시하고 커밋한다.
- CSP를 설정하고 `dangerouslySetInnerHTML` 등 신뢰할 수 없는 HTML 경로를 두지 않는다.

## 6. 동기화 설계 요점

- **쓰기:** 로컬 저장소에 먼저 쓰고 outbox에 적재한다. push는 `upsert`(충돌 키 `id`)로 멱등하게.
- **읽기:** 로그인/포커스/온라인 복귀 시 `select ... where user_id = auth.uid() and updated_at > cursor`.
- **충돌:** `version`이 서버와 다르면 자동 덮어쓰기 대신 사용자 선택(로컬 유지 / 서버 유지 / 둘 다 남기기). append-only 기록(로그·테이스팅)은 병합.
- **삭제:** 실제 delete 대신 `deleted_at` tombstone을 동기화하고, 보존 기간 이후 정리하는 것은 후속.
- **게스트 마이그레이션:** 가입 후 로컬 개수·대상 미리보기 → 확인 → 멱등 upsert → 성공 시 마이그레이션 표시. 실패해도 로컬은 삭제하지 않는다.
- **Realtime:** MVP에서 쓰지 않는다. 필요하면 후속으로 수동 트리거를 대체.

## 7. 이번 계획에서 하지 않는 것

- 소셜 로그인(Apple/Google/Kakao), magic link
- PWA 설치·서비스워커
- Supabase Cloud 배포·멀티테넌시
- Realtime 기반 협업, 다중 사용자 공유
- OCR/AI assist·온디바이스 LLM: 이번 계획에서 제외. 재도입은 별도 결정
- iOS/Xcode 경로 복원

## 8. 주요 리스크와 대응

| 리스크 | 대응 |
|---|---|
| RLS 정책 누락/오설정 (열림 또는 조용한 빈 결과) | 두 계정 통합 테스트를 먼저 작성, 정책 변경 시 재실행 |
| 세션이 브라우저 저장소에 있음 | CSP, XSS 방어, 짧은 세션 수명, RLS가 권한 경계임을 문서화 |
| 로컬 Supabase는 Docker 의존 | 실행 가이드를 README에 두고, 미설치 상태를 정직하게 표시 |
| 동기화 복잡도·데이터 손실 | 로컬 데이터 무손실 우선, 충돌 표면화, 단계적 도입 |
| 스키마 드리프트 (로컬 vs 호스팅) | 모든 변경은 `supabase/migrations`만, `supabase db reset`으로 재현 |
| StyleX 컴파일러 부재 | 자체 `stylex.create()`를 쓰기 전까지 plain CSS + Astryx 토큰만 |
| iOS 입력 확대·키보드 가림·safe area | DESIGN.md §5를 각 슬라이스의 완료 조건에 포함, 실기기 확인 |

## 9. 검증 명령 (스캐폴드 후 유효)

```bash
npm run dev
npm run build
npx astryx doctor --built dist
npm run test

supabase start
supabase status
supabase db reset
```

현재는 위 명령 중 어떤 것도 실행 가능한 상태가 아니다. package.json에는 `doctor`만 있고 Supabase CLI는 아직 설치되지 않았다.

## 10. 다음 행동

1. `npm install react react-dom` 및 개발 의존성(`vite`, `typescript`, `@vitejs/plugin-react`, 타입 패키지) 추가
2. `index.html` + `src/main.tsx`로 Astryx CSS·테마 배선, `npx astryx doctor` 경고 해소
3. Supabase CLI 설치·`supabase init`은 3단계(도메인 모델) 이후에 진행
