import { dayTitle, lastDays, weekday } from '../src/lib/dayLabels';

describe('dayTitle', () => {
  it('trata hoje e ontem pelo nome', () => {
    expect(dayTitle('2027-01-01', '2027-01-01')).toBe('Hoje');
    expect(dayTitle('2026-12-31', '2027-01-01')).toBe('Ontem');
  });

  it('os outros dias levam dia da semana e mês', () => {
    expect(dayTitle('2026-12-09', '2026-12-11')).toBe('Quarta-feira, 9 de dezembro');
  });
});

describe('lastDays', () => {
  it('acaba em hoje e atravessa o fim do mês', () => {
    expect(lastDays('2027-01-01', 3)).toEqual(['2026-12-30', '2026-12-31', '2027-01-01']);
  });
});

describe('weekday', () => {
  it('usa o dia do calendário, sem o fuso o trocar', () => {
    expect(weekday('2026-12-09')).toBe('quarta-feira');
  });
});
