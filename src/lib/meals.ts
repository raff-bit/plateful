import { supabase } from './supabase';
import { toSaveItems, type DraftItem } from './draft';
import { lisbonDay, type SavedMeal } from './dayTotals';
import type { Nutrition } from '../../supabase/functions/_shared/nutrition';

export type MealOfDay = SavedMeal & {
  id: string;
  originalText: string;
  items: (Nutrition & { name: string })[];
};

const LOOKBACK_MS = 36 * 60 * 60 * 1000;

export async function saveMeal(originalText: string, items: DraftItem[]): Promise<void> {
  const { error } = await supabase.rpc('save_meal', {
    p_original_text: originalText,
    p_eaten_at: new Date().toISOString(),
    p_items: toSaveItems(items),
  });
  if (error) throw error;
}

export async function fetchTodayMeals(): Promise<MealOfDay[]> {
  const since = new Date(Date.now() - LOOKBACK_MS).toISOString();
  const { data, error } = await supabase
    .from('meals')
    .select('id, eaten_at, original_text, meal_items(name, kcal, protein, carbs, fat)')
    .gte('eaten_at', since)
    .order('eaten_at', { ascending: false });
  if (error) throw error;

  const today = lisbonDay(new Date());
  return data
    .map((meal) => ({
      id: meal.id,
      eatenAt: meal.eaten_at,
      originalText: meal.original_text,
      items: meal.meal_items,
    }))
    .filter((meal) => lisbonDay(new Date(meal.eatenAt)) === today);
}

export async function deleteMeal(id: string): Promise<void> {
  const { error } = await supabase.from('meals').delete().eq('id', id);
  if (error) throw error;
}