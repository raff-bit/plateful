import { changeGrams, draftFromInterpretation, toSaveItems } from '../src/lib/draft';

const eggPer100g = { kcal: 143, protein: 12.6, carbs: 0.7, fat: 9.5 };
const eggFood = { source: 'usda' as const, foodId: '748967', name: 'Egg, whole, raw', per100g: eggPer100g };

describe('draftFromInterpretation', () => {
  it('separa os itens encontrados dos não encontrados', () => {
    const draft = draftFromInterpretation([
      { namePt: 'ovo', grams: 100, estimated: true, food: eggFood },
      { namePt: 'bolo da avó', grams: 80, estimated: true, food: null },
    ]);
    expect(draft.items).toHaveLength(1);
    expect(draft.items[0].nutrition.kcal).toBeCloseTo(143);
    expect(draft.notFound).toEqual(['bolo da avó']);
  });
});

describe('changeGrams', () => {
  it('recalcula os valores e deixa de ser estimado', () => {
    const [egg] = draftFromInterpretation([{ namePt: 'ovo', grams: 100, estimated: true, food: eggFood }]).items;
    const changed = changeGrams(egg, 50);
    expect(changed.grams).toBe(50);
    expect(changed.nutrition.kcal).toBeCloseTo(71.5);
    expect(changed.nutrition.protein).toBeCloseTo(6.3);
    expect(changed.estimated).toBe(false);
  });
});

describe('toSaveItems', () => {
  it('converte para as colunas da BD com os valores copiados', () => {
    const [egg] = draftFromInterpretation([{ namePt: 'ovo', grams: 100, estimated: true, food: eggFood }]).items;
    expect(toSaveItems([egg])).toEqual([
      { name: 'ovo', grams: 100, estimated: true, source: 'usda', source_food_id: '748967', kcal: 143, protein: 12.6, carbs: 0.7, fat: 9.5 },
    ]);
  });
});