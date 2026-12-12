create table public.weights (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  kg numeric(4, 1) not null check (kg between 20 and 400),
  primary key (user_id, day)
);

alter table public.weights enable row level security;

create policy "weights: o dono lê" on public.weights
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "weights: o dono cria" on public.weights
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "weights: o dono altera" on public.weights
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "weights: o dono apaga" on public.weights
  for delete to authenticated using ((select auth.uid()) = user_id);