import type { Nutrition } from '../../supabase/functions/_shared/nutrition';
import { mealTitle, mealsByDay, mealsTotals, type Meal } from './meal';

const DAY_MINUTES = 24 * 60;
const WINDOW_MINUTES = 2 * 60;
const MAX_SUGGESTIONS = 3;
const PACE_DAYS = 7;
const MIN_PACE_DAYS = 3;

export type Suggestions = {
  /** 'usual' quando há refeições repetidas a esta hora; 'recent' quando ainda não há hábito. */
  kind: 'usual' | 'recent';
  meals: Meal[];
};

function minutesApart(a: number, b: number): number {
  const apart = Math.abs(a - b);
  return Math.min(apart, DAY_MINUTES - apart);
}

function sameMeal(meal: Meal): string {
  return mealTitle(meal).toLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * Refeições para repetir com um toque. `meals` vem da mais recente para a mais antiga,
 * por isso cada sugestão traz as quantidades da última vez.
 */
export function suggestMeals(meals: Meal[], minute: number): Suggestions {
  const groups = new Map<string, { latest: Meal; times: number }>();
  for (const meal of meals) {
    if (minutesApart(meal.minute, minute) > WINDOW_MINUTES) continue;
    const name = sameMeal(meal);
    const group = groups.get(name);
    if (group) group.times += 1;
    else groups.set(name, { latest: meal, times: 1 });
  }

  const usual = [...groups.values()].filter((group) => group.times > 1).sort((a, b) => b.times - a.times);
  if (usual.length > 0) {
    return { kind: 'usual', meals: usual.slice(0, MAX_SUGGESTIONS).map((group) => group.latest) };
  }

  const recent = new Map<string, Meal>();
  for (const meal of meals) {
    const name = sameMeal(meal);
    if (!recent.has(name)) recent.set(name, meal);
    if (recent.size === MAX_SUGGESTIONS) break;
  }
  return { kind: 'recent', meals: [...recent.values()] };
}

/**
 * Quanto costuma ter comido até esta hora: média dos últimos 7 dias com registos, sem hoje.
 * Devolve null enquanto não houver dias suficientes para a média dizer alguma coisa.
 */
export function usualPace(meals: Meal[], today: string, minute: number): Nutrition | null {
  const days = [...mealsByDay(meals).entries()]
    .filter(([day]) => day < today)
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, PACE_DAYS);
  if (days.length < MIN_PACE_DAYS) return null;

  const total = mealsTotals(days.flatMap(([, list]) => list.filter((meal) => meal.minute <= minute)));
  return {
    kcal: total.kcal / days.length,
    protein: total.protein / days.length,
    carbs: total.carbs / days.length,
    fat: total.fat / days.length,
  };
}
