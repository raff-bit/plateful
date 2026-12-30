import { useCallback, useState } from 'react';
import { mergeRows, settledRows, type Row } from '../lib/lingering';

/**
 * Mantém no ecrã as linhas que acabaram de sair de uma lista, para poderem fechar com calma.
 * Quando `scope` muda (outro dia, por exemplo) a lista é outra e não há nada a animar.
 */
export function useLingering<T>(items: T[], keyOf: (item: T) => string, scope: string) {
  const [rows, setRows] = useState<Row<T>[]>(() => settledRows(items, keyOf));
  const [seen, setSeen] = useState({ items, scope });

  if (seen.items !== items || seen.scope !== scope) {
    setSeen({ items, scope });
    setRows(seen.scope === scope ? mergeRows(rows, items, keyOf) : settledRows(items, keyOf));
  }

  const forget = useCallback((key: string) => {
    setRows((current) => current.filter((row) => !(row.key === key && row.leaving)));
  }, []);

  return { rows, forget };
}
