import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { springTouch, timing } from '../motion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  /** Tamanho enquanto o dedo está em cima. */
  scaleTo?: number;
  children?: ReactNode;
};

/** Botão que cede ao dedo e volta com uma mola. */
export function Press({ style, scaleTo = 0.96, onPressIn, onPressOut, ...rest }: Props) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      style={[style, animated]}
      onPressIn={(event) => {
        scale.set(withTiming(scaleTo, timing(100)));
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        scale.set(withSpring(1, springTouch));
        onPressOut?.(event);
      }}
    />
  );
}
