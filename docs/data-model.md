# BrewLog 데이터 모델

Status: Draft v1 (2026-12-10)
Source: `docs/requirements.md`, `docs/plans/2026-12-10-implementation-plan.md`, `DESIGN.md`, `docs/ui/cross-check.html`
Backend: Supabase Postgres + Auth. 로컬 작업 저장소는 IndexedDB이며 이 스키마를 미러링한다.

## 1. 설계 원칙

- **로컬 우선 미러:** IndexedDB가 작업 저장소, Postgres가 계정 영구 저장소다. 두 저장소는 같은 논리 스키마(테이블 이름, 컬럼, ID)를 공유하고 repositories 뒤에서만 접근한다.
- **클라이언트 생성 ID:** 모든 행의 PK는 클라이언트가 만든 UUIDv7(시간 정렬)이다. 게스트 마이그레이션과 재시도가 멱등해진다.
- **공통 감사 컬럼:** 모든 사용자 데이터 테이블은 `user_id`, `created_at`, `updated_at`, `deleted_at`, `version`을 갖는다.
- **소프트 삭제(tombstone):** 삭제는 `deleted_at` 설정으로 동기화하고, 보존 기간 이후 정리는 후속 작업이다.
- **낙관적 동시성:** `version`은 서버 트리거가 증가시킨다. 클라이언트는 `where version = <기대값>`으로 갱신하며 0행이면 충돌로 표면화한다.
- **서버 시각 권위:** pull 커서는 서버가 설정한 `updated_at`을 쓴다. 기기 시계 오차가 동기화 순서를 깨지 않게 한다.
- **RLS가 권한 경계:** `user_id = auth.uid()` 정책으로 소유권을 강제한다. 클라이언트가 보낸 `user_id`를 신뢰하지 않고 insert 기본값을 `auth.uid()`로 둔다.
- **계획값과 결과값 분리:** Recipe는 의도값, BrewLog는 실제 결과값을 소유한다. 로그는 저장 시점의 레시피 스냅샷을 불변으로 보관해 planned → actual 조용한 승격을 막는다.
- **향미 출처 분리:** 향미 노트는 `source`(roaster 표기 vs user 평가)를 가지며 두 출처는 한 목록에 합치지 않는다.
- **정적 카탈로그는 DB 밖:** 향미 카테고리/세부 향미의 이름·색상·순서는 앱의 상수 카탈로그가 소유한다. DB에는 안정적인 `category_key`/`detail_key`만 저장해 테마·i18n 변경이 데이터 마이그레이션을 만들지 않게 한다.

## 2. 엔터티 개요

```mermaid
erDiagram
    AUTH_USERS ||--o{ BEANS : owns
    AUTH_USERS ||--o{ EQUIPMENT : owns
    AUTH_USERS ||--o{ WATER_BRANDS : owns
    AUTH_USERS ||--o{ RECIPES : owns
    AUTH_USERS ||--o{ BREW_LOGS : owns
    RECIPES ||--o{ RECIPE_STEPS : has
    RECIPES ||--o{ RECIPES : parent_of
    BEANS ||--o{ BREW_LOGS : used_in
    RECIPES ||--o{ BREW_LOGS : planned_from
    BREW_LOGS ||--o{ TASTINGS : tasted_as
    BREW_LOGS ||--o{ BREW_LOG_EVENTS : has
    BREW_LOGS ||--o{ BREW_LOGS : parent_of
    EQUIPMENT ||--o{ RECIPES : grinder_for
    EQUIPMENT ||--o{ BREW_LOGS : grinder_used
    WATER_BRANDS ||--o{ RECIPES : default_water
    WATER_BRANDS ||--o{ BREW_LOGS : actual_water
    BEANS ||--o{ FLAVOR_NOTES : has
    TASTINGS ||--o{ FLAVOR_NOTES : has
```

테이블 9개: `beans`, `equipment`, `water_brands`, `recipes`, `recipe_steps`, `brew_logs`, `brew_log_events`, `tastings`, `flavor_notes`.

## 3. 공통 규칙

### 3.1 감사 컬럼 (모든 사용자 데이터 테이블)

