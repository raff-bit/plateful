import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import type { Point } from '../lib/dial';
import { timing } from '../motion';
import { colors } from '../theme';

export type Token = { id: string; from: Point; to: Point; index: number };

const SIZE = 18;

/** Os pontos que levam cada alimento da folha até à faixa do mostrador. */
export function Tokens({ tokens }: { tokens: Token[] }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden>
      {tokens.map((token) => (
        <Flight key={token.id} token={token} />
      ))}
    </View>
  );
}

function Flight({ token: { from, to, index } }: { token: Token }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(index * 55, withTiming(1, timing(640, Easing.bezier(0.45, 0.05, 0.35, 1))));
  }, [index, progress]);

  // Curva de Bézier: o ponto sobe aberto para um dos lados e entra na faixa.
  const bend = {
    x: (from.x + to.x) / 2 + (to.x > from.x ? -70 : 70),
    y: Math.min(from.y, to.y) + Math.abs(from.y - to.y) * 0.3,
  };

  const style = useAnimatedStyle(() => {
    const t = progress.value;
    const u = 1 - t;
    return {
      opacity: t === 0 || t === 1 ? 0 : 1,
      transform: [
        { translateX: u * u * from.x + 2 * u * t * bend.x + t * t * to.x - SIZE / 2 },
        { translateY: u * u * from.y + 2 * u * t * bend.y + t * t * to.y - SIZE / 2 },
        { scale: t < 0.15 ? 0.4 + t * 4 : 1 - t * 0.35 },
      ],
    };
  });

  return <Animated.View style={[styles.token, style]} />;
}

const styles = StyleSheet.create({
  token: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    backgroundColor: colors.lime,
  },
});
