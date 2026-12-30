import { useLayoutEffect, useRef } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { timing } from '../motion';
import { Txt } from './Txt';
import type { ComponentProps } from 'react';

type Props = ComponentProps<typeof Txt> & {
  children: string;
  /** De onde vem o texto novo. */
  from?: { x?: number; y?: number };
};

/** Texto que, quando muda, entra a deslizar em vez de saltar. */
export function SwapText({ children, from = { y: 8 }, ...rest }: Props) {
  const shown = useSharedValue(1);
  const previous = useRef(children);
  const { x = 0, y = 0 } = from;

  useLayoutEffect(() => {
    if (previous.current === children) return;
    previous.current = children;
    shown.value = withSequence(withTiming(0, { duration: 0 }), withTiming(1, timing(440)));
  }, [children, shown]);

  const style = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateX: x * (1 - shown.value) }, { translateY: y * (1 - shown.value) }],
  }));

  return (
    <Animated.View style={style}>
      <Txt {...rest}>{children}</Txt>
    </Animated.View>
  );
}
