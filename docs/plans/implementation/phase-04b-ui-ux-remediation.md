# Phase 4B — UI/UX 개선 (템플릿 프레임 이후 런타임 재설계)

Status: Active (2026-12-11, 결정 게이트 D1–D3 권장안 확정)
상위: `phase-04-core-screens.md` (25개 화면 템플릿 적용 완료) · `DESIGN.md` (UI 소스 오브 트루스)
근거: 2026-12-11 렌더링 스크린샷 리뷰 — `docs/qa/2026-12-11-baseline/` (P0-0에서 보관)

## 왜 이 계획이 따로 존재하는가

Phase 4의 완료 판정(axe serious/critical 0, 전 폭 가로 스크롤 0, 스크롤 예산 1.5 이내)은
"안 깨짐"만 측정했고 "쓸 만함"은 측정하지 못했다. 실제 화면 리뷰에서 다음이 확인됐다.

1. **모바일 내비가 페이지 흐름에 쏟아진다.** 390px에서 본문 아래에 `Brew/Home/Logs/…` 전체가
   렌더된다. `App.tsx:54`의 `mobileNav={{ hasToggle: true, content: <NavSections /> }}`가
   닫힌 상태에서도 콘텐츠를 흐름에 남긴다. 화면의 절반을 내비 목록이 먹는다.
2. **템플릿 적용이 prop 한 줄 수준이다.** `library` 검색창, `width="100%"` submit, `<details>`는
   붙었지만 템플릿 원형의 행 구조·첫 밴드·섹션 리듬은 화면에 없다.
   대부분 화면의 스크롤 1.00x는 절제가 아니라 내용 부재다.
3. **홈 첫 화면이 비어 있다.** 로딩 텍스트와 분리된 버튼 2개뿐이고, 프로토타입 v5의
   "다음 브루" 카드(원두·레시피·바꿀 한 가지·기록 버튼)가 없다.
   데스크톱에서는 `Grid` 2열 때문에 버튼이 왼쪽 빈 칸과 떨어진다.
4. **타이머 하단이 무너진다.** 영어 `Select...`, 같은 무게의 버튼 4개,
   구현 설명 문구("남은 시간은 마감 시각에서 현재 시각을 뺀 값이에요")가 사용자 화면에 있다.
5. **설정에 미완성 티켓이 노출된다.** `동기화 충돌 … Phase 6`(로드맵 노출),
   동작하지 않는 언어/테마 행, 브라우저 기본 13px 체크박스, `Layout` 중첩으로 붙은 제목.
6. **언어가 섞인다.** 내비는 영어(`src/i18n/index.ts`는 `navigator.language`로 결정),
   본문은 한국어다. `<html lang>`과 실제 UI 언어가 어긋난다.
7. **향미 카드 선택이 사라졌다.** `DESIGN.md` Flavor Selection Contract(244행)는
   색상 카테고리 카드 → 세부 향미의 2단계 뒤집기 카드, 한 번에 하나만 열림,
   선택 칩 요약+개별 제거를 요구하는데, 테이스팅 폼은 세로 `<details>` + 체크박스 목록으로
   대체됐고(`LogDetailScreens.tsx:319-347`) 선택 칩 요약이 없다. 로스터 표기 읽기 전용 그룹도
   테이스팅 폼에 없다. 기록 카드(로그 상세 테이스팅 섹션)에서는 향미가
   `fruity · lemon` 같은 원본 키 문자열로 표시되고(`LogDetailScreens.tsx:198-209`),
   원두 상세·폼에는 향미 노트 자체가 없다(`BeansScreens.tsx`에 flavor 참조 0건).

## 확정 결정

- **두 크기는 유지한다. 별도 레이아웃 두 벌은 만들지 않는다.** 하나의 반응형 앱,
  라우트와 데이터는 하나, 셸만 너비로 바뀐다.
  - < 768px: 단일 열 + 하단 고정 탭(`BottomNav`). `DESIGN.md` §4 계약(139, 142행)이 명시하고
    `MobileNav` 드로어는 채택하지 않는다고 못 박았다. 이번 계획은 그 계약을 복원한다.
  - ≥ 768px: `SideNav` + 640 콘텐츠 캡. 넓어졌다는 이유로 열·밀도를 올리지 않는다
    (wide-screen dashboard creep 금지, `DESIGN.md` §4).
