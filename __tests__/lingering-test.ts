import { mergeRows, settledRows } from '../src/lib/lingering';

const keyOf = (item: string) => item;
const summary = (rows: ReturnType<typeof settledRows<string>>) =>
  rows.map((row) => `${row.key}${row.leaving ? '-' : ''}${row.fresh ? '+' : ''}`);

describe('mergeRows', () => {
  const shown = settledRows(['a', 'b', 'c'], keyOf);

  it('uma linha nova entra no seu lugar e fica marcada', () => {
    expect(summary(mergeRows(shown, ['x', 'a', 'b', 'c'], keyOf))).toEqual(['x+', 'a', 'b', 'c']);
  });

  it('uma linha apagada fica onde estava até acabar de sair', () => {
    expect(summary(mergeRows(shown, ['a', 'c'], keyOf))).toEqual(['a', 'b-', 'c']);
    expect(summary(mergeRows(shown, ['b', 'c'], keyOf))).toEqual(['a-', 'b', 'c']);
  });

  it('várias linhas seguidas a sair mantêm a ordem', () => {
    expect(summary(mergeRows(shown, ['a'], keyOf))).toEqual(['a', 'b-', 'c-']);
    expect(summary(mergeRows(shown, [], keyOf))).toEqual(['a-', 'b-', 'c-']);
  });

  it('anular traz a linha de volta sem a duplicar', () => {
    const leaving = mergeRows(shown, ['a', 'c'], keyOf);
    expect(summary(mergeRows(leaving, ['a', 'b', 'c'], keyOf))).toEqual(['a', 'b', 'c']);
  });
});
