import 'expo-sqlite/localStorage/install';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { formatReminderTime, parseReminderTime, type ReminderTime } from './reminderTime';

const NOTIFICATION_ID = 'weight-reminder';
const CHANNEL_ID = 'weight-reminder';
const STORAGE_KEY = 'plateful.reminderTime';
export const REMINDER_URL = '/weight';
export const DEFAULT_REMINDER_TIME: ReminderTime = { hour: 8, minute: 0 };

export type ReminderState = { enabled: boolean; time: ReminderTime };

export async function getReminder(): Promise<ReminderState> {
  const saved = localStorage.getItem(STORAGE_KEY);
  const time = (saved && parseReminderTime(saved)) || DEFAULT_REMINDER_TIME;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const enabled = scheduled.some((request) => request.identifier === NOTIFICATION_ID);
  return { enabled, time };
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

export async function enableReminder(time: ReminderTime): Promise<'enabled' | 'denied'> {
  const channelId = await ensureChannel();

  let permission = await Notifications.getPermissionsAsync();
  if (!permission.granted) {
    permission = await Notifications.requestPermissionsAsync();
  }
  if (!permission.granted) return 'denied';

  await Notifications.cancelScheduledNotificationAsync(NOTIFICATION_ID);
  await Notifications.scheduleNotificationAsync({
    identifier: NOTIFICATION_ID,
    content: {
      title: 'Hora de te pesares',
      body: 'Regista o peso de hoje no Plateful.',
      data: { url: REMINDER_URL },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: time.hour,
      minute: time.minute,
      channelId,
    },
  });
  localStorage.setItem(STORAGE_KEY, formatReminderTime(time));
  return 'enabled';
}

export async function disableReminder(): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(NOTIFICATION_ID);
}
