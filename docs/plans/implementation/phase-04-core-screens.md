# Phase 4 - 핵심 화면

선행: Phase 3 · 후속: Phase 5 · 관련: `docs/ui/v5/index.html` (25개 화면), `DESIGN.md`

## 목표

와이어프레임/프로토타입의 25개 화면을 Astryx 템플릿 기반으로 실제 구현한다. 각 화면은 dominant job, 스크롤 예산(1.5 viewport), 상태(Data/Empty/Loading/Error/Partial)를 지킨다.

## 체크리스트

- [ ] Home: 다음 브루 안내 1개 + 최근 기록 + Stats 경로
- [ ] Timer: 레시피 타이머·스탠드얼론·스톱워치, deadline 계산, 단계 전환 `aria-live`, 완료 CTA
- [ ] Logs 목록 · Quick Log(아이스 입력 포함) · Log 상세(계획 vs 실제 diff, 추출 흐름) · Tasting(향미 피커·순서)
- [ ] Recipes 목록 · 상세(출처·계보) · 폼(단계별 수온)
- [ ] Beans 목록 · 상세 · 폼(향미 출처 분리)
- [ ] Stats · Comparison
- [ ] Equipment 목록 · 폼
- [ ] Water brands 관리 (목록·폼)
- [ ] Settings · Data Management (화면 레이아웃만. 내보내기/가져오기 동작은 Phase 7에서 연결)
- [ ] Supabase 의존 화면(Auth, Guest 마이그레이션, 동기화 충돌, 계정 삭제)은 Phase 5-7에서 구현한다
- [ ] Liquid Glass "Deploy" 데모는 MVP 밖: 정적 목업만 유지하고, 실제 도입은 Tailwind v4 + shadcn 승인 시 별도 슬라이스로 진행한다
- [ ] 각 화면: `astryx build "<화면>"` → `template <name> <path>`, 프레임 유지
- [ ] 각 화면: prop은 `astryx component <Name>`으로 확인, raw `<div>`/hex/px 없음
- [ ] 긴 폼: "고급 설정" 접기 + sticky action bar + 집중 모드
- [ ] 모든 화면에 Empty/Loading/Error/Partial 상태(해당 시)

## 테스트

- [ ] 화면별 Playwright 스모크 + axe(serious/critical 0)
- [ ] Quick Log: 저장 → Logs 목록 → 상세 반영
- [ ] 변수 1개 e2e: 부모 선택 → 상속 표시 → 변수 변경 → 저장 → 부모 수정 후에도 과거 로그 불변
- [ ] 향미 피커 e2e: 카드 열림(하나만) → 칩 선택 → 요약 순서 변경 → 제거
- [ ] 아이스 토글: 얼음 필드 표시, 뜨거운 물 계산
- [ ] 화면별 높이 측정: 주요 작업 화면 1.5 viewport 초과 목록 기록
- [ ] 360px에서 핵심 CTA 도달 가능

## 종료 조건

- Phase 4 범위의 화면이 라우팅되고(총 25개 중 Supabase 의존 6개는 Phase 5-7), 주요 여정 1-5 e2e가 통과한다.
- 접근성 스모크(axe serious/critical 0)가 화면별로 통과한다.
- `astryx doctor --built dist`는 빌드 전체에 한 번 실행해 실패 0. 화면별 판정은 axe·e2e 증거로 한다.
- 1.5 viewport를 넘는 화면은 실패로 본다: 접기·단계화·분리로 해결하거나, 예외는 DESIGN.md에 근거를 남겨 승인받은 경우만 허용한다.

## 진행 기록 (2026-12-11)

- **완료:** Beans 목록·상세·폼(생성/편집/삭제), Home(최근 기록·주요 CTA·Stats 경로), Logs 목록, Quick Log(레시피 기록·이전 기록 반복·변수 1개·계획값 접기), Timer(마감 시각 기반, 시작/일시정지/다음/리셋, aria-live, `?recipe=` 딥링크), Recipes 목록·상세·폼(단계 편집 포함), Log 상세(계획 vs 실제 diff·테이스팅·향미 출처 분리), Tasting(감각 점수·향미 피커), Stats(요약·low-sample), Comparison(기록 2개), Equipment 목록·폼, Water brands(등록·편집·삭제·TDS), Settings, Data Management(카운트·JSON 내보내기), 데이터 계층(`src/data/repositories.ts`, `src/hooks/use-async-data.ts`, 온보딩 시드 6종 자동 삽입).
- **Phase 4 범위 완료:** Home next-brew 해석(`src/services/next-brew-service.ts`)과 Data Management 가져오기까지 반영. 남은 화면 스텁은 Phase 5-7 소유(Auth·계정 삭제·마이그레이션·동기화 충돌)뿐이다.
- **1.5 viewport 실측 (390x844, `.astryx-layout-content` 기준):** 18개 라우트 중 Quick Log만 1.64x였고, 계획값 블록을 `<details>`로 접어 **1.44x**로 예산 안에 들어왔다. 나머지 라우트는 1.00-1.12x. 측정은 `tests/e2e/scroll-budget.spec.ts`가 표로 출력한다.
- **증거:** `npm run test:e2e` → 21 passed (Beans CRUD, Quick Log 저장→목록→테이스팅, Timer, Recipes, 프로토타입 폭 매트릭스·axe; chromium+webkit), axe serious/critical 0, 360/390/768/1280px 가로 스크롤 없음. `npx astryx doctor --built dist` → pass 26, warn 0, fail 0.
- **Liquid Glass:** `GlassActionButton`을 Data Management 내보내기에 연결(shadcn@4.24.1, Tailwind v4). 설치된 `src/components/liquid-glass/`는 수정하지 않았다. 다운로드 e2e 포함.

