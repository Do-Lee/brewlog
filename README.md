# BrewLog

**BrewLog**는 아날로그 브루잉 과정에서 사용자가 기억에 의존하던 레시피, 추출 결과, 맥락 정보를 빠르게 기록하고 다시 꺼내 보며, 다음 브루잉 행동으로 연결할 수 있게 해주는 **반응형 모바일 웹 앱**입니다. 스마트폰 브라우저에서 바로 열리며, 설치 없이도 핵심 흐름이 동작하는 것을 목표로 합니다. 기록은 브라우저의 IndexedDB에 저장하도록 설계했습니다. 기기 기록의 계정 이전과 여러 기기에서의 동기화는 설계 범위에 포함되며 서버 연동은 미검증입니다.

> 플랫폼 전환 (2026-12-10): 기존 iOS(SwiftUI/SwiftData) 기획은 폐기하고 모바일 우선 반응형 웹으로 전환했습니다. 아래 "iOS → Web 번역표"가 옛 기획 개념이 웹에서 어떻게 대응하는지 정리합니다.

현재 제품 목표는 다음 세 가지로 고정되어 있습니다.

- **기록의 마찰 최소화** — 브루 직후에도 핵심 정보만 빠르게 남길 수 있게 한다.
- **레시피 설계의 명확성** — 여러 레시피를 외우지 않아도 화면을 보면 설계 의도와 흐름을 다시 이해할 수 있게 한다.
- **인사이트 기반 의사결정** — 로그/원두/통계가 다음 브루 행동으로 이어지게 만든다.

## 주요 기능

