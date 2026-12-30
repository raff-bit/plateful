import { useEffect, type ReactNode } from 'react';
import type { LayoutChangeEvent, StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { timing } from '../motion';

type Props = {
  /** Enquanto for false o conteúdo espera, invisível. */
  play?: boolean;
  delay?: number;
  duration?: number;
  x?: number;
  y?: number;
  style?: StyleProp<ViewStyle>;
  onLayout?: (event: LayoutChangeEvent) => void;
  children: ReactNode;
};

/** Entrada: o conteúdo sobe para o seu lugar enquanto aparece. */
export function Rise({ play = true, delay = 0, duration = 640, x = 0, y = 26, style, onLayout, children }: Props) {
  const shown = useSharedValue(0);

  useEffect(() => {
    shown.value = play ? withDelay(delay, withTiming(1, timing(duration))) : 0;
  }, [play, delay, duration, shown]);

  const animated = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateX: x * (1 - shown.value) }, { translateY: y * (1 - shown.value) }],
  }));

  return (
    <Animated.View style={[style, animated]} onLayout={onLayout}>
      {children}
    </Animated.View>
  );
}
