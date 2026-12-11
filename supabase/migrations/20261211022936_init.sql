-- BrewLog v1 schema. Mirrors docs/data-model.md.
-- Local-first clients mirror these tables in IndexedDB; RLS is the
-- authorization boundary. Never trust a client-sent user_id.

create extension if not exists pg_trgm;

-- Shared audit trigger: the server owns updated_at and version.
create or replace function public.touch_row()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  new.version := old.version + 1;
  return new;
end;
$$;

-- ---------------------------------------------------------------
-- beans
-- ---------------------------------------------------------------
create table public.beans (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  roaster text,
  origin text,
  process text,
  roast_level text check (roast_level in
    ('very_light', 'light', 'medium_light', 'medium', 'medium_dark', 'dark', 'very_dark')),
  roast_date date,
  opened_at date,
  bag_size_g numeric check (bag_size_g > 0),
  status text not null default 'active' check (status in ('active', 'finished', 'archived')),
  is_primary boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  version bigint not null default 1
);

create unique index beans_one_primary on public.beans (user_id)
  where is_primary and deleted_at is null;
create unique index beans_identity on public.beans
  (user_id, lower(name), lower(coalesce(roaster, ''))) where deleted_at is null;
create index beans_sync_idx on public.beans (user_id, updated_at);
create index beans_roast_idx on public.beans (user_id, roast_date) where deleted_at is null;
create index beans_name_idx on public.beans (user_id, name) where deleted_at is null;
create index beans_search_idx on public.beans using gin
  ((coalesce(name, '') || ' ' || coalesce(roaster, '') || ' ' || coalesce(origin, '') || ' ' || coalesce(notes, '')) gin_trgm_ops);

-- ---------------------------------------------------------------
-- equipment
-- ---------------------------------------------------------------
create table public.equipment (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type text not null check (type in
    ('grinder', 'dripper', 'filter', 'scale', 'kettle', 'server', 'other')),
  name text not null,
  brand text,
  model text,
  notes text,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  version bigint not null default 1
);

create unique index equipment_one_primary_per_type on public.equipment (user_id, type)
  where is_primary and deleted_at is null;
create index equipment_sync_idx on public.equipment (user_id, updated_at);
create index equipment_search_idx on public.equipment using gin
  ((coalesce(name, '') || ' ' || coalesce(brand, '') || ' ' || coalesce(model, '')) gin_trgm_ops);