- **완료 판정을 교체한다.** 기존 판정(axe/폭/스크롤)은 유지하되, 각 증분의 완료에
  "390px·1280px 스크린샷에서 dominant job이 첫 화면에 보이는지" 사람이 읽을 수 있는
  증거를 추가한다. 스크린샷은 `docs/qa/<날짜>-<증분>/`에 보관한다.
- 신규 라이브러리·라우터·스토어 도입 금지. Astryx가 커버하는 것을 손 HTML/CSS로 대체 금지.
  단 `BottomNav`는 Astryx에 대응 컴포넌트가 없어 `DESIGN.md:142`가 허용한 커스텀 크롬이다.

## 결정 게이트 확정 (2026-12-11 권장안 채택)

| # | 결정 | 확정 내용 |
|---|---|---|
| D1 | 모바일 하단 탭 5개 구성 | `DESIGN.md:139` — 홈·기록·타이머·레시피·원두. 설정은 헤더 아이콘(`docs/ui/v5` 헤더 방식), 장비는 설정 > 관리에 링크 추가. (v5 프로토타입안 — 홈·원두·레시피·기록·장비는 타이머가 탭에서 빠져 비채택) |
| D2 | 언어/테마 설정 행 | 동작하지 않는 행은 제거하고, 실제로 연결될 때 다시 넣는다 (`setLocale` 배선 또는 테마 토글 중 하나가 완성된 뒤) |
| D3 | 기본 언어 | locale 기본값을 `navigator.language`가 아닌 `ko`로 고정. 언어 설정이 배선되기 전엔 영어 내비와 한국어 본문이 섞이면 안 된다 |

## 증분 계획

각 증분 = 1커밋. 증분마다 `npm run typecheck && npm run lint && npm run build`,
해당 라우트 axe, 폭 매트릭스(320/360/390/768/1280), 스크롤 예산, 그리고 390/1280 스크린샷을 검증한다.

### P0-0. 증거 보관 + 가드 테스트 (선행)

- 베이스라인 스크린샷 6장(홈·기록·타이머·설정 × 390/1280)을 `docs/qa/2026-12-11-baseline/`에 보관.
- 신규 `tests/e2e/navigation.spec.ts`: 390px에서 하단 탭이 보이고 SideNav가 숨겨지는지,
  1280px에서 그 역인지, 내비 링크가 본문 흐름에 없는지를 단언. 지금 상태에서는 실패해야 한다.
- 측정 보완: `span[data-type]`·본문 요소의 computed font-size로 테마 17px가 실제 텍스트에
  닿는지 확정 (이전에는 `body` 16px만 재서 결론 보류).

### P0-1. 모바일 셸 복원 (`BottomNav`)

- `App.tsx:54`의 `mobileNav` prop 제거. 드로어 방식을 폐기한다.
- `src/components/BottomNav.tsx` 신설: D1 확정안 5개 탭, `aria-current="page"`,
  ≥44px(권장 56px) 터치 타겟, `env(safe-area-inset-bottom)`, 선택 상태는 accent 색만 사용.
  아이콘+라벨 라벨만으로 쓰지 않는다(아이콘 단독 의존 금지).
- `<768px`에서만 렌더. 콘텐츠 하단 패딩 = 탭 높이 + safe-area.
- `.action-bar`(`global.css:112`)의 `bottom: 0`을 모바일에서 탭 높이만큼 올린다.
- 수락: 390px 스크린샷에 본문 아래 내비 목록이 없고 하단 탭만 있는 것.

### P0-2. `Layout` 단일 소유자

- `App.tsx:57`의 전역 `Layout(contentWidth=640)`과 화면별 `Layout`이 중첩돼 있다
  (Home, Logs, Recipes, Settings — 화면마다 `contentWidth={640} padding={2} header=…`).
- `astryx component Layout`으로 prop 계약을 확인한 뒤 소유자를 하나로 정한다.
  권장: 전역 `Layout`이 `contentWidth`/패딩만 소유하고, 화면은 `header` 슬롯이 아니라
  제목+콘텐츠를 반환한다. 화면별 중첩 4곳 제거.
