# BrewLog DESIGN.md

Status: [x] Active  
Owner: Design + Implementer  
Source: Native BrewLog Grammar, translated to responsive mobile web with Astryx  
Platform: Mobile-first responsive web (React + TSX, Astryx components, Stone theme as the starting point)

> Platform decision (2026-12-10): The former iOS/SwiftUI plan is replaced by a responsive mobile web app. This document keeps BrewLog's product doctrine (dominant jobs, trust surfaces, voice, drift rules) and re-expresses every platform-specific rule in web terms: AppShell templates instead of native tab bars, Astryx/theme tokens instead of `Design.Colors.*`, browser viewport/touch behavior instead of Safe Area/Dynamic Type/VoiceOver-only assumptions. Do not reintroduce iOS-only requirements unless the user explicitly reverses this decision.

## 목적 및 소유권 경계 (Purpose & Authority Boundary)

이 문서는 BrewLog의 루트 디자인 기준(Source of Truth) 문서다. BrewLog의 안정적인 디자인 교리, 화면군의 역할, 분위기, 위계, 신뢰 표면, 접근성 의미, 톤, 드리프트 경계, 변경 판단 규칙을 소유한다.

현재 디자인 운영 자세는 전면 리디자인이 아닌, Astryx 템플릿 프레임 위에서의 **런타임 폴리싱(runtime polish)과 접근성 강화(accessibility hardening)**다. 단, 반복되는 QA 증거가 단순 폴리싱으로 해결되지 않는 구조 문제를 드러내면 해당 작업은 flow reframe 또는 redesign 검토로 승격한다.

**Boundary Model:**
- `DESIGN.md`: Why/What. 제품 북극성, 디자인 교리, 화면군 불변조건, dominant job, 신뢰/접근성/톤 기준, drift family, 변경 클래스, 그리고 화면군별 반응형 계약(responsive contract).
- `AGENTS.md`: How/워크플로우. 에이전트 작업 규칙, 모듈 경계, 검증 의무를 소유한다. 파일 끝의 `ASTRYX:START`~`ASTRYX:END` 블록은 CLI가 생성한 것이므로 절대 수동 편집하지 않고 `astryx init`/`upgrade`로만 갱신한다. `GEMINI.md`는 이 파일을 import하는 생성 파일이다.
- Astryx core + theme (`@astryxdesign/core`, `@astryxdesign/theme-stone`): 토큰과 컴포넌트 스타일의 코드 구현 출처. semantic token(color/spacing/radius/type/motion/size/shadow…)과 컴포넌트 variant는 테마가 소유한다.
- `astryx-themes` 생성 모듈: 테마 레지스트리(`themes`, `defaultThemeSlug`). 생성 파일이므로 수동 편집 금지; `astryx theme add`로 재생성한다.
- `docs/qa/` (예정): Runtime evidence/runbooks. 스크린샷, 브라우저/실기기 증거, 검증 절차의 보관소이며 디자인 정책 문서가 아니다.

루트 문서는 수치 토큰 값, 컴포넌트 prop 세부, 차트 공식/threshold, prompt taxonomy, QA 명령, dated evidence를 소유하지 않는다. 컴포넌트 prop은 사용 전 `npx astryx component <Name>`으로, 레이아웃 프레임 규칙은 `npx astryx docs layout`으로 확인한다.

**Conflict Rule:** BrewLog의 dominant job·신뢰·접근성·반응형 계약과 Astryx 템플릿 기본값이 충돌하면 BrewLog 계약이 우선한다. 반대로 Astryx 컴포넌트가 이미 커버하는 것을 손으로 만든 HTML/CSS로 대체하는 것은 금지한다(components over primitives). 충돌을 발견하면 먼저 `docs/qa` evidence로 남기고, 반복되는 규칙이면 이 문서로 backport한다.

**Handoff Rule:** current truth 문서가 반복적으로 같은 UI/UX drift를 증명하면 그 내용은 먼저 `docs/qa`의 evidence로 남긴다. 이후 같은 문제가 새 화면이나 컴포넌트 판단에도 영향을 주는 안정 규칙이면 `DESIGN.md`로 backport한다. 단발성 버그, 특정 날짜의 QA 실패, 스크린샷 파일명, 테스트 명령은 이 문서에 넣지 않는다.

---

## 북극성 및 결정 규칙 (North Star & Decision Rules)

**"Calm coffee coach + Premium brew journal"**

BrewLog는 커피 브루잉을 기록하고, 레시피를 관리하고, 결과를 비교하여 다음 브루를 더 잘 결정하도록 돕는 모바일 웹 앱이다.

BrewLog 작업은 세 제품 목표를 디자인 판단으로 번역해야 한다: 기록의 마찰 최소화, 레시피 설계의 명확성 강화, 인사이트가 다음 브루 행동으로 이어지게 만들기.

**Conflict-Resolution Ladder:**
1. **입력 중에는 마찰 감소와 사용자 주도권이 우선이다.** 필수 입력은 최소화하고, 세부 파라미터와 감각 훈련은 점진적으로 노출한다.
2. **빠른 기록은 fastest safe useful record를 우선한다.** tasting, stats, provenance 설명은 실제 신뢰/안전 위험이 있을 때만 quick capture를 막을 수 있다.
3. **레시피/로그의 저장된 상태에서는 의도와 해석이 우선이다.** 리스트, 차트, 보조 액션은 사용자가 무엇을 설계했고 다음에 무엇을 바꿀지 이해하도록 도와야 한다.
4. **통계와 인사이트에서는 next-brew interpretation이 차트 완성도보다 우선이다.** 기본 Stats는 하나의 evidence-tied takeaway를 먼저 읽히게 한다. 단, opt-in exploration/comparison에서는 sample maturity, label, unit, confidence, 비시각 요약이 충분할 때 차트와 맥락을 더 높일 수 있다.
5. **불확실한 데이터에서는 신뢰가 우선이다.** low-sample stats, backup/restore, destructive action, inferred/generated/restored value는 confidence, risk, provenance, agency, recovery, next action을 의미론적으로 먼저 보존한다.
6. **파괴적 행동에서는 calm보다 명확한 경고가 우선이다.** 삭제, 복구 불가, 데이터 덮어쓰기 전에는 충분히 멈춰 서게 만든다.
7. **Craft는 earned and proportionate다.** 완료 후에만 허용되는 보상이 아니라, 상태 이해·불안 완화·감각 회고·거리 가독성·진행 확신을 돕는 경우 core flow 중에도 허용된다. 단, dominant job을 앞지르거나 늦추거나 접근성 의미를 잃으면 drift다.

---

## 레퍼런스 번역 정책 (Reference Translation Policy)

BrewLog는 외부 레퍼런스와 Astryx 템플릿을 권위가 아니라 번역 재료로만 활용한다. 적용 알고리즘은 다음 하나뿐이다:

**Borrowed mechanism -> BrewLog use case -> Forbidden clone -> Acceptance meaning**

레퍼런스에서 빌릴 수 있는 것은 메커니즘이지 원본 앱의 감정 문법, 보상 구조, 브랜드 스타일, 정보 구조가 아니다. Astryx 템플릿도 마찬가지다: `astryx build "<idea>"`로 가장 가까운 템플릿을 찾고 `astryx template <name> <path>`로 scaffold한 뒤, 프레임·gap·padding은 유지하고 BrewLog 콘텐츠로 교체한다. BrewLog-specific job과 acceptance meaning이 명확하지 않으면 채택하지 않는다.

