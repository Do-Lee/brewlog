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
