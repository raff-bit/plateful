import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { timing } from '../motion';

type Props = {
  open: boolean;
  /** Como aparece da primeira vez; com `false` e `open`, entra a abrir. */
  startOpen?: boolean;
  onClosed?: () => void;
  /** Só monta o conteúdo enquanto se vê. */
  lazy?: boolean;
  children: ReactNode;
};

/** Abre e fecha em altura, para o que está por baixo deslizar em vez de saltar. */
export function Collapsible({ open, startOpen = open, onClosed, lazy = false, children }: Props) {
  const progress = useSharedValue(startOpen ? 1 : 0);
  const natural = useSharedValue(-1);
  const measured = useRef(false);
  const [mounted, setMounted] = useState(open || !lazy);
  if (open && !mounted) setMounted(true);

  const closed = useCallback(() => {
    if (lazy) {
      measured.current = false;
      natural.set(-1);
      setMounted(false);
    }
    onClosed?.();
  }, [lazy, natural, onClosed]);

  useEffect(() => {
    progress.value = withTiming(open ? 1 : 0, timing(460), (finished) => {
      if (finished && !open) scheduleOnRN(closed);
    });
  }, [open, closed, progress]);

  const style = useAnimatedStyle(() => {
    if (natural.value < 0) return progress.value === 1 ? {} : { height: 0, opacity: 0 };
    return { height: natural.value * progress.value, opacity: progress.value };
  });

  return (
    <Animated.View
      style={[styles.box, style]}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
    >
      <View
        onLayout={(event) => {
          const { height } = event.nativeEvent.layout;
          if (height === 0) return;
          natural.set(measured.current ? withTiming(height, timing(300)) : height);
          measured.current = true;
        }}
      >
        {mounted && children}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({ box: { overflow: 'hidden' } });
