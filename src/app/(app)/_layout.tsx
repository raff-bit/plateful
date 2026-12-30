import { Stack } from 'expo-router';
import { DataProvider } from '../../state/data';
import { ToastProvider } from '../../state/toast';
import { colors } from '../../theme';

/** Tudo o que só existe com sessão iniciada. */
export default function AppLayout() {
  return (
    <DataProvider>
      <ToastProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'slide_from_right',
            contentStyle: { backgroundColor: colors.bg },
          }}
        />
      </ToastProvider>
    </DataProvider>
  );
}
