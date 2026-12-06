import {
  canSave,
  changeGrams,
  changeManualValue,
  changeName,
  draftFromInterpretation,
  manualItem,
  toSaveItems,
} from '../src/lib/draft';

const eggPer100g = { kcal: 143, protein: 12.6, carbs: 0.7, fat: 9.5 };
const eggFood = { source: 'usda' as const, foodId: '748967', name: 'Egg, whole, raw', per100g: eggPer100g };

function filledManual(name: string, grams: number) {
  let item = manualItem(name, grams);
  item = changeManualValue(item, 'kcal', '400');
  item = changeManualValue(item, 'protein', '6');
  item = changeManualValue(item, 'carbs', '50,5');
  item = changeManualValue(item, 'fat', '20');
  return item;
}

describe('draftFromInterpretation', () => {
  it('os itens não encontrados passam a linhas manuais por preencher', () => {
    const draft = draftFromInterpretation([
      { namePt: 'ovo', grams: 100, estimated: true, food: eggFood },
      { namePt: 'bolo da avó', grams: 80, estimated: true, food: null },
    ]);
    expect(draft.items).toHaveLength(2);
    expect(draft.items[0].nutrition?.kcal).toBeCloseTo(143);
    expect(draft.items[1]).toMatchObject({ name: 'bolo da avó', grams: 80, food: { source: 'manual' }, nutrition: null });
  });
});

describe('changeGrams', () => {
  it('recalcula os valores e deixa de ser estimado', () => {
    const [egg] = draftFromInterpretation([{ namePt: 'ovo', grams: 100, estimated: true, food: eggFood }]).items;
    const changed = changeGrams(egg, 50);
    expect(changed.grams).toBe(50);
    expect(changed.nutrition?.kcal).toBeCloseTo(71.5);
    expect(changed.nutrition?.protein).toBeCloseTo(6.3);
    expect(changed.estimated).toBe(false);
  });

  it('numa linha manual por preencher continua sem valores', () => {
    expect(changeGrams(manualItem('bolo', 80), 100).nutrition).toBeNull();
  });
});

describe('changeManualValue', () => {
  it('só calcula quando os quatro valores por 100 g estão preenchidos', () => {
    let item = manualItem('bolo da avó', 80);
    item = changeManualValue(item, 'kcal', '400');
    item = changeManualValue(item, 'protein', '6');
    item = changeManualValue(item, 'carbs', '50,5');
    expect(item.nutrition).toBeNull();
    item = changeManualValue(item, 'fat', '20');
    expect(item.nutrition?.kcal).toBeCloseTo(320);
    expect(item.nutrition?.carbs).toBeCloseTo(40.4);
  });

  it('um valor vazio, negativo ou que não é número desfaz o cálculo', () => {
    expect(changeManualValue(filledManual('bolo', 80), 'fat', '').nutrition).toBeNull();
    expect(changeManualValue(filledManual('bolo', 80), 'fat', '-1').nutrition).toBeNull();
    expect(changeManualValue(filledManual('bolo', 80), 'fat', 'abc').nutrition).toBeNull();
  });
});

describe('canSave', () => {
  it('não deixa guardar uma refeição sem itens', () => {
    expect(canSave({ items: [] })).toBe(false);
  });

  it('não deixa guardar com uma linha por preencher ou sem nome', () => {
    expect(canSave({ items: [filledManual('bolo', 80), manualItem('pão', 50)] })).toBe(false);
    expect(canSave({ items: [filledManual('  ', 80)] })).toBe(false);
  });

  it('deixa guardar quando tudo está preenchido', () => {
    expect(canSave({ items: [changeName(filledManual('', 80), 'bolo')] })).toBe(true);
  });
});

describe('toSaveItems', () => {
  it('converte para as colunas da BD com os valores copiados', () => {
    const [egg] = draftFromInterpretation([{ namePt: 'ovo', grams: 100, estimated: true, food: eggFood }]).items;
    expect(toSaveItems([egg])).toEqual([
      { name: 'ovo', grams: 100, estimated: true, source: 'usda', source_food_id: '748967', kcal: 143, protein: 12.6, carbs: 0.7, fat: 9.5 },
    ]);
  });

  it('uma linha manual guarda-se com fonte "manual" e sem id de alimento', () => {
    const [row] = toSaveItems([filledManual('bolo da avó', 80)]);
    expect(row).toMatchObject({ name: 'bolo da avó', grams: 80, estimated: false, source: 'manual', source_food_id: null });
    expect(row.kcal).toBeCloseTo(320);
  });
});