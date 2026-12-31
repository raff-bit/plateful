import type { SaveItem } from './draft';
import { toMeal, type Meal } from './meal';
import { supabase } from './supabase';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Dias que a app mostra, contando com hoje. */
export const DAYS_SHOWN = 50;

export async function saveMeal(originalText: string, eatenAt: string, items: SaveItem[]): Promise<string> {
  const { data, error } = await supabase.rpc('save_meal', {
    p_original_text: originalText,
    p_eaten_at: eatenAt,
    p_items: items,
  });
  if (error) throw error;
  return data as string;
}

/** Refeições dos últimos dias, da mais recente para a mais antiga. */
export async function fetchMeals(): Promise<Meal[]> {
  const since = new Date(Date.now() - DAYS_SHOWN * DAY_MS);
  const { data, error } = await supabase
    .from('meals')
    .select(
      'id, eaten_at, original_text, meal_items(name, grams, estimated, source, source_food_id, kcal, protein, carbs, fat)',
    )
    .gte('eaten_at', since.toISOString())
    .order('eaten_at', { ascending: false });
  if (error) throw error;
  return data.map((record) => toMeal(record));
}

export async function deleteMeal(id: string): Promise<void> {
  const { error } = await supabase.from('meals').delete().eq('id', id);
  if (error) throw error;
}
