import type { Nutrition } from '../supabase/functions/_shared/nutrition';

// Tudo o que é visual e se repete na app vive aqui: cores, letra, espaços e cantos.
// Os ecrãs e os componentes usam estes nomes e nunca valores soltos.

export type Lens = keyof Nutrition;

/** Mistura duas cores #rrggbb; `amount` é quanto fica da primeira (0 a 1). */
export function mix(first: string, second: string, amount: number): string {
  const channel = (hex: string, at: number) => parseInt(hex.slice(at, at + 2), 16);
  return `#${[1, 3, 5]
    .map((at) => Math.round(channel(first, at) * amount + channel(second, at) * (1 - amount)))
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('')}`;
}

const bg = '#131512';
const card = '#1c1f1a';
const lime = '#cfe76e';
const over = '#ff8f63';

export const colors = {
  bg,
  card,
  sheet: '#23271f',
  dock: '#2d3128',
  ink: '#f7f8f2',
  dim: '#abb2a2',
  fill: 'rgba(255,255,255,0.08)',
  fillPressed: 'rgba(255,255,255,0.15)',
  rowOpen: 'rgba(255,255,255,0.045)',
  line: 'rgba(255,255,255,0.07)',
  track: 'rgba(255,255,255,0.1)',
  tick: 'rgba(255,255,255,0.2)',
  switchOff: 'rgba(255,255,255,0.16)',
  guide: 'rgba(255,255,255,0.34)',
  handle: 'rgba(255,255,255,0.28)',
  scrim: 'rgba(0,0,0,0.62)',
  shadow: 'rgba(0,0,0,0.42)',
  /** Brilho no centro do mostrador; desenha-se quase transparente. */
  glare: '#ffffff',
  lime,
  onLime: '#1a2006',
  limeSoft: mix(lime, card, 0.15),
  limeRing: mix(lime, bg, 0.78),
  bar: mix(lime, card, 0.5),
  /** Laranja quer dizer uma única coisa: acima do objetivo (ou um erro a corrigir). */
  over,
  barOver: mix(over, card, 0.72),
} as const;

export const lensColor: Record<Lens, string> = {
  kcal: lime,
  protein: '#86cdf0',
  carbs: '#ffcb69',
  fat: '#f4a5c0',
};

export const fonts = {
  light: 'RedHatDisplay_300Light',
  regular: 'RedHatDisplay_400Regular',
  medium: 'RedHatDisplay_500Medium',
  semibold: 'RedHatDisplay_600SemiBold',
} as const;

export type FontWeight = keyof typeof fonts;

export const type = {
  caption: { fontSize: 14, lineHeight: 19 },
  small: { fontSize: 15, lineHeight: 20 },
  body: { fontSize: 16, lineHeight: 21 },
  lead: { fontSize: 17, lineHeight: 23 },
  button: { fontSize: 18, lineHeight: 24 },
  unit: { fontSize: 22, lineHeight: 28 },
  time: { fontSize: 26, lineHeight: 34, letterSpacing: -0.5 },
  input: { fontSize: 27, lineHeight: 34, letterSpacing: -0.4 },
  title: { fontSize: 28, lineHeight: 34, letterSpacing: -0.56 },
} as const;

export type TypeSize = keyof typeof type;

/** Tamanhos dos números que rolam. */
export const numbers = { detail: 15, of: 16, button: 18, row: 18, pill: 19, macro: 25, weight: 28, card: 42, dial: 88 } as const;

/** O texto do sistema pode crescer, mas só até onde a disposição aguenta. */
export const MAX_FONT_SCALE = 1.3;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;

export const radius = { sm: 16, pill: 17, md: 22, card: 26, sheet: 32, round: 999 } as const;

/** Menor alvo para um dedo. */
export const TOUCH = 44;

export const dock = { height: 72, item: 58, itemWidth: 98, add: 62, gap: 20 } as const;

/** Largura do mostrador: enche o ecrã de um telemóvel e para de crescer num maior. */
export function dialWidth(screen: number): number {
  return Math.min(screen - 2 * space.lg, 328);
}
