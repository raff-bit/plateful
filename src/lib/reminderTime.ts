export type ReminderTime = { hour: number; minute: number };

const TIME_PATTERN = /^(\d{1,2})(?:[:h](\d{2})?)?$/i;

export function parseReminderTime(text: string): ReminderTime | null {
  const match = TIME_PATTERN.exec(text.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = match[2] === undefined ? 0 : Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return { hour, minute };
}

export function formatReminderTime({ hour, minute }: ReminderTime): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}