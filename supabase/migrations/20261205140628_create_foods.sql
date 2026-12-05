create table public.foods (
  code text primary key,
  name text not null,
  search_words text[] not null,
  kcal numeric not null check (kcal >= 0),
  protein numeric not null check (protein >= 0),
  carbs numeric not null check (carbs >= 0),
  fat numeric not null check (fat >= 0)
);

create index foods_search_words_idx on public.foods using gin (search_words);

alter table public.foods enable row level security;

create policy "foods: quem tem sessão lê" on public.foods
  for select to authenticated using (true);