**Allowed reference translation:**
- Astryx templates/blocks: 앱 셸(AppShell), 리스트/테이블 행, 폼 섹션, 설정 `Section` 그룹, 대시보드의 프레임과 간격 리듬을 번역 재료로 삼는다. block 예시는 `astryx template <Block>`으로 읽고, 부족한 부분만 가져온다.
- Coffee/craft/sensory references: 원두, 레시피, 추출 시간, 단계형 타이머, 감각 어휘, review-first confidence의 정보 위계를 참고한다.
- Usability/trust references: 명확한 첫 행동, 쉬운 일상어 기반 신뢰, recovery, empty/partial state의 안내 방식을 참고한다.
- Analysis references: 깊은 분석은 사용자가 명시적으로 들어간 뒤 제공한다. 기본 Stats first viewport를 KPI wall이나 hero chart로 만들지 않는다.

**Forbidden drift families:**
- reward loop / streak pressure / leaderboard / challenge loop
- social comparison / Hall-of-Fame grammar
- subscription pressure / onboarding theater
- dark-first admin shell / KPI wall / AI-SaaS clone
- source-app brand IA, emotional grammar, visual shell, Astryx 템플릿의 기본 IA를 그대로 BrewLog 문법으로 흉내내는 것
- specialty-cafe cliché, flavor-wheel spectacle, expert-only sensory posture
- coffee-brown brand cliché (따뜻한 갈색 = 커피 정체성 공식)
- 데스크톱 관리 콘솔 문법을 넓은 화면에서 그대로 여는 것 (wide-screen dashboard creep)

예시는 guardrail이지 권위가 아니다. 최종 판단 기준은 "기록 마찰 감소, 레시피 의도 명확화, next-brew clarity, 신뢰/접근성 강화에 실제로 기여하는가"다.

---

## 품질 기준 (Award-Caliber Quality Bar)

이 앱의 품질 목표는 "브라우저 탭에서 열어도 네이티브 앱처럼 느껴지는 모바일 웹"이다. 이는 전면 리디자인을 의미하지 않는다. Astryx 템플릿 프레임 위에서 런타임 폴리싱, 접근성 강화, 뷰포트/터치 안정성, 상태 피드백, 카피 명확성, 작은 craft moment만으로도 품질 기준을 높일 수 있다. 접근성 합격선은 WCAG 2.2 AA를 기본으로 한다.

- **Delight and Fun:** 기억에 남는 만족스러운 순간은 브루잉의 기억을 되살리거나 기록에 대한 자신감을 줄 때만 허용한다.
- **Inclusivity:** KO/EN, 브라우저 텍스트 확대(200% reflow), 스크린 리더 의미 순서, `prefers-reduced-motion`, 대비, 색상에 의존하지 않는 상태 표현은 디자인 승인 기준이다.
- **Innovation:** 통계 차트와 향미 선택 같은 감각 도구는 스펙터클이 아니라 입력 마찰 감소와 다음 브루 결정을 도울 때만 혁신이다.
- **Interaction:** 한 손 조작, 44px 이상의 터치 타겟, safe area, 예측 가능한 뒤로가기/시트/다이얼로그, 주소창이 접히고 펼쳐져도 흔들리지 않는 타이머 거리 가독성을 보장한다.
- **Visuals and Graphics:** 여백, 타이포그래피 위계, 절제된 색상, 일관된 행/카드 리듬, 조용한 모션으로 응집력 있는 테마를 만든다.

### Moments of Craft

다음 순간은 BrewLog의 장인정신이 드러나는 곳이다. 단, 다음 행동을 막거나 접근성을 해치는 시각적 드라마는 금지한다.

- Flavor selection / sensory reflection
- Timer step transition and completion
- Save success toast/confirmation
- Destructive data action
- Stats insight / next-brew takeaway
- Tasting reflection / sensory training
- Trust-sensitive loading / recovery progress

---

## 파운데이션 경계 (Foundation Boundaries)

### 1. Visual Theme & Atmosphere

목표는 따뜻한 미니멀리즘(warm minimalism), 정돈된 화이트스페이스, 네이티브가 주는 안정감이다. 차가운 기업용 관리자 패널이나 현란한 SaaS 스타일을 지양한다.

**밀도 원칙 (2026-12-10 확정, 2026-12-11 개정):** 절제된 저밀도. 한 화면에 주요 행동 하나, 폼은 560 contentWidth 컬럼(내부 약 536px — 프로토타입 v5의 480 앱 전제와 대조해 데스크톱에서 행·버튼이 필요 이상 길어지지 않도록 640에서 축소), 넓은 화면에서도 캡을 넘겨 밀도를 올리지 않는다.

**AI-스러운 디자인의 명시적 배제:** 보라색·네온 그라데이션과 글로우, 스파클·로봇·이모지 장식, 챗봇 말풍선·타이핑 모션은 금지한다. 화려함이 아니라 위계와 숫자로 개성을 만든다.

시작 테마는 Stone(`@astryxdesign/theme-stone`: warm stone and slate, earthy and understated, with just enough character to feel handcrafted)이며 `astryx-themes` 생성 모듈의 `defaultThemeSlug`도 `stone`이다(2026-12-11 사용자 선택). Stone은 출발점이지 최종 정체성이 아니다. BrewLog다운 따뜻함·커피 맥락은 팔레트나 밀도를 페이지별로 손대는 것이 아니라, 임포트한 테마를 확장하는 테마 변경으로만 넣는다: `defineTheme({extends: importedTheme, ...})` 후 `theme build`로 로컬 테마를 빌드한다. `theme eject`는 사용자가 명시적으로 독립 포크를 요청할 때만 쓴다.

Premium identity는 장식이 아니라 tactile confidence다. 타이포그래피, 여백, 상태 피드백, 조용한 전환은 사용자가 현재 상태를 더 잘 이해하고 다음 행동을 더 안전하게 할 때만 craft가 된다. 웹에는 네이티브 햅틱이 없으므로, 촉각 피드백을 전제하는 디자인은 금지하고 `:active` 피드백과 상태 문구로 대체한다.

### 2. Color / Typography / Icon Boundaries

- **Color:** 의미 없는 장식적 컬러 사용 금지. 팔레트와 커스텀 색상은 테마가 소유한다(`--color-*` semantic token). `:root`에서 토큰을 덮어쓰지 않고, raw hex를 앱 코드에 넣지 않는다. 에러나 파괴적 행동 외에는 대비가 강한 원색을 피한다. 액센트는 **딥 올리브 1색**만 쓰고 주요 행동·선택 상태에 한정한다. 배경과 표면은 따뜻한 종이 계열을 유지하되 액센트를 커피 브라운으로 고정하지 않는다(브라운은 "커피앱" 클리셰를 만든다). 액센트는 큰 면적에 쓰지 않고 중성 표면 위의 작은 요소(버튼·링크·선택 상태·얇은 강조선)에만 쓴다. 향미 카테고리 색은 플레버 휠의 hue를 따르는 데이터 인코딩이며 브랜드 장식이 아니다(피커 안에서만 쓴다). 브랜드 색(올리브)과 데이터 색(휠)은 역할이 분리된다.
- **Typography:** 테마 폰트(예: Stone의 Montserrat + Figtree)를 기본으로 하고 시스템 폰트로 폴백한다. 타입 스케일은 `rem` 기반으로 두어 브라우저 확대·텍스트 크기 설정이 그대로 반영되게 한다. KO 문자는 테마 폰트에 없을 수 있으므로 한국어 폴백 가독성을 실제 기기에서 검증하고, 무거운 웹폰트를 전역으로 강제하지 않는다. 폼 입력의 글자 크기는 coarse pointer에서 16px 이상으로 두어 iOS Safari의 자동 확대를 막는다(zoom을 끄는 방식으로 해결하지 않는다). 단일 산세리프 패밀리로 위계를 만들고 세리프 디스플레이는 쓰지 않는다. 수치(타이머·비율·TDS·용량)는 큰 tabular 숫자(`font-variant-numeric: tabular-nums`)로 강조해 BrewLog의 시그니처를 만든다.
- **Icon:** Astryx가 테마에 따라 바꾸는 built-in icon meaning(`astryx docs icons` 참조)을 우선한다. 아이콘은 보조 설명이며, 의미가 아이콘에만 의존하면 안 된다. 아이콘 전용 컨트롤에는 `aria-label` 등 접근 가능한 이름을 반드시 둔다.

