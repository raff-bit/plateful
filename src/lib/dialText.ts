import type { Lens } from '../theme';

const MACRO: Record<Exclude<Lens, 'kcal'>, string> = { protein: 'proteína', carbs: 'hidratos', fat: 'gordura' };

export type DialText = { value: number; label: string };

/** O número grande e a frase por baixo dele. `previewing`: há uma refeição por guardar. */
export function dialText(lens: Lens, total: number, goal: number, previewing: boolean): DialText {
  const left = Math.round(goal) - Math.round(total);
  const value = Math.abs(left);
  if (lens === 'kcal') {
    if (left < 0) return { value, label: 'kcal acima do objetivo' };
    return { value, label: previewing ? 'kcal ficam por comer' : 'kcal por comer' };
  }
  const name = MACRO[lens];
  if (left < 0) return { value, label: `g de ${name} a mais` };
  return { value, label: previewing ? `g de ${name} ficam por comer` : `g de ${name} por comer` };
}
