import { searchWords } from '../_shared/foodSearch.ts';
import type { FoundFood } from '../_shared/usda.ts';
import type { InterpretedItem } from '../_shared/validateInterpretation.ts';

export type EvaluatedItem = InterpretedItem & { food: FoundFood | null };

export type ExpectedItem = {
  names: string[];
  grams: [min: number, max: number];
  estimated: boolean;
  kcal: [min: number, max: number];
  optional?: boolean;
};

export type EvalCase = { text: string; expected: ExpectedItem[] };

function hasName(item: EvaluatedItem, name: string): boolean {
  const itemWords = searchWords(item.namePt);
  return searchWords(name).every((word) => itemWords.includes(word));
}

export function compare(expected: ExpectedItem[], items: EvaluatedItem[]): string[] {
  const differences: string[] = [];
  const remaining = [...items];

  for (const wanted of expected) {
    const index = remaining.findIndex((item) => wanted.names.some((name) => hasName(item, name)));
    if (index === -1) {
      if (!wanted.optional) differences.push(`falta "${wanted.names[0]}"`);
      continue;
    }
    const [item] = remaining.splice(index, 1);
    const [min, max] = wanted.grams;
    if (item.grams < min || item.grams > max) {
      differences.push(`"${item.namePt}": ${item.grams} g, esperava ${min} a ${max} g`);
    }
    if (item.estimated !== wanted.estimated) {
      differences.push(`"${item.namePt}": estimated=${item.estimated}, esperava ${wanted.estimated}`);
    }
    const [minKcal, maxKcal] = wanted.kcal;
    if (!item.food) {
      differences.push(`"${item.namePt}": nenhum alimento encontrado`);
    } else if (item.food.per100g.kcal < minKcal || item.food.per100g.kcal > maxKcal) {
      differences.push(
        `"${item.namePt}": encontrou "${item.food.name}" com ${item.food.per100g.kcal} kcal/100 g, esperava ${minKcal} a ${maxKcal}`,
      );
    }
  }

  for (const item of remaining) {
    differences.push(`a mais: "${item.namePt}" (${item.grams} g)`);
  }
  return differences;
}
