export const MIN_KG = 20;
export const MAX_KG = 400;

export function parseWeight(text: string): number | null {
  const trimmed = text.trim().replace(',', '.');
  if (trimmed === '') return null;
  const value = Number(trimmed);
  if (!Number.isFinite(value)) return null;
  const rounded = Math.round(value * 10) / 10;
  if (rounded < MIN_KG || rounded > MAX_KG) return null;
  return rounded;
}