```sql
id         uuid primary key,                          -- 클라이언트 생성 UUIDv7
user_id    uuid not null references auth.users(id) on delete cascade,
created_at timestamptz not null default now(),
updated_at timestamptz not null default now(),          -- 서버가 설정
deleted_at timestamptz,                                -- tombstone
version    bigint not null default 1                    -- 낙관적 동시성
```

- **로컬 미러의 예외:** IndexedDB에서는 게스트 행의 `user_id`가 nullable이고 `local_owner_id`(기기/게스트 식별자)로 소유한다. push 시 `user_id`를 보내지 않아 서버 기본값 `auth.uid()`를 받고, 마이그레이션이 성공하면 로컬 행의 `user_id`를 계정 id로 다시 쓴다. 서버 스키마는 위 정의(NOT NULL)를 유지한다.

### 3.2 version / updated_at 트리거

```sql
create or replace function public.touch_row()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  new.version := old.version + 1;
  return new;
end $$;

-- 각 테이블: create trigger <table>_touch before update on <table>
--   for each row execute function public.touch_row();
```

- 클라이언트가 보낸 `version`/`updated_at`은 update 시 무시된다.
- insert 시에는 클라이언트 값이 아니라 기본값(`now()`, `1`)을 쓴다.

### 3.3 RLS 템플릿 (테이블마다)

```sql
alter table public.<table> enable row level security;

-- 명령별 정책(감사 가능성 우선). 모두 authenticated에게만 적용되고 anon은 거부된다.
create policy <table>_select on public.<table> for select to authenticated
  using (user_id = auth.uid());
create policy <table>_insert on public.<table> for insert to authenticated
  with check (user_id = auth.uid());
create policy <table>_update on public.<table> for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy <table>_delete on public.<table> for delete to authenticated
  using (user_id = auth.uid());

create index <table>_sync_idx on public.<table> (user_id, updated_at);
```

- `anon` 역할에는 어떤 정책도 주지 않는다(기본 거부).
- insert에서 `user_id`를 보내지 않아도 되도록 컬럼 기본값을 `auth.uid()`로 둔다: `user_id uuid not null default auth.uid() references auth.users(id) on delete cascade`.
- 모든 테이블은 **두 계정**으로 검증한다: A가 B의 행을 읽거나 수정할 수 없어야 한다.

### 3.4 열거형

Postgres enum 대신 `text` + `check`를 쓴다. 값 추가가 `ALTER TYPE` 없이 마이그레이션 한 줄로 끝나고, 클라이언트 TypeScript 유니온과 직접 대응한다.

### 3.5 확장

```sql
create extension if not exists pg_trgm;
```

- 한국어는 기본 Postgres FTS 토크나이저가 형태소를 나누지 못하므로, 검색은 `pg_trgm` trigram GIN 인덱스로 `ILIKE '%q%'`를 받친다. 영어·코드 식별자도 같은 인덱스로 동작한다.

## 4. 테이블 정의

### 4.1 `beans` - 원두 재고

```sql
create table public.beans (
  id            uuid primary key,
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name          text not null,
  roaster       text,
  origin        text,
  process       text,                                  -- washed, natural, honey, anaerobic ...
  roast_level   text check (roast_level in
                  ('very_light','light','medium_light','medium','medium_dark','dark','very_dark')),
  roast_date    date,                                  -- rest/degassing 계산 기준
  opened_at     date,
  bag_size_g    numeric check (bag_size_g > 0),
  status        text not null default 'active' check (status in ('active','finished','archived')),
  is_primary    boolean not null default false,
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz,
  version       bigint not null default 1
);

create unique index beans_one_primary on public.beans (user_id)
  where is_primary and deleted_at is null;
create index beans_sync_idx on public.beans (user_id, updated_at);
create index beans_roast_idx on public.beans (user_id, roast_date) where deleted_at is null;
create index beans_name_idx on public.beans (user_id, name) where deleted_at is null;
create unique index beans_identity on public.beans
  (user_id, lower(name), lower(coalesce(roaster, ''))) where deleted_at is null;
create index beans_search_idx on public.beans using gin
  ((coalesce(name, '') || ' ' || coalesce(roaster, '') || ' ' || coalesce(origin, '') || ' ' || coalesce(notes, '')) gin_trgm_ops);
```

