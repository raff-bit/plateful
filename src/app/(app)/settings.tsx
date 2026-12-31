import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RoundButton } from '../../components/Buttons';
import { Card } from '../../components/Card';
import { GoalsCard } from '../../components/GoalsCard';
import { Press } from '../../components/Press';
import { RemindersCard } from '../../components/RemindersCard';
import { Rise } from '../../components/Rise';
import { Txt } from '../../components/Txt';
import { exportMealsCsv } from '../../lib/exportMeals';
import { INSA_CITATION } from '../../lib/insa';
import { supabase } from '../../lib/supabase';
import { ToastHost, useToast } from '../../state/toast';
import { colors, space } from '../../theme';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { show } = useToast();
  const [exporting, setExporting] = useState(false);

  const exportMeals = async () => {
    setExporting(true);
    try {
      if ((await exportMealsCsv()) === 'empty') show('Ainda não há refeições para exportar.');
    } catch {
      show('Não consegui exportar. Tente outra vez.');
    } finally {
      setExporting(false);
    }
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) show('Não consegui terminar a sessão. Tente outra vez.');
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={{
          gap: space.md,
          paddingTop: insets.top + space.sm,
          paddingBottom: insets.bottom + 72,
          paddingHorizontal: space.lg,
        }}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <RoundButton icon="back" size={23} label="Voltar" onPress={() => router.back()} />
          <Txt size="title" weight="medium" accessibilityRole="header">
            Definições
          </Txt>
        </View>
        <Rise delay={60}>
          <GoalsCard />
        </Rise>
        <Rise delay={110}>
          <RemindersCard />
        </Rise>
        <Rise delay={160}>
          <Card style={styles.actions}>
            <Press style={styles.action} scaleTo={0.985} disabled={exporting} onPress={exportMeals}>
              <Txt size="lead">{exporting ? 'A preparar o ficheiro' : 'Exportar refeições em CSV'}</Txt>
            </Press>
            <Press style={[styles.action, styles.line]} scaleTo={0.985} onPress={signOut}>
              <Txt size="lead">Terminar sessão</Txt>
            </Press>
          </Card>
        </Rise>
        <Rise delay={210}>
          <Txt size="caption" color={colors.dim} style={styles.source} selectable>
            {INSA_CITATION}
          </Txt>
        </Rise>
      </ScrollView>
      <ToastHost place="bottom" style={{ bottom: insets.bottom + space.lg }} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.md },
  actions: { paddingVertical: space.xs },
  action: { minHeight: 58, justifyContent: 'center' },
  line: { borderTopWidth: 1, borderTopColor: colors.line },
  source: { paddingHorizontal: space.sm, paddingTop: space.xs },
});
