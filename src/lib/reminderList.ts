import { formatReminderTime, parseReminderTime, type ReminderTime } from './reminderTime';

export type Reminder = { id: string; time: ReminderTime; enabled: boolean };

export const DEFAULT_REMINDER_TIME: ReminderTime = { hour: 8, minute: 0 };

function sameTime(a: ReminderTime, b: ReminderTime): boolean {
  return a.hour === b.hour && a.minute === b.minute;
}

export function sortReminders(reminders: Reminder[]): Reminder[] {
  return [...reminders].sort((a, b) => a.time.hour * 60 + a.time.minute - (b.time.hour * 60 + b.time.minute));
}

/** Dois lembretes à mesma hora só fariam o telemóvel tocar duas vezes. */
export function timeTaken(reminders: Reminder[], time: ReminderTime, exceptId?: string): boolean {
  return reminders.some((reminder) => reminder.id !== exceptId && sameTime(reminder.time, time));
}

/** Uma hora livre para um lembrete novo: a primeira, de hora em hora, a contar das 8:00. */
export function freeTime(reminders: Reminder[]): ReminderTime {
  for (let step = 0; step < 24; step += 1) {
    const time = { hour: (DEFAULT_REMINDER_TIME.hour + step) % 24, minute: 0 };
    if (!timeTaken(reminders, time)) return time;
  }
  return DEFAULT_REMINDER_TIME;
}

export function serializeReminders(reminders: Reminder[]): string {
  return JSON.stringify(
    reminders.map(({ id, time, enabled }) => ({ id, time: formatReminderTime(time), enabled })),
  );
}

/** Lê o que ficou guardado, ignorando o que não se perceba. */
export function parseReminders(saved: string | null): Reminder[] | null {
  if (saved === null) return null;
  try {
    const list: unknown = JSON.parse(saved);
    if (!Array.isArray(list)) return null;
    const reminders = list.flatMap((entry: { id?: unknown; time?: unknown; enabled?: unknown } | null) => {
      const time = typeof entry?.time === 'string' ? parseReminderTime(entry.time) : null;
      if (!time || typeof entry?.id !== 'string') return [];
      return [{ id: entry.id, time, enabled: entry.enabled === true }];
    });
    return sortReminders(reminders);
  } catch {
    return null;
  }
}

/** Liga um lembrete à sua notificação, por isso não pode mudar com a hora. */
export function newReminderId(): string {
  return `r${Date.now()}`;
}
