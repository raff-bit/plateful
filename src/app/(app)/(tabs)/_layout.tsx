import { Tabs } from 'expo-router/js-tabs';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Dock, type DockTab } from '../../../components/Dock';
import { LogSheet } from '../../../components/LogSheet';
import { Tokens } from '../../../components/Tokens';
import { LogProvider, useLog } from '../../../state/log';
import { ToastHost } from '../../../state/toast';
import { colors, dialWidth, dock, space } from '../../../theme';

/** Só depois da entrada do mostrador, para não lhe roubar fluidez. */
const PREPARE_MS = 2200;

export default function TabsLayout() {
  // A Evolução prepara-se antes de lá se ir, para o primeiro toque não mostrar um ecrã vazio.
  const [prepared, setPrepared] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setPrepared(true), PREPARE_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <LogProvider>
      <View style={styles.screen}>
        <Tabs
          screenOptions={{
            headerShown: false,
            animation: 'shift',
            lazy: !prepared,
            sceneStyle: { backgroundColor: colors.bg },
          }}
          tabBar={({ state, navigateToTab }) => (
            <Dock
              active={state.routes[state.index].name as DockTab}
              onTab={(tab) => {
                const route = state.routes.find((candidate) => candidate.name === tab);
                if (route) navigateToTab(route.key);
              }}
            />
          )}
        >
          <Tabs.Screen name="index" />
          <Tabs.Screen name="progress" />
        </Tabs>
        <Overlay />
      </View>
    </LogProvider>
  );
}

function Overlay() {
  const { tokens } = useLog();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return (
    <>
      <LogSheet dialWidth={dialWidth(width)} />
      <ToastHost place="bottom" style={{ bottom: insets.bottom + dock.gap + dock.height + space.md }} />
      <Tokens tokens={tokens} />
    </>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: colors.bg } });
