// Geometria do mostrador. Um valor vai de 0 (em baixo à esquerda) a 1 (em baixo à direita),
// ao longo de 236 graus. As funções são worklets para poderem correr na thread da interface.

export const SWEEP = 236;
const START = 208;

/** Folga entre dois troços da faixa, em fração do arco. */
const GAP = 0.0035;

export type Point = { x: number; y: number };
export type Ring = { cx: number; cy: number; radius: number };
export type Piece = { from: number; to: number };

export type DialScale = {
  /** Valor que corresponde ao fim do arco: o objetivo ou, se o dia já passou dele, o total. */
  end: number;
  /** Onde fica o ponteiro. */
  used: number;
  /** Onde fica o objetivo; menor que 1 quando se passa dele. */
  goal: number;
  over: boolean;
  /** Um troço por refeição, da primeira à última. */
  pieces: Piece[];
  /** O troço da refeição que ainda não foi guardada. */
  preview: Piece;
};

export function dialScale(values: number[], goal: number, preview = 0): DialScale {
  const total = values.reduce((sum, value) => sum + value, 0);
  const end = Math.max(goal, total + preview, 1);
  let eaten = 0;
  const pieces = values.map((value) => {
    const from = eaten / end;
    eaten += value;
    return { from, to: eaten / end };
  });
  return {
    end,
    used: total / end,
    goal: Math.min(1, goal / end),
    over: total + preview > goal,
    pieces,
    preview: { from: total / end, to: (total + preview) / end },
  };
}

/** Encolhe um troço para deixar folga aos vizinhos, sem folga nas pontas do arco. */
export function withGap({ from, to }: Piece): Piece {
  const start = from > 0.0001 ? from + GAP : 0;
  const finish = to < 0.9999 ? to - GAP : 1;
  return { from: start, to: Math.max(finish, start) };
}

export function polar({ cx, cy, radius }: Ring, fraction: number): Point {
  'worklet';
  const angle = ((START - SWEEP * fraction) * Math.PI) / 180;
  return { x: cx + radius * Math.cos(angle), y: cy - radius * Math.sin(angle) };
}

function point(ring: Ring, fraction: number): string {
  'worklet';
  const { x, y } = polar(ring, fraction);
  return `${x.toFixed(2)} ${y.toFixed(2)}`;
}

/** Linha em arco, para desenhar com contorno. */
export function arcPath(ring: Ring, from: number, to: number): string {
  'worklet';
  const large = (to - from) * SWEEP > 180 ? 1 : 0;
  return `M${point(ring, from)}A${ring.radius} ${ring.radius} 0 ${large} 1 ${point(ring, to)}`;
}

/** Faixa em arco com espessura, já fechada. Só as pontas do mostrador são redondas. */
export function bandPath(ring: Ring, width: number, from: number, to: number): string {
  'worklet';
  if (to - from < 0.0008) return 'M0 0';
  const outer = { ...ring, radius: ring.radius + width / 2 };
  const inner = { ...ring, radius: ring.radius - width / 2 };
  const large = (to - from) * SWEEP > 180 ? 1 : 0;
  const cap = `A${width / 2} ${width / 2} 0 0 1 `;
  const finish = to > 0.9995 ? cap : 'L';
  const start = from < 0.0005 ? cap : 'L';
  return (
    `M${point(outer, from)}A${outer.radius} ${outer.radius} 0 ${large} 1 ${point(outer, to)}` +
    `${finish}${point(inner, to)}A${inner.radius} ${inner.radius} 0 ${large} 0 ${point(inner, from)}` +
    `${start}${point(outer, from)}Z`
  );
}

/** Traço curto na direção do centro (marcas, ponteiro). */
export function radialPath(ring: Ring, fraction: number, inside: number, outside: number): string {
  'worklet';
  return `M${point({ ...ring, radius: inside }, fraction)}L${point({ ...ring, radius: outside }, fraction)}`;
}
