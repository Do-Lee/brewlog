# BrewLog 요구 사항

Status: Draft (2026-12-10)
Source: `docs/plans/2026-12-10-implementation-plan.md`, `DESIGN.md`, `README.md`, `AGENTS.md`
우선순위: P0 = 첫 유용한 제품에 필수, P1 = 첫 릴리스 전, P2 = 후속

## 1. 기능 요구 사항 (Functional Requirements)

| ID | 요구 사항 | 우선순위 | 수용 기준 |
|---|---|---|---|
| FR-1 | 브루 기록 | P0 | 빠른 기록과 상세 기록이 분리된다. 컵이 식기 전에 필수 정보만으로 저장할 수 있고, TDS·추출수율·실제 컵 용량·물 정보는 선택적으로 추가된다. |
| FR-2 | 레시피 설계 | P0 | 단계는 `order`로 결정적으로 정렬된다. dose·ratio·목표 컵·온도·grinder·water·bypass/iced를 다룰 수 있고, 저장된 레시피에서 타이머로 이어진다. V60 온보딩 레시피 6종(핫 3·아이스 3)을 실제 바리스타 레시피 기반의 편집 가능한 사본으로 제공하고 출처를 표기한다. |
| FR-3 | 브루 타이머 | P0 | 현재 단계·남은 시간·핵심 파라미터가 보인다. 남은 시간은 마감 시각(deadline) 기준이며, 백그라운드 탭에서 복귀해도 실제 경과가 반영된다. 단계 전환은 `aria-live`로도 전달된다. |
| FR-4 | 원두 관리 | P0 | 목록·검색·정렬·상태·primary bean·D-day를 제공한다. 등록은 수동 입력이 기본 경로다. |
| FR-5 | 향미 선택 | P0 | 색상 기준 카테고리 카드 → 세부 향미의 2단계로 선택한다. 선택 결과는 "내 평가"로만 저장되고 로스터 표기 향미와 한 목록에 섞이지 않는다. 색상만으로 의미를 전달하지 않으며, 칩 개별 제거·전체 해제가 가능하다. |
| FR-6 | 변수 1개 반복 기록 | P0 | 이전 레시피/로그에서 값 전체를 상속한 스냅샷 위에, 이번에 바꾼 변수 1개(분쇄·비율·수온·필터·푸어링·물 등)만 선택해 기록한다. "변경 없음"도 명시적으로 고를 수 있고, 부모를 나중에 수정해도 과거 로그는 바뀌지 않는다. |
| FR-7 | 장비 관리 | P1 | grinder·dripper·filter를 생성/수정/삭제하고 대표 장비를 지정할 수 있다. |
| FR-8 | 통계/인사이트 | P1 | 차트보다 next-brew 해석이 먼저 온다. low-sample은 과대 해석 없이 안내하고, 모든 차트에 텍스트 요약·데이터 대안이 있다. |
| FR-9 | 비교 | P1 | 두 개 이상의 레시피/로그를 행 단위로 비교할 수 있고, 모바일에서도 열이 잘려 읽히지 않는다. |
| FR-10 | 회원가입/로그인 | P0 | 이메일+비밀번호로 가입·로그인·로그아웃한다. 오류 문구는 계정 존재 여부를 드러내지 않는다. 비밀번호 재설정 메일 경로가 완결된다. |
| FR-11 | 게스트 사용 | P0 | 로그인 없이 핵심 기록이 가능하다. 가입/로그인 시 로컬 데이터 마이그레이션은 미리보기와 확인을 거친다. |
| FR-12 | 동기화 | P0 | 로그인 시 로컬 데이터가 서버와 동기화된다. 오프라인 쓰기는 큐에 남고 복귀 시 전송된다. 충돌은 사용자에게 표면화되며 조용히 덮어쓰지 않는다. 동기화 상태가 표시된다. |
| FR-13 | 데이터 내보내기/가져오기 | P0 | 버전드 JSON으로 내보내고, 가져오기 전에 미리보기와 확인을 받는다. |
| FR-14 | 계정 삭제 | P0 | 내보내기 제안과 명시적 확인 후 서버·로컬 데이터를 삭제한다. |
| FR-15 | 한국어/영어 | P1 | 모든 사용자 문자열이 i18n 키를 거치고 `<html lang>`이 로케일을 따른다. |
| FR-16 | 테마/다크 모드 | P1 | Neutral에서 파생한 BrewLog 테마를 쓰고 시스템 색상 모드를 따른다. |

