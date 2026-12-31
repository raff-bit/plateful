import { memo, useEffect, useRef } from 'react';
import { PixelRatio, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { timing } from '../motion';
import { colors, fonts, MAX_FONT_SCALE, numbers } from '../theme';

// Um número cujos algarismos rolam até ao novo valor, como um contador mecânico.
// Só se animam posições e opacidade, para nunca obrigar o ecrã a refazer a disposição.

const REEL = '0123456789,';
const REEL_TEXT = [...REEL].join('\n');

/** Largura de cada algarismo da Red Hat Display, em relação ao tamanho da letra. */
const WIDTHS = {
  light: [0.65, 0.262, 0.6, 0.6, 0.594, 0.6, 0.6, 0.6, 0.6, 0.611, 0.25],
  regular: [0.662, 0.289, 0.6, 0.6, 0.619, 0.6, 0.6, 0.6, 0.6, 0.612, 0.25],
  medium: [0.666, 0.3, 0.6, 0.6, 0.629, 0.6, 0.6, 0.6, 0.6, 0.616, 0.25],
  semibold: [0.672, 0.314, 0.6, 0.6, 0.642, 0.6, 0.6, 0.6, 0.6, 0.622, 0.25],
} as const;

/** Largura de um número escrito, para reservar espaço sem esperar pelo telemóvel. */
export function textWidth(text: string, size: number, weight: keyof typeof WIDTHS): number {
  return [...text].reduce((sum, char) => sum + (WIDTHS[weight][REEL.indexOf(char)] ?? 0.6), 0) * size;
}

type Align = 'left' | 'center' | 'right';
type Pace = 'calm' | 'quick';

type Props = {
  value: number;
  size: number;
  weight?: keyof typeof WIDTHS;
  decimals?: 0 | 1;
  /** Espaço entre algarismos, em relação ao tamanho da letra. */
  tracking?: number;
  color?: string;
  /** De que lado o número fica preso quando muda de tamanho. */
  align?: Align;
  /** 'quick' acompanha um dedo a arrastar. */
  pace?: Pace;
  /** Com `false` guarda só o lugar; quando passa a verdade, os algarismos rolam desde zero. */
  play?: boolean;
  /** Algarismos que ficam sempre montados, para o número poder crescer sem saltos. */
  slots?: number;
};

export function numberText(value: number, decimals: 0 | 1): string {
  return decimals ? value.toFixed(decimals).replace('.', ',') : String(Math.round(value));
}

/** Altura de uma linha em píxeis inteiros: no Android qualquer sobra somava-se de algarismo em algarismo. */
function lineHeightFor(size: number): { height: number; lineHeight: number } {
  const pixels = Math.ceil(size * 1.14 * PixelRatio.get());
  return { height: pixels / PixelRatio.get(), lineHeight: (pixels - 0.01) / PixelRatio.get() };
}

export const RollingNumber = memo(function RollingNumber({ play, size, ...rest }: Props) {
  const { fontScale } = useWindowDimensions();
  const scaled = size > numbers.card ? size : size * Math.min(fontScale, MAX_FONT_SCALE);
  if (play === false) return <View style={{ height: lineHeightFor(scaled).height }} />;
  return <Reels {...rest} size={scaled} fromZero={play === true} />;
});

type ReelsProps = Omit<Props, 'play'> & { fromZero: boolean };

function Reels({
  value,
  size,
  weight = 'light',
  decimals = 0,
  tracking = 0,
  color = colors.ink,
  align = 'left',
  pace = 'calm',
  fromZero,
  slots = 3,
}: ReelsProps) {
  const { height, lineHeight } = lineHeightFor(size);

  const text = numberText(value, decimals);
  const digits = [...text].map((char) => REEL.indexOf(char));
  const widths = digits.map((digit) => ((WIDTHS[weight][digit] ?? 0.6) + tracking) * size);
  const total = widths.reduce((sum, width) => sum + width, 0);
  const origin = align === 'left' ? 0 : align === 'center' ? total / 2 : total;

  // As colunas contam-se da direita: as unidades são sempre a coluna 0.
  const count = Math.max(slots, digits.length);
  const columns = Array.from({ length: count }, (_, column) => {
    const index = digits.length - 1 - column;
    const left = index < 0 ? 0 : widths.slice(0, index).reduce((sum, width) => sum + width, 0);
    const center = index < 0 ? widths[0] / 2 : left + widths[index] / 2;
    return { column, digit: digits[index] ?? 0, x: center - origin - size / 2, visible: index >= 0 };
  });

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={text}
      style={{ width: total, height }}
      pointerEvents="none"
    >
      <View
        style={[styles.anchor, align === 'center' && styles.center, align === 'right' && styles.right]}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        {columns.map(({ column, digit, x, visible }) => (
          <Digit
            key={column}
            digit={digit}
            x={x}
            visible={visible}
            size={size}
            height={height}
            lineHeight={lineHeight}
            color={color}
            fontFamily={fonts[weight]}
            delay={pace === 'calm' ? column * 35 : 0}
            duration={pace === 'calm' ? 850 : 360}
            fromZero={fromZero}
          />
        ))}
      </View>
    </View>
  );
}

type DigitProps = {
  digit: number;
  x: number;
  visible: boolean;
  size: number;
  height: number;
  lineHeight: number;
  color: string;
  fontFamily: string;
  delay: number;
  duration: number;
  fromZero: boolean;
};

const Digit = memo(function Digit(props: DigitProps) {
  const { digit, x, visible, size, height, lineHeight, color, fontFamily, delay, duration, fromZero } = props;
  const position = useSharedValue(fromZero ? 0 : digit);
  const left = useSharedValue(x);
  const opacity = useSharedValue(visible ? 1 : 0);
  const wasVisible = useRef(visible);

  useEffect(() => {
    position.value = withDelay(delay, withTiming(digit, timing(duration)));
  }, [digit, delay, duration, position]);

  useEffect(() => {
    // Uma coluna escondida reaparece já no sítio, em vez de atravessar o número.
    left.value = visible && !wasVisible.current ? x : withTiming(x, timing(500));
    wasVisible.current = visible;
    opacity.value = withTiming(visible ? 1 : 0, timing(300));
  }, [x, visible, left, opacity]);

  const column = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: left.value }],
  }));
  const reel = useAnimatedStyle(() => ({ transform: [{ translateY: -position.value * height }] }));

  return (
    <Animated.View style={[styles.column, { width: size, height }, column]}>
      <Animated.View style={[{ width: size, height: height * REEL.length }, reel]}>
        <Text allowFontScaling={false} style={[styles.reel, { fontFamily, fontSize: size, lineHeight, color }]}>
          {REEL_TEXT}
        </Text>
      </Animated.View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  anchor: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 0 },
  center: { left: '50%' },
  right: { left: '100%' },
  column: { position: 'absolute', top: 0, left: 0, overflow: 'hidden' },
  reel: { textAlign: 'center', includeFontPadding: false },
});
