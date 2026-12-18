import { useEffect, useState } from 'react';
import { Stack, router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { REMINDER_URL, disableReminder } from '../lib/reminder';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export default function RootLayout() {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession);
      setChecking(false);
      if (event === 'SIGNED_OUT') {
        disableReminder().catch(() => {});
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const isLoggedIn = session !== null;
  const lastResponse = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (checking || !isLoggedIn || !lastResponse) return;
    if (lastResponse.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    if (lastResponse.notification.request.content.data?.url !== REMINDER_URL) return;
    Notifications.clearLastNotificationResponse();
    router.push(REMINDER_URL);
  }, [checking, isLoggedIn, lastResponse]);

  if (checking) {
    return null;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={isLoggedIn}>
        <Stack.Screen name="index" />
        <Stack.Screen name="goals" options={{ headerShown: true, title: 'Objetivos' }} />
        <Stack.Screen name="history/index" options={{ headerShown: true, title: 'Histórico' }} />
        <Stack.Screen name="history/[day]" options={{ headerShown: true }} />
        <Stack.Screen name="weight" options={{ headerShown: true, title: 'Peso' }} />
      </Stack.Protected>
      <Stack.Protected guard={!isLoggedIn}>
        <Stack.Screen name="login" />
      </Stack.Protected>
    </Stack >
  );
}