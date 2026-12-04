import { sumNutrition, type Nutrition } from '../../supabase/functions/_shared/nutrition';

export type SavedMeal = { eatenAt: string; items: Nutrition[] };

const lisbonDateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Lisbon',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function lisbonDay(instant: Date): string {
  return lisbonDateFormat.format(instant);
}

export function dayTotals(meals: SavedMeal[], day: string): Nutrition {
  const itemsOfDay = meals
    .filter((meal) => lisbonDay(new Date(meal.eatenAt)) === day)
    .flatMap((meal) => meal.items);
  return sumNutrition(itemsOfDay);
}