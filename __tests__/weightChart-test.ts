import { addDays, weightChart } from '../src/lib/weightChart';

describe('addDays', () => {
  it('atravessa o fim do mês e do ano', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('não é afetado pela mudança de hora', () => {
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
  });
});

describe('weightChart', () => {
  it('sem pesagens no período: null', () => {
    expect(weightChart([], 30, '2026-12-12', 300, 100)).toBeNull();
    expect(weightChart([{ day: '2026-10-01', kg: 80 }], 30, '2026-12-12', 300, 100)).toBeNull();
  });

  it('dias em falta: só há pontos nos dias com pesagem, posicionados pelo calendário', () => {
    const chart = weightChart(
      [
        { day: '2026-12-01', kg: 80 },
        { day: '2026-12-02', kg: 79 },
        { day: '2026-12-05', kg: 78 },
      ],
      'all',
      '2026-12-11',
      100,
      100,
    );
    expect(chart?.points.map((p) => p.day)).toEqual(['2026-12-01', '2026-12-02', '2026-12-05']);
    expect(chart?.points.map((p) => p.x)).toEqual([0, 10, 40]);
  });

  it('o eixo X acaba hoje, mesmo sem pesagem hoje', () => {
    const chart = weightChart([{ day: '2026-12-10', kg: 80 }], 30, '2026-12-12', 290, 100);
    expect(chart?.fromDay).toBe('2026-11-13');
    expect(chart?.toDay).toBe('2026-12-12');
    expect(chart?.points[0].x).toBe(270);
  });

  it('período de 30 dias deixa de fora as pesagens mais antigas', () => {
    const chart = weightChart(
      [
        { day: '2026-11-01', kg: 80 },
        { day: '2026-12-01', kg: 79 },
      ],
      30,
      '2026-12-12',
      100,
      100
    );
    expect(chart?.points.map((p) => p.day)).toEqual(['2026-12-01']);
  });

  it('ordena por dia, venham como vierem', () => {
    const chart = weightChart(
      [
        { day: '2026-11-12', kg: 79 },
        { day: '2026-11-13', kg: 80 },
      ],
      'all',
      '2026-12-02',
      100,
      100,
    );
    expect(chart?.points.map((p) => p.day)).toEqual(['2026-11-12', '2026-11-13']);
  });

  it('eixo Y: o mais pesado fica em cima, com 1 kg de folga', () => {
    const chart = weightChart(
      [
        { day: '2026-12-01', kg: 80 },
        { day: '2026-12-02', kg: 78 },
      ],
      'all',
      '2026-12-02',
      100,
      100,
    );
    expect(chart?.minKg).toBe(77);
    expect(chart?.maxKg).toBe(81);
    expect(chart?.points.map((p) => p.y)).toEqual([25, 75]);
  });

  it('uma única pesagem hoje não divide por zero', () => {
    const chart = weightChart([{ day: '2026-12-12', kg: 75 }], 'all', '2026-12-12', 100, 100);
    expect(chart?.points[0]).toMatchObject({ x: 100, y: 50 });
  });
});