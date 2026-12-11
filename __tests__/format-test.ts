import { formatDay } from '../src/lib/format';

describe('formatDay', () => {
  it('mostra o dia da semana e a data em português, com maiúscula inicial', () => {
    expect(formatDay('2026-12-09')).toBe('Quarta-feira, 9 de dezembro');
  });
});