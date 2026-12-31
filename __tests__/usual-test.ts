import { toMeal } from '../src/lib/meal';
import { suggestMeals, usualPace } from '../src/lib/usual';

let id = 0;

function meal(eatenAt: string, text: string, kcal = 100) {
  id += 1;
  return toMeal({
    id: String(id),
    eaten_at: eatenAt,
    original_text: text,
    meal_items: [
      { name: text, grams: 100, estimated: false, source: 'insa', source_food_id: null, kcal, protein: 10, carbs: 5, fat: 2 },
    ],
  });
}

const BREAKFAST = 8 * 60;

describe('suggestMeals', () => {
  it('sugere primeiro o que mais se repete a esta hora, com as quantidades da última vez', () => {
    const meals = [
      meal('2026-12-10T20:00:00Z', 'Bife com arroz', 700),
      meal('2026-12-10T08:10:00Z', 'Iogurte', 120),
      meal('2026-12-09T08:00:00Z', '2 ovos e torrada', 260),
      meal('2026-12-08T08:20:00Z', '2 ovos  e torrada', 240),
      meal('2026-12-07T07:50:00Z', '2 ovos e torrada', 230),
      meal('2026-12-06T08:00:00Z', 'iogurte', 110),
    ];
    const { kind, meals: found } = suggestMeals(meals, BREAKFAST);
    expect(kind).toBe('usual');
    expect(found.map((m) => m.originalText)).toEqual(['2 ovos e torrada', 'Iogurte']);
    expect(found[0].items[0].kcal).toBe(260);
  });

  it('a meia-noite não separa horas próximas', () => {
    const meals = [meal('2026-12-10T00:20:00Z', 'Leite'), meal('2026-12-08T23:40:00Z', 'Leite')];
    expect(suggestMeals(meals, 23 * 60 + 50)).toMatchObject({ kind: 'usual', meals: [{ originalText: 'Leite' }] });
  });

  it('sem hábitos a esta hora mostra as últimas refeições diferentes', () => {
    const meals = [
      meal('2026-12-10T20:00:00Z', 'Sopa'),
      meal('2026-12-10T13:00:00Z', 'Bife'),
      meal('2026-12-09T20:00:00Z', 'Sopa'),
      meal('2026-12-09T13:00:00Z', 'Massa'),
      meal('2026-12-08T13:00:00Z', 'Salada'),
    ];
    const { kind, meals: found } = suggestMeals(meals, BREAKFAST);
    expect(kind).toBe('recent');
    expect(found.map((m) => m.originalText)).toEqual(['Sopa', 'Bife', 'Massa']);
  });

  it('sem refeições não sugere nada', () => {
    expect(suggestMeals([], BREAKFAST).meals).toEqual([]);
  });
});

describe('usualPace', () => {
  const past = [
    meal('2026-12-10T08:00:00Z', 'a', 300),
    meal('2026-12-10T20:00:00Z', 'b', 900),
    meal('2026-12-09T08:00:00Z', 'a', 200),
    meal('2026-12-08T08:00:00Z', 'a', 400),
  ];

  it('faz a média até esta hora, sem contar com hoje', () => {
    const meals = [meal('2026-12-11T08:00:00Z', 'hoje', 5000), ...past];
    expect(usualPace(meals, '2026-12-11', 12 * 60)?.kcal).toBeCloseTo(300);
    expect(usualPace(meals, '2026-12-11', 21 * 60)?.kcal).toBeCloseTo(600);
  });

  it('usa só os 7 dias mais recentes com registos', () => {
    const days = ['10', '09', '08', '07', '06', '05', '04'].map((d) => meal(`2026-12-${d}T08:00:00Z`, 'a', 100));
    const older = meal('2026-12-01T08:00:00Z', 'a', 9000);
    expect(usualPace([...days, older], '2026-12-11', 12 * 60)?.kcal).toBeCloseTo(100);
  });

  it('com menos de 3 dias ainda não há ritmo', () => {
    expect(usualPace(past.slice(0, 3), '2026-12-11', 12 * 60)).toBeNull();
  });
});