## 템플릿 적용 계획 (2026-12-11)

원칙: `astryx build "<화면>"`으로 템플릿을 확정 → 임시 경로에 `astryx template`으로 스캐폴드 → 프레임·gap·padding 유지, 콘텐츠만 교체. 템플릿이 BrewLog 불변조건과 충돌하면 프레임만 취하고 축소한 이유를 기록한다. 화면당 1커밋 + typecheck/lint/라우트 axe/폭 매트릭스.

| # | 화면 | 1차 템플릿 | 적용 메모 | 우선순위 |
|---|---|---|---|---|
| 1 | Home | `dashboard` (첫 밴드만) | KPI 밴드는 버리고 테이크어웨이 1개 + 최근 기록만 | P0 |
| 2 | Logs 목록 | `library` | 카드 그리드 대신 행 목록, 필터·빈 상태 유지 | P0 |
| 3 | Quick Log | `payment-form` | 필드 폼 + 우측/하단 계획 요약(스크롤 예산 준수) | P0 |
| 4 | Timer | `centered-hero` | 중앙 원형 타이머 + 컨트롤만, 히어로 이미지 없음 | P0 |
| 5 | Log 상세 | `table-collapsible` | 결과·계획 diff·테이스팅을 접이 카드로 | P0 |
| 6 | Tasting | `contact-form` | 감각 점수 + 향미 섹션(고정 마크업) | P0 |
| 7 | Recipes 목록 | `library` | 검색·필터·빈 상태 | P1 |
| 8 | Recipe 상세 | `course-detail` | 스티키 레일은 타이머 CTA 하나로 축소 | P1 |
| 9 | Recipe 폼 | `payment-form` | 섹션 폼 + 단계 편집, 요약은 접기 | P1 |
| 10 | Beans 목록 | `library` | 행 목록, 신선도 표시 유지 | P1 |
| 11 | Bean 상세 | `blank` | 프레임만 쓰고 내용은 BrewLog 문법 | P1 |
| 12 | Bean 폼 | `contact-form` | 향미 출처 그룹 포함 | P1 |
| 13 | Stats | `dashboard` | 테이크어웨이 먼저, 차트·표는 그 아래 | P1 |
| 14 | Comparison | `table-comparison` | 정확히 맞음: 기준 열·행 단위 비교 | P1 |
| 15 | Equipment 목록 | `library` | 행 목록 | P2 |
| 16 | Equipment 폼 | `contact-form` | 단일 컬럼 | P2 |
| 17 | Water brands | `settings` 하위 + `contact-form` | 목록은 행, 추가/편집은 폼 | P2 |
| 18 | Settings | `settings` | 적용 완료 | P2 |
| 19 | Data Management | `table-collapsible` | 카운트·내보내기/가져오기 섹션 | P2 |
| 20 | Delete account | `form-wizard-dialog` | 경고 → 내보내기 → 확인의 단계 | P2 |
| 21 | Sign in | `login` | 정확히 맞음, 소셜 없음 | P2 (Phase 5) |
| 22 | Sign up | `login` | 필드만 확장 | P2 (Phase 5) |
| 23 | Password reset | `login` | 요청/새 비밀번호 두 상태 | P2 (Phase 5) |
| 24 | Guest migration | `form-wizard-dialog` | 미리보기 → 확인 → 진행 | P2 (Phase 6) |
| 25 | Sync conflict | `form-wizard-dialog` 또는 `table-comparison` | 항목별 선택 → 적용 | P2 (Phase 6) |

- 템플릿 목록은 `astryx template --list`의 일부만 확인한 것이다. 각 화면 착수 시 `astryx build`로 최신 최적 템플릿을 다시 확인한다.
- Supabase 의존 화면(21-25)은 Phase 5-6 이후에 적용한다.
- 완료 판정: 해당 라우트가 템플릿 프레임을 유지하고, axe serious/critical 0, 폭 매트릭스 통과, 스크롤 예산 1.5 이내(예외는 DESIGN.md 승인).
- **전체 스위트 재검증(2026-12-11):** 66 passed (chromium+webkit). 폭 매트릭스 320/360/390/768/1280px 전 라우트 가로 스크롤 0. Scroll budget 최대 1.42x (`/logs/new`), 나머지 1.00-1.12x (예산 1.5). axe serious/critical 0. 하단 탭 제거 후 남아 있던 대비 테스트를 현재 화면 텍스트(`p, a, button`)로 재지정.
