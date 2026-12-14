alter table public.recipe_steps
  add column pour_pattern text check (pour_pattern in ('center','circle','spiral','off')),
  add column pour_seconds integer check (pour_seconds is null or (pour_seconds > 0 and duration_s is not null and pour_seconds <= duration_s));