## 2. 설계 요구 사항 (Design Requirements)

- **DR-1 Astryx 프레임 우선:** 모든 새 화면은 `astryx build` → `astryx template`으로 시작하고 프레임·gap·padding을 유지한다. raw `<div>`/`<span>` 레이아웃 금지, dense 데이터는 행(`Table`, `List`/`Item`)으로 렌더링한다.
- **DR-2 반응형 계약:** >1024px는 SideNav+content(+필요 시 end panel), 768–1024px는 2영역(패널은 Dialog), <768px는 단일 컬럼+MobileNav. 텍스트/폼은 contentWidth 640, 혼합 콘텐츠는 960을 캡으로 지킨다. reflow가 필요한 컬럼은 `Grid columns={{minWidth, max}}`를 쓰고 숫자형 columns를 쓰지 않는다.
- **DR-3 모바일 웹 베이스라인:** `viewport-fit=cover`, 앱 셸 `dvh`/히어로 `svh`, `env(safe-area-inset-*)`, `:hover`는 `(hover: hover) and (pointer: fine)` 뒤에만, `:active`/pointerdown 피드백, `overscroll-behavior`, tap highlight 제거, 입력 16px 이상, zoom 비활성화 금지, 스킴별 `theme-color`.
- **DR-4 접근성(AA):** 시맨틱 구조, 키보드 탐색, 라우트 이동 후 포커스 관리, `aria-live`, 색상 비의존 상태, reduced motion 대응, 200% 텍스트 확대·320px reflow, 44px 이상 터치 타겟, 아이콘 전용 컨트롤의 접근 가능한 이름.
- **DR-5 신뢰 표면:** 결과/상태 → 확신/위험 → 출처 → 주도권 → 복구 → 다음 행동의 의미 순서를 보존한다. 인증 오류는 일반화된 문구로 답하고, 동기화는 실제 상태(동기화됨/대기/오프라인/충돌)를 말한다.
- **DR-6 화면군 불변조건:** DESIGN.md의 9개 화면군 dominant job을 유지한다. Home은 action-first, Stats는 interpretation-first, Timer는 거리 가독성과 도달 가능한 CTA, Account는 기록을 막지 않는 입구다.
- **DR-7 게스트 불변조건:** 가입/로그인은 기록 흐름 앞에 놓이는 벽이 아니다.
- **DR-8 톤:** 차분하고 구체적. 과장된 칭찬, streak 압박, 보안 공포 조장, 사용자 탓 문장, AI가 사용자를 대신해 느낀 듯한 문장은 금지.
- **DR-9 Drift 금지:** dashboard creep, auth wall creep, silent sync overwrite, token exposure, account deletion trap, template-frame drift, card-wrapped dense list, mobile viewport tells, wide-screen dashboard creep.
- **DR-10 First meaningful viewport:** 360px에서도 dominant job과 주요 행동이 첫 의미 읽기로 보인다. 보조 카드·차트가 핵심을 밀어내면 실패다.
- **DR-11 향미 선택·출처:** 색상 카테고리 카드는 이름과 선택 상태를 함께 표시한다(색상만으로 의미 전달 금지). 선택 결과는 "내 평가" 칩으로만 저장되고 로스터 표기 향미는 읽기 전용 별도 그룹으로 표시된다. 칩 개별 제거·전체 해제와 키보드 도달이 가능하다.
- **DR-12 변수 1개 기록:** 반복 브루는 부모 레시피/로그를 상속한 스냅샷에 바꾼 변수 1개만 덧씌운다. 상속값은 저장 시점에 고정되어 부모 수정이 과거 로그를 소급 변경하지 않는다. "변경 없음"도 명시적 선택이다.
- **DR-13 초심자 온보딩:** V60 레시피 6종(핫 3·아이스 3)을 출처가 표기된 편집 가능한 사본으로 제안하되 강요하지 않는다. 장비 구매 유도보다 "지금 있는 장비로 반복" 톤을 유지한다.
- **DR-14 Liquid Glass 액션 버튼:** 실제 앱에서는 shadcn CLI로 설치한 `GlassActionButton`을 쓴다(`components/liquid-glass/` 파일 수정 금지, 문서화된 prop·`className`·`--glass-tint`만). 글래스는 배경이 있는 곳에만 두고 한 화면에 하나만. 비동기 상태(Deploying… → Deployed ✓)는 실제 promise로 구동하며 타이머로 흉내내지 않는다. 정적 프로토타입에서는 목업만 허용하고 실제 컴포넌트로 표기하지 않는다.

