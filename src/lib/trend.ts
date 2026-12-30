import type { Point } from './dial';
import { mealsByDay, mealsTotals, type Meal } from './meal';

export type DayTotal = { day: string; kcal: number; recorded: boolean };

/** Calorias de cada dia, também dos dias sem registos. */
export function dailyKcal(meals: Meal[], days: string[]): DayTotal[] {
  const byDay = mealsByDay(meals);
  return days.map((day) => {
    const list = byDay.get(day);
    return { day, kcal: list ? mealsTotals(list).kcal : 0, recorded: list !== undefined };
  });
}

/**
 * Média dos dias com registos. O dia de hoje ainda vai a meio e baixava a média,
 * por isso só conta quando não há mais nenhum.
 */
export function averageKcal(days: DayTotal[], today: string): number {
  const recorded = days.filter((day) => day.recorded);
  const complete = recorded.filter((day) => day.day !== today);
  const counted = complete.length > 0 ? complete : recorded;
  if (counted.length === 0) return 0;
  return counted.reduce((sum, day) => sum + day.kcal, 0) / counted.length;
}

/** Curva suave que passa por todos os pontos e nunca sobe acima nem desce abaixo deles. */
export function smoothPath(points: Point[]): string {
  'worklet';
  const count = points.length;
  if (count === 0) return 'M0 0';
  const first = points[0];
  let d = `M${first.x.toFixed(1)} ${first.y.toFixed(1)}`;
  if (count === 1) return `${d}L${first.x.toFixed(1)} ${first.y.toFixed(1)}`;

  const slopes: number[] = [];
  for (let i = 1; i < count; i += 1) {
    const width = points[i].x - points[i - 1].x;
    slopes.push(width === 0 ? 0 : (points[i].y - points[i - 1].y) / width);
  }
  const tangents: number[] = [slopes[0]];
  for (let i = 1; i < count - 1; i += 1) {
    const before = slopes[i - 1];
    const after = slopes[i];
    tangents.push(before * after <= 0 ? 0 : (2 * before * after) / (before + after));
  }
  tangents.push(slopes[count - 2]);

  for (let i = 1; i < count; i += 1) {
    const from = points[i - 1];
    const to = points[i];
    const third = (to.x - from.x) / 3;
    d +=
      `C${(from.x + third).toFixed(1)} ${(from.y + tangents[i - 1] * third).toFixed(1)}` +
      ` ${(to.x - third).toFixed(1)} ${(to.y - tangents[i] * third).toFixed(1)}` +
      ` ${to.x.toFixed(1)} ${to.y.toFixed(1)}`;
  }
  return d;
}