- 수락: 설정 화면에서 `설정`/`계정` 제목이 붙지 않고, 1280px에서 콘텐츠 시작 위치가 증분 전과 같은 것.

### P0-3. 죽은 카피·죽은 행 제거

- `SettingsScreens.tsx:90` — `endContent="Phase 6"` 제거. 동기화 충돌 행은 실제 충돌이
  있을 때만 노출하거나, Phase 6 전까지 설정에서 숨긴다.
- `SettingsScreens.tsx:95-96` — D2 확정안대로 언어/테마 행 제거 (배선은 후속).
- `i18n/index.ts` — D3대로 기본 locale을 `ko`로 고정하고 `<html lang="ko">`를 맞춘다.
- `TimerScreen.tsx:219` 구현 설명 삭제. 탭 복귀 안내는 사용자 문구로 교체하거나 제거.
- Selector의 영어 기본 placeholder(`Select...`)를 한국어 라벨/placeholder로 교체 (prop 확인 후).
- 수락: `/settings`, `/timer` 화면 텍스트에 `Phase`, `Select...`, 구현 설명이 없는 것 (e2e 단언 추가).

### P0-4. 향미 카드 선택 복원 + 기록 카드 향미 표시 (테이스팅·로그 상세)

P1보다 먼저 한다. 향미 선택은 `DESIGN.md`의 Moments of Craft이자 Flavor Selection
Contract(244행)의 대상이라 폴리싱이 아니라 계약 위반 복원이다. P1-1/P1-2가 쓸
칩 문법도 여기서 확정된다.

- 공유 피커 컴포넌트 신설(`src/components/FlavorPicker.tsx`): 테이스팅 폼의 인라인
  `<details>` 목록(`LogDetailScreens.tsx:319-347`)을 대체한다.
  - 카테고리 카드 그리드: `Grid columns={{minWidth: 150, max: 4}}` reflow
    (`DESIGN.md:144`). 한 번에 하나만 열리고 닫을 때까지 유지, 탭 시 y축 회전 약 200ms
    뒤집기로 세부 칩을 보여준다. `prefers-reduced-motion`에서는 즉시 교체.
  - 카드 헤더는 색상 점 + 카테고리 이름(한국어, 항상 텍스트로) + 선택 개수를 함께 싣는다.
    색이 유일한 전달 수단이 되면 실패. 카드 배경은 휠 hue 틴트만 쓰고(피커 안에서만 허용,
    `DESIGN.md:118`), 텍스트 대비는 AA를 계산해 보장한다.
  - 세부 향미는 pill 칩(체크 상태가 색+굵기로 읽힘, coarse pointer 최소 높이 40–44px).
    펼친 뒤 포커스가 칩으로 이동하고 `aria-expanded` disclosure 계약을 따른다.
    키보드만으로 카테고리 → 세부 → 해제까지 도달 가능해야 한다.
  - 선택 요약 칩 행: `카테고리 · 세부` 한국어 이름(`findFlavorCategory`/`findFlavorDetail`로
    키 → 이름 변환), 칩별 개별 제거 버튼(`aria-label` 포함), 전체 해제. 선택 순서는 저장 순서와 같다.
  - 향미를 자동 생성·보정하지 않는다. 고른 것만 저장한다.
- 로스터 표기 읽기 전용 그룹을 피커 위에 표시 (v5 `index.html:545-549`): 해당 원두의
  로스터 향미 노트를 정적 칩으로 보여주고 선택 상태에 섞지 않는다. 출처가 섞이면 실패
  (`DESIGN.md` drift 26번, Flavor source mixing).
- 기록 카드 복원 (`LogDetailScreens.tsx:191-213` 교체): 로그 상세의 테이스팅 섹션을
  v5형 카드로 — 감각 점수 metrics 아래에 `로스터 표기 (읽기 전용)` 칩 행과
  `내 평가` 칩 행을 라벨과 함께 표시. 칩은 `과일 · 레몬` 한국어 이름 + 카테고리 색 점.
  지금의 원본 키 나열(`fruity · lemon`)과 `<details>` 접기는 제거. 노트가 없으면
  "아직 향미 기록이 없어요"류 빈 상태 문구.
