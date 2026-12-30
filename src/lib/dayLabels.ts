import { formatDay } from './format';
import { addDays } from './weightChart';

const weekdayFormat = new Intl.DateTimeFormat('pt-PT', { timeZone: 'UTC', weekday: 'long' });

export function weekday(day: string): string {
  return weekdayFormat.format(new Date(`${day}T12:00:00Z`));
}

export function dayTitle(day: string, today: string): string {
  if (day === today) return 'Hoje';
  if (day === addDays(today, -1)) return 'Ontem';
  return formatDay(day);
}

/** Os últimos `count` dias, do mais antigo para hoje. */
export function lastDays(today: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) => addDays(today, index - count + 1));
}
