create table public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  eaten_at timestamptz not null default now(),
  original_text text not null default '',
  created_at timestamptz not null default now()
);

create table public.meal_items (
  id uuid primary key default gen_random_uuid(),
  meal_id uuid not null references public.meals (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  grams numeric not null check (grams > 0 and grams <= 5000),
  estimated boolean not null default false,
  source text not null check (source in ('usda', 'insa', 'manual')),
  source_food_id text,
  kcal numeric not null check (kcal >= 0),
  protein numeric not null check (protein >= 0),
  carbs numeric not null check (carbs >= 0),
  fat numeric not null check (fat >= 0)
);

create index meals_user_eaten_at_idx on public.meals (user_id, eaten_at);
create index meal_items_meal_id_idx on public.meal_items (meal_id);

alter table public.meals enable row level security;
alter table public.meal_items enable row level security;

create policy "meals: o dono lê" on public.meals
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "meals: o dono cria" on public.meals
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "meals: o dono apaga" on public.meals
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "items: o dono lê" on public.meal_items
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "items: o dono cria, só nas suas refeições" on public.meal_items
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.meals m where m.id = meal_id and m.user_id = (select auth.uid()))
  );
create policy "items: o dono apaga" on public.meal_items
  for delete to authenticated using ((select auth.uid()) = user_id);