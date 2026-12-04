import { nutritionForGrams, sumNutrition } from '../supabase/functions/_shared/nutrition';

// Ovo inteiro cozido, valores aproximados por 100 g
const egg = { kcal: 143, protein: 12.6, carbs: 0.7, fat: 9.5 };

describe('nutritionForGrams', () => {
  it('com 100 g devolve os valores por 100 g', () => {
    expect(nutritionForGrams(100, egg)).toEqual(egg);
  });

  it('escala proporcionalmente às gramas', () => {
    const result = nutritionForGrams(150, egg);
    expect(result.kcal).toBeCloseTo(214.5);
    expect(result.protein).toBeCloseTo(18.9);
    expect(result.carbs).toBeCloseTo(1.05);
    expect(result.fat).toBeCloseTo(14.25);
  });

  it('com 0 g devolve tudo a zero', () => {
    expect(nutritionForGrams(0, egg)).toEqual({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
  });
});

describe('sumNutrition', () => {
  it('soma os valores de vários itens', () => {
    const toast = { kcal: 80, protein: 3, carbs: 15, fat: 1 };
    const result = sumNutrition([egg, toast]);
    expect(result.kcal).toBeCloseTo(223);
    expect(result.protein).toBeCloseTo(15.6);
    expect(result.carbs).toBeCloseTo(15.7);
    expect(result.fat).toBeCloseTo(10.5);
  });

  it('uma lista vazia dá zero', () => {
    expect(sumNutrition([])).toEqual({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
  });
});