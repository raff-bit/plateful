import { csvField, csvNumber, mealsToCsv, toExportRows, type ExportRow } from '../src/lib/csv';

const HEADER =
  'Data;Hora;Refeição;Alimento;Gramas;Estimado;Fonte;kcal;Proteína (g);Hidratos (g);Gordura (g)';

function row(overrides: Partial<ExportRow> = {}): ExportRow {
  return {
    eatenAt: '2026-12-10T13:05:00Z',
    mealText: 'arroz e frango',
    name: 'Arroz cozido',
    grams: 120,
    estimated: false,
    source: 'insa',
    kcal: 154.8,
    protein: 3.24,
    carbs: 33.6,
    fat: 0.36,
    ...overrides,
  };
}

function dataLines(csv: string): string[] {
  return csv.split('\r\n').slice(1, -1);
}

describe('csvField', () => {
  it('deixa texto simples como está', () => {
    expect(csvField('Arroz cozido')).toBe('Arroz cozido');
  });

  it('a vírgula não precisa de aspas, porque o separador é o ;', () => {
    expect(csvField('arroz, feijão')).toBe('arroz, feijão');
  });

  it('põe entre aspas o texto com ;', () => {
    expect(csvField('arroz; feijão')).toBe('"arroz; feijão"');
  });

  it('duplica as aspas e põe o campo entre aspas', () => {
    expect(csvField('bife "à casa"')).toBe('"bife ""à casa"""');
  });

  it('põe entre aspas o texto com mudança de linha', () => {
    expect(csvField('sopa\nfruta')).toBe('"sopa\nfruta"');
  });

  it('mantém os acentos', () => {
    expect(csvField('Pão de ló')).toBe('Pão de ló');
  });
});

describe('csvNumber', () => {
  it('usa vírgula decimal e arredonda a uma casa', () => {
    expect(csvNumber(3.24)).toBe('3,2');
    expect(csvNumber(0.36)).toBe('0,4');
  });

  it('inteiros ficam sem casas decimais', () => {
    expect(csvNumber(120)).toBe('120');
    expect(csvNumber(0)).toBe('0');
  });

  it('arredondar para cima não deixa ,0', () => {
    expect(csvNumber(154.96)).toBe('155');
  });
});

describe('mealsToCsv', () => {
  it('começa com o BOM, para o Excel ler os acentos', () => {
    expect(mealsToCsv([]).charCodeAt(0)).toBe(0xfeff);
  });

  it('sem registos só tem o cabeçalho', () => {
    expect(mealsToCsv([])).toBe(`\uFEFF${HEADER}\r\n`);
  });

  it('uma linha por item, com data e hora de Lisboa', () => {
    const csv = mealsToCsv([row()]);
    expect(dataLines(csv)).toEqual([
      '2026-12-10;13:05;arroz e frango;Arroz cozido;120;Não;INSA;154,8;3,2;33,6;0,4',
    ]);
  });

  it('no verão a hora de Lisboa é UTC+1, e a data muda perto da meia-noite', () => {
    const csv = mealsToCsv([row({ eatenAt: '2026-07-01T23:30:00Z' })]);
    expect(dataLines(csv)[0].startsWith('2026-07-02;00:30;')).toBe(true);
  });

  it('itens da mesma refeição repetem a data e o texto', () => {
    const csv = mealsToCsv([row(), row({ name: 'Peito de frango', source: 'usda', estimated: true })]);
    const lines = dataLines(csv);
    expect(lines).toHaveLength(2);
    expect(lines[1]).toBe('2026-12-10;13:05;arroz e frango;Peito de frango;120;Sim;USDA;154,8;3,2;33,6;0,4');
  });

  it('a fonte manual aparece como Manual', () => {
    const csv = mealsToCsv([row({ source: 'manual' })]);
    expect(dataLines(csv)[0]).toContain(';Manual;');
  });

  it('o texto da refeição com ; e aspas não parte as colunas', () => {
    const csv = mealsToCsv([row({ mealText: 'bife "à casa"; batatas' })]);
    expect(dataLines(csv)[0]).toBe(
      '2026-12-10;13:05;"bife ""à casa""; batatas";Arroz cozido;120;Não;INSA;154,8;3,2;33,6;0,4',
    );
  });

  it('mantém a ordem recebida', () => {
    const csv = mealsToCsv([row({ name: 'A' }), row({ name: 'B' })]);
    expect(dataLines(csv).map((l) => l.split(';')[3])).toEqual(['A', 'B']);
  });
});

describe('toExportRows', () => {
  it('uma linha por item, com a data e o texto da refeição', () => {
    const rows = toExportRows([
      {
        eaten_at: '2026-12-10T13:05:00Z',
        original_text: 'arroz e frango',
        meal_items: [
          { name: 'Arroz cozido', grams: 120, estimated: false, source: 'insa', kcal: 154.8, protein: 3.24, carbs: 33.6, fat: 0.36 },
          { name: 'Peito de frango', grams: 150, estimated: true, source: 'usda', kcal: 165, protein: 31, carbs: 0, fat: 3.6 },
        ],
      },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[1]).toEqual({
      eatenAt: '2026-12-10T13:05:00Z',
      mealText: 'arroz e frango',
      name: 'Peito de frango',
      grams: 150,
      estimated: true,
      source: 'usda',
      kcal: 165,
      protein: 31,
      carbs: 0,
      fat: 3.6,
    });
  });

  it('converte números que a base de dados devolve como texto', () => {
    const [row] = toExportRows([
      {
        eaten_at: '2026-12-10T13:05:00Z',
        original_text: 'pão',
        meal_items: [{ name: 'Pão', grams: '50', estimated: false, source: 'manual', kcal: '130.5', protein: '4', carbs: '25', fat: '1.5' }],
      },
    ]);
    expect(row.grams).toBe(50);
    expect(row.kcal).toBe(130.5);
  });

  it('refeição sem itens não gera linhas', () => {
    expect(toExportRows([{ eaten_at: '2026-12-10T13:05:00Z', original_text: 'x', meal_items: [] }])).toEqual([]);
  });
});
