export type Nutrition = {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
};

const ZERO: Nutrition = { kcal: 0, protein: 0, carbs: 0, fat: 0 };

export function nutritionForGrams(grams: number, per100g: Nutrition): Nutrition {
  const factor = grams / 100;
  return {
    kcal: per100g.kcal * factor,
    protein: per100g.protein * factor,
    carbs: per100g.carbs * factor,
    fat: per100g.fat * factor,
  };
}

export function sumNutrition(list: Nutrition[]): Nutrition {
  return list.reduce(
    (total, item) => ({
      kcal: total.kcal + item.kcal,
      protein: total.protein + item.protein,
      carbs: total.carbs + item.carbs,
      fat: total.fat + item.fat,
    }),
    ZERO,
  );
}