- `is_primary`는 사용자당 1개만(부분 유니크 인덱스).
- D-day/degassing은 `roast_date`에서 계산하며 저장하지 않는다.

### 4.2 `equipment` - 그라인더·드리퍼·필터 등

```sql
create table public.equipment (
  id            uuid primary key,
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type          text not null check (type in
                  ('grinder','dripper','filter','scale','kettle','server','other')),
  name          text not null,
  brand         text,
  model         text,
  notes         text,
  is_primary    boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz,
  version       bigint not null default 1
);

create unique index equipment_one_primary_per_type on public.equipment (user_id, type)
  where is_primary and deleted_at is null;
create index equipment_sync_idx on public.equipment (user_id, updated_at);
```

- 그라인더 세팅 자체는 장비가 아니라 레시피/로그에 둔다(클릭/마이크론은 brew context에 속한다).

### 4.3 `water_brands` - 물 브랜드

```sql
create table public.water_brands (
  id            uuid primary key,
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name          text not null,
  tds_ppm       numeric check (tds_ppm >= 0),
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz,
  version       bigint not null default 1
);

create unique index water_brands_name on public.water_brands (user_id, lower(name))
  where deleted_at is null;
create index water_brands_sync_idx on public.water_brands (user_id, updated_at);
```

- Recipe는 기본 물 브랜드를, BrewLog는 실제 사용한 물 브랜드를 참조한다.

### 4.4 `recipes` - 레시피(의도값)

```sql
create table public.recipes (
  id                uuid primary key,
  user_id           uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name              text not null,
  brew_method       text not null default 'v60' check (brew_method in
                      ('v60','kalita','chemex','origami','switch','aeropress','french_press','other')),
  dose_g            numeric check (dose_g > 0),
  water_g           numeric check (water_g > 0),       -- 총량(아이스면 얼음 포함)
  brew_ratio        numeric generated always as
                      (case when dose_g > 0 then round(water_g / dose_g, 2) end) stored,
  target_cup_ml     numeric check (target_cup_ml > 0),
  is_iced           boolean not null default false,
  ice_g             numeric check (ice_g >= 0),        -- water_g의 일부
  water_temp_c      numeric check (water_temp_c between 0 and 100),
  grinder_id        uuid references public.equipment(id) on delete set null,
  grind_setting     text,
  grind_unit        text check (grind_unit in ('clicks','microns','setting','other')),
  water_brand_id    uuid references public.water_brands(id) on delete set null,
  bypass_g          numeric check (bypass_g >= 0),
  attribution       text,                              -- 예: 'James Hoffmann', 'Tetsu Kasuya 4:6'
  source_url        text,                              -- 레시피 원문(검증용)
  seed_key          text,                              -- 온보딩 시드 식별자(예: 'hot-hoffmann')
  parent_recipe_id  uuid references public.recipes(id) on delete set null,
  notes             text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  deleted_at        timestamptz,
  version           bigint not null default 1,
  constraint recipes_ice_within_water check
    (ice_g is null or (is_iced and water_g is not null and ice_g < water_g))
);

create unique index recipes_seed_once on public.recipes (user_id, seed_key)
  where seed_key is not null and deleted_at is null;
create index recipes_sync_idx on public.recipes (user_id, updated_at);
create index recipes_method_idx on public.recipes (user_id, brew_method) where deleted_at is null;
```

- `brew_ratio`는 `water_g / dose_g`의 생성 컬럼이다. 두 값을 따로 저장해 드리프트하지 않게 한다.
- 아이스 레시피: `water_g`는 총량, 뜨거운 물은 `water_g - ice_g`. UI/계산 유틸이 이 불변식을 소유한다.
- 온보딩 6종(V60 핫 3·아이스 3)은 앱의 상수 템플릿이며, 사용자가 처음 열 때 이 테이블에 편집 가능한 사본으로 insert된다(`seed_key`로 1회 제한, `attribution`/`source_url` 유지).

### 4.5 `recipe_steps` - 레시피 단계