### 3. Surface / Elevation / Motion Boundaries

- **Surface:** 컨테이너 계층은 Astryx 문법을 따른다. `Section`은 기본 단위이며 보더 없이 여백으로 구분한다. `Card`는 자기완결형 위젯·개별 항목·하드 바운디가 필요할 때만 쓴다. dense한 데이터(원두/장비/로그 목록)는 각 항목을 Card로 감싸지 않고 행(`Table`, `List`/`Item`)으로 edge-to-edge + divider로 렌더링한다. 설정 그룹은 `Section`을 쓴다.
- **Elevation:** 그림자와 blur는 위계가 꼭 필요할 때만 사용하며, elevation은 테마 토큰으로 표현한다.
- **Motion:** 모든 모션은 목적을 가져야 한다: 상태 이해(무엇이 바뀌었는지 눈이 따라가게), 진행 확인, 성공 확신, 안전한 전환. duration은 용도로 고른다 — micro-interaction은 fast 밴드, 진입/퇴장은 medium, 퇴장은 exit 토큰(빠른 쪽 비대칭), 지속 운동만 slow. easing도 용도로 분리한다(진입 `ease-entrance`, 이동 `ease-move`, 퇴장 `ease-exit`, 상태 변화 `ease-standard`); 값은 테마 모션 토큰을 쓰고 페이지별 수치를 박지 않는다. `prefers-reduced-motion`에서는 움직임을 줄이되 없애지 않는다(200ms 상한; opacity/색상 등 의미 전달은 유지하고 동일 정보가 텍스트/상태로 전달되어야 한다) — 전역 duration 킬스위치로 모든 전환을 0에 가깝게 만드는 방식은 금지한다(라이브러리의 reduced-motion 처리와 충돌한다). 자주 누르는 컨트롤(내비게이션, 행, 토글)에는 장식적 모션을 넣지 않고, 상호작용을 막는 애니메이션은 금지한다. 버튼 피드백은 터치 입력 시점(`:active`/`pointerdown`)에 반응해야 하고, hover 피드백은 `@media (hover: hover) and (pointer: fine)` 뒤에 가둔다. 상태 전환(확장·선택 등)은 fast~medium 밴드 안에서 짧게 유지한다.
- **Raw markup 금지:** 앱 코드에서 `<div>`/`<span>`으로 레이아웃을 짜지 않는다. AppShell/Layout/VStack/HStack/Grid 같은 Astryx 컴포넌트가 레이아웃과 간격을 소유하고, 컨테이너가 padding을 소유하며 자식은 margin을 0으로 둔다.

### 4. Responsive 계약 (Responsive Contract)

레이아웃은 **frame-first, outside-in**으로 결정한다. 콘텐츠를 쓰기 전에 셸과 영역 예산을 고정하고, 각 영역이 너비에 따라 어떻게 되는지(divide / reveal / resize / swap)를 문서와 코드 양쪽에 적는다. 계약의 각 줄은 실제 prop/hook 이름과 짝을 이뤄야 하며, 코드에 있는 breakpoint를 계약에 적지 않는 채로 두면 drift다.

**BrewLog 기본 계약:**

| 너비 | 영역 구성 | 내비게이션 메커니즘 |
|---|---|---|
| > 1024px | SideNav + content. 모든 화면 단일 560 컬럼 (혼합 콘텐츠도 이 캡을 우선; 캡을 넓히는 것은 redesign으로 승격) | `AppShell` + `SideNav` |
| 768–1024px | 동일 단일 컬럼. end panel/Dialog 없음 (도입이 필요해지면 redesign으로 승격해 이 계약을 개정) | `AppShell` (SideNav 유지) |
| < 768px (mobile) | 1영역. 모든 화면이 단일 컬럼, 하단 고정 탭 5개(홈·기록·타이머·레시피·원두) | CSS 미디어 쿼리(767px)로 SideNav ↔ BottomNav 전환 (`BottomNav`는 CSS로만 렌더) |

- 화면이 좁아도 영역을 균등하게 찌그러뜨리지 않는다. 공간이 부족한 영역은 버리거나, 요청 시에만 열리는 Dialog/BottomSheet로 바꾼다.
- 모바일에서는 AppShell이 SideNav를 CSS로 숨기고 자체 하단 탭(`BottomNav`)을 쓴다. Astryx `MobileNav`(드로어)는 채택하지 않는다: 한 손 엄지 도달과 앱 같은 전환이 우선이다.
- 다시 흐르는(reflow) 컬럼은 `Grid columns={{minWidth, max}}`를 쓴다(예: `{minWidth: 240, max: 4}` — 넓으면 최대 4열, 좁으면 1열). 숫자형 `columns={4}`는 모든 너비에서 4열이라 폰에서 깨지므로, 고정 행(예: 요일 행)처럼 의도적으로 고정된 경우에만 쓴다.
- 향미 카테고리 그리드는 `Grid columns={{minWidth: 150, max: 4}}`로 reflow한다. 열린 카드의 세부 칩은 카드 안에서 줄바꿈되고 페이지 가로 스크롤을 만들지 않는다.
- contentWidth 캡은 넓은 화면에서도 유지한다. 짧은 폼은 넓은 템플릿 프레임이나 멀티컬럼 그리드 안에서도 자기 560 컬럼을 지킨다. 넓어졌다는 이유로 정보 밀도를 자동으로 올리지 않는다(wide-screen dashboard creep 방지).
- 요소 길이: 넓은 화면에서 컨트롤이 컬럼 전체로 늘어나지 않는다. 기본은 hug(라벨 길이), 터미널 제출 버튼만 캡을 두고(현재 360px), 검색+추가 행은 검색 입력이 남은 너비를 채운다. 근거 실측은 `docs/qa/` evidence를 따른다.
- Account/Auth 화면은 단일 목적 폼이다: 560 contentWidth 컬럼을 지키고, 소프트 키보드가 열려도 제출 버튼과 오류 문구가 도달 가능해야 한다.
- 기준 검증 너비: 360px, 390–430px, 768px, 1280px. 추가로 320 CSS px / 200% 텍스트 확대 reflow를 통과해야 한다.

### 5. Viewport / Touch 베이스라인 (Mobile Web Baseline)

모바일 웹의 "앱 같은 느낌"은 이 베이스라인이 지켜질 때만 성립한다. 대부분은 메타 태그와 CSS 선언 몇 줄로 해결되며, JS로 기기를 추정해 해결하지 않는다.

