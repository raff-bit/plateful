import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// Toques curtos na mão. No Android usa os efeitos do próprio sistema, que são mais nítidos
// e respeitam a definição de vibração do telemóvel. Se falhar, a app segue sem vibrar.

const API = Platform.OS === 'android' ? Number(Platform.Version) : 0;
const { AndroidHaptics } = Haptics;

// Os efeitos mais recentes não existem em todas as versões do Android.
const TICK = API >= 34 ? AndroidHaptics.Segment_Frequent_Tick : AndroidHaptics.Clock_Tick;
const SELECT = API >= 34 ? AndroidHaptics.Segment_Tick : AndroidHaptics.Clock_Tick;
const SUCCESS = API >= 30 ? AndroidHaptics.Confirm : AndroidHaptics.Long_Press;
const WARNING = API >= 30 ? AndroidHaptics.Reject : AndroidHaptics.Long_Press;

function run(android: Haptics.AndroidHaptics, other: () => Promise<void>) {
  if (Platform.OS === 'web') return;
  const effect = Platform.OS === 'android' ? Haptics.performAndroidHapticsAsync(android) : other();
  effect.catch(() => {});
}

export const haptics = {
  /** Um dente de uma escala: gramas, régua do peso. */
  tick: () => run(TICK, () => Haptics.selectionAsync()),
  /** Escolher um dia, um macro, um separador. */
  select: () => run(SELECT, () => Haptics.selectionAsync()),
  /** Abrir a folha de registo. */
  press: () => run(AndroidHaptics.Context_Click, () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Uma refeição ou uma pesagem ficou registada. */
  success: () => run(SUCCESS, () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () => run(WARNING, () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
};
