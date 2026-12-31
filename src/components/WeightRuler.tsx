import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { formatKg } from '../lib/format';
import { haptics } from '../lib/haptics';
import { MAX_KG, MIN_KG } from '../lib/weight';
import { timing } from '../motion';
import { colors } from '../theme';
import { Fade } from './Fade';
import { Txt } from './Txt';

const KG = 110;
const TENTH = KG / 10;
const HEIGHT = 84;
const TENTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const TEETH = TENTHS.map((tenth) => `M${tenth * TENTH + 0.75} 0V${tenth === 5 ? 20 : 14}`).join('');

type Props = { width: number; value: number; onChange: (kg: number) => void };

/** Régua que se arrasta; um quilo ocupa a largura de um polegar e cada risco são 100 g. */
export function WeightRuler({ width, value, onChange }: Props) {
  const position = useSharedValue(value);
  const start = useSharedValue(value);
  // Verdade desde que o dedo começa a arrastar até a régua assentar.
  const held = useSharedValue(false);
  const dragged = useSharedValue(false);
  const reported = useRef(value);
  const [center, setCenter] = useState(Math.round(value));

  useEffect(() => {
    // Um valor que não saiu daqui (escrito, ou de outro dia) leva a régua até lá.
    if (reported.current === value) return;
    reported.current = value;
    position.value = withTiming(value, timing(500));
  }, [value, position]);

  const report = (kg: number) => {
    haptics.tick();
    reported.current = kg;
    onChange(kg);
  };

  useAnimatedReaction(
    () => Math.round(position.value * 10),
    (tenths, previous) => {
      if (previous === null || tenths === previous || !held.value) return;
      scheduleOnRN(report, tenths / 10);
    },
  );
  useAnimatedReaction(
    () => Math.round(position.value),
    (kg, previous) => {
      if (previous !== null && kg !== previous) scheduleOnRN(setCenter, kg);
    },
  );

  const pan = usePanGesture({
    activeOffsetX: [-4, 4],
    failOffsetY: [-14, 14],
    onBegin: () => {
      cancelAnimation(position);
      dragged.value = false;
    },
    onActivate: () => {
      held.set(true);
      dragged.value = true;
      start.value = position.value;
    },
    onUpdate: (event) => {
      position.set(Math.min(MAX_KG, Math.max(MIN_KG, start.value - event.translationX / KG)));
    },
    onDeactivate: (event) => {
      // Continua com a velocidade do dedo e assenta no risco mais próximo.
      const glide = position.value - (event.velocityX / KG) * 0.18;
      const rest = Math.round(Math.min(MAX_KG, Math.max(MIN_KG, glide)) * 10) / 10;
      const duration = 260 + Math.min(700, Math.abs(rest - position.value) * 260);
      position.set(
        withTiming(rest, timing(duration, Easing.out(Easing.poly(4))), (finished) => {
          if (finished) held.set(false);
        }),
      );
    },
    onFinalize: () => {
      if (dragged.value) return;
      // Um toque parou a régua a meio do caminho: assenta ali.
      position.set(
        withTiming(Math.round(position.value * 10) / 10, timing(150), () => {
          held.set(false);
        }),
      );
    },
  });

  const reach = Math.ceil(width / KG / 2) + 1;
  const marks = Array.from({ length: reach * 2 + 1 }, (_, index) => center - reach + index);
  const nudge = (by: number) => {
    const next = Math.round(Math.min(MAX_KG, Math.max(MIN_KG, value + by)) * 10) / 10;
    onChange(next);
  };

  return (
    <GestureDetector gesture={pan}>
      <View
        style={[styles.ruler, { width }]}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Peso"
        accessibilityValue={{ text: formatKg(value) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) => nudge(event.nativeEvent.actionName === 'increment' ? 0.1 : -0.1)}
      >
        {marks.map((kg) => (
          <Mark key={kg} kg={kg} position={position} middle={width / 2} />
        ))}
        <Fade color={colors.sheet} side="left" style={[styles.fade, { left: 0, width: width * 0.28 }]} />
        <Fade color={colors.sheet} side="right" style={[styles.fade, { right: 0, width: width * 0.28 }]} />
        <View style={[styles.pointer, { left: width / 2 - 2 }]} />
      </View>
    </GestureDetector>
  );
}

function Mark({ kg, position, middle }: { kg: number; position: SharedValue<number>; middle: number }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: middle + (kg - position.value) * KG }] }));
  return (
    <Animated.View style={[styles.mark, style]} pointerEvents="none">
      <Svg width={KG} height={28}>
        <Path d={TEETH} stroke={colors.ink} strokeOpacity={0.4} strokeWidth={1.5} />
        <Path d="M0.75 0V28" stroke={colors.ink} strokeOpacity={0.75} strokeWidth={1.5} />
      </Svg>
      <Txt size="lead" color={colors.dim} align="center" style={styles.label}>
        {kg}
      </Txt>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  ruler: { height: HEIGHT, overflow: 'hidden' },
  mark: { position: 'absolute', top: 6, left: 0, width: KG },
  label: { width: 60, marginLeft: -30, marginTop: 10 },
  fade: { position: 'absolute', top: 0, bottom: 0 },
  pointer: { position: 'absolute', top: 0, width: 4, height: 42, borderRadius: 2, backgroundColor: colors.lime },
});
