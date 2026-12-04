import { dayTotals, lisbonDay } from '../src/lib/dayTotals';

const egg = { kcal: 143, protein: 12.6, carbs: 0.7, fat: 9.5 };
const toast = { kcal: 87, protein: 2.7, carbs: 16, fat: 1.2 };

describe('lisbonDay', () => {
  it('no verão (UTC+1), 23:30 UTC já é o dia seguinte em Lisboa', () => {
    expect(lisbonDay(new Date('2026-07-01T23:30:00Z'))).toBe('2026-07-02');
  });

  it('no inverno (UTC+0), 23:30 UTC ainda é o mesmo dia', () => {
    expect(lisbonDay(new Date('2026-12-04T23:30:00Z'))).toBe('2026-12-04');
  });
});

describe('dayTotals', () => {
  it('dia vazio dá zeros', () => {
    expect(dayTotals([], '2026-12-04')).toEqual({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
  });

  it('soma os itens de todas as refeições do dia', () => {
    const meals = [
      { eatenAt: '2026-12-04T08:00:00Z', items: [egg, toast] },
      { eatenAt: '2026-12-04T13:00:00Z', items: [egg] },
    ];
    const total = dayTotals(meals, '2026-12-04');
    expect(total.kcal).toBeCloseTo(373);
    expect(total.protein).toBeCloseTo(27.9);
  });

  it('uma refeição às 00:30 de Lisboa no verão conta para o dia novo', () => {
    const meals = [{ eatenAt: '2026-07-01T23:30:00Z', items: [egg] }];
    expect(dayTotals(meals, '2026-07-01').kcal).toBe(0);
    expect(dayTotals(meals, '2026-07-02').kcal).toBeCloseTo(143);
  });
});