- `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">`를 기본으로 한다. `user-scalable=no`/`maximum-scale=1`은 절대 쓰지 않는다.
- 앱 셸·하단 고정 요소는 `100dvh`를 쓰고, 첫 화면/히어로는 `100svh`를 쓴다. `100vh`는 주소창이 보이는 동안 하단 요소를 밀어낸다.
- notch·Dynamic Island·홈 인디케이터 대응은 `viewport-fit=cover` + `env(safe-area-inset-*)`(fallback 포함) 조합으로, 고정 헤더/하단 내비게이션/시트/토스트에 적용한다.
- `-webkit-tap-highlight-color: transparent`를 전역에 한 번 선언하고, 대신 모든 탭 가능 요소에 `:active` 피드백을 제공한다. 탭 요소에는 `touch-action: manipulation`을 줘서 더블탭 줌 대기를 없앤다.
- `overscroll-behavior: none`은 루트에, `contain`은 내부 스크롤 컨테이너에 적용한다. `touchmove` + `preventDefault`로 오버스크롤을 막지 않는다.
- 컨트롤(버튼/탭/칩)은 `user-select: none` + `-webkit-touch-callout: none`가 맞는 영역이고, 본문 텍스트는 선택 가능해야 한다. body에 `user-select: none`을 걸지 않는다.
- 모든 `:hover` 스타일은 `@media (hover: hover) and (pointer: fine)` 뒤에 가둔다. 기기 추정(user-agent sniffing)은 금지하고 `(hover)`/`(pointer)` 미디어 쿼리로 선언한다.
- `theme-color`는 라이트/다크 스킴별로 각각 선언하고, 페이지 상단 배경색과 맞춘다. `color-scheme`도 함께 선언한다.
- 소프트웨어 키보드 대응: 입력 폼은 16px 이상 글자 크기 + 올바른 `inputmode`/`enterkeyhint`/`autocomplete`로 키보드를 설정하고, 하단 고정 CTA가 키보드에 가려지지 않는지 실기기에서 확인한다.
- Astryx 스타일시트는 reset(`@layer reset`) → `astryx.css`(`@layer astryx-base`) → 테마 순서를 지킨다. 기존 전역 CSS나 다른 유틸리티를 섞을 때는 layer 순서를 명시적으로 선언하고 모든 스타일시트를 layer에 배정한다. unlayered 스타일은 astryx-base를 덮으므로, 섞는 순간 이 규칙이 깨졌는지 확인한다.

### 6. First Meaningful Viewport

물리적 first fold는 **first meaningful viewport**와 **priority-preserving reflow**로 해석한다.

- first meaningful viewport는 화면군의 dominant job을 첫 의미 읽기와 주요 행동으로 만든다. 모바일(360–430px)에서도 아래쪽으로 스크롤해야만 읽히는 보조 카드·차트·설명이 핵심보다 먼저 오면 drift다.
- 보조 카드, 차트, 설명, 추천, craft moment는 dominant job을 명확히 할 수 있지만, largest visual mass, first semantic read, default action, tap-path blocker가 되면 drift다.
- 긴 KO/EN 문자열과 큰 텍스트 설정에서는 무스크롤보다 읽기 순서, 도달성, 텍스트 무절단, primary action 회복 가능성이 우선이다. 320px reflow와 200% 확대에서도 핵심 정보와 CTA가 도달 불가능해지면 실패다.
- 라우트 이동 시 포커스는 새 화면의 제목으로 이동하고(delight가 아니라 a11y 요구), 뒤로가기 시 스크롤 위치가 복원되는 것이 기본이다.
- **스크롤 예산:** 주요 작업 화면의 콘텐츠 높이는 360px 폭 기준 **1.5 viewport**를 넘기지 않는다. 넘으면 접기(Collapsible), 단계형 폼, 또는 별도 화면으로 나눈다.
- **CTA 상시 도달:** 저장·시작·다음 같은 주요 CTA는 스크롤 위치와 무관하게 도달 가능해야 한다. 하단 고정 액션 바는 safe-area를 패딩하고 하단 내비게이션과 겹치지 않으며, primary는 하나만 둔다.
- **점진적 노출:** 필수 필드 먼저, 고급 파라미터·보조 설명은 접는다. 레시피 폼처럼 긴 폼만 단계형으로 나눌 수 있고, Quick Log는 마찰 때문에 단계형으로 쪼개지 않는다.
- **측정:** 각 화면의 높이/뷰포트 비를 기록하고 1.5를 초과하는 화면을 목록화한다(뷰포트 높이 기준).

### 7. Agent Preflight Guide

UI 작업을 수행하는 AI 에이전트는 변경 전 아래를 명시해야 한다.

- 이 화면이 속한 screen family 와 dominant job
- first meaningful viewport에서 보여야 할 판단/행동
- 시작 템플릿(`astryx build` 결과)과 유지할 프레임, 그리고 해당 영역의 responsive contract 줄
- 적용할 primitive contract 와 Astryx 컴포넌트/토큰 (prop은 `astryx component <Name>`으로 확인했는지)
- 관련 trust surface 여부
- 접근성 위험: 키보드/스크린 리더 순서, 200% 확대 reflow, reduced motion, 터치 타겟, 키보드 가림
- 관련 drift watch 항목

---

## 목소리와 톤 (Voice & Tone Rules)

BrewLog의 목소리는 차분하고 구체적이어야 한다. 사용자를 몰아붙이지 않고, 커피 용어를 정확히 쓰되 초보자가 길을 잃지 않게 한다.

- **Flavor:** 카테고리와 세부 향미를 함께 말한다("산미: 레몬, 블루베리"). 색상 이름만으로 안내하지 않고, 로스터 표기와 내 평가를 구분해 말한다.
- **Destructive:** "삭제하면 되돌릴 수 없어요."처럼 짧고 단호하게 말한다.
- **Empty / Low-sample:** 부족함을 실패가 아니라 다음 기록의 이유로 바꾼다. 먼저 무엇을 알 수 있고, 무엇이 부족하며, 가장 작은 안전한 다음 기록/행동이 무엇인지 말한다.
- **Recovery:** "다시 시도"보다 무엇을 다시 시도하는지, 무엇이 안전한지, 무엇을 되돌릴 수 있는지 설명한다.
- **Success:** "저장했어요"처럼 짧고 확실하게 안심시킨다.
- **Time context:** roast age, rest days, last brewed, freshness, elapsed brew time, sample maturity, backup recency는 커피 판단의 맥락으로 허용한다.
- **Account / Sync:** 마이그레이션은 "이 기기의 기록 12개를 계정으로 옮길게요. 확인해 주세요."처럼 대상·개수·방향을 구체적으로 말한다. 로그인 실패는 계정 존재 여부를 숨긴 동일한 문구("이메일 또는 비밀번호가 맞지 않아요.")로 답하고, 동기화는 실제 상태("동기화됨 / 오프라인 — 대기 중 3개 / 충돌 1개")를 말한다.

Forbidden tone:
- 과장된 칭찬
- 보안 공포 조장("지금 로그인하지 않으면 데이터를 잃을 수 있어요!")
- streak pressure, urgency loop, guilt, shame, achievement theater
- wellness-style temporal praise
- 사용자의 실패를 탓하는 문장
- 전문가 용어만으로 된 안내
- AI가 사용자를 대신해 느꼈거나 판단한 것처럼 말하는 문장

