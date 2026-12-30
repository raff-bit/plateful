import { nutritionForGrams, sumNutrition, type Nutrition } from '../../supabase/functions/_shared/nutrition';
import type { FoundFood } from '../../supabase/functions/_shared/usda';

export type InterpretedResultItem = { namePt: string; grams: number; estimated: boolean; food: FoundFood | null };

export type ManualField = keyof Nutrition;

export type ManualFood = {
  source: 'manual';
  foodId: null;
  input: Record<ManualField, string>;
  per100g: Nutrition | null;
};

export type FoodSource = FoundFood['source'] | ManualFood['source'];

export type DraftItem = {
  /** Identifica a linha no ecrã, para não trocar campos quando se remove uma do meio. */
  id: string;
  name: string;
  grams: number;
  estimated: boolean;
  food: FoundFood | ManualFood;
  nutrition: Nutrition | null;
};

export type Draft = { items: DraftItem[] };

/** Um item no formato em que a base de dados o guarda. */
export type SaveItem = Nutrition & {
  name: string;
  grams: number;
  estimated: boolean;
  source: FoodSource;
  source_food_id: string | null;
};

export const MAX_GRAMS = 5000;

let lastId = 0;

function newId(): string {
  lastId += 1;
  return `item-${lastId}`;
}

const EMPTY_INPUT: Record<ManualField, string> = { kcal: '', protein: '', carbs: '', fat: '' };

function nutritionOf(grams: number, per100g: Nutrition | null): Nutrition | null {
  return per100g ? nutritionForGrams(grams, per100g) : null;
}

export function manualItem(name = '', grams = 100, estimated = false): DraftItem {
  return {
    id: newId(),
    name,
    grams,
    estimated,
    food: { source: 'manual', foodId: null, input: EMPTY_INPUT, per100g: null },
    nutrition: null,
  };
}

export function draftFromInterpretation(result: InterpretedResultItem[]): Draft {
  return {
    items: result.map((item) =>
      item.food
        ? {
            id: newId(),
            name: item.namePt,
            grams: item.grams,
            estimated: item.estimated,
            food: item.food,
            nutrition: nutritionForGrams(item.grams, item.food.per100g),
          }
        : manualItem(item.namePt, item.grams, item.estimated),
    ),
  };
}

export function changeGrams(item: DraftItem, grams: number): DraftItem {
  return { ...item, grams, estimated: false, nutrition: nutritionOf(grams, item.food.per100g) };
}

export function changeName(item: DraftItem, name: string): DraftItem {
  return { ...item, name };
}

function parseValue(text: string): number | null {
  const trimmed = text.trim().replace(',', '.');
  if (trimmed === '') return null;
  const value = Number(trimmed);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

function parsePer100g(input: Record<ManualField, string>): Nutrition | null {
  const kcal = parseValue(input.kcal);
  const protein = parseValue(input.protein);
  const carbs = parseValue(input.carbs);
  const fat = parseValue(input.fat);
  if (kcal === null || protein === null || carbs === null || fat === null) return null;
  return { kcal, protein, carbs, fat };
}

export function changeManualValue(item: DraftItem, field: ManualField, text: string): DraftItem {
  const food = item.food;
  if (food.source !== 'manual') return item;
  const input = { ...food.input, [field]: text };
  const per100g = parsePer100g(input);
  return { ...item, food: { ...food, input, per100g }, nutrition: nutritionOf(item.grams, per100g) };
}

export function canSave(draft: Draft): boolean {
  return draft.items.length > 0 && draft.items.every((item) => item.name.trim() !== '' && item.nutrition !== null);
}

/** Soma do que já tem valores; as linhas manuais por preencher ainda não contam. */
export function draftTotals(draft: Draft): Nutrition {
  return sumNutrition(draft.items.flatMap((item) => item.nutrition ?? []));
}

export function toSaveItems(items: DraftItem[]): SaveItem[] {
  return items.map((item) => {
    if (!item.nutrition) throw new Error(`O item "${item.name}" está por preencher.`);
    return {
      name: item.name,
      grams: item.grams,
      estimated: item.estimated,
      source: item.food.source,
      source_food_id: item.food.foodId,
      ...item.nutrition,
    };
  });
}