-- ---------------------------------------------------------------
-- water_brands
-- ---------------------------------------------------------------
create table public.water_brands (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  tds_ppm numeric check (tds_ppm >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  version bigint not null default 1
);

create unique index water_brands_name on public.water_brands (user_id, lower(name))
  where deleted_at is null;
create index water_brands_sync_idx on public.water_brands (user_id, updated_at);

-- ---------------------------------------------------------------
-- recipes
-- ---------------------------------------------------------------
create table public.recipes (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  brew_method text not null default 'v60' check (brew_method in
    ('v60', 'kalita', 'chemex', 'origami', 'switch', 'aeropress', 'french_press', 'other')),
  dose_g numeric check (dose_g > 0),
  water_g numeric check (water_g > 0),
  brew_ratio numeric generated always as
    (case when dose_g > 0 then round(water_g / dose_g, 2) end) stored,
  target_cup_ml numeric check (target_cup_ml > 0),
  is_iced boolean not null default false,
  ice_g numeric check (ice_g >= 0),
  water_temp_c numeric check (water_temp_c between 0 and 100),
  grinder_id uuid references public.equipment (id) on delete set null,
  grind_setting text,
  grind_unit text check (grind_unit in ('clicks', 'microns', 'setting', 'other')),
  water_brand_id uuid references public.water_brands (id) on delete set null,
  bypass_g numeric check (bypass_g >= 0),
  attribution text,
  source_url text,
  seed_key text,
  parent_recipe_id uuid references public.recipes (id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  version bigint not null default 1,
  constraint recipes_ice_within_water check
    (ice_g is null or (is_iced and water_g is not null and ice_g < water_g))
);

create unique index recipes_seed_once on public.recipes (user_id, seed_key)
  where seed_key is not null and deleted_at is null;
create index recipes_sync_idx on public.recipes (user_id, updated_at);
create index recipes_method_idx on public.recipes (user_id, brew_method)
  where deleted_at is null;
create index recipes_search_idx on public.recipes using gin
  ((coalesce(name, '') || ' ' || coalesce(notes, '')) gin_trgm_ops);

-- ---------------------------------------------------------------
-- recipe_steps
-- ---------------------------------------------------------------
create table public.recipe_steps (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  step_order integer not null check (step_order >= 0),
  title text,
  instruction text,
  target_water_g numeric check (target_water_g >= 0),
  duration_s integer check (duration_s >= 0),
  temperature_c numeric check (temperature_c between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  version bigint not null default 1
);

create unique index recipe_steps_order on public.recipe_steps (recipe_id, step_order)
  where deleted_at is null;
create index recipe_steps_sync_idx on public.recipe_steps (user_id, updated_at);

-- ---------------------------------------------------------------
-- brew_logs
-- ---------------------------------------------------------------
create table public.brew_logs (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  recipe_id uuid references public.recipes (id) on delete set null,
  bean_id uuid references public.beans (id) on delete set null,
  brewed_at timestamptz not null default now(),
  brew_method text not null default 'v60' check (brew_method in
    ('v60', 'kalita', 'chemex', 'origami', 'switch', 'aeropress', 'french_press', 'other')),
  dose_g numeric check (dose_g > 0),
  water_g numeric check (water_g > 0),
  brew_ratio numeric generated always as
    (case when dose_g > 0 then round(water_g / dose_g, 2) end) stored,
  actual_cup_ml numeric check (actual_cup_ml > 0),
  water_temp_c numeric check (water_temp_c between 0 and 100),
  grinder_id uuid references public.equipment (id) on delete set null,
  grind_setting text,
  grind_unit text check (grind_unit in ('clicks', 'microns', 'setting', 'other')),
  water_brand_id uuid references public.water_brands (id) on delete set null,
  brew_time_s integer check (brew_time_s >= 0),
  tds numeric check (tds >= 0),
  extraction_yield numeric check (extraction_yield between 0 and 30),
  rating smallint check (rating between 1 and 5),
  notes text,
  planned_snapshot jsonb,
  snapshot_version smallint not null default 1,
  parent_log_id uuid references public.brew_logs (id) on delete set null,
  changed_variable text check (changed_variable in
    ('none', 'grind', 'dose', 'ratio', 'temperature', 'filter', 'pouring', 'water', 'time', 'other')),
  changed_value text,
  change_note text,
  inherit_snapshot jsonb,
  planned_target_cup_ml numeric check (planned_target_cup_ml > 0),
  is_iced boolean not null default false,
  ice_g numeric check (ice_g is null or (is_iced and water_g is not null and ice_g < water_g)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  version bigint not null default 1
);

create index brew_logs_sync_idx on public.brew_logs (user_id, updated_at);
create index brew_logs_recent_idx on public.brew_logs (user_id, brewed_at desc)
  where deleted_at is null;
create index brew_logs_bean_idx on public.brew_logs (user_id, bean_id) where deleted_at is null;
create index brew_logs_recipe_idx on public.brew_logs (user_id, recipe_id) where deleted_at is null;
create index brew_logs_iced_idx on public.brew_logs (user_id, is_iced, brewed_at desc)
  where deleted_at is null;
create index brew_logs_search_idx on public.brew_logs using gin
  ((coalesce(notes, '') || ' ' || coalesce(changed_value, '')) gin_trgm_ops);

-- ---------------------------------------------------------------
-- brew_log_events (actual pours, for the extraction-flow chart)
-- ---------------------------------------------------------------
create table public.brew_log_events (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  log_id uuid not null references public.brew_logs (id) on delete cascade,
  step_order integer not null check (step_order >= 0),
  poured_at timestamptz not null,
  water_g numeric not null check (water_g >= 0),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  version bigint not null default 1
);

create unique index brew_log_events_order on public.brew_log_events (log_id, step_order)
  where deleted_at is null;
create index brew_log_events_sync_idx on public.brew_log_events (user_id, updated_at);
create index brew_log_events_timeline_idx on public.brew_log_events (log_id, poured_at)
  where deleted_at is null;

-- ---------------------------------------------------------------
-- tastings
-- ---------------------------------------------------------------
create table public.tastings (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  brew_log_id uuid not null references public.brew_logs (id) on delete cascade,
  tasted_at timestamptz not null default now(),
  acidity smallint check (acidity between 1 and 5),
  sweetness smallint check (sweetness between 1 and 5),
  bitterness smallint check (bitterness between 1 and 5),
  body smallint check (body between 1 and 5),
  aroma smallint check (aroma between 1 and 5),
  aftertaste smallint check (aftertaste between 1 and 5),
  overall smallint check (overall between 1 and 5),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  version bigint not null default 1
);

create index tastings_sync_idx on public.tastings (user_id, updated_at);
create index tastings_log_idx on public.tastings (brew_log_id) where deleted_at is null;

-- ---------------------------------------------------------------
-- flavor_notes (roaster label vs user evaluation, never merged)
-- ---------------------------------------------------------------
create table public.flavor_notes (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  bean_id uuid references public.beans (id) on delete cascade,
  tasting_id uuid references public.tastings (id) on delete cascade,
  category_key text not null,
  detail_key text not null,
  source text not null check (source in ('roaster', 'user')),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  version bigint not null default 1,
  constraint flavor_notes_one_owner check (num_nonnulls(bean_id, tasting_id) = 1),
  constraint flavor_notes_tasting_is_user check (tasting_id is null or source = 'user')
);

create unique index flavor_notes_bean_unique on public.flavor_notes
  (bean_id, category_key, detail_key, source) where bean_id is not null and deleted_at is null;
create unique index flavor_notes_tasting_unique on public.flavor_notes
  (tasting_id, category_key, detail_key) where tasting_id is not null and deleted_at is null;
create index flavor_notes_sync_idx on public.flavor_notes (user_id, updated_at);

-- ---------------------------------------------------------------
-- Audit triggers + RLS for every user table.
-- Default deny: anon has no policy at all.
-- ---------------------------------------------------------------
do $$
declare
  tbl text;
  tables text[] := array[
    'beans', 'equipment', 'water_brands', 'recipes', 'recipe_steps',
    'brew_logs', 'brew_log_events', 'tastings', 'flavor_notes'
  ];
begin
  foreach tbl in array tables loop
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.touch_row()',
      tbl || '_touch', tbl);

    execute format('alter table public.%I enable row level security', tbl);

    execute format(
      'create policy %I on public.%I for select to authenticated using (user_id = auth.uid())',
      tbl || '_select', tbl);
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (user_id = auth.uid())',
      tbl || '_insert', tbl);
    execute format(
      'create policy %I on public.%I for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())',
      tbl || '_update', tbl);
    execute format(
      'create policy %I on public.%I for delete to authenticated using (user_id = auth.uid())',
      tbl || '_delete', tbl);
  end loop;
end;
$$;

-- ---------------------------------------------------------------
-- Account deletion. Requires admin rights, so it runs only here,
-- as the function owner, never from the client directly.
-- ---------------------------------------------------------------
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