```sql
create table public.recipe_steps (
  id              uuid primary key,
  user_id         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  recipe_id       uuid not null references public.recipes(id) on delete cascade,
  step_order      integer not null check (step_order >= 0),
  title           text,
  instruction     text,
  target_water_g  numeric check (target_water_g >= 0), -- 누적 목표량
  duration_s      integer check (duration_s >= 0),
  temperature_c   numeric check (temperature_c between 0 and 100),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  deleted_at      timestamptz,
  version         bigint not null default 1
);

create unique index recipe_steps_order on public.recipe_steps (recipe_id, step_order)
  where deleted_at is null;
create index recipe_steps_sync_idx on public.recipe_steps (user_id, updated_at);
```

- 단계 순서는 `step_order`로 결정적이다. form/detail/timer 모두 같은 정렬 헬퍼를 쓴다.
- 부분 유니크 인덱스 덕분에 tombstone된 단계는 같은 순번의 새 단계를 막지 않는다.

### 4.6 `brew_logs` - 브루 기록(결과값)

```sql
create table public.brew_logs (
  id                uuid primary key,
  user_id           uuid not null default auth.uid() references auth.users(id) on delete cascade,
  recipe_id         uuid references public.recipes(id) on delete set null,
  bean_id           uuid references public.beans(id) on delete set null,
  brewed_at         timestamptz not null default now(),
  brew_method       text not null default 'v60' check (brew_method in
                      ('v60','kalita','chemex','origami','switch','aeropress','french_press','other')),
  dose_g            numeric check (dose_g > 0),
  water_g           numeric check (water_g > 0),
  brew_ratio        numeric generated always as
                      (case when dose_g > 0 then round(water_g / dose_g, 2) end) stored,
  actual_cup_ml     numeric check (actual_cup_ml > 0),
  water_temp_c      numeric check (water_temp_c between 0 and 100),
  grinder_id        uuid references public.equipment(id) on delete set null,
  grind_setting     text,
  grind_unit        text check (grind_unit in ('clicks','microns','setting','other')),
  water_brand_id    uuid references public.water_brands(id) on delete set null,
  brew_time_s       integer check (brew_time_s >= 0),
  tds               numeric check (tds >= 0),
  extraction_yield  numeric check (extraction_yield between 0 and 30),
  rating            smallint check (rating between 1 and 5),
  notes             text,
  planned_snapshot  jsonb,                             -- 저장 시점 레시피+단계의 불변 복사본
  parent_log_id     uuid references public.brew_logs(id) on delete set null,
  changed_variable  text check (changed_variable in
                      ('none','grind','dose','ratio','temperature','filter','pouring','water','time','other')),
  change_note       text,
  changed_value     text,                              -- 바꾼 변수의 원문 입력 (통계는 타입 컬럼 사용)
  inherit_snapshot  jsonb,                             -- 반복 시 상속 원본(불변)
  planned_target_cup_ml numeric check (planned_target_cup_ml > 0),
  is_iced           boolean not null default false,
  ice_g             numeric check (ice_g is null or (is_iced and water_g is not null and ice_g < water_g)),
  snapshot_version  smallint not null default 1,       -- planned_snapshot 스키마 버전
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  deleted_at        timestamptz,
  version           bigint not null default 1
);

create index brew_logs_sync_idx on public.brew_logs (user_id, updated_at);
create index brew_logs_recent_idx on public.brew_logs (user_id, brewed_at desc) where deleted_at is null;
create index brew_logs_bean_idx on public.brew_logs (user_id, bean_id) where deleted_at is null;
create index brew_logs_recipe_idx on public.brew_logs (user_id, recipe_id) where deleted_at is null;
create index brew_logs_iced_idx on public.brew_logs (user_id, is_iced, brewed_at desc) where deleted_at is null;
create index brew_logs_search_idx on public.brew_logs using gin
  ((coalesce(notes, '') || ' ' || coalesce(changed_value, '')) gin_trgm_ops);
```

