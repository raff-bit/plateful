import { historyDays } from '../src/lib/history';

const egg = { kcal: 143, protein: 12.6, carbs: 0.7, fat: 9.5 };
const toast = { kcal: 87, protein: 2.7, carbs: 16, fat: 1.2 };
const TODAY = '2026-12-11';

describe('historyDays', () => {
  it('sem refeições, o histórico está vazio', () => {
    expect(historyDays([], TODAY)).toEqual([]);
  });

  it('duas refeições no mesmo dia dão um só dia, com os totais somados', () => {
    const meals = [
      { eatenAt: '2026-12-09T08:00:00Z', items: [egg, toast] },
      { eatenAt: '2026-12-09T13:00:00Z', items: [egg] },
    ];
    const days = historyDays(meals, TODAY);
    expect(days).toHaveLength(1);
    expect(days[0].day).toBe('2026-12-09');
    expect(days[0].meals).toHaveLength(2);
    expect(days[0].totals.kcal).toBeCloseTo(373);
    expect(days[0].totals.protein).toBeCloseTo(27.9);
  });

  it('as refeições de hoje não aparecem', () => {
    const meals = [
      { eatenAt: '2026-12-11T08:00:00Z', items: [egg] },
      { eatenAt: '2026-12-10T20:00:00Z', items: [toast] },
    ];
    expect(historyDays(meals, TODAY).map((d) => d.day)).toEqual(['2026-12-10']);
  });

  it('os dias vêm do mais recente para o mais antigo', () => {
    const meals = [
      { eatenAt: '2026-12-08T12:00:00Z', items: [egg] },
      { eatenAt: '2026-12-10T12:00:00Z', items: [egg] },
      { eatenAt: '2026-12-09T12:00:00Z', items: [egg] },
    ];
    expect(historyDays(meals, TODAY).map((d) => d.day)).toEqual(['2026-12-10', '2026-12-09', '2026-12-08']);
  });

  it('às 23:30 UTC no verão a refeição conta para o dia seguinte em Lisboa', () => {
    const meals = [{ eatenAt: '2026-07-01T23:30:00Z', items: [egg] }];
    expect(historyDays(meals, TODAY).map((d) => d.day)).toEqual(['2026-07-02']);
  });
});