- 테스트 갱신: `tests/e2e/logs.spec.ts:27-65`의 `details.flavor-section` 셀렉터를
  역할 기반 선택자로 교체한다. 대비 단언은 유지하되 카드 헤더·칩 틴트 기준으로,
  카드가 하나만 열리는지, 칩 개별 제거가 되는지, 기록 카드에 한국어 칩이 보이고
  원본 키(`fruity`/`lemon`)가 화면에 없는지를 단언으로 추가한다.
- 수락: 테이스팅 폼·기록 카드 390/1280 스크린샷. 카드 뒤집기와 칩 요약이 보이고,
  로스터/내 평가가 분리되며, 스크롤 예산 1.5 이내. `logs.spec.ts` 통과.

### P0-5. 원두 향미 복원 (상세·폼, 로스터 표기)

- 지금 `BeansScreens.tsx`에는 향미 노트 참조가 0건이다. 데이터 계층
  (`flavorNotesRepo`, `source: "roaster"`, `beanId`)은 이미 있다.
- 원두 상세: 로스터 향미 노트를 칩 행으로 표시 (`로스터 표기` 라벨, 한국어 이름).
  테이스팅의 내 평가는 원두 상세에 섞지 않는다 — 내 평가는 향미 노트상 테이스팅에 귀속된다.
- 원두 폼: P0-4의 `FlavorPicker`를 로스터 출처로 재사용해 편집 가능하게 한다.
  생성 시 원두 저장 후 노트 저장, 편집 시 기존 노트 로드 → 칩 변경분만 저장.
  저장은 `source: "roaster"` + `beanId`로 고정하고 사용자 평가 노트와 절대 병합하지 않는다.
- 수락: 원두 상세·폼 390/1280 스크린샷, 로스터 칩이 한국어 이름으로 보이는 것,
  원두 폼에서 고른 향미가 상세에 그대로 남는 e2e 단언.

### P1-1. 홈 재구성 (`dashboard` 첫 밴드 + v5 카드)

- 그럴싸한 유일한 카드: "다음 브루" 카드 1개 — eyebrow, 원두·레시피 제목(H2),
  바꿀 한 가지(reason), 비율을 큰 tabular 숫자로, 도즈 → 물량, 카드 안의
  primary `브루 기록` + secondary `레시피 고르기`.
- 로딩 중에도 카드 골격을 유지한다. `Grid columns={{minWidth:260, max:2}}`로
  테이크어웨이와 버튼 열을 찢지 않는다. 버튼은 카드 안에 넣는다.
- 최근 기록 행: 제목(planned snapshot 이름) / 부제(원두·물 브랜드·날짜) / 평점 / chevron.
- `전체 통계` 고스트 버튼을 목록 아래 텍스트 링크로 내린다. 부유하는 버튼 금지.
- 수락: 390px 첫 화면에 테이크어웨이+CTA+최근 기록 제목이 함께 보이는 것. 스크린샷 첨부.

### P1-2. 목록 문법 통일 (`library` 원형)

- 대상: Logs·Recipes·Beans·Equipment 목록.
- 한 줄 구조로 통일: [검색 입력 .........][추가 primary] 같은 행 (v5 원두 목록 방식).
  지금처럼 전체 폭 primary를 검색 위에 얹지 않는다.
- 행 문법 통일: 이름 / 맥락(원두·로스터·날짜·신선도) / 끝 메타(평점·상태·chevron).
- Beans 상태 필터 segmented(전체/활성/종료/보관)는 v5에 있으나 구현에 없다.
  넣지 않을 거면 프로토타입과 어긋난다는 기록을 남긴다 (D 항목으로 미루지 말고 P1-2에서 결정).
- Loading/Error/Empty/No-results 문구를 목록 간 통일.
- 수락: 4개 목록 스크린샷에서 같은 문법이 읽히는 것.

### P1-3. 타이머 완성 (`centered-hero`)