---

## 화면군 불변 원칙 (Screen Families & Minimal Invariants)

모든 UI 작업은 아래 화면군 중 하나에 속해야 한다. 각 화면군은 최소 불변조건만 정의하고, responsive contract(§4)의 영역 구성과 함께 읽는다.

### 1. Home
- **Dominant Job:** 지금 무엇을 하면 다음 브루가 좋아지는지 알려준다.
- **First Meaningful Viewport:** 현재 상태, 하나의 주요 행동, 낮은 무게의 Stats 경로가 순서대로 읽힌다.
- **Primary Action Posture:** action-first. Overview와 metric card가 주요 행동을 밀어내면 drift다. 넓은 화면에서도 이 순서를 유지한다 (end panel 없음 — §4 계약).
- **Special Risk:** dashboard creep, 과도한 장식, low-value KPI wall, 넓은 화면에서 시작되는 wide-screen dashboard creep.

### 2. Beans
- **Dominant Job:** 원두 라이브러리 탐색 및 수동 등록.
- **First Meaningful Viewport:** 탐색 맥락과 추가 진입점이 명확히 분리된다.
- **State Invariant:** 수동 등록이 기본 경로다. 저장 전 필수 값 검증과 중복 원두 병합 방지를 지킨다.
- **Special Risk:** 직접 입력 모드가 빽빽해지는 것.

### 3. Recipes
- **Dominant Job:** 레시피 의도와 추출 순서를 명확히 설계한다.
- **First Meaningful Viewport:** brew method, 핵심 파라미터, 저장/편집 의도가 먼저 읽힌다.
- **State Invariant:** 단계는 순서와 의미가 안정적으로 읽혀야 한다. 폼은 ~560 contentWidth 컬럼을 지키고, 넓은 화면의 요약 패널은 Dialog로 접힐 수 있다.
- **Iteration Invariant:** 반복 브루는 이전 레시피/로그에서 상속한 스냅샷에 바꾼 변수 1개만 덧씌운다. 저장 시점에 값이 고정되어 부모를 나중에 수정해도 과거 로그는 바뀌지 않는다.
- **Onboarding Invariant:** V60 온보딩 레시피 6종(핫 3·아이스 3, 실제 바리스타 레시피 기반)을 편집 가능한 사본으로 제안하되 강요하지 않는다. 각 시드는 출처(바리스타/로스터리)를 표기하고, 장비 구매 유도보다 '지금 장비로 반복' 톤을 유지한다.
- **Special Risk:** recipe detail utility creep, 보조 액션이 파라미터 이해를 방해하는 것, 키보드가 저장 CTA를 가리는 것.

### 4. Logs / Tasting
- **Dominant Job:** 실제 결과와 감각 회고를 낮은 마찰로 남긴다.
- **Quick Log Contract:** 컵이 식기 전에 essential brew를 안전하게 저장할 수 있어야 한다. tasting, stats, provenance 설명은 실제 신뢰/안전 위험이 있을 때만 quick log를 막는다.
- **Journaling Posture:** 테이스팅은 일반 폼보다 조용하고 몰입적인 회고 태세를 가진다. 보조 분석과 차트는 회고 본문을 밀어내지 않는다.
- **Sensory Authorship:** 사용자가 감각 의미의 저자다. 시스템은 사용자가 고른 향미를 임의로 보정·생성·덮어쓰지 않고, 입력한 원문은 recoverable하게 유지한다.
- **State Invariant:** 맛, 향, 산미, 단맛, 바디감 같은 감각 어휘는 선택/입력 모두 접근 가능해야 한다.
- **Flavor Selection Contract:** 색상 기준 카테고리 카드 → 세부 향미의 2단계 선택. 색상은 보조 단서이며 카테고리 이름·선택 상태가 텍스트와 형태로 함께 전달된다. 선택 결과는 칩으로 요약되고 개별 제거·전체 해제가 가능하며, 키보드만으로 카테고리→세부 향미→해제까지 도달할 수 있다. 선택 결과는 "내 평가"로만 저장되고 로스터 표기 향미는 읽기 전용 별도 그룹으로 표시된다 - 두 출처를 한 목록에 섞지 않는다. 카테고리 카드는 탭하면 하나만 열려 세부 향미 칩을 보여주며, 다른 카드를 열면 이전 카드는 닫히고, 사용자가 닫을 때까지 열린 상태를 유지한다. 구현은 접근성 disclosure 계약을 따른다: `aria-expanded`, 펼쳐진 칩으로 포커스 이동, 열림/닫힘 모션은 §3 Motion의 토큰 안에서만 움직이며 reduced motion에서는 즉시 교체한다. 카드 배경은 플레버 휠의 카테고리 hue를 쓰되 텍스트는 배경 대비를 계산해 흰/검을 자동 선택하고, 색 외에 이름·개수·체크로도 구분한다. 세부 향미 카탈로그는 휠의 9개 카테고리를 유지한 채 30-50개로 큐레이션한다.
- **Special Risk:** 차트가 회고보다 튀는 것, 감각 기록이 전문가 전용처럼 보이는 것, 로스터 표기와 내 평가가 섞이는 것.

### 5. Timer
- **Dominant Job:** 현재 단계와 남은 시간을 멀리서도 읽고 안전하게 조작한다.
- **First Meaningful Viewport:** 시간, 단계, 시작/정지/완료 액션이 명확해야 한다.
- **Implementation Invariant:** 남은 시간은 감소 카운터가 아니라 마감 시각(deadline timestamp) 기준으로 계산한다. 탭 전환·백그라운드 throttle·주소창 변화에도 오차가 누적되지 않아야 하고, 복귀 시 실제 경과 시간이 반영된다.
- **Craft Allowance:** 타이머의 in-flow craft는 거리 가독성, 현재/다음 행동, 진행 확신을 돕는 경우에만 허용한다.
- **State Invariant:** 완료 CTA는 safe area와 큰 텍스트에서도 도달 가능해야 한다. 단계 전환은 색상만으로 전하지 않고, `aria-live`로 스크린 리더에도 같은 의미가 전달된다.
- **Special Risk:** 버튼이 키보드·브라우저 크롬에 가려짐, 장식 모션이 다음 행동을 지연함, 백그라운드에서 멈춘 것처럼 보이는 것.

### 6. Stats / Insights
- **Dominant Job:** 다음 브루에서 무엇을 바꿀지 알려준다.
- **Default Mode:** 차트보다 하나의 evidence-tied next-brew interpretation이 먼저 온다.
- **Exploration Mode:** opt-in exploration/comparison에서는 sample maturity, unit, label, confidence, 비시각 요약이 충분할 때 차트와 맥락이 더 높은 비중을 가질 수 있다.
- **State Invariant:** no-data는 무엇을 기록하면 insight가 생기는지 알려준다. low-sample에서는 과대 해석을 피하고 왜 조심해야 하는지 설명한다.
- **Expert Path:** opt-in deep analysis에서는 더 풍부한 차트가 가능하지만, 항상 비시각 대체 설명과 next action을 가진다.
- **Responsive Invariant:** 차트는 컨테이너 너비에 맞춰 유동적으로 렌더링되고, 모든 차트에는 텍스트 요약 + 데이터 테이블(또는 펼침 가능한 상세)로 된 비시각 대체 설명이 함께 제공된다.
- **Special Risk:** chart-density, KPI wall, chart-as-hero creep.

