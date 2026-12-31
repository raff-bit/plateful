import type { Session } from '@supabase/supabase-js';
import { RedHatDisplay_300Light } from '@expo-google-fonts/red-hat-display/300Light';
import { RedHatDisplay_400Regular } from '@expo-google-fonts/red-hat-display/400Regular';
import { RedHatDisplay_500Medium } from '@expo-google-fonts/red-hat-display/500Medium';
import { RedHatDisplay_600SemiBold } from '@expo-google-fonts/red-hat-display/600SemiBold';
import { useFonts } from 'expo-font';
import { DarkTheme, router, Stack, ThemeProvider, type Theme } from 'expo-router';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { cancelAllReminders, REMINDER_URL } from '../lib/reminders';
import { supabase } from '../lib/supabase';
import { colors } from '../theme';

SplashScreen.preventAutoHideAsync();

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const theme: Theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.bg,
    card: colors.bg,
    text: colors.ink,
    border: colors.line,
    primary: colors.lime,
  },
};

export default function RootLayout() {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [fontsLoaded, fontsError] = useFonts({
    RedHatDisplay_300Light,
    RedHatDisplay_400Regular,
    RedHatDisplay_500Medium,
    RedHatDisplay_600SemiBold,
  });

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession);
      setChecking(false);
      if (event === 'SIGNED_OUT') {
        cancelAllReminders().catch(() => {});
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const ready = !checking && (fontsLoaded || fontsError !== null);
  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  const isLoggedIn = session !== null;
  const lastResponse = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!ready || !isLoggedIn || !lastResponse) return;
    if (lastResponse.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    if (lastResponse.notification.request.content.data?.url !== REMINDER_URL) return;
    Notifications.clearLastNotificationResponse();
    router.navigate({ pathname: '/progress', params: { weigh: '1' } });
  }, [ready, isLoggedIn, lastResponse]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <ThemeProvider value={theme}>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: colors.bg } }}>
          <Stack.Protected guard={isLoggedIn}>
            <Stack.Screen name="(app)" />
          </Stack.Protected>
          <Stack.Protected guard={!isLoggedIn}>
            <Stack.Screen name="login" />
          </Stack.Protected>
        </Stack>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.bg } });