- 링과 단계 제목은 유지. 시작/일시정지는 모바일에서 엄지 위치(하단 탭 위 sticky)에 고정.
- 위계 분리: primary 1개(시작/일시정지), `다음 단계`는 secondary(outlined),
  `리셋`·`기록으로 저장`은 ghost/text. 지금처럼 4개가 같은 무게로 쌓이지 않게.
- 링 크기 반응형(`min(240px, 80vw)`), 단계 진행은 링 안 `1 / 5` + 보조 텍스트로 유지.
  하단 단계 목록은 넣지 않는다(이전 결정 유지).
- 수락: 390px에서 스크롤 없이 시작 버튼에 닿고, 1280px에서 링이 중앙에 서는 것.

### P1-4. 설정 재구성 (`settings` 원형)

- Astryx `Section` 그룹으로 계정/관리/환경을 구분하고, 행은 라벨-값-chevron 문법으로.
- `고급 파라미터 표시`의 raw `<input type="checkbox">`(13px)를 Astryx 체크박스/스위치
  컴포넌트로 교체 (prop 확인). coarse pointer 44px 보장.
- 계정 삭제는 destructive로 분리해 하단에 경고 문구와 함께 배치.
- 수락: 설정 스크린샷에서 죽은 행·Phase 문구가 없고 행 높이가 균일한 것.

### P2-1. 폼 문법 통일 (`contact-form` / `payment-form` 실스캐폴드)

- 그동안 프레임만 취했다. 각 폼에서 `astryx template`을 임시 경로에 스캐폴드해
  실제 프레임·gap·padding과 diff를 내고, 다른 점은 채택 또는 DESIGN 근거와 함께 거절을 기록한다.
- 대상: Quick Log(현재 스크롤 1.42x 최대), Bean 폼, Recipe 폼, Equipment 폼, Water brands 폼.
- sticky 액션 바는 P0-1의 하단 탭 오프셋을 따른다. 고급 파라미터는 접힌 상태가 기본.
- 수락: 폼별 스크린샷 + 스크롤 예산 1.5 이내 유지.
- 템플릿 diff 기록 (2026-12-11, `contact-form`/`payment-form` 스캐폴드 대조):
  채택 — 스티키 액션 바에 터미널 제출 버튼 배치(기존 `.action-bar` CSS가 선언만 있고
  어떤 폼에도 연결되지 않아 미사용 상태였음), 필드 오류 상태 표기 패턴은 Astryx `status` prop으로 유지.
  기각 — `Section maxWidth=800`+2열 그리드: 640 단일 컬럼 계약(`DESIGN.md` §4)과 충돌.
  payment-form의 스티키 요약 사이드바: Quick Log의 계획 요약은 이미 접힌 `<details>`로 존재해 중복.
  Water brands 폼은 설정 화면 안의 짧은 폼이라 스티키 바를 적용하지 않고 전체 폭 제출만 유지.

### P2-2. 나머지 화면을 P1 문법으로

- Stats: 테이크어웨이 먼저(DESIGN §북극성 4번). 차트·표는 그 아래. 저표본 상태 문구 유지.
- Comparison: 390px에서는 A/B 두 열을 세로 스택으로, 1280px에서만 나란히. 실측 스크린샷 필수.
- Data Management·Auth 3·Sync/Delete: P1에서 확정된 행/카드/폼 문법을 적용.
  (Log 상세·Tasting의 향미는 P0-4, 원두 향미는 P0-5에서 이미 복원됐으므로 여기서는 레이아웃만 맞춘다)
  Auth는 `login` 템플릿 실스캐폴드와 diff. Sync/Delete의 UI 문구에서 Phase 언급 제거(주석은 유지).
- 수락: 화면별 390/1280 스크린샷 세트 + axe 전 라우트.

### P2-3. 타이포·정체성 마감

- P0-0 측정 결과에 따라: 본문 Text가 17px에 닿지 않으면 테마 빌드(`astryx theme build`)와
  토큰 적용을 점검. 숫자(비율·타이머·TDS)는 tabular 유지 확인.
- 한국어 폰트: Figtree에 KO 글리프 없음 → 시스템 폴백이 실제 렌더 경로다.
  iPhone Safari 실측 전에는 전역 KO 웹폰트를 강제하지 않는다(`DESIGN.md:119`).