- **planned vs actual:** `planned_snapshot`은 로그 저장 시점의 레시피 이름·파라미터·단계를 복사한다. 실제 값은 별도 컬럼(`dose_g`, `water_g`, `actual_cup_ml`, `tds` ...)에 기록한다. Override diff는 스냅샷과 실제 컬럼을 비교해 계산하며, 스냅샷을 절대 수정하지 않는다.
- **변수 1개 반복:** `parent_log_id` + `changed_variable`(+ 선택적 `change_note`). 나머지 값은 이전 로그에서 복사되어 새 행에 고정되므로 부모를 나중에 수정해도 과거 로그가 바뀌지 않는다. `changed_variable = 'none'`은 의도적인 동일 조건 재현이다.
- quick log는 나머지 컬럼이 모두 nullable이므로 핵심 값만으로 저장할 수 있다.
- `planned_snapshot` 형태:

```jsonc
{
  "recipeId": "...", "name": "Hoffmann V60",
  "doseG": 30, "waterG": 500, "waterTempC": 100,
  "grinderId": "...", "grindSetting": "22 clicks", "waterBrandId": "...",
  "steps": [{"order": 0, "title": "Bloom", "targetWaterG": 60, "durationS": 45}]
}
```

### 4.7 `tastings` - 감각 평가

```sql
create table public.tastings (
  id            uuid primary key,
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  brew_log_id   uuid not null references public.brew_logs(id) on delete cascade,
  tasted_at     timestamptz not null default now(),
  acidity       smallint check (acidity between 1 and 5),
  sweetness     smallint check (sweetness between 1 and 5),
  bitterness    smallint check (bitterness between 1 and 5),
  body          smallint check (body between 1 and 5),
  aroma         smallint check (aroma between 1 and 5),
  aftertaste    smallint check (aftertaste between 1 and 5),
  overall       smallint check (overall between 1 and 5),
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz,
  version       bigint not null default 1
);

create index tastings_sync_idx on public.tastings (user_id, updated_at);
create index tastings_log_idx on public.tastings (brew_log_id) where deleted_at is null;
```

- 한 로그에 여러 테이스팅(시간에 따라 식어가는 컵)이 가능하도록 1:N이다.
- 5점 척도(1-5)는 UI의 감각 어휘와 연결된다.

### 4.8 `flavor_notes` - 향미 노트(출처 분리)

```sql
create table public.flavor_notes (
  id           uuid primary key,
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  bean_id      uuid references public.beans(id) on delete cascade,
  tasting_id   uuid references public.tastings(id) on delete cascade,
  category_key text not null,                          -- 예: 'fruity' (앱 카탈로그가 이름·색상 소유)
  detail_key   text not null,                          -- 예: 'lemon'
  source       text not null check (source in ('roaster','user')),
  position     integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  deleted_at   timestamptz,
  version      bigint not null default 1,
  constraint flavor_notes_one_owner check (num_nonnulls(bean_id, tasting_id) = 1),
  constraint flavor_notes_tasting_is_user check (tasting_id is null or source = 'user')
);

create unique index flavor_notes_bean_unique on public.flavor_notes
  (bean_id, category_key, detail_key, source) where bean_id is not null and deleted_at is null;
create unique index flavor_notes_tasting_unique on public.flavor_notes
  (tasting_id, category_key, detail_key) where tasting_id is not null and deleted_at is null;
create index flavor_notes_sync_idx on public.flavor_notes (user_id, updated_at);
```

- **출처 분리:** 로스터 표기 향미(`source = 'roaster'`, 원두에만)와 내 평가(`source = 'user'`)는 같은 목록에 섞지 않는다. 테이스팅 화면은 원두의 로스터 노트를 읽기 전용 그룹으로, 테이스팅 노트를 내 평가 그룹으로 보여준다.
- 테이스팅 노트는 항상 사용자 평가다(로스터 노트를 복사하지 않는다).
- 색상은 저장하지 않는다. 앱의 정적 향미 카탈로그(`category_key` → label/color/order)가 테마·i18n을 소유한다.

### 4.9 `brew_log_events` - 실제 푸어 이벤트

