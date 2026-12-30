import type { Nutrition } from './nutrition.ts';

export type UsdaNutrient = { nutrientId: number; value?: number };
export type UsdaFood = { fdcId: number; description: string; foodNutrients: UsdaNutrient[] };

export type FoundFood = {
  source: 'usda' | 'insa';  foodId: string;
  name: string;
  per100g: Nutrition;
};

const ENERGY_IDS = [1008, 2047, 2048];
const PROTEIN_ID = 1003;
const CARBS_ID = 1005;
const FAT_ID = 1004;

function valueOf(food: UsdaFood, id: number): number | undefined {
  return food.foodNutrients.find((n) => n.nutrientId === id)?.value;
}

export function foodFromUsda(food: UsdaFood): FoundFood | null {
  const kcal = ENERGY_IDS.map((id) => valueOf(food, id)).find((v) => v !== undefined);
  if (kcal === undefined) return null;
  return {
    source: 'usda',
    foodId: String(food.fdcId),
    name: food.description,
    per100g: {
      kcal,
      protein: valueOf(food, PROTEIN_ID) ?? 0,
      carbs: valueOf(food, CARBS_ID) ?? 0,
      fat: valueOf(food, FAT_ID) ?? 0,
    },
  };
}

// "Eggs" e "egg", "strawberries" e "strawberry" dão o mesmo radical.
function stem(word: string): string {
  return word.replace(/(ies|es|ie|s|y|e)$/, '');
}

function stems(text: string): string[] {
  return (text.toLowerCase().match(/[a-z]+/g) ?? []).map(stem);
}

// A USDA devolve sempre "o mais parecido". A primeira palavra da pesquisa é o
// alimento principal ("turkey steak, grilled") e tem de estar na descrição.
export function pickUsda(query: string, foods: UsdaFood[]): FoundFood | null {
  const [mainWord] = stems(query);
  if (!mainWord) return null;
  for (const food of foods) {
    if (!stems(food.description).includes(mainWord)) continue;
    const found = foodFromUsda(food);
    if (found) return found;
  }
  return null;
}

export async function searchUsda(query: string, apiKey: string): Promise<FoundFood | null> {
  const url = `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, dataType: ['Foundation', 'SR Legacy'], pageSize: 10 }),
    signal: AbortSignal.timeout(3000),
  });
  if (!response.ok) throw new Error(`A USDA respondeu ${response.status}`);
  const data = (await response.json()) as { foods?: UsdaFood[] };
  return pickUsda(query, data.foods ?? []);
}