- accent(딥 올리브)는 primary·선택 상태·포커스에 한정. 버튼 pill 반경은 테마 토큰으로 조정하고
  페이지별 CSS로 때우지 않는다.
- 수락: 390/1280 최종 스크린샷 세트, `astryx doctor --built dist` pass, 전체 e2e 통과.

## Agent Preflight (증분 공통)

`DESIGN.md` §7에 따라 각 증분 착수 시 명시한다.

- screen family와 dominant job (증분별 위 표의 대상 화면)
- first meaningful viewport에서 보여야 할 판단/행동 (예: 홈 = 다음 브루 카드+기록 CTA)
- 시작 템플릿과 유지할 프레임, 해당 responsive contract 줄 (`DESIGN.md:139-142, 145`)
- 사용할 Astryx 컴포넌트/토큰 — prop은 `npx astryx component <Name>`으로 확인한 뒤 사용
- trust surface: 데이터 관리·계정 삭제(파괴적 행동은 경고 우선, 북극성 6번)와
  향미(P0-4/P0-5, Sensory Authorship — 로스터 표기와 내 평가를 섞지 않는다)
- 접근성 위험: 200% 확대 reflow, coarse pointer 44px, 키보드 가림(폼), reduced motion,
  스크린 리더 읽기 순서(제목 → 테이크어웨이 → 액션)
- drift watch: wide-screen dashboard creep, reward loop, source-app IA 흉내 (전부 금지)

## 종료 조건

- P0–P2 전 증분이 커밋되고, 각 증분의 스크린샷이 `docs/qa/`에 증거로 남았다.
- `npm run test:e2e` 전체 통과 (navigation 가드 포함), axe serious/critical 0,
  폭 매트릭스 320/360/390/768/1280 전 라우트 가로 스크롤 0, 스크롤 예산 최대 1.5.
- 390px에서 내비게이션은 하단 탭만, 1280px에서는 SideNav만 보인다 (가드 테스트로 고정).
- 사용자 화면 문구에 Phase 번호, 영어 placeholder, 구현 설명이 없다.
- 향미 카드 선택이 복원됐다: 카드 그리드(한 번에 하나만 열림) → 세부 칩 → 선택 요약 칩
  개별 제거가 테이스팅 폼에서 동작하고, 기록 카드에 로스터 표기/내 평가 칩이
  한국어 이름으로 분리 표시되며, 원두 상세·폼에 로스터 향미가 있다.
  화면에 향미 원본 키(`fruity`, `lemon` 등)가 노출되지 않는다.
- `npx astryx doctor --built dist` fail 0.
- iPhone Safari 실기기 QA는 이 계획의 범위 밖이다. 실기기에서만 확인 가능한 항목
  (한 손 도달, 키보드 가림, safe-area)은 완료로 주장하지 않고 Phase 8로 넘긴다.

## 완료 기록 (2026-12-11)

- P0-0~P0-5, P1-1~P1-4, P2-1, P2-2 완료. P2-3 타이포 마감:
  - 최종 폰트 실측 (390/1280 동일): 본문·label 17px, supporting 14px, h1 29px, h2 24px.
    테마 base 17은 Astryx Text에 닿고 있어 테마 재빌드 불필요.
  - 한국어 글리프는 Figtree에 없어 시스템 폴백이 실제 렌더 경로. 무거운 KO 웹폰트는
    강제하지 않음(`DESIGN.md:119`). 실기기 확인은 Phase 8로 유지.
  - 향미 휠 색은 피커 안에서만 사용하도록 제한: 기록 카드·원두 상세·테이스팅의
    로스터 읽기 전용 칩에서 색 점과 틴트를 제거해 중립 칩으로 통일.
  - 숫자(레시피 비율, 통계 행)에 tabular 정렬 적용.
- 종료 조건 증거: 전체 e2e 74 passed, `astryx doctor --built dist` pass 26 / warn 0 / fail 0,
  폭 매트릭스·스크롤 예산(스페이서 제외) OVER 없음, 화면별 스크린샷 `docs/qa/2026-12-11-*` 보관.
- iPhone Safari 실기기 QA(한 손 도달, 키보드 가림, safe-area)는 Phase 8 범위이며 완료로 주장하지 않는다.
