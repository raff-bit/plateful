import type { Nutrition } from '../../supabase/functions/_shared/nutrition';

export function formatNutrition(n: Nutrition): string {
  return `${Math.round(n.kcal)} kcal · P ${Math.round(n.protein)} g · H ${Math.round(n.carbs)} g · G ${Math.round(n.fat)} g`;
}

const dayFormat = new Intl.DateTimeFormat('pt-PT', {
  timeZone: 'Europe/Lisbon',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

export function formatDay(day: string): string {
  const text = dayFormat.format(new Date(`${day}T12:00:00Z`));
  return text.charAt(0).toUpperCase() + text.slice(1);
}