### 7. Equipment / Settings / Data Management
- **Dominant Job:** 장비와 데이터 상태를 안정적으로 관리한다.
- **Trust Invariant:** 백업/복원/삭제/내보내기/동기화/로그아웃/계정 삭제는 대상, 방향, 결과, 위험, 복구 가능성, 다음 행동을 명확히 표시한다. 설정 그룹은 `Section`으로 묶고, 행 단위 구조를 유지한다.
- **Recovery Contract:** 사용자는 무엇이 일어났고, 무엇이 안전하며, 무엇을 되돌릴 수 있는지 알아야 한다.
- **Special Risk:** admin-dashboard tone, operation-panel coldness, destructive action separation failure.

### 8. Comparison
- **Dominant Job:** 두 개 이상의 레시피/로그 차이를 빠르게 판단한다.
- **State Invariant:** 행 단위(row-based) 선택, grouping, 스크린 리더/키보드 탐색 순서가 안정적이어야 한다.
- **Special Risk:** 비교 행의 선택 영역과 접근성 그룹화가 깨지는 것, 모바일에서 비교 열이 잘려 읽히지 않는 것.

### 9. Account / Auth (회원가입 · 로그인 · 동기화 입구)

- **Dominant Job:** 사용자가 자신의 기록을 안전하게 보관하고 여러 기기에서 이어 쓰도록, 계정을 낮은 마찰로 만들거나 로그인하고 현재 데이터 상태를 이해하게 한다.
- **Guest Invariant:** 가입/로그인은 기록을 막는 벽이 아니다. 게스트 상태에서도 핵심 브루 기록이 가능하고, 로그인은 데이터 보존·동기화를 위한 선택적 이득으로 제시된다.
- **First Meaningful Viewport:** 이메일/비밀번호 폼, 오류·성공 상태, 그리고 이 기기에 이미 로컬 기록이 있으면 "그 기록이 어떻게 처리되는지"가 먼저 읽힌다. 마케팅 히어로나 소셜 로그인 벽이 앞서면 drift다.
- **State Invariant:** 계정 존재 여부를 노출하지 않는 일반화된 오류 문구, 세션 만료 시 재로그인 유도와 작성 중 입력 보존, 비밀번호 재설정의 완결 경로, 동기화 상태(동기화됨/대기 중/오프라인/충돌)의 일관된 표시를 보장한다.
- **Migration Trust Surface:** 가입 후 로컬 기록을 계정으로 옮기기 전에 대상·개수·방향을 보여주고 확인을 받는다. 실패해도 로컬 데이터는 보존되고 재시도 경로가 있다.
- **Special Risk:** auth wall drift(기록보다 로그인을 먼저 요구), 동기화 침묵 덮어쓰기, 계정 삭제 함정, 세션 토큰을 스크립트 접근 가능한 곳에 노출하는 것.

---

## 교차 화면 원시 계약 (Cross-Screen Primitive Contracts)

루트 문서는 모든 컴포넌트 variant를 나열하지 않는다. 아래 primitive만 앱 전반의 의미 계약으로 정의하며, 구현은 Astryx 컴포넌트와 테마 토큰으로 한다(prop 확인은 `astryx component <Name>`).

- **Section / Card:** `Section`은 보더 없는 기본 그룹핑 단위다. `Card`는 자기완결형 위젯·개별 항목·하드 바운디 전용이며, dense 목록을 포장하지 않는다. 목록은 행으로 렌더링한다.
- **Form Group:** 필수/선택, 현재 값, 단위, 설명이 분리되어야 한다. 모든 입력은 controlled(`value` + `onChange`)이고 label이 연결되어야 하며, 큰 텍스트에서는 상하 재배치가 허용된다.
- **Insight / Takeaway:** 숫자보다 해석이 먼저다. "그래서 다음에는?"에 답하지 못하면 인사이트가 아니다.
- **Chart Block:** 텍스트 요약, sample maturity 설명, 스크린 리더 대체 설명, next-brew interpretation을 가져야 한다.
- **Trust Surface:** 사용자가 결과를 믿거나 적용하거나 되돌려도 되는지 판단하게 하는 표면이다. 의미론적 우선순위는 보존하되, 물리적 슬롯 순서를 강제하지 않는다. 브라우저 권한(카메라 등)과 외부 전송 여부도 trust surface에 포함한다.
- **Destructive Action:** 안전한 액션과 파괴적 액션을 시각적/문구적으로 분리하고, 기본 포커스는 안전한 선택에 둔다.
- **Toast / Confirmation:** 짧고 확실해야 하며, 사용자의 다음 행동을 막지 않는다. `aria-live`로 전달되고, 색상만으로 성공을 전하지 않는다.
- **State Presentation:** 상태 표현은 표면의 지속 시간과 다음 행동 필요성으로 고른다. 첫 실행처럼 다음 행동이 필요하면 `EmptyState`, 일시적 검색 없음·여백 상태는 가벼운 텍스트, 지속 조건(미설정·오류·경고)은 `Banner`, 모양을 먼저 보여줄 로딩은 `Skeleton`, 접기는 `Collapsible`을 우선한다. 네이티브 `<details>` 등 원본 요소를 쓰는 경우 기존 primitive로 해결할 수 없는 이유를 남긴다.
- **Timer Controls:** 멀리서 읽히고, 한 손으로 조작 가능하며, 완료 상태에서도 safe area와 브라우저 크롬을 침범하지 않는다.
- **Badge:** 개수와 열거형 상태 전용이다. 상태 표시는 `StatusDot`/`Token` 등 상태용 표현을 쓰고, 배지를 장식으로 쓰지 않는다.

---

## 신뢰 표면 및 확신 (Trust Surface & Confidence)

신뢰 표면은 사용자가 "이 결과를 믿고 적용해도 되는가?" 또는 "이 행동을 해도 안전한가?"를 판단하는 화면이다. destructive action, backup/restore, stats confidence, low-sample insight, restore/overwrite, browser permission, inferred/generated/restored value를 포함한다.

**Two-Tier Trust Model:**
- **Lightweight trust:** 낮은 위험의 저장 성공, 일반 상태 표시, 낮은 영향의 source clarity에는 짧은 label/status/summary를 사용한다.
- **Full Trust Surface:** 사용자가 inferred/generated/restored value를 믿거나 적용하거나 저장하거나, overwrite/delete/restore/permission을 허용하거나, 불확실성 아래에서 행동해야 할 때 사용한다.

**Semantic Priority, Not Fixed Layout:**
1. Result / State: 지금 무슨 일이 일어났는가.
2. Confidence / Risk: 얼마나 확실하거나 위험한가.
3. Provenance: 이 값이나 주장은 어디에서 왔는가.
4. Agency: 사용자가 무엇을 검토, 수정, 취소할 수 있는가.
5. Recovery: 실수했을 때 어떻게 되돌리거나 다시 시도할 수 있는가.
6. Next Action: 지금 가장 안전한 다음 행동은 무엇인가.

이 순서는 물리적 컴포넌트 슬롯맵이 아니라 의미론적 우선순위다. 키보드 탐색 순서와 스크린 리더 읽기 순서에서도 같은 판단 흐름이 보존되어야 한다.

**Provenance Contract:**
Provenance는 source + confidence/maturity + review state + saved/generated/restored status를 뜻한다. 사용자는 user-entered value, inferred value, saved fact, restored value, generated suggestion을 구분할 수 있어야 한다. Provenance는 decision point에서 두드러져야 하고, 그 외에는 lightweight하거나 recoverable해도 된다.