```sql
create table public.brew_log_events (
  id          uuid primary key,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  log_id      uuid not null references public.brew_logs(id) on delete cascade,
  step_order  integer not null check (step_order >= 0),
  poured_at   timestamptz not null,
  water_g     numeric not null check (water_g >= 0),   -- 누적 물량
  note        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  version     bigint not null default 1
);

create unique index brew_log_events_order on public.brew_log_events (log_id, step_order)
  where deleted_at is null;
create index brew_log_events_sync_idx on public.brew_log_events (user_id, updated_at);
create index brew_log_events_timeline_idx on public.brew_log_events (log_id, poured_at)
  where deleted_at is null;
```

- Log 상세의 "추출 흐름" 차트는 이 이벤트로 그린다. 이벤트가 없으면 `planned_snapshot.steps` 기반 계획 흐름만 표시하고 "실제 기록 없음"이라고 말한다.
- Quick Log에서 단계별 푸어 타이머를 쓰면 자동 기록하고, 수동 입력은 선택이다.

## 5. 인덱스 요약

| 목적 | 인덱스 |
|---|---|
| 동기화 pull (`updated_at > cursor`) | 각 테이블 `(user_id, updated_at)` |
| 최근 브루 목록 | `brew_logs (user_id, brewed_at desc) where deleted_at is null` |
| 원두/레시피별 통계 | `brew_logs (user_id, bean_id)`, `(user_id, recipe_id)` |
| 단일 primary 원두/장비 | 부분 유니크 인덱스 |
| 단계 순서 | `recipe_steps (recipe_id, step_order) where deleted_at is null` |
| 향미 통계 | 필요 시 `flavor_notes (category_key, detail_key)` 또는 materialized view(후속) |
| 검색 (한국어 부분 문자열) | `pg_trgm` GIN: `beans`, `brew_logs` (recipes/equipment는 확장 시) |
| 원두 정렬·중복 방지 | `beans (user_id, roast_date)`, `(user_id, name)`, identity 유니크 |
| 푸어 타임라인 | `brew_log_events (log_id, poured_at)` |

## 6. 동기화 계약

- **push:** outbox의 변경을 `upsert`(충돌 키 `id`)로 보낸다. update는 `version` 조건을 붙이고 0행이면 충돌로 기록한다.
- **pull:** `select * from <table> where user_id = auth.uid() and updated_at > <cursor> order by updated_at`. 테이블별 커서를 로컬에 저장한다.
- **충돌:** append-only 개념의 테이스팅/로그는 양쪽 보존, 수정 가능 항목(bean, recipe, equipment, water brand, flavor note)은 사용자 선택(로컬 유지 / 서버 유지 / 둘 다).
- **tombstone:** `deleted_at`이 설정된 행도 pull에 포함되고 클라이언트가 로컬에서 제거한다.
- **게스트 마이그레이션:** 로그인 후 로컬 행을 그대로 upsert(같은 ID·`user_id`는 서버 기본값)한다. 미리보기 → 확인 → 멱등 실행, 실패 시 로컬 보존.
- **Realtime:** MVP에서 사용하지 않는다.

## 7. 계정 삭제 · 백업

### 7.1 계정 삭제 RPC

Auth 사용자 삭제는 관리자 권한이 필요하므로 `security definer` 함수로만 수행한다.

```sql
create or replace function public.delete_own_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from auth.users where id = auth.uid();
end $$;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
```

- 모든 데이터 테이블은 `auth.users(id) on delete cascade`이므로 계정 삭제 시 함께 삭제된다.
- 클라이언트는 삭제 전에 JSON 내보내기를 제안하고 명시적 확인을 받는다.

### 7.2 JSON 백업

- 내보내기: `{ "schemaVersion": 1, "exportedAt": "...", "tables": { "beans": [...], "recipes": [...], ... } }`
- 가져오기: 파싱·검증 → 테이블별 개수/충돌 미리보기 → 확인 → 트랜잭션 내 upsert.
- `schemaVersion`이 다르면 마이그레이션 함수를 거친다. 알 수 없는 상위 버전은 거부한다.

## 8. 요구 사항 추적

