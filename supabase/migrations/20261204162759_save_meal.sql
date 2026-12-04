create function public.save_meal(p_original_text text, p_eaten_at timestamptz, p_items jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_meal_id uuid;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'A refeição precisa de pelo menos um item.';
  end if;

  insert into public.meals (original_text, eaten_at)
  values (coalesce(p_original_text, ''), coalesce(p_eaten_at, now()))
  returning id into v_meal_id;

  insert into public.meal_items
    (meal_id, name, grams, estimated, source, source_food_id, kcal, protein, carbs, fat)
  select v_meal_id, i.name, i.grams, i.estimated, i.source, i.source_food_id, i.kcal, i.protein, i.carbs, i.fat
  from jsonb_to_recordset(p_items) as i(
    name text, grams numeric, estimated boolean, source text, source_food_id text,
    kcal numeric, protein numeric, carbs numeric, fat numeric
  );

  return v_meal_id;
end;
$$;

revoke execute on function public.save_meal(text, timestamptz, jsonb) from public, anon;
grant execute on function public.save_meal(text, timestamptz, jsonb) to authenticated;