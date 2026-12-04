create table public.goals (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  kcal integer not null check (kcal between 0 and 20000),
  protein integer not null check (protein between 0 and 20000),
  carbs integer not null check (carbs between 0 and 20000),
  fat integer not null check (fat between 0 and 20000)
);

alter table public.goals enable row level security;

create policy "goals: o dono lê" on public.goals
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "goals: o dono cria" on public.goals
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "goals: o dono altera" on public.goals
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);