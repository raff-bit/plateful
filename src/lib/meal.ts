import { sumNutrition, type Nutrition } from '../../supabase/functions/_shared/nutrition';
import type { FoodSource, SaveItem } from './draft';
import { lisbonDay, lisbonMinute } from './lisbonTime';

export type MealItem = Nutrition & {
  name: string;
  grams: number;
  estimated: boolean;
  source: FoodSource;
  source_food_id: string | null;
};

export type Meal = {
  /** Identidade no ecrã: não muda quando a refeição passa de "a guardar" a guardada. */
  key: string;
  id: string;
  eatenAt: string;
  /** Dia e minuto do dia em Lisboa, calculados uma vez porque são usados em todo o lado. */
  day: string;
  minute: number;
  originalText: string;
  items: MealItem[];
};

export type MealRecord = {
  id: string;
  eaten_at: string;
  original_text: string;
  meal_items: SaveItem[];
};

/** Texto com que se guarda uma refeição criada sem escrever nada. */
export const MANUAL_TEXT = 'Registo manual';

export function toMeal(record: MealRecord, key = record.id): Meal {
  const eatenAt = new Date(record.eaten_at);
  return {
    key,
    id: record.id,
    eatenAt: record.eaten_at,
    day: lisbonDay(eatenAt),
    minute: lisbonMinute(eatenAt),
    originalText: record.original_text,
    items: record.meal_items.map((item) => ({
      name: item.name,
      grams: Number(item.grams),
      estimated: item.estimated,
      source: item.source,
      source_food_id: item.source_food_id,
      kcal: Number(item.kcal),
      protein: Number(item.protein),
      carbs: Number(item.carbs),
      fat: Number(item.fat),
    })),
  };
}

export function mealTotals(meal: Pick<Meal, 'items'>): Nutrition {
  return sumNutrition(meal.items);
}

export function mealsTotals(meals: Pick<Meal, 'items'>[]): Nutrition {
  return sumNutrition(meals.flatMap((meal) => meal.items));
}

/** O que se escreveu; numa refeição feita à mão, os nomes dos alimentos. */
export function mealTitle(meal: Pick<Meal, 'originalText' | 'items'>): string {
  const text = meal.originalText.trim();
  const title = text === '' || text === MANUAL_TEXT ? meal.items.map((item) => item.name).join(', ') : text;
  return title.charAt(0).toUpperCase() + title.slice(1);
}

export function mealsByDay(meals: Meal[]): Map<string, Meal[]> {
  const days = new Map<string, Meal[]>();
  for (const meal of meals) {
    const list = days.get(meal.day);
    if (list) list.push(meal);
    else days.set(meal.day, [meal]);
  }
  return days;
}

export function newestFirst(meals: Meal[]): Meal[] {
  return [...meals].sort((a, b) => Date.parse(b.eatenAt) - Date.parse(a.eatenAt));
}
