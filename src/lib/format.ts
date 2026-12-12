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

const timeFormat = new Intl.DateTimeFormat('pt-PT', {
  timeZone: 'Europe/Lisbon',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatTime(instant: string): string {
  return timeFormat.format(new Date(instant));
}

export function formatKg(kg: number): string {
  return `${kg.toFixed(1).replace('.', ',')} kg`;
}

export function formatShortDay(day: string): string {
  return `${day.slice(8)}/${day.slice(5, 7)}`;
}