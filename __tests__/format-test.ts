import { formatDay, formatTime, formatKg, formatShortDay } from '../src/lib/format';

describe('formatDay', () => {
  it('mostra o dia da semana e a data em português, com maiúscula inicial', () => {
    expect(formatDay('2026-12-09')).toBe('Quarta-feira, 9 de dezembro');
  });
});

describe('formatTime', () => {
  it('mostra a hora de Lisboa, que no verão é UTC+1', () => {
    expect(formatTime('2026-07-01T12:05:00Z')).toBe('13:05');
  });
});

describe('formatKg', () => {
  it('vírgula decimal e sempre uma casa', () => {
    expect(formatKg(72.5)).toBe('72,5 kg');
    expect(formatKg(80)).toBe('80,0 kg');
  });
});

describe('formatShortDay', () => {
  it('dia/mês', () => {
    expect(formatShortDay('2026-12-05')).toBe('05/12');
  });
});