# Phase 3 - 도메인 모델·로컬 저장소

선행: Phase 2 · 후속: Phase 4 · 관련: `docs/data-model.md`, `docs/requirements.md` FR-1~FR-9

## 목표

화면이 의존할 도메인 모델, IndexedDB 저장소, 서비스 계층, 향미 카탈로그, 온보딩 시드를 완성하고 단위 테스트로 고정한다.

## 체크리스트

- [ ] `src/models/`: Bean, Recipe, RecipeStep, BrewLog, BrewLogEvent, Tasting, FlavorNote, Equipment, WaterBrand (data-model과 1:1)
- [ ] IndexedDB 스키마 v1: 9개 테이블 미러 + `outbox` + `meta`(커서·설정), 버전 마이그레이션
- [ ] 로컬 저장소 계정 경계: 게스트/계정 식별자로 행을 분리하고 로그아웃 시 다른 계정 행이 보이지 않게 한다(Phase 6에서 검증)
- [ ] `src/repositories/`: CRUD, soft delete(tombstone), `version` 증가, outbox 적재. 컴포넌트는 저장소를 직접 쓰지 않는다
- [ ] `src/services/`: `ParameterService`, `RecipeService`, `LogService`, `OverridesService`, `StatsPipeline`
- [ ] 향미 카탈로그: 9개 카테고리 + 큐레이션 30-50개 세부 향미, 휠 hue, KO/EN 라벨, 순서. hue 확정 시 텍스트 대비(WCAG AA) 자동 검사 포함
- [ ] 온보딩 시드 6종: V60 핫 3·아이스 3, `attribution`/`source_url`, `seed_key` 1회 삽입(멱등)
- [ ] 변수 1개 반복: 부모 스냅샷 상속, `changedVariable`, `changedValue`, `snapshotVersion`
- [ ] 타입드 컬럼과 `changedValue` 원문의 역할 구분(통계는 타입드 컬럼)
- [ ] 아이스: `waterG` 총량, `iceG`, 뜨거운 물 = 총량 - 얼음 계산 유틸
- [ ] 타이머 마감 시각 유틸(감소 카운터 금지)

## 테스트

- [ ] 빈 DB → v1 마이그레이션, 합성 v2 픽스처로 업그레이드 경로 테스트(실제 v2 스키마가 생기면 교체)
- [ ] 새로고침 후 데이터 유지
- [ ] 부모 로그 수정 후 과거 로그 불변
- [ ] 로스터 표기/내 평가 출처 혼합 방지
- [ ] 시드 삽입 멱등(두 번 실행해도 6개)
- [ ] 서비스 단위 테스트: 비율·추출수율·override diff·통계 low-sample
- [ ] outbox 적재·삭제 순서

## 종료 조건

Vitest가 통과하고, 저장소를 통해 쓴 데이터가 새로고침 후에도 남아 있으며, data-model의 불변조건(출처 분리, 스냅샷 불변, tombstone)이 테스트로 증명된다.
