import type { Nutrition } from '../../supabase/functions/_shared/nutrition';

export type Goals = Nutrition;

export type ProgressStatus = 'below' | 'reached' | 'above';

export type Progress = {
  total: number;
  goal: number;
  remaining: number;
  fraction: number;
  status: ProgressStatus;
};

export function progress(total: number, goal: number): Progress {
  const shown = Math.round(total);
  const remaining = goal - shown;
  const fraction = goal > 0 ? Math.min(shown / goal, 1) : shown > 0 ? 1 : 0;
  const status: ProgressStatus = shown < goal ? 'below' : shown === goal ? 'reached' : 'above';
  return { total: shown, goal, remaining, fraction, status };
}

export function parseGoal(text: string): number | null {
  const trimmed = text.trim().replace(',', '.');
  if (trimmed === '') return null;
  const value = Number(trimmed);
  if (!Number.isFinite(value) || value < 0 || value > 20000) return null;
  return Math.round(value);
}