| 요구 사항 | 구현 |
|---|---|
| FR-1 브루 기록 | `brew_logs`, `brew_log_events`, `tastings` |
| FR-2 레시피 설계 | `recipes`, `recipe_steps`, 온보딩 시드(`seed_key`) |
| FR-3 타이머 | `recipe_steps.duration_s`, `target_water_g` (타이머 자체는 클라이언트 상태) |
| FR-4 원두 관리 | `beans` |
| FR-5 향미 선택 | `flavor_notes` (`source` 분리), 정적 카탈로그 |
| FR-6 변수 1개 반복 | `brew_logs.parent_log_id`, `changed_variable`, `planned_snapshot` |
| FR-7 장비 관리 | `equipment` |
| FR-8 통계/인사이트 | `brew_logs` 파생 쿼리(저장 없음) |
| FR-9 비교 | `brew_logs`, `tastings`, `flavor_notes` 조회 |
| FR-10~FR-12 계정·동기화 | `auth.users`, RLS, §6 |
| FR-13 내보내기/가져오기 | §7.2 |
| FR-14 계정 삭제 | §7.1 |
| DR-11 향미 출처 | `flavor_notes.source`, 제약조건 |
| DR-12 변수 1개 | `brew_logs` 반복 컬럼 |
| DR-13 온보딩 | `recipes.seed_key`, `attribution`, `source_url` |
| SR-3 데이터 모델 | 공통 감사 컬럼 |
| SR-4 권한 | RLS 템플릿 |

## 9. 미결 사항

- 아이스 레시피의 `water_g` 의미를 "총량(얼음 포함)"으로 고정했다. UI가 뜨거운 물 양을 보여줄 때 `water_g - ice_g`를 계산해야 한다.
- `flavor_notes.bean_id` cascade는 원두 삭제 시 향미 노트도 지운다. 원두는 소프트 삭제가 기본이므로 실제 cascade는 계정/하드 삭제에서만 일어난다.
- 통계용 materialized view는 데이터가 쌓인 뒤 필요할 때 추가한다.
- 온보딩 시드는 코드 상수 템플릿으로 두고, DB seed.sql에는 전역 참조 데이터(향미 카탈로그 등)가 필요해질 때만 넣는다.

## 10. 교차검증 반영 기록 (2026-12-10)

`docs/ui/cross-check.html`의 21건에 대한 결정. 원칙: "DB 보완" 요청에 따라 UI가 드러낸 실제 격차는 DB에 추가하고, DB가 이미 더 풍부한 항목은 컬럼을 지우지 않고 UI 후속 과제로 남긴다.

| ID | 결정 | 변경 / 후속 |
|---|---|---|
| CC-01 | UI 기준 | `brew_log_events` 추가 (§4.9) |
| CC-02 | UI 기준 | `brew_logs.is_iced`, `ice_g` 추가 |
| CC-03 | UI 기준 | `brew_logs.planned_target_cup_ml` 추가 |
| CC-04 | DB 기준 (DB 변경 없음) | 물 브랜드 관리 UI를 Settings/Equipment에 추가하는 후속 과제 |
| CC-05 | UI 기준 + 타입 컬럼 유지 | `brew_logs.changed_value` 추가(원문 보존). 통계는 타입 컬럼 사용 |
| CC-06 | UI 기준 | `pg_trgm` GIN, 원두 정렬 인덱스. "최근 사용"은 집계 조회 |
| CC-07 | UI 기준 | `beans_identity` 부분 유니크 인덱스 |
| CC-08 | UI 기준 | `brew_logs.snapshot_version` 추가. 스냅샷 스키마는 §4.6 예시를 v1로 고정 |
| CC-09 | UI 기준 | `brew_logs.inherit_snapshot` 추가 |
| CC-10 | CC-02에 포함 | Quick Log 얼음 입력은 UI 후속 |
| CC-11~CC-16 | DB 유지 | UI 후속: 단계별 수온, 레시피 계보, 물 TDS, 테이스팅 시각, 향미 순서, 평점 라벨 구분 |
| CC-17~CC-21 | 의도적 | 변경 없음 (클라이언트/Auth 소유) |

남은 후속 작업: 물 브랜드 관리 화면, Quick Log의 아이스 입력, 낮음 항목의 UI 노출. DB 스키마는 이 문서를 v1 기준으로 한다.
