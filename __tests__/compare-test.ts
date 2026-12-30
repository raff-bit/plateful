import { compare, type EvaluatedItem, type ExpectedItem } from '../supabase/functions/_eval/compare';

function item(namePt: string, grams: number, estimated = true, kcal = 150): EvaluatedItem {
  const food = {
    source: 'insa' as const,
    foodId: '1',
    name: `INSA ${namePt}`,
    per100g: { kcal, protein: 0, carbs: 0, fat: 0 },
  };
  return { namePt, nameEn: 'food', quantity: '1', grams, estimated, food };
}

const egg: ExpectedItem = { names: ['ovo'], grams: [90, 140], estimated: true, kcal: [120, 220] };
const toast: ExpectedItem = {
  names: ['torrada', 'pão torrado'],
  grams: [20, 80],
  estimated: true,
  kcal: [100, 420],
};

describe('compare', () => {
  it('não devolve diferenças quando tudo bate certo, por qualquer ordem', () => {
    expect(compare([egg, toast], [item('torrada', 30), item('ovos cozidos', 110)])).toEqual([]);
  });

  it('aceita qualquer um dos nomes alternativos', () => {
    expect(compare([toast], [item('pão de trigo torrado', 30)])).toEqual([]);
  });

  it('aceita os limites do intervalo de gramas', () => {
    expect(compare([egg], [item('ovo', 90)])).toEqual([]);
    expect(compare([egg], [item('ovo', 140)])).toEqual([]);
  });

  it('assinala gramas fora do intervalo', () => {
    expect(compare([egg], [item('ovo', 60)])).toEqual(['"ovo": 60 g, esperava 90 a 140 g']);
  });

  it('assinala o estimated errado', () => {
    expect(compare([egg], [item('ovo', 110, false)])).toEqual([
      '"ovo": estimated=false, esperava true',
    ]);
  });

  it('assinala um alimento encontrado com calorias que não fazem sentido', () => {
    expect(compare([egg], [item('ovo', 110, true, 590)])).toEqual([
      '"ovo": encontrou "INSA ovo" com 590 kcal/100 g, esperava 120 a 220',
    ]);
    expect(compare([egg], [item('ovo', 110, true, 120)])).toEqual([]);
    expect(compare([egg], [item('ovo', 110, true, 220)])).toEqual([]);
  });

  it('assinala quando nenhum alimento foi encontrado', () => {
    expect(compare([egg], [{ ...item('ovo', 110), food: null }])).toEqual([
      '"ovo": nenhum alimento encontrado',
    ]);
  });

  it('assinala alimentos em falta e a mais', () => {
    expect(compare([egg, toast], [item('ovo', 110), item('manteiga', 10)])).toEqual([
      'falta "torrada"',
      'a mais: "manteiga" (10 g)',
    ]);
  });

  it('deixa faltar um opcional, mas verifica-o se aparecer', () => {
    const rice: ExpectedItem = {
      names: ['arroz'],
      grams: [60, 200],
      estimated: true,
      kcal: [100, 190],
      optional: true,
    };
    expect(compare([egg, rice], [item('ovo', 110)])).toEqual([]);
    expect(compare([egg, rice], [item('ovo', 110), item('arroz cozido', 400)])).toEqual([
      '"arroz cozido": 400 g, esperava 60 a 200 g',
    ]);
  });

  it('não usa o mesmo item duas vezes', () => {
    expect(compare([egg, egg], [item('ovo', 110)])).toEqual(['falta "ovo"']);
  });
});