**Trust Surface Rules:**
- 통계와 차트는 sample size와 confidence를 숨기지 않는다.
- 저장 성공은 짧지만 확실하게 알려준다.
- 백업/복원은 대상, 방향, 결과를 명확히 말한다.
- 인증 오류는 계정 존재 여부를 숨긴 동일한 문구로 전달한다.
- 동기화 상태는 실제 결과(동기화됨/대기/오프라인/충돌)를 말하고, 충돌을 조용히 덮어쓰지 않는다.
- 파괴적 액션은 기본값을 안전한 선택으로 둔다.
- Trust-sensitive loading은 무엇이 진행 중인지, 무엇이 아직 안전한지, 사용자가 무엇을 할 수 있는지 알려준다.

---

## 장인정신과 딜라이트 예산 (Constrained Delight Budget)

BrewLog의 core path는 calm and fast다. Delight는 장식 예산이 아니라 earned craft다.

**Allowed in-flow craft:**
- 상태를 명확히 한다.
- 불안을 줄인다.
- 감각 기억을 돕는다.
- 거리 가독성을 높인다.
- 진행 또는 성공을 확인시킨다.
- 텍스트 확대, 스크린 리더, reduced motion, 색상 비의존 의미를 보존한다.

**Not allowed:**
- dominant job을 앞지르거나 늦춘다.
- 다음 행동 사이에 인위적 ceremony를 만든다.
- trust/provenance를 가린다.
- motion spectacle, brand flex, generic AI polish가 된다.
- reward pressure, streak/challenge loop, wellness praise를 만든다.

Allowed craft moments:
- 테이스팅 회고 완료
- Flavor selection / sensory reflection
- Timer step transition and completion
- Save success confirmation
- Stats opt-in expert analysis
- Trust-sensitive loading / recovery progress

Forbidden:
- 핵심 입력 폼의 장식 애니메이션
- 기본 Stats 화면의 hero chart
- 템플릿 기본 모션을 BrewLog 문법으로 오인해 전역으로 쓰는 것
- 커스텀 테마 토큰을 거치지 않는 페이지별 색상·간격 변형
- ritual pacing을 핑계로 quick capture를 늦추는 것

---

## 접근성 및 현지화 실패 기준 (Accessibility / Localization Failure Criteria)

다음 중 하나라도 실패하면 디자인은 승인되지 않는다.

- 키보드만으로 화면 목적, 상태, 주요 행동, 보조 행동 순서를 이해할 수 없다.
- 스크린 리더에서 제목/랜드마크/목록 구조와 라우트 이동 후 포커스가 화면 목적을 전달하지 않는다.
- 200% 텍스트 확대 또는 320 CSS px reflow에서 핵심 값, CTA, 오류 문구가 잘리거나 의미 순서가 무너진다.
- 색상만으로 상태를 구분한다.
- `prefers-reduced-motion`에서 상태 변화 의미가 사라진다.
- 터치 타겟이 44px 미만이거나 아이콘 전용 컨트롤에 접근 가능한 이름이 없다.
- zoom이 비활성화되어 있거나(`maximum-scale` 등), 입력 글자 크기가 작아 자동 확대를 유발한다.
- 차트나 시각 정보에 텍스트 요약 또는 스크린 리더 대체 설명이 없다.
- 향미 카드의 휠 색 배경 위 텍스트 대비가 WCAG AA 미달이거나, 카드 확장 모션이 reduced motion에서 의미를 잃는다.
- KO/EN 길이 차이 때문에 버튼, 행, 차트 라벨이 깨진다.
- Trust Surface에서 confidence/risk, safety boundary, next action이 다른 감각 경로로 전달되지 않는다.
- 인증/동기화 오류가 색상만으로 전달되거나, 세션 만료 후 작성 중이던 입력 값이 사라진다.
- 소프트웨어 키보드가 열린 상태에서 핵심 CTA나 오류 문구에 도달할 수 없다.

**Accessible Semantic Equivalence:** 텍스트 확대, 키보드/스크린 리더 탐색, reduced motion, 색상 비의존 해석에서도 같은 dominant job, confidence/risk, safety boundary, next action이 개념적으로 남아야 한다.

---

## 변경 클래스와 에스컬레이션 (Change Classes & Escalation Triggers)

세부 QA 명령, 스크린샷 파일명, 실행 로그는 `docs/qa/`가 소유한다. 이 문서는 변경의 디자인 위험도만 정의한다.

- **Runtime Polish:** 기존 프레임 문법을 유지한 채 spacing, copy, safe area, state feedback을 다듬는다.
- **Accessibility Hardening:** 키보드/스크린 리더 순서, touch target, contrast, chart alternative, focus 관리를 강화한다.
- **Flow Reframe:** 화면의 dominant job, first meaningful viewport, primary action order가 바뀐다.
- **Redesign:** 새로운 레이아웃 문법, 새로운 primitive, 화면군 역할 변경이 필요하다. Astryx 템플릿 프레임 자체를 교체하거나 responsive contract의 영역 구성을 바꾸는 작업이 여기에 속한다.
- **Theme Change:** 팔레트, 밀도, 또는 한 종류의 파트(사이드바, 선택 항목, 폼 gap 등)에 대한 변경. 페이지별 prop이나 gap/padding 수정이 아니라 테마(`defineTheme` 확장)로 수행하며, 전역 영향 때문에 에스컬레이션 대상이다.
- **Design Debt Escalation:** 동일한 drift가 current evidence에서 반복되거나, 폴리싱으로 해결되지 않는 구조 문제가 확인된다.
- **Award-Caliber Polish:** 전면 리디자인 없이 craft moment, 상태 피드백, 접근성, copy, motion restraint를 통해 품질을 끌어올리는 작업이다.

**Escalate when:**
- primary action이 바뀐다.
- first meaningful viewport의 정보 순서가 바뀐다.
- responsive contract의 영역 구성(divide/reveal/resize/swap)이 바뀐다.
- trust surface가 새로 생기거나 의미가 바뀐다.
- chart prominence가 높아진다.
- 새로운 shared primitive가 필요하다.
- 접근성 크기에서 기존 문법이 더 이상 성립하지 않는다.
- recovery/provenance가 사용자의 저장된 기록 의미를 바꿀 수 있다.
- 테마 토큰이나 밀도를 바꾸는 변경이다.

---

## 디자인 검증 체크리스트 (Design Verification Checks)

새로운 화면이나 컴포넌트는 아래 질문에 답할 수 있어야 한다.

### 1. Dominant Job
- 이 화면의 지배적 과업을 한 문장으로 설명할 수 있는가?
- first meaningful viewport에서 보조 기능이 핵심 과업보다 먼저 보이지 않는가?
- 해당 순간의 brewer question이 보존되는가?

### 2. Five States
- **Data:** 정상 데이터 상태에서 정보 위계와 여백이 안정적인가?
- **Empty:** 백지로 방치하지 않고 명확하고 차분한 다음 행동을 제안하는가?
- **Loading:** baseline loading coverage가 있고, trust-sensitive waiting이면 무엇이 안전하고 무엇을 할 수 있는지 설명하는가?
- **Error:** 원인과 복구 대안을 모호하지 않게 제시하는가? (권한 거부, 네트워크 실패, 서비스 미설정 포함)
- **Partial / Low-sample:** 데이터가 부족할 때 무리하게 차트를 그리거나 진단하지 않고 안내하는가?

