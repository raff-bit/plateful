import { sumNutrition, type Nutrition } from '../../supabase/functions/_shared/nutrition';
import { lisbonDay, type SavedMeal } from './dayTotals';

export type HistoryDay<M extends SavedMeal> = {
  day: string;
  totals: Nutrition;
  meals: M[];
};

export function historyDays<M extends SavedMeal>(meals: M[], today: string): HistoryDay<M>[] {
  const byDay = new Map<string, M[]>();
  for (const meal of meals) {
    const day = lisbonDay(new Date(meal.eatenAt));
    if (day === today) continue;
    byDay.set(day, [...(byDay.get(day) ?? []), meal]);
  }

  return [...byDay.entries()]
    .map(([day, mealsOfDay]) => ({
      day,
      meals: mealsOfDay,
      totals: sumNutrition(mealsOfDay.flatMap((meal) => meal.items)),
    }))
    .sort((a, b) => b.day.localeCompare(a.day));
}