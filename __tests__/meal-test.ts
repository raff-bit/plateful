import { mealTitle, mealTotals, mealsByDay, newestFirst, toMeal } from '../src/lib/meal';

const egg = {
  name: 'ovo',
  grams: 100,
  estimated: false,
  source: 'insa' as const,
  source_food_id: '12',
  kcal: 143,
  protein: 12.6,
  carbs: 0.7,
  fat: 9.5,
};

function meal(eatenAt: string, text = '1 ovo', items = [egg]) {
  return toMeal({ id: eatenAt, eaten_at: eatenAt, original_text: text, meal_items: items });
}

describe('toMeal', () => {
  it('calcula o dia e a hora em Lisboa', () => {
    expect(meal('2026-07-01T23:30:00Z')).toMatchObject({ day: '2026-07-02', minute: 30 });
  });

  it('passa a número o que a base de dados devolver como texto', () => {
    const text = { ...egg, kcal: '143.5' as unknown as number };
    expect(mealTotals(meal('2026-12-10T08:00:00Z', '1 ovo', [text])).kcal).toBeCloseTo(143.5);
  });
});

describe('mealTitle', () => {
  it('mostra o que se escreveu, com maiúscula', () => {
    expect(mealTitle(meal('2026-12-10T08:00:00Z', '2 ovos e torrada'))).toBe('2 ovos e torrada');
    expect(mealTitle(meal('2026-12-10T08:00:00Z', 'sopa'))).toBe('Sopa');
  });

  it('num registo feito à mão mostra os alimentos', () => {
    const items = [egg, { ...egg, name: 'pão' }];
    expect(mealTitle(meal('2026-12-10T08:00:00Z', 'Registo manual', items))).toBe('Ovo, pão');
  });
});

describe('mealsByDay', () => {
  it('junta por dia de Lisboa e mantém a ordem dentro do dia', () => {
    const days = mealsByDay([
      meal('2026-12-10T20:00:00Z', 'jantar'),
      meal('2026-12-10T08:00:00Z', 'pequeno-almoço'),
      meal('2026-12-09T08:00:00Z', 'ontem'),
    ]);
    expect([...days.keys()]).toEqual(['2026-12-10', '2026-12-09']);
    expect(days.get('2026-12-10')?.map((m) => m.originalText)).toEqual(['jantar', 'pequeno-almoço']);
  });

  it('às 23:30 UTC no verão a refeição conta para o dia seguinte', () => {
    expect([...mealsByDay([meal('2026-07-01T23:30:00Z')]).keys()]).toEqual(['2026-07-02']);
  });
});

describe('newestFirst', () => {
  it('compara instantes, não o texto da data', () => {
    const early = meal('2026-12-10T08:00:00+00:00');
    const late = meal('2026-12-10T08:00:01.500Z');
    expect(newestFirst([early, late])).toEqual([late, early]);
  });
});
