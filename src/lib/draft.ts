import { nutritionForGrams, type Nutrition } from '../../supabase/functions/_shared/nutrition';
import type { FoundFood } from '../../supabase/functions/_shared/usda';

export type InterpretedResultItem = { namePt: string; grams: number; estimated: boolean; food: FoundFood | null };

export type DraftItem = {
  name: string;
  grams: number;
  estimated: boolean;
  food: FoundFood;
  nutrition: Nutrition;
};

export type Draft = { items: DraftItem[]; notFound: string[] };

export function draftFromInterpretation(result: InterpretedResultItem[]): Draft {
  const items: DraftItem[] = [];
  const notFound: string[] = [];
  for (const item of result) {
    if (item.food) {
      items.push({
        name: item.namePt,
        grams: item.grams,
        estimated: item.estimated,
        food: item.food,
        nutrition: nutritionForGrams(item.grams, item.food.per100g),
      });
    } else {
      notFound.push(item.namePt);
    }
  }
  return { items, notFound };
}

export function changeGrams(item: DraftItem, grams: number): DraftItem {
  return { ...item, grams, estimated: false, nutrition: nutritionForGrams(grams, item.food.per100g) };
}

export function toSaveItems(items: DraftItem[]) {
  return items.map((item) => ({
    name: item.name,
    grams: item.grams,
    estimated: item.estimated,
    source: item.food.source,
    source_food_id: item.food.foodId,
    ...item.nutrition,
  }));
}