import { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
  type StyleProp,
  type TextInputInstance,
  type ViewStyle,
} from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { haptics } from '../lib/haptics';
import { springTouch, timing } from '../motion';
import { colors, fonts, MAX_FONT_SCALE, numbers, radius } from '../theme';
import { textWidth } from './RollingNumber';
import { Txt } from './Txt';

type Props = {
  label: string;
  unit: string;
  value: number;
  /** Quanto muda em cada dente ao arrastar. */
  step: number;
  min: number;
  max: number;
  /** Unidades por ponto de arrasto. */
  speed?: number;
  onChange: (value: number) => void;
  /** Chamado quando o dedo sai ou se acaba de escrever. */
  onSettle?: (value: number) => void;
  onFocus?: () => void;
  style?: StyleProp<ViewStyle>;
};

const TOOTH = 7;
const SCALE_WIDTH = 220;
const TEETH = Array.from({ length: SCALE_WIDTH / TOOTH }, (_, index) => `M${index * TOOTH + 0.75} 0V10`).join('');

/** Um valor que se arrasta para o lado ou se escreve. */
export function ValuePill(props: Props) {
  const { label, unit, value, step, min, max, speed = 0.8, onChange, onSettle, onFocus, style } = props;
  const input = useRef<TextInputInstance>(null);
  // Enquanto se escreve, o campo mostra o que se escreveu, mesmo que ainda não seja válido.
  const [typed, setTyped] = useState<string | null>(null);

  const scaled = Math.min(useWindowDimensions().fontScale, MAX_FONT_SCALE);

  const start = useSharedValue(value);
  const current = useSharedValue(value);
  const teeth = useSharedValue(value / step);
  const dragging = useSharedValue(0);

  useEffect(() => {
    teeth.value = withTiming(value / step, timing(200));
  }, [value, step, teeth]);

  const change = (next: number) => {
    haptics.tick();
    setTyped(null);
    onChange(next);
  };
  const settle = (next: number) => onSettle?.(next);
  const beginDrag = () => input.current?.blur();
  const beginTyping = () => input.current?.focus();

  const pan = usePanGesture({
    activeOffsetX: [-6, 6],
    failOffsetY: [-12, 12],
    onActivate: () => {
      start.value = value;
      current.value = value;
      dragging.value = withTiming(1, timing(150));
      scheduleOnRN(beginDrag);
    },
    onUpdate: (event) => {
      const raw = Math.round((start.value + event.translationX * speed) / step) * step;
      const next = Math.min(max, Math.max(min, raw));
      if (next === current.value) return;
      current.value = next;
      scheduleOnRN(change, next);
    },
    onDeactivate: () => {
      scheduleOnRN(settle, current.value);
    },
    onFinalize: () => {
      dragging.value = withSpring(0, springTouch);
    },
  });
  const tap = useTapGesture({ onActivate: () => scheduleOnRN(beginTyping) });
  const gesture = useExclusiveGestures(pan, tap);

  const pill = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.06 * dragging.value }] }));
  const scale = useAnimatedStyle(() => {
    const offset = (teeth.value * TOOTH) % TOOTH;
    return { transform: [{ translateX: -offset }] };
  });

  const finishTyping = () => {
    if (typed === null) return;
    const number = Math.round(Number(typed.replace(',', '.')));
    setTyped(null);
    const next = Number.isFinite(number) && typed.trim() !== '' ? Math.min(max, Math.max(min, number)) : value;
    if (next !== value) onChange(next);
    settle(next);
  };

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        style={[styles.pill, typed !== null && styles.typing, style, pill]}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ min, max, now: value, text: `${value} ${unit}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }, { name: 'activate' }]}
        onAccessibilityAction={({ nativeEvent: { actionName } }) => {
          if (actionName === 'activate') return beginTyping();
          const next = Math.min(max, Math.max(min, value + (actionName === 'increment' ? step : -step)));
          onChange(next);
          settle(next);
        }}
      >
        <View style={styles.value} pointerEvents="none">
          <TextInput
            ref={input}
            value={typed ?? String(value)}
            style={[styles.input, { width: textWidth(typed ?? String(value), numbers.pill * scaled, 'medium') + 6 }]}
            maxFontSizeMultiplier={MAX_FONT_SCALE}
            keyboardType="number-pad"
            returnKeyType="done"
            maxLength={5}
            selectTextOnFocus
            cursorColor={colors.lime}
            selectionColor={colors.lime}
            onFocus={() => {
              setTyped(String(value));
              onFocus?.();
            }}
            onChangeText={(text) => {
              const digits = text.replace(/[^\d]/g, '');
              setTyped(digits);
              const number = Number(digits);
              // Os números a meio (o "1" de "150") já contam para a pré-visualização.
              if (digits !== '' && number >= Math.min(1, min) && number <= max && number > 0) onChange(number);
            }}
            onBlur={finishTyping}
            onSubmitEditing={() => input.current?.blur()}
          />
          <Txt color={colors.dim}>{unit}</Txt>
        </View>
        <View style={styles.teeth} pointerEvents="none">
          <Animated.View style={scale}>
            <Svg width={SCALE_WIDTH} height={10}>
              <Path d={TEETH} stroke={colors.lime} strokeWidth={1.5} strokeOpacity={0.6} />
            </Svg>
          </Animated.View>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  pill: {
    width: 112,
    height: 50,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: 'transparent',
    overflow: 'hidden',
    backgroundColor: colors.fill,
  },
  typing: { borderColor: colors.lime },
  value: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingBottom: 8,
  },
  input: {
    padding: 0,
    textAlign: 'right',
    fontFamily: fonts.medium,
    fontSize: numbers.pill,
    color: colors.ink,
    includeFontPadding: false,
  },
  teeth: { position: 'absolute', left: -TOOTH, right: 0, bottom: 0, height: 8, overflow: 'hidden' },
});
