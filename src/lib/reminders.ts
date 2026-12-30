import 'expo-sqlite/localStorage/install';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { DEFAULT_REMINDER_TIME, parseReminders, serializeReminders, type Reminder } from './reminderList';
import { parseReminderTime } from './reminderTime';

// Os lembretes vivem no telemóvel: a lista em localStorage e uma notificação diária por lembrete ligado.

const NOTIFICATION_PREFIX = 'weight-reminder-';
const CHANNEL_ID = 'weight-reminder';
const STORAGE_KEY = 'plateful.reminders';

// Antes desta versão só havia um lembrete, com este id e esta chave.
const OLD_NOTIFICATION_ID = 'weight-reminder';
const OLD_STORAGE_KEY = 'plateful.reminderTime';

/** Identifica as notificações nossas; as já agendadas por versões anteriores levam este mesmo valor. */
export const REMINDER_URL = '/weight';

function store(reminders: Reminder[]) {
  localStorage.setItem(STORAGE_KEY, serializeReminders(reminders));
}

function notificationId(reminder: Reminder): string {
  return NOTIFICATION_PREFIX + reminder.id;
}

async function scheduledIds(): Promise<Set<string>> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  return new Set(scheduled.map((request) => request.identifier));
}

// No Expo Go em Android, criar canais falha (NullPointerException dentro do Expo Go).
// Nesse caso a notificação vai para o canal por omissão; no APK deve funcionar (confirmar no ticket 012).
async function ensureChannel(): Promise<string | undefined> {
  if (Platform.OS !== 'android') return undefined;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Lembrete do peso',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
    return CHANNEL_ID;
  } catch {
    return undefined;
  }
}

async function schedule(reminder: Reminder): Promise<void> {
  const channelId = await ensureChannel();
  await Notifications.cancelScheduledNotificationAsync(notificationId(reminder));
  await Notifications.scheduleNotificationAsync({
    identifier: notificationId(reminder),
    content: {
      title: 'Hora de se pesar',
      body: 'Registe o peso de hoje no Plateful.',
      data: { url: REMINDER_URL },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: reminder.time.hour,
      minute: reminder.time.minute,
      channelId,
    },
  });
}

/** Traz o lembrete único das versões anteriores para a lista, ligado se estava ligado. */
async function migrate(): Promise<Reminder[]> {
  const saved = localStorage.getItem(OLD_STORAGE_KEY);
  const time = saved ? parseReminderTime(saved) : null;
  const wasOn = (await scheduledIds()).has(OLD_NOTIFICATION_ID);
  if (!time && !wasOn) return [];

  const reminder: Reminder = { id: 'first', time: time ?? DEFAULT_REMINDER_TIME, enabled: wasOn };
  if (wasOn) {
    await schedule(reminder);
    await Notifications.cancelScheduledNotificationAsync(OLD_NOTIFICATION_ID);
  }
  store([reminder]);
  localStorage.removeItem(OLD_STORAGE_KEY);
  return [reminder];
}

export async function loadReminders(): Promise<Reminder[]> {
  const saved = parseReminders(localStorage.getItem(STORAGE_KEY));
  if (saved === null) return migrate();
  // O telemóvel é que sabe o que vai mesmo tocar.
  const scheduled = await scheduledIds();
  return saved.map((reminder) => ({
    ...reminder,
    enabled: reminder.enabled && scheduled.has(notificationId(reminder)),
  }));
}

export async function askPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Guarda a lista e põe as notificações do telemóvel de acordo com ela. */
export async function applyReminders(reminders: Reminder[]): Promise<void> {
  store(reminders);
  const wanted = new Set(reminders.filter((reminder) => reminder.enabled).map(notificationId));
  const scheduled = await scheduledIds();
  await Promise.all(
    [...scheduled]
      .filter((id) => id.startsWith(NOTIFICATION_PREFIX) && !wanted.has(id))
      .map((id) => Notifications.cancelScheduledNotificationAsync(id)),
  );
  // Um a um: agendar volta a criar o canal, e duas criações ao mesmo tempo não ajudam ninguém.
  for (const reminder of reminders) {
    if (reminder.enabled) await schedule(reminder);
  }
}

/** Ao terminar a sessão nada pode tocar, mas as horas ficam guardadas para quando se voltar a entrar. */
export async function cancelAllReminders(): Promise<void> {
  const saved = parseReminders(localStorage.getItem(STORAGE_KEY));
  if (saved) store(saved.map((reminder) => ({ ...reminder, enabled: false })));
  const scheduled = await scheduledIds();
  await Promise.all(
    [...scheduled]
      .filter((id) => id === OLD_NOTIFICATION_ID || id.startsWith(NOTIFICATION_PREFIX))
      .map((id) => Notifications.cancelScheduledNotificationAsync(id)),
  );
}
