import { parseGoal, progress } from '../src/lib/goals';

describe('progress', () => {
  it('abaixo do objetivo: mostra o que falta', () => {
    expect(progress(1500, 2000)).toEqual({ total: 1500, goal: 2000, remaining: 500, fraction: 0.75, status: 'below' });
  });

  it('igual ao objetivo depois de arredondar', () => {
    expect(progress(1999.6, 2000)).toMatchObject({ total: 2000, remaining: 0, fraction: 1, status: 'reached' });
  });

  it('acima: o que falta fica negativo e a barra não passa de 1', () => {
    expect(progress(2300, 2000)).toMatchObject({ remaining: -300, fraction: 1, status: 'above' });
  });

  it('objetivo 0 sem nada comido não divide por zero', () => {
    expect(progress(0, 0)).toMatchObject({ fraction: 0, status: 'reached' });
  });

  it('objetivo 0 com alguma coisa comida está acima', () => {
    expect(progress(10, 0)).toMatchObject({ fraction: 1, status: 'above' });
  });
});

describe('parseGoal', () => {
  it.each([
    ['2000', 2000],
    [' 150 ', 150],
    ['62,5', 63],
    ['0', 0],
  ])('"%s" dá %d', (text, value) => {
    expect(parseGoal(text)).toBe(value);
  });

  it.each(['', 'abc', '-5', '99999'])('"%s" é inválido', (text) => {
    expect(parseGoal(text)).toBeNull();
  });
});