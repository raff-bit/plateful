import { foodFromInsa, pickBest, searchWords, type InsaFood } from '../supabase/functions/_shared/foodSearch';

describe('searchWords', () => {
  it('passa a minúsculas e tira os acentos', () => {
    expect(searchWords('Pão de Ló')).toEqual(['pao', 'lo']);
  });

  it('trata vírgulas e parênteses como espaços', () => {
    expect(searchWords('Porco, costeleta grelhada')).toEqual(['porco', 'costeleta', 'grelhada']);
    expect(searchWords('Vaca, bife (lombo)')).toEqual(['vaca', 'bife', 'lombo']);
  });

  it('deita fora palavras vazias mas mantém "com" e "sem"', () => {
    expect(searchWords('arroz de tomate com azeite')).toEqual(['arroz', 'tomate', 'com', 'azeite']);
    expect(searchWords('Frango, peito sem pele')).toEqual(['frango', 'peito', 'sem', 'pele']);
  });

  it('passa os plurais ao singular', () => {
    expect(searchWords('costeletas de porco grelhadas')).toEqual(['costeleta', 'porco', 'grelhada']);
    expect(searchWords('ovos tomates')).toEqual(['ovo', 'tomate']);
    expect(searchWords('feijões pães')).toEqual(['feijao', 'pao']);
    expect(searchWords('cereais pastéis nozes')).toEqual(['cereal', 'pastel', 'noz']);
  });

  it('a pesquisa e o nome do INSA dão as mesmas palavras', () => {
    const query = searchWords('Costeletas de porco grelhadas');
    const insa = searchWords('Porco, costeleta grelhada');
    expect([...query].sort()).toEqual([...insa].sort());
  });

  it('não repete palavras e aceita texto vazio', () => {
    expect(searchWords('arroz, arroz')).toEqual(['arroz']);
    expect(searchWords('  ')).toEqual([]);
  });
});

function food(code: string, name: string, kcal = 100): InsaFood {
  return { code, name, search_words: searchWords(name), kcal, protein: 10, carbs: 5, fat: 2 };
}

const foods = [
  food('151', 'Porco, costeleta gorda crua', 355),
  food('178', 'Porco, costeleta meio gorda grelhada', 261),
  food('1146', 'Porco, costeleta grelhada', 212),
  food('223', 'Vitela, costeleta crua', 121),
  food('217', 'Vaca, bife cru (valor médio de acém, alcatra e lombo)', 122),
];

describe('pickBest', () => {
  it('escolhe o alimento com todas as palavras e menos palavras a mais', () => {
    expect(pickBest(searchWords('costeletas de porco grelhadas'), foods)?.code).toBe('1146');
  });

  it('não encontra quando nenhum alimento tem todas as palavras', () => {
    expect(pickBest(searchWords('costeletas de vaca'), foods)).toBeNull();
  });

  it('maiúsculas não mudam o resultado', () => {
    expect(pickBest(searchWords('VACA, BIFE CRU'), foods)?.code).toBe('217');
  });

  it('uma pesquisa vazia não encontra nada', () => {
    expect(pickBest([], foods)).toBeNull();
  });

    it('ignora alimentos que começam por outro alimento', () => {
    const snacks = [food('470', 'Bolacha torrada'), food('698', 'Amêndoa, miolo, torrada, sem pele')];
    expect(pickBest(searchWords('torrada'), snacks)).toBeNull();
  });

  it('não troca um alimento pela versão em pó ou seca', () => {
    const dry = [
      food('1', 'Leite meio gordo, pó', 427),
      food('2', 'Leite UHT meio gordo, valor médio', 47),
      food('3', 'Café solúvel em pó', 272),
      food('4', 'Maçã seca', 257),
    ];
    expect(pickBest(searchWords('leite meio-gordo'), dry)?.code).toBe('2');
    expect(pickBest(searchWords('café'), dry)).toBeNull();
    expect(pickBest(searchWords('maçã'), dry)).toBeNull();
  });

  it('encontra a versão em pó ou seca quando é pedida', () => {
    const dry = [food('1', 'Leite meio gordo, pó', 427), food('4', 'Maçã seca', 257)];
    expect(pickBest(searchWords('leite em pó'), dry)?.code).toBe('1');
    expect(pickBest(searchWords('maçã seca'), dry)?.code).toBe('4');
  });
  
});

describe('foodFromInsa', () => {
  it('converte a linha num alimento com a fonte INSA', () => {
    expect(foodFromInsa(food('1146', 'Porco, costeleta grelhada', 212))).toEqual({
      source: 'insa',
      foodId: '1146',
      name: 'Porco, costeleta grelhada',
      per100g: { kcal: 212, protein: 10, carbs: 5, fat: 2 },
    });
  });
});