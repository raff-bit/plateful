import { foodFromUsda } from '../supabase/functions/_shared/usda';

const egg = {
  fdcId: 173424,
  description: 'Egg, whole, cooked, hard-boiled',
  foodNutrients: [
    { nutrientId: 1008, value: 155 },
    { nutrientId: 1003, value: 12.6 },
    { nutrientId: 1005, value: 1.12 },
    { nutrientId: 1004, value: 10.6 },
  ],
};

describe('foodFromUsda', () => {
  it('extrai kcal e macros por 100 g', () => {
    expect(foodFromUsda(egg)).toEqual({
      source: 'usda',
      foodId: '173424',
      name: 'Egg, whole, cooked, hard-boiled',
      per100g: { kcal: 155, protein: 12.6, carbs: 1.12, fat: 10.6 },
    });
  });

  it('usa a energia de Atwater quando falta a 1008', () => {
    const food = { ...egg, foodNutrients: [{ nutrientId: 2047, value: 150 }] };
    expect(foodFromUsda(food)?.per100g.kcal).toBe(150);
  });

  it('um macro em falta conta como 0', () => {
    const food = { ...egg, foodNutrients: [{ nutrientId: 1008, value: 155 }] };
    expect(foodFromUsda(food)?.per100g).toEqual({ kcal: 155, protein: 0, carbs: 0, fat: 0 });
  });

  it('sem energia devolve null', () => {
    const food = { ...egg, foodNutrients: [{ nutrientId: 1003, value: 12.6 }] };
    expect(foodFromUsda(food)).toBeNull();
  });
});