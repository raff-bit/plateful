import { validateInterpretation } from '../supabase/functions/_shared/validateInterpretation';

const validItem = {
  namePt: 'ovo cozido',
  nameEn: 'egg, whole, boiled',
  quantity: '2 ovos',
  grams: 100,
  estimated: true,
};

describe('validateInterpretation', () => {
  it('aceita uma interpretação válida', () => {
    const result = validateInterpretation({ items: [validItem] });
    expect(result).toEqual({ ok: true, interpretation: { items: [validItem] } });
  });

  it('recusa um item sem gramas', () => {
    const { grams, ...withoutGrams } = validItem;
    expect(validateInterpretation({ items: [withoutGrams] }).ok).toBe(false);
  });

  it('recusa gramas que não são um número positivo', () => {
    for (const grams of [0, -50, '100', NaN]) {
      expect(validateInterpretation({ items: [{ ...validItem, grams }] }).ok).toBe(false);
    }
  });

  it('recusa uma lista de itens vazia', () => {
    expect(validateInterpretation({ items: [] }).ok).toBe(false);
  });

  it.each([null, undefined, 'olá', 42, [], { items: 'ovos' }])('recusa lixo: %p', (raw) => {
    expect(validateInterpretation(raw).ok).toBe(false);
  });
});