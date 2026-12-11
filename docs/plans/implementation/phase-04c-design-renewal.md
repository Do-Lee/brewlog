# Phase 4C — 디자인 리뉴얼 (개정 DESIGN.md 지침 이행)

Status: Draft (2026-12-11)
상위: `phase-04b-ui-ux-remediation.md` (완료) · 개정 `DESIGN.md` (Astryx 철학 반영, 2026-12-11)
증거: `docs/qa/2026-12-11-*` (베이스라인, 증분별 스크린샷, 길이 실측)

## 목표

개정된 DESIGN.md가 요구하는 것을 구현이 실제로 지키게 만든다. 새 화면을 추가하지 않는다.
대상이 되는 것은 이미 있는 화면·컴포넌트뿐이며, 변경 클래스는 대부분 Runtime Polish /
Accessibility Hardening에 속한다. 셸·계약 변경은 없다(reduced-motion 교정과 상태 표현
적용은 기존 프레임 내부 변경).

## 개정 지침이 요구하는 것 (요약)

1. **Motion (§3):** 용도별 duration 밴드(fast/medium/exit)와 easing 목적 분리,
   reduced-motion은 200ms 상한으로 줄이기(전역 킬스위치 금지), 자주 누르는 컨트롤 무모션,
   상호작용을 막는 애니메이션 금지.
2. **State Presentation (Cross-Screen Contracts):** 표면별 선별 — 첫 실행 빈 상태는
   `EmptyState`, 일시적 검색 없음은 가벼운 텍스트, 지속 조건은 `Banner`, 모양 선행 로딩은
   `Skeleton`, 접기는 `Collapsible` 우선.
3. **Responsive (§4):** 단일 560 컬럼, CSS 미디어 쿼리 전환, end panel 없음.
   요소 길이는 hug 기본, 터미널 제출만 캡, 검색 행은 입력이 채운다.
4. **Flavor (§화면군 4):** 뒤집기가 아닌 하나만 열리는 확장 disclosure.

## 증분 계획

각 증분 = 1커밋. 증분마다 `npm run typecheck && npm run lint && npm run build`,
해당 라우트 axe, 폭 매트릭스, 스크롤 예산, 변경 화면 390/1280 스크린샷을 검증한다.

### R-1. 모션 교정 (개정 §3 이행)

- `src/global.css` 전역 reduced-motion 킬스위치(`transition-duration: 0.01ms !important`)
  제거: transform 이동만 줄이고 opacity/색상은 유지, 200ms 상한으로 캡.
  라이브러리의 `--_astryx-reduced-motion` 배수가 이미 있으므로 앱 전역 덮어쓰기를 걷어낸다.
- 앱 소유 컨트롤 프레스 피드백: `BottomNav` 링크, 향미 카드 헤더, 향미 칩, 제거/전체해제
  버튼에 `:active` 스케일(0.97)과 토큰 duration 전환 추가.
  Astryx 버튼은 오버레이 틴트가 이미 있어 건드리지 않는다.
- 향미 칩 상태 전환(`:has(:checked)` 배경·테두리)에 색상 전환 150ms `ease` 추가.
- 향미 카드 열림 진입: 칩 영역에 `@starting-style`(opacity+translateY 4px) 180ms
  `ease-out` — 높이 애니메이션 없이 점프감만 완화. 닫힘은 즉시(비대칭).
- 수락: reduced-motion 에뮬레이션에서 의미 전달(색상·텍스트)이 남고, 일반 모드에서
  프레스 피드백이 보이는 스크린샷/녹화 증거, 전체 e2e 통과.

### R-2. 상태 표현 적용 (State Presentation 계약 이행)

표면별 선별 원칙을 그대로 적용한다. 전부 기계적 교체가 아니다.

- `Skeleton`: 홈 카드 로딩(현재 "준비하고 있어요…" 텍스트), 목록 로딩(행 모양 스켈레톤).
  짧은 로컬 로딩이라 모양이 있는 화면(홈·목록)만 적용하고, 상세처럼 바로 뜨는 표면은 텍스트 유지.
- `EmptyState`: 첫 실행 빈 상태만 — 원두/기록/레시피/장비 목록이 비었을 때
  (아이콘+메시지+"첫 원두 등록" 같은 다음 행동). 검색 결과 없음은 기존 가벼운 텍스트 유지.
- `Banner`: Supabase 미설정 안내(`AccountScreens`의 SetupNotice), 데이터 관리 실패 등
  지속 조건 안내. 일시적 오류는 기존 인라인 텍스트/토스트 유지.
- `Collapsible`: 네이티브 `<details>` 3곳 교체 — Quick Log 계획값 보기, 데이터 관리
  카운트, 원두 폼 향미 고르기. 확장 모션은 라이브러리 토큰을 따르고 reduced-motion은 §3 규칙.
- 수락: 화면별 스크린샷(빈 상태/로딩/접기), axe, 스크롤 예산 1.5 이내 유지
  (`EmptyState`/`Skeleton`이 높이를 키우면 접기로 상쇄).

### R-3. 계약 정합성 마감 + 검증 게이트

- 개정 §4와 코드 최종 대조: 560 캡, CSS 미디어 쿼리 전환, end panel 부재,
  요소 길이 규칙(hug·360 캡·검색 행 채움)이 전 화면에 남아 있는지 grep+실측으로 확인.
- `DESIGN.md` 검증 체크리스트의 Five States 항목이 R-2 결과와 맞는지 확인하고,
  어긋나면 DESIGN 문구를 후속 개정으로 남긴다(같은 커밋에서 DESIGN을 고치지 않는다 —
  증거 → backport 순서를 지킨다).
- `npm run test:e2e` 전체, `npx astryx doctor --built dist` fail 0으로 종료.

## 범위 밖

- iPhone Safari 실기기 QA(한 손 도달, 키보드 가림, safe-area): Phase 8.
- Supabase 실동작 검증(Docker 필요): Phase 5-6 전제.
- 새 화면·새 내비 구조·테마 변경: 이 계획의 변경 클래스를 벗어나므로 포함하지 않는다.

## 종료 조건

- 전역 reduced-motion 킬스위치가 제거되고 앱 소유 컨트롤에 프레스 피드백이 있다.
- 상태 표현 4종이 선별 원칙대로 표면에 적용됐고, 일시 상태에 무거운 패턴이 없다.
- 전체 e2e 통과, axe serious/critical 0, 폭 매트릭스·스크롤 예산 OVER 없음,
  `astryx doctor --built dist` fail 0, 증분별 스크린샷이 `docs/qa/`에 있다.