### 3. Primitive & Astryx Contract
- 이 화면이 쓰는 shared primitive와 Astryx 컴포넌트의 의미 계약을 위반하지 않는가?
- 페이지는 Astryx 템플릿에서 scaffold됐고 프레임/gap/padding을 유지했는가? (기존 페이지 수정이면 프레임 유지 + 섹션 내부 추가인가?)
- prop을 지어내지 않고 `astryx component <Name>`으로 확인했는가? raw `<div>`/hex/px, `:root` 오버라이드, Card로 감싼 dense 목록이 없는가?
- 새 커스텀 컴포지션이 필요하다면 기존 primitive로 해결할 수 없는 이유가 명확한가?

### 4. Responsive Contract
- 각 영역이 너비별로 divide/reveal/resize/swap 중 무엇으로 동작하는지, 그리고 어떤 prop/hook/CSS 미디어 쿼리(`Grid columns={{minWidth, max}}` 등)가 강제하는지가 적혀 있는가?
- 360 / 390–430 / 768 / 1280px, 그리고 320px·200% 확대 reflow에서 dominant job과 CTA가 유지되는가?
- 숫자형 Grid columns가 reflow가 필요한 곳에 쓰이지 않았는가?
- 주요 작업 화면이 1.5 viewport 이내이고 주요 CTA가 상시 도달 가능한가?

### 5. Accessibility / Localization
- KO/EN, 텍스트 확대, 키보드/스크린 리더 순서, reduced motion, 색상 비의존 상태가 안전한가?
- chart, rating, sensory tag, timer state가 시각 없이도 이해되는가?
- zoom이 비활성화되지 않았고, 입력 글자 크기와 키보드 설정이 맞는가?

### 6. Trust / Drift
- 이 화면에 trust surface가 있다면 result/state, confidence/risk, provenance, agency, recovery, next action이 의미론적으로 보존되는가?
- Provenance가 decision point에서 보이고, 그 외에는 recoverable한가?
- Drift Watchlist 중 관련 항목을 검토했는가?

### 7. Verification Gate
- 빌드 산출물에 대해 `astryx doctor --built <dir>`를 실행했고 실패가 없는가?
- 터치/키보드/safe-area/카메라처럼 에뮬레이션으로 검증할 수 없는 항목은 실기기 확인으로 닫았는가?

---

## Drift Watchlist (경계해야 할 디자인 변질 패턴)

작업 시 아래의 드리프트 현상이 발생하지 않는지 감시한다. 구체적인 증거와 실행 절차는 `docs/qa/`의 drift inventory와 verification matrix를 따른다.

1. **Home dashboard creep:** 홈 화면에 정보가 과적되는 현상.
2. **Stats chart-density / KPI wall creep:** 통계 화면이 맥락 없는 차트와 숫자 벽으로 빽빽해지는 현상.
3. **Recipe/Log detail utility creep:** 상세 화면에 보조 기능이 너무 많아져 읽기 흐름을 방해하는 현상.
4. **Equipment admin-dashboard creep:** 장비 관리 화면이 기업용 관리자 패널처럼 차가워지는 현상.
5. **DataManagement operation-panel/admin tone:** 데이터 관리 화면이 절차적 안심감 없이 기계적인 패널처럼 변하는 현상.
6. **Form family inconsistency:** 입력 폼들 간에 여백, 버튼 위치, 레이아웃 문법이 엇나가는 현상.
7. **Flavor picker density creep:** 향미 선택이 카드 더미로 과밀해져 회고 본문을 밀어내는 현상.
8. **Timer completion CTA visibility:** 타이머 완료 시 버튼이 safe area·브라우저 크롬·키보드 영역 밖으로 밀려나거나 눈에 띄지 않는 현상.
9. **Bean manual-mode density after choosing direct entry:** 직접 입력 폼이 불필요하게 빽빽해지는 현상.
10. **Comparison row selection/accessibility grouping:** 비교 화면에서 행 단위 선택 영역이나 접근성 그룹화가 깨지는 현상.
11. **LogDetail chart disclosure/analysis prominence:** 로그 상세 화면에서 차트가 본문이나 해석보다 더 눈에 띄게 튀어 오르는 현상.
12. **Reference clone drift:** reward loop, social comparison, subscription pressure, onboarding theater, imported brand IA, source-app emotional grammar가 BrewLog 문법처럼 들어오는 현상.
13. **Flavor authorship drift:** 시스템이 사용자의 향미 선택을 임의로 보정·생성·덮어쓰거나, 색상만으로 카테고리를 구분하게 만드는 현상.
14. **Provenance badge clutter:** 모든 값에 출처 배지를 붙여 quick capture와 first viewport를 무겁게 만드는 현상.
15. **Ritual friction creep:** premium/craft를 이유로 기록, 타이머, 저장, 복구 경로에 불필요한 ceremony나 delay를 넣는 현상.
16. **Template-frame drift:** Astryx 템플릿의 프레임을 페이지마다 제멋대로 바꾸거나, 템플릿 기본 IA를 그대로 BrewLog 문법으로 삼는 현상.
17. **Card-wrapped dense list drift:** 원두/로그/장비 목록을 행 대신 항목마다 Card로 감싸 밀도와 스캔을 망치는 현상.
18. **Mobile-web viewport tells:** gated되지 않은 hover 고착, `100vh` 셸 오버플로, 입력 자동 확대, pull-to-refresh 하이재킹, notch 가림, 키보드에 가린 CTA처럼 "웹페이지"임을 드러내는 현상 총칭.
19. **Invented-props / raw-markup drift:** 확인하지 않은 prop을 지어내거나, 테마 토큰 대신 raw hex/px와 `<div>` 레이아웃으로 우회하는 현상.
20. **Wide-screen dashboard creep:** 넓은 화면에서 contentWidth 캡과 dominant job 우선순위를 버리고 관리 콘솔처럼 정보 밀도를 올리는 현상.
21. **Auth wall creep:** 게스트로 기록할 수 있는 흐름을 로그인 뒤로 가두거나, 로그인 유도를 기록보다 먼저 배치하는 현상.
22. **Silent sync overwrite:** 충돌을 보여주지 않고 서버 값이나 최신 값으로 로컬 기록을 덮어쓰는 현상.
23. **Token exposure drift:** 세션 토큰을 `localStorage` 등 스크립트 접근 가능한 곳에 두거나 화면·로그에 노출하는 현상.
24. **Account deletion trap:** 계정 삭제가 내보내기 제안·확인 없이 진행되거나, 삭제 후에도 데이터가 남는 현상.
25. **Variable multiplex drift:** 한 번에 여러 변수를 바꾼 기록이 쌓여, 무엇 때문에 맛이 달라졌는지 비교할 수 없게 되는 현상.
26. **Flavor source mixing:** 로스터 표기 향미와 내 평가를 한 목록에 섞어 출처를 잃는 현상.
27. **AI-slop aesthetic drift:** 보라/네온 그라데이션, 스파클·로봇·이모지 장식, 챗봇 말풍선·타이핑 모션 같은 생성 AI 클리셰가 BrewLog 문법으로 들어오는 현상.
28. **Scroll sprawl drift:** 한 화면에 필수·보조·고급 정보가 모두 펼쳐져 1.5 viewport를 크게 넘기고 주요 CTA가 스크롤 아래로 사라지는 현상.
