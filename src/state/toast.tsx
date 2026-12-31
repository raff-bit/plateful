import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Press } from '../components/Press';
import { Txt } from '../components/Txt';
import { timing } from '../motion';
import { colors, radius, space, TOUCH } from '../theme';

type Place = 'dial' | 'bottom';
type Toast = { id: number; text: string; undo?: () => void; place: Place };
type ToastApi = {
  toast: Toast | null;
  show: (text: string, options?: { undo?: () => void; place?: Place }) => void;
  hide: () => void;
};

const ToastContext = createContext<ToastApi | null>(null);

const UNDO_MS = 5000;
const NOTE_MS = 3200;

export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (!api) throw new Error('useToast só funciona dentro de ToastProvider.');
  return api;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const lastId = useRef(0);

  const hide = useCallback(() => setToast(null), []);
  const show = useCallback<ToastApi['show']>((text, { undo, place = 'bottom' } = {}) => {
    lastId.current += 1;
    setToast({ id: lastId.current, text, undo, place });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(hide, toast.undo ? UNDO_MS : NOTE_MS);
    return () => clearTimeout(timer);
  }, [toast, hide]);

  const api = useMemo(() => ({ toast, show, hide }), [toast, show, hide]);
  return <ToastContext.Provider value={api}>{children}</ToastContext.Provider>;
}

/** Onde um aviso aparece. Cada ecrã põe um no sítio que não tapa o que acabou de mudar. */
export function ToastHost({ place, style }: { place: Place; style?: StyleProp<ViewStyle> }) {
  const { toast, hide } = useToast();
  const active = toast?.place === place ? toast : null;
  const [last, setLast] = useState(active);
  if (active && active !== last) setLast(active);

  const shown = useSharedValue(0);
  useEffect(() => {
    shown.value = withTiming(active ? 1 : 0, timing(active ? 500 : 250));
  }, [active, shown]);

  const animated = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateY: 22 * (1 - shown.value) }, { scale: 0.95 + 0.05 * shown.value }],
  }));

  return (
    <View style={[styles.host, style]} pointerEvents="box-none">
      <Animated.View
        style={[styles.toast, !last?.undo && styles.plain, animated]}
        pointerEvents={active ? 'auto' : 'none'}
        accessibilityLiveRegion="polite"
        accessibilityElementsHidden={!active}
        importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
      >
        <Txt size="small" weight="medium" color={colors.bg} style={styles.text}>
          {last?.text ?? ''}
        </Txt>
        {last?.undo && (
          <Press
            style={styles.undo}
            onPress={() => {
              last.undo?.();
              hide();
            }}
          >
            <Txt size="small" weight="semibold" color={colors.bg} style={styles.underline}>
              Anular
            </Txt>
          </Press>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: space.lg },
  toast: {
    minHeight: TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: space.lg,
    paddingRight: space.xs,
    borderRadius: radius.round,
    backgroundColor: colors.ink,
  },
  plain: { paddingRight: space.lg },
  text: { flexShrink: 1 },
  undo: { minHeight: TOUCH, justifyContent: 'center', paddingHorizontal: space.md },
  underline: { textDecorationLine: 'underline' },
});
