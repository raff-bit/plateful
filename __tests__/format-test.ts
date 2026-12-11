import { formatDay, formatTime } from '../src/lib/format';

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