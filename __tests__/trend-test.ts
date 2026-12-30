import { toMeal } from '../src/lib/meal';
import { averageKcal, dailyKcal, smoothPath } from '../src/lib/trend';

function meal(eatenAt: string, kcal: number) {
  return toMeal({
    id: eatenAt,
    eaten_at: eatenAt,
    original_text: 'x',
    meal_items: [
      { name: 'x', grams: 100, estimated: false, source: 'insa', source_food_id: null, kcal, protein: 0, carbs: 0, fat: 0 },
    ],
  });
}

const DAYS = ['2026-12-09', '2026-12-10', '2026-12-11'];

describe('dailyKcal', () => {
  it('soma cada dia e assinala os que não têm registos', () => {
    const meals = [meal('2026-12-11T08:00:00Z', 300), meal('2026-12-09T20:00:00Z', 900), meal('2026-12-09T08:00:00Z', 400)];
    expect(dailyKcal(meals, DAYS)).toEqual([
      { day: '2026-12-09', kcal: 1300, recorded: true },
      { day: '2026-12-10', kcal: 0, recorded: false },
      { day: '2026-12-11', kcal: 300, recorded: true },
    ]);
  });
});

describe('averageKcal', () => {
  const today = '2026-12-11';

  it('ignora os dias sem registos e o dia de hoje, que vai a meio', () => {
    const meals = [meal('2026-12-11T08:00:00Z', 300), meal('2026-12-09T20:00:00Z', 1300)];
    expect(averageKcal(dailyKcal(meals, DAYS), today)).toBe(1300);
  });

  it('usa hoje quando é o único dia com registos', () => {
    expect(averageKcal(dailyKcal([meal('2026-12-11T08:00:00Z', 300)], DAYS), today)).toBe(300);
  });

  it('sem registos é zero', () => {
    expect(averageKcal(dailyKcal([], DAYS), today)).toBe(0);
  });
});

describe('smoothPath', () => {
  it('num pico os pontos de controlo ficam à altura do pico, para a curva não o passar', () => {
    const d = smoothPath([
      { x: 0, y: 30 },
      { x: 30, y: 0 },
      { x: 60, y: 30 },
    ]);
    expect(d).toBe('M0.0 30.0C10.0 20.0 20.0 0.0 30.0 0.0C40.0 0.0 50.0 20.0 60.0 30.0');
  });

  it('aguenta um só ponto e nenhum', () => {
    expect(smoothPath([{ x: 5, y: 5 }])).toBe('M5.0 5.0L5.0 5.0');
    expect(smoothPath([])).toBe('M0 0');
  });
});
