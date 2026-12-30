export type Row<T> = {
  key: string;
  item: T;
  /** Já saiu da lista, mas fica montado até acabar de fechar. */
  leaving: boolean;
  /** Entrou depois da lista já estar no ecrã. */
  fresh: boolean;
};

export function settledRows<T>(items: T[], keyOf: (item: T) => string): Row<T>[] {
  return items.map((item) => ({ key: keyOf(item), item, leaving: false, fresh: false }));
}

/** Junta a lista nova à que está no ecrã, deixando no lugar as linhas que saíram. */
export function mergeRows<T>(shown: Row<T>[], items: T[], keyOf: (item: T) => string): Row<T>[] {
  const before = new Map(shown.map((row) => [row.key, row]));
  const next: Row<T>[] = items.map((item) => {
    const key = keyOf(item);
    const row = before.get(key);
    return { key, item, leaving: false, fresh: row ? row.fresh : true };
  });
  const present = new Set(next.map((row) => row.key));

  shown.forEach((row, index) => {
    if (present.has(row.key)) return;
    const previous = shown[index - 1];
    const at = previous ? next.findIndex((other) => other.key === previous.key) + 1 : 0;
    next.splice(at, 0, { ...row, leaving: true });
  });
  return next;
}