## 3. 시스템 요구 사항 (System Requirements)

- **SR-1 스택:** 브라우저 SPA, React 19+, TypeScript, Vite. 디자인 시스템은 Astryx 0.7.22. 백엔드는 Supabase(Postgres + Auth), 로컬은 Supabase CLI + Docker.
- **SR-2 아키텍처 경계:** 화면/컴포넌트는 표시만 담당한다. 도메인 규칙은 services, 저장은 repositories, 동기화 큐·충돌은 sync engine이 소유하고 같은 상태를 두 곳이 소유하지 않는다. 컴포넌트는 Supabase 클라이언트를 직접 import하지 않는다.
- **SR-3 데이터 모델:** 클라이언트 생성 ID(UUID), `user_id`, `version`(낙관적 동시성), `updated_at`, `deleted_at`(tombstone)을 기본으로 한다. Recipe는 의도값, Log는 결과값을 소유하며 planned → actual 조용한 승격은 금지한다.
- **SR-4 권한(RLS):** 모든 사용자 데이터 테이블에 RLS를 켜고 default deny로 시작한다. `user_id` 기본값은 `auth.uid()`이며, 두 계정으로 A가 B의 행을 읽거나 수정하지 못하는지 검증한다.
- **SR-5 키·비밀:** 브라우저에는 anon(publishable) 키만 둔다. `service_role`은 클라이언트에 절대 넣지 않는다. `.env.local` 등 비밀 파일은 커밋하지 않는다.
- **SR-6 세션:** Supabase Auth가 세션을 소유한다. 브라우저 SPA의 기본 저장 방식은 수용하되 CSP·XSS 방어·짧은 세션 수명으로 보완하고 RLS를 실제 권한 경계로 삼는다.
- **SR-7 동기화:** 로컬 우선 쓰기 + outbox, 멱등 `upsert`, `updated_at` 커서 기반 pull, `version` 기반 충돌 감지와 사용자 선택, tombstones. 게스트 마이그레이션은 멱등이며 실패해도 로컬 데이터를 삭제하지 않는다.
- **SR-8 계정 삭제:** 관리자 권한이 필요한 삭제는 `security definer` RPC 또는 Edge Function으로만 서버 측에서 수행한다.
- **SR-9 오프라인:** 네트워크 없이도 핵심 기록과 타이머가 동작하고, 복귀 시 동기화가 재시도된다.
- **SR-10 라우팅:** URL 주소 지정(History API), 딥링크·새로고침·뒤로가기를 지원하고 정적 호스팅은 `index.html`로 폴백한다.
- **SR-11 성능:** 모바일 첫 화면의 빠른 상호작용, 유동 차트, 이미지 압축, 불필요한 번들 금지를 지킨다. 수치 목표는 측정 후 확정한다(추측하지 않는다).
- **SR-12 테스트·게이트:** 서비스 단위 테스트(Vitest), 폭 매트릭스 e2e(Playwright: 360/390–430/768/1280 + 320px·200%), 실기기 QA를 단계별로 정의한다. 빌드 산출물은 `npx astryx doctor --built`를 통과해야 한다.
- **SR-13 국제화:** 메시지 키 기반 KO/EN, `<html lang>` 동기화.
- **SR-14 환경·운영:** 로컬 Supabase(CLI+Docker)로 개발한다. 스키마와 RLS 변경은 `supabase/migrations`로만 하고 `supabase db reset`으로 재현 가능해야 한다.
- **SR-15 문서·증거:** 루트 문서(`AGENTS.md`, `DESIGN.md`, `README.md`)와 `docs/plans/`를 유지하고, 실제 실행 증거는 `docs/qa/`에 남긴다.
- **SR-16 Liquid Glass 의존성:** React 19 + Tailwind v4 + `@/` import alias를 전제로 2026-12-11 도입했다. shadcn CLI는 고정 버전(4.24.1)을 썼고 `@latest`를 쓰지 않는다. 설치된 `components/liquid-glass/` 파일은 수정하지 않는다.

## 4. 미결 사항 및 가정

- 라우터, IndexedDB 래퍼, 테스트 도구, 동기화 트리거, 로컬 이메일 인증 설정은 스캐폴드 전에 확정한다(계획 §2).
- 성능 수치 목표는 실제 측정 이후 확정한다.
- 세션의 브라우저 저장 예외는 서버 런타임 도입 시 `@supabase/ssr` 쿠키 기반으로 재검토할 수 있다.

## 5. 추적성

| 요구 사항 | 구현 단계 (계획 §4) |
|---|---|
| FR-1, FR-2, FR-4, FR-7 | 3–4 |
| FR-3 | 4 |
| FR-5, FR-6 | 3–4 |
| FR-8, FR-9 | 4 |
| FR-10–FR-12 | 5–6 |
| FR-13, FR-14 | 7 |
| FR-15, FR-16 | 2 |
| DR-1–DR-13 | 모든 UI 단계 (2, 4, 8) |
| SR-1–SR-15 | 1–9 |

## 6. 구현 상태 (2026-12-11)

기준: `docs/qa/runs/2026-12-11-phase8/run-note.md`. "완료"는 실행 증거가 있는 것만.

| 요구 사항 | 상태 | 증거 / 비고 |
|---|---|---|
| FR-1 브루 기록 | 부분 | Quick Log·Log 상세·Tasting 구현. 검색·수정 UI 일부 미완 |
| FR-2 레시피 설계 | 부분 | 목록·상세·폼·단계 편집, 시드 6종 |
| FR-3 브루 타이머 | 완료 | deadline 기반, e2e 통과 |
| FR-4 원두 관리 | 부분 | 목록·상세·폼(CRUD). 검색·정렬 UI 미완 |
| FR-5 향미 선택 | 부분 | Tasting 피커·출처 분리·순서 변경, 렌더 대비 AA e2e |
| FR-6 변수 1개 기록 | 완료 | 상속 스냅샷·changedVariable, 불변 테스트 |
| FR-7 장비 관리 | 완료 | 목록·폼 |
| FR-8 통계/인사이트 | 부분 | 요약·low-sample. 차트·탐색 모드 미완 |
| FR-9 비교 | 완료 | 기록 2개 비교 |
| FR-10 회원가입/로그인 | 부분 | 화면·supabase-js 연결. 실제 Auth 흐름은 Docker 필요 |
| FR-11 게스트 사용 | 부분 | 게스트 저장 동작. 마이그레이션은 Docker 필요 |
| FR-12 동기화 | 부분 | 순수 코어만. 네트워크 경로는 Docker 필요 |
| FR-13 내보내기/가져오기 | 완료(로컬) | JSON 왕복·미리보기·확인 |
| FR-14 계정 삭제 | 부분 | RPC·화면 있음. 실행 검증은 Docker 필요 |
| FR-15 한국어/영어 | 부분 | ko/en 메시지·html lang. 전 문자열 i18n 미완 |
| FR-16 테마/다크 모드 | 완료 | 올리브 테마, 시스템 모드, 다크 e2e |

차단: Docker 미설치로 Supabase 로컬 스택·RLS·Auth·동기화 검증이 남아 있다.