아래는 제품이 목표로 하는 동작입니다. 현재 구현과 검증 범위는 [개발 현황](#개발-현황)을 참고하세요.

### 1. Beans / Inventory
- 원두 등록(수동 입력), 상태 관리, primary bean 지정
- D-day / degassing 맥락 제공
- 검색, 정렬, finish/archive 분리

### 2. Recipe Designer
- 단계별 브루 레시피 설계 (단계는 `order`로 결정적 정렬)
- dose, brew ratio, 목표 컵, 온도, grinder setting, water brand, bypass/iced 등 세부 파라미터 관리
- template / 재사용 / detail-to-timer 흐름 지원
- V60 온보딩 레시피 6종(핫 3 · 아이스 3, 실제 바리스타 레시피 기반, 출처 표기, 편집 가능한 사본):
  - [핫] James Hoffmann: 30g / 물 500g(1:16.7), 100°C, 중간-중세. 블룸 60g 45초 → 1:15까지 300g → 1:45까지 500g, 스터·스월, 약 3:30
  - [핫] Tetsu Kasuya 4:6: 20g / 물 300g(1:15), 92°C, 굵게. 50g → 0:45에 70g(총 120g) → 1:30에 60g → 2:10에 60g → 2:40에 60g, 3:30에 드리퍼 제거
  - [핫] Lance Hedrick 더블 블룸: 15g / 물 225g(1:15), 93°C, 2:00-2:30에 끝나는 분쇄. 45g → 0:30에 45g(총 90g) → 1:00에 빠르게 225g, 드레인 2:00-2:30
  - [아이스] James Hoffmann 아이스 V60: 25g / 뜨거운 물 250g + 얼음 165g, 100°C, 중간-중세, 2:45. 50g 블룸 → 0:45에 150g → 1:30에 250g, 서버를 스월해 냉각
  - [아이스] Counter Culture 플래시 브루: 30g / 뜨거운 물 335g + 얼음 165g, 93°C, 중간-중세, 약 3:00. 30g 블룸 → 0:30에 100g → 1:00에 200g → 이후 30초마다 335g까지
  - [아이스] 클래식 일본식 아이스 푸어오버: 20g / 뜨거운 물 180g + 얼음 120g(총 1:15), 94°C, 중간-중세, 2:15-2:45. 40g 블룸 30-40초 → 1:00에 120g → 1:30에 180g
- 한 번에 변수 하나만 바꾸는 반복 기록: 이전 레시피/로그를 상속한 스냅샷에 바꾼 변수 1개만 덧씌워 저장 (부모 수정이 과거 로그를 소급 변경하지 않음)

### 3. Smart Brew Timer
- 현재 단계, 시간, 핵심 파라미터를 중심으로 한 브루 타이머
- 남은 시간은 감소 카운터가 아닌 마감 시각(deadline timestamp) 기준으로 계산해 탭 전환·백그라운드 throttle에도 정확도 유지
- standalone timer / stopwatch 모드, 단계 전환을 `aria-live`로도 전달

### 4. Records
- 빠른 기록과 상세 기록 흐름 분리
- brew log와 tasting capture를 같은 도메인 안에서 다룸
- recipe-linked logging, tasting capture, rating, notes, TDS / 추출수율 / 실제 컵 용량 / 물 정보 기록
- 향미 선택: 플레이버 휠 또는 카테고리 목록 → 세부 향미의 2단계 피커. 선택은 '내 평가'로만 저장되고 로스터 표기 향미는 별도 그룹으로 분리 표시 (색상은 보조 단서, 칩 개별 제거 가능)
- destructive action confirmation + success toast 정책 적용

### 5. Stats / Comparison
- radar / scatter / insight 기반 통계 (넓은 화면의 opt-in 탐색에서만 비중 확대)
- roast point, brew ratio, water brand, 목표 컵 대비 실제 컵 정확도까지 반영한 insight 지원
- 차트는 컨테이너 너비에 맞춰 유동 렌더링되며, 텍스트 요약 + 데이터 테이블 대체 설명을 항상 동반
- 비교 화면으로 레시피/로그 차이 해석, 차트는 다음 행동 제안에 초점

### 6. Equipment
- grinder / dripper / filter 관리
- detail → edit 흐름 지원
- 대표 장비 / 사용 맥락 / 관리 행동 중심 목록 (dense 데이터는 행(row)으로 렌더링)

### 7. Settings / Data Management
- 로컬 우선 저장(IndexedDB) + 계정 동기화 + 버전드 JSON 내보내기/가져오기(백업/복원)
- 가져오기 시 덮어쓰기 전 미리보기 + 확인 단계 강제
- app/data-management support surface로 low-friction 구조 유지

### 8. Account / Sync
- 이메일 + 비밀번호 회원가입/로그인, 비밀번호 재설정
- 게스트 우선 사용: 가입 전에도 기록 가능, 가입/로그인 시 기존 로컬 기록 마이그레이션(미리보기 + 확인, 실패 시 로컬 보존)
- 로컬 우선 저장 + 서버 동기화: 오프라인 쓰기 큐, 충돌은 조용히 덮어쓰지 않고 표면화(추가 전용 기록은 병합, 수정 가능 항목은 사용자 선택)
- 동기화 상태 표시, 로그아웃, 계정 삭제(내보내기 제안 + 확인)
- 세션은 Supabase Auth가 관리 (브라우저 SPA 기본 저장 방식은 CSP·XSS 방어와 RLS 권한 경계로 보완)

Recipe는 의도값(`brew ratio / 목표 컵 / 기본 물 브랜드`)을, Log는 결과값(`실제 컵 용량 / 로그별 물 브랜드 / TDS / 추출수율`)을 소유합니다. planned 값을 actual 값으로 조용히 승격시키지 않는 provenance 분리는 웹에서도 그대로 유지됩니다.

## 기술 스택

- **Platform**: Mobile-first responsive web (modern mobile browsers: iOS Safari, Chrome Android; tablet/desktop은 같은 라우트로 확장)
- **UI**: React 19 + TypeScript (TSX)
- 평점과 감각 점수에 [shadcn/ui Toggle](src/components/ui/toggle.tsx)을 사용한다. `components.json`은 기존 Vite 경로를 사용하며, 스타일은 Astryx 테마 토큰에 맞췄다. 삭제 확인은 [shadcn/ui Alert Dialog](src/components/ui/alert-dialog.tsx)로 대상을 알리고 취소에 초점을 둔다. 두 컴포넌트는 개별 Radix 패키지를 사용하며 Tailwind 전역 초기화는 필요 없다.
- **Design System**: Astryx 0.7.22 — `@astryxdesign/core` (178 components, prebuilt stylesheets), `@stylexjs/stylex` (peer; 자체 `stylex.create()`를 쓸 때만 bundler 플러그인 추가), `@astryxdesign/theme-stone` (시작 테마), `@astryxdesign/cli` (템플릿/테마/doctor 도구)
- **Persistence**: IndexedDB (로컬 우선 작업 저장소, 오프라인 쓰기 유지) + Supabase Postgres (계정 영구 저장·동기화 대상, RLS로 사용자별 접근 제어, 버전드 마이그레이션)
- **Backend / Auth** — Supabase Postgres와 이메일·비밀번호 인증을 사용하도록 설계했습니다. 클라우드 배포는 별도 결정입니다.
- **Architecture**: feature-oriented views + services/repositories 분리. 컴포넌트는 presentation만 담당하고, 도메인 규칙은 services, 저장은 repositories가 소유
- **Routing**: URL 주소 지정(History API, 상세 화면 딥링크·새로고침·뒤로가기 지원). 앱 내 링크는 Astryx `LinkProvider`/`useLinkComponent()` 경유
- **Localization**: Korean / English (i18n 메시지 키, `<html lang>` 동기화)
- **Design asset tooling**: Astryx built-in icon meaning 우선, 부족하면 Lucide 경로를 인라인 SVG로 추출. 아이콘만으로 의미를 전달하지 않음

### 개발 현황

- 설정에서 한국어와 영어를 바꿀 수 있습니다. 선택은 이 브라우저에 저장되며 직접 입력한 기록은 번역하지 않습니다.
- 레시피와 단계, 원두와 로스터 향미, 테이스팅과 평가 향미는 각각 대기열과 함께 저장합니다. 백업은 v1의 9개 테이블별 필드와 종속 관계를 검사하고, 충돌하면 전체 복원을 중단합니다.
- 이미 열린 탭에서 원두·레시피·기록·타이머를 오프라인으로 사용할 수 있도록 핵심 화면을 먼저 불러옵니다. 설정·계정·장비·통계 화면은 처음 열 때 연결이 필요할 수 있습니다.

- React 19, Vite, TypeScript와 React Router 기반의 [화면 경로](src/routes.tsx), [BrewLog 테마](src/theme/brewlog-theme.ts), KO/EN 메시지가 있습니다.
- [저장소](src/repositories/)와 [서비스](src/services/)에서 로컬 기록, 백업, 추출 시간, 통계, 동기화 충돌 판정 등을 다룹니다.
- Supabase 설정·[RLS 마이그레이션](supabase/migrations/)·클라이언트·인증 화면은 준비되어 있습니다. **Docker 없이 개발**하며 로컬 Supabase 실행, Auth 런타임, RLS 적용, 네트워크 동기화는 검증 범위에서 제외합니다.

## iOS → Web 번역표

| 옛 iOS 개념 | 웹 대응 | 상태 |
|---|---|---|
| SwiftUI 탭 셸 (Home/Beans/Recipes/Logs/Equipment) | Astryx `AppShell` + `SideNav` ↔ `MobileNav` swap, 동일 라우트 | 번역됨 (계약은 DESIGN.md §4) |
| SwiftData `@Model` 저장소 | IndexedDB 로컬 우선 저장 + PostgreSQL 동기화 + 버전드 JSON 백업 | 번역됨 (동기화는 계획) |
| `@Observable` 뷰모델 상태 | TSX 컴포넌트 + services 소유 상태 (framework store는 필요 시에만) | 번역됨 |
| Vision OCR + Gemma assist (네이티브) | 범위에서 제외 (OCR/AI 어댑터 없음) | 보류 |
| 카메라/사진 원두 등록 (UIKit 브리지) | 브라우저 이미지 입력은 후속 | 보류 |
| SF Symbols / SF Pro | Astryx built-in icon meaning + 테마 폰트(시스템 폴백) | 번역됨 |
| Dynamic Type / VoiceOver | `rem` 확대·200% reflow, 시맨틱 HTML + `aria-live` + 키보드 탐색 | 번역됨 (WCAG 2.2 AA 기준) |
| Safe Area / 햅틱 / Live Activities | `env(safe-area-inset-*)`, `:active` 피드백(햅틱 없음), 타이머는 timestamp deadline | 부분 번역 (햅틱·라이브 액티비티는 웹에 없음) |
| Xcode 시뮬레이터 UI 테스트/스크린샷 하니스 | Vite 빌드 + Vitest(단위) + Playwright 반응형/a11y (360/390/768/1280) + 실기기 QA | 예정 (스캐폴드 후) |
| iPhone 17 Pro 단일 시뮬레이터 고정 | 기기 고정이 아닌 너비 매트릭스 + iOS Safari/Chrome Android 실기기 스폿 체크 | 번역됨 |

## 보류/제외 항목

- 소셜 로그인(Apple/Google/Kakao), magic link: 이메일+비밀번호 이후 후속 결정
- 클라우드 호스팅(Supabase Cloud 등)·멀티테넌시: 로컬 실행이 기본. 배포 환경은 별도 결정
- PWA 설치·서비스워커·오프라인 캐싱: 선택적 후속 개선. 설치 없이 브라우저 탭만으로 핵심 흐름이 동작해야 함
- 푸시 알림: 타이머 완료 알림은 웹 Notification 권한이 있을 때만 선택적으로 제공 (기본 경로는 화면+소리+`aria-live`)
- OCR/AI assist와 원두 사진 등록: 이번 범위에서 제외. 재도입하려면 어댑터 경계를 포함한 별도 결정이 필요

## 문서 시작점

- `AGENTS.md` — 에이전트 작업 지침. 끝에 CLI가 생성한 Astryx 규약 블록 포함 (수동 편집 금지 구간 포함)
- `DESIGN.md` — 루트 디자인 기준: 북극성, 화면군 불변조건, 반응형 계약, 신뢰 표면, 접근성 실패 기준, drift watchlist
- `README.md` — 이 문서. 제품 범위, 기술 스택, iOS → Web 번역표, 현재 상태
- `GEMINI.md` — 생성 파일. `@./AGENTS.md`를 import해 같은 지침을 공유
- `docs/` - 요구 사항(`requirements.md`), 구현 계획(`plans/implementation/`), 테스트 계획(`plans/testing/`), 데이터 모델(`data-model.md`), HTML 프로토타입(`ui/`)
- Astryx 실무 문서: `npx astryx docs getting-started|layout|principles|tokens|use-a-theme` (오프라인 CLI 문서가 권위)
- 컴포넌트 prop 확인: `npx astryx component <Name>` (추측해서 prop을 지어내지 않음)

## 검증

[변경별 검증 절차](AGENTS.md#변경별-검증)와 [디자인 기준](DESIGN.md)을 따릅니다. [QA 기록](docs/qa/)은 실행 당시의 결과입니다. 실기기 확인과 브라우저 에뮬레이션을 구분하고 실제 자격 증명과 개인 데이터는 커밋하지 않습니다.

## 시작하기

```bash
npm install
npm run dev          # Vite 개발 서버 (실기기 테스트는 LAN IP로 접속)
npm run build
npm run typecheck
npm run lint
npm test             # Vitest
npm run test:e2e     # Playwright 개발 서버 검사
npm run test:preview # 빌드한 dist의 화면 이동·오프라인 저장 검사
npx astryx doctor --built dist
```

새 페이지를 만들 때는 손으로 짜지 않고 Astryx 워크플로를 따릅니다:

```bash
npx astryx build "원두 목록 화면"     # 맞는 템플릿 이름과 부족한 파츠 안내
npx astryx template <name> <path>   # 템플릿 scaffold 후 프레임/gap/padding 유지, 콘텐츠만 교체
npx astryx component <Name>         # 사용 전 prop 확인
```
