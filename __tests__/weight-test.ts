import { parseWeight } from '../src/lib/weight';

describe('parseWeight', () => {
  it.each([
    ['72.5', 72.5],
    ['72,5', 72.5],
    ['  80 ', 80],
    ['72.46', 72.5],
    ['20', 20],
    ['400', 400],
    ['19.96', 20],
  ])('"%s" dá %s', (text, value) => {
    expect(parseWeight(text)).toBe(value);
  });

  it.each(['', '   ', 'abc', '19.9', '400.1', '-70'])('"%s" é inválido', (text) => {
    expect(parseWeight(text)).toBeNull();
  });
});