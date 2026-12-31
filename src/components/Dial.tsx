import { memo, useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedProps,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { bandPath, dialScale, polar, radialPath, withGap, type Piece, type Ring } from '../lib/dial';
import { easeSweep, intro, springNeedle, timing } from '../motion';
import { colors } from '../theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// Medidas do desenho, em unidades do viewBox. A margem de cima deixa caber o ponto do ritmo.
const VIEW = { width: 320, height: 228, top: 8 };
const RING: Ring = { cx: 160, cy: 156, radius: 124 };
const BAND = 15;
const TICKS = 61;
const TICK = { inside: 141.5, outside: 150.5, width: 3 };
const NEEDLE = { inside: 109, outside: 139, width: 7 };
const NOTCH = { inside: 113, outside: 136, width: 4 };
const PACE = { radius: 157, size: 3.6 };
const WAVE = { reach: 0.07, grow: 3.5, from: -0.1, to: 1.1 };

/** Troços sempre montados, para as refeições de outro dia deslizarem para os mesmos lugares. */
const SLOTS = 6;
/** Quando já todos os troços do arranque chegaram ao sítio. */
const SETTLE_MS = 1600;

const TICK_PATHS = Array.from({ length: TICKS }, (_, index) =>
  radialPath(RING, index / (TICKS - 1), TICK.inside, TICK.outside),
);

/** Proporção do mostrador e posição de um ponto da faixa, para quem precisa de apontar para ele. */
export const DIAL_RATIO = VIEW.height / VIEW.width;

export function bandPoint(fraction: number, width: number) {
  const scale = width / VIEW.width;
  const { x, y } = polar(RING, fraction);
  return { x: x * scale, y: y * scale };
}

/** 'sweep': arranque; 'waiting': à espera dos dados; 'live': a mostrar o dia. */
export type DialPhase = 'sweep' | 'waiting' | 'live';

type Props = {
  width: number;
  phase: DialPhase;
  color: string;
  /** Um valor por refeição, da primeira à última. */
  values: number[];
  goal: number;
  /** Refeição por guardar, ainda em rascunho. */
  preview?: number;
  /** Quanto costuma ter a esta hora; null esconde o ponto. */
  pace?: number | null;
  /** Troço em destaque. */
  focus?: number | null;
  /** Uma onda corre pelas marcas enquanto isto for verdade. */
  thinking?: boolean;
  /** Sempre que este número sobe, corre uma onda. */
  waves?: number;
  children?: ReactNode;
};

export const Dial = memo(function Dial(props: Props) {
  const { width, phase, color, values, goal, preview = 0, pace = null, focus = null } = props;
  const { thinking = false, waves = 0, children } = props;
  const live = phase === 'live';
  const scale = dialScale(live ? values : [], goal, live ? preview : 0);

  const tint = useTint(color);
  const reveal = useSharedValue(0);
  const needle = useSharedValue(0);
  const goalAt = useSharedValue(1);
  const goalShown = useSharedValue(0);
  const paceAt = useSharedValue(0);
  const paceShown = useSharedValue(0);

  useEffect(() => {
    reveal.value = withTiming(1, timing(420, Easing.out(Easing.quad)));
  }, [reveal]);

  useEffect(() => {
    needle.value = phase === 'sweep' ? withTiming(1, timing(intro.sweep, easeSweep)) : withSpring(scale.used, springNeedle);
  }, [phase, scale.used, needle]);

  useEffect(() => {
    goalAt.value = withTiming(scale.goal, timing(800));
    goalShown.value = withTiming(scale.over ? 1 : 0, timing(300));
  }, [scale.goal, scale.over, goalAt, goalShown]);

  const paceFraction = pace === null ? null : Math.min(1, pace / scale.end);
  useEffect(() => {
    if (paceFraction !== null) paceAt.value = withTiming(paceFraction, timing(800));
    paceShown.value = withDelay(live ? 0 : 400, withTiming(live && paceFraction !== null ? 1 : 0, timing(400)));
  }, [paceFraction, live, paceAt, paceShown]);

  // No arranque os troços crescem um a seguir ao outro; depois respondem todos ao mesmo tempo.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!live) return;
    const timer = setTimeout(() => setSettled(true), SETTLE_MS);
    return () => clearTimeout(timer);
  }, [live]);

  const slots = Math.max(SLOTS, scale.pieces.length);
  const pieces = Array.from({ length: slots }, (_, index): Piece => {
    const piece = scale.pieces[index];
    return piece ? withGap(piece) : { from: scale.used, to: scale.used };
  });

  const height = width * DIAL_RATIO;
  const margin = (width / VIEW.width) * VIEW.top;

  return (
    <View style={{ width, height }}>
      <View style={[styles.drawing, { top: -margin }]} pointerEvents="none">
        <Svg
          width={width}
          height={height + margin}
          viewBox={`0 ${-VIEW.top} ${VIEW.width} ${VIEW.height + VIEW.top}`}
          fill="none"
        >
          <Defs>
            <RadialGradient id="face" gradientUnits="userSpaceOnUse" cx={RING.cx} cy={140} r={92}>
              <Stop offset="0" stopColor={colors.glare} stopOpacity={0.055} />
              <Stop offset="1" stopColor={colors.glare} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={RING.cx} cy={RING.cy} r={RING.radius} fill="url(#face)" />

          <Ticks upTo={reveal} color={colors.tick} />
          <Ticks upTo={needle} color={colors.ink} />
          <Wave tint={tint} thinking={thinking} waves={waves} />

          <Path d={bandPath(RING, BAND, 0, 1)} fill={colors.track} />
          <BandPiece piece={withGap(scale.preview)} tint={tint} opacity={preview > 0 && live ? 0.42 : 0} quick />
          {pieces.map((piece, index) => (
            <BandPiece
              key={index}
              piece={piece}
              tint={tint}
              opacity={focus === null || focus === index ? 1 : 0.3}
              delay={settled ? 0 : index * 90}
            />
          ))}
          <BandPiece piece={{ from: scale.over ? scale.goal : 1, to: 1 }} color={colors.over} opacity={1} />

          <Mark at={goalAt} opacity={goalShown} size={NOTCH} color={colors.bg} />
          <PaceDot at={paceAt} opacity={paceShown} />
          <Mark at={needle} opacity={reveal} size={NEEDLE} color={colors.ink} round />
        </Svg>
      </View>
      {children}
    </View>
  );
});

/** Cor que passa de um macro para outro sem corte. */
function useTint(color: string) {
  const from = useSharedValue(color);
  const to = useSharedValue(color);
  const mix = useSharedValue(1);
  const previous = useRef(color);

  useEffect(() => {
    if (previous.current === color) return;
    from.value = previous.current;
    to.value = color;
    previous.current = color;
    mix.value = 0;
    mix.value = withTiming(1, timing(500));
  }, [color, from, to, mix]);

  return useDerivedValue(() => interpolateColor(mix.value, [0, 1], [from.value, to.value]));
}

function Ticks({ upTo, color }: { upTo: SharedValue<number>; color: string }) {
  const count = useDerivedValue(() => {
    if (upTo.value <= 0.001) return 0;
    return Math.min(TICKS, Math.round(upTo.value * (TICKS - 1)) + 1);
  });
  const animatedProps = useAnimatedProps(() => ({
    d: count.value === 0 ? 'M0 0' : TICK_PATHS.slice(0, count.value).join(''),
  }));
  return <AnimatedPath animatedProps={animatedProps} stroke={color} strokeWidth={TICK.width} />;
}

function Wave({ tint, thinking, waves }: { tint: SharedValue<string>; thinking: boolean; waves: number }) {
  const reduced = useReducedMotion();
  const head = useSharedValue(WAVE.from);

  useEffect(() => {
    if (reduced) return;
    const run = withTiming(WAVE.to, timing(1000, Easing.bezier(0.4, 0.1, 0.5, 1)));
    if (thinking) {
      head.value = withSequence(withTiming(WAVE.from, { duration: 0 }), withRepeat(run, -1));
    } else {
      // Deixa a última onda chegar ao fim em vez de a apagar a meio.
      head.value = withTiming(WAVE.to, timing(420));
    }
  }, [thinking, reduced, head]);

  useEffect(() => {
    if (waves === 0 || reduced) return;
    head.set(withSequence(withTiming(WAVE.from, { duration: 0 }), withTiming(WAVE.to, timing(950, Easing.bezier(0.3, 0.1, 0.3, 1)))));
  }, [waves, reduced, head]);

  const animatedProps = useAnimatedProps(() => {
    let d = '';
    if (head.value > WAVE.from && head.value < WAVE.to) {
      const first = Math.max(0, Math.ceil((head.value - WAVE.reach) * (TICKS - 1)));
      const last = Math.min(TICKS - 1, Math.floor((head.value + WAVE.reach) * (TICKS - 1)));
      for (let index = first; index <= last; index += 1) {
        const at = index / (TICKS - 1);
        const grow = WAVE.grow * Math.cos(((at - head.value) / WAVE.reach) * (Math.PI / 2));
        d += radialPath(RING, at, TICK.inside - grow, TICK.outside + grow);
      }
    }
    return { d: d === '' ? 'M0 0' : d, stroke: tint.value };
  });

  return <AnimatedPath animatedProps={animatedProps} strokeWidth={TICK.width} />;
}

type BandPieceProps = {
  piece: Piece;
  tint?: SharedValue<string>;
  color?: string;
  opacity: number;
  delay?: number;
  quick?: boolean;
};

function BandPiece({ piece, tint, color, opacity, delay = 0, quick = false }: BandPieceProps) {
  const from = useSharedValue(piece.from);
  const to = useSharedValue(piece.from);
  const shown = useSharedValue(opacity);
  const duration = quick ? 500 : 900;

  useEffect(() => {
    from.value = withDelay(delay, withTiming(piece.from, timing(duration)));
    to.value = withDelay(delay, withTiming(piece.to, timing(duration)));
  }, [piece.from, piece.to, delay, duration, from, to]);

  useEffect(() => {
    shown.value = withTiming(opacity, timing(400));
  }, [opacity, shown]);

  const animatedProps = useAnimatedProps(() => ({
    d: bandPath(RING, BAND, from.value, Math.min(1, to.value)),
    fill: tint ? tint.value : color,
    fillOpacity: shown.value,
  }));

  return <AnimatedPath animatedProps={animatedProps} />;
}

type MarkProps = {
  at: SharedValue<number>;
  opacity: SharedValue<number>;
  size: { inside: number; outside: number; width: number };
  color: string;
  round?: boolean;
};

function Mark({ at, opacity, size, color, round = false }: MarkProps) {
  const animatedProps = useAnimatedProps(() => ({
    d: radialPath(RING, at.value, size.inside, size.outside),
    strokeOpacity: opacity.value,
  }));
  return (
    <AnimatedPath
      animatedProps={animatedProps}
      stroke={color}
      strokeWidth={size.width}
      strokeLinecap={round ? 'round' : 'butt'}
    />
  );
}

function PaceDot({ at, opacity }: { at: SharedValue<number>; opacity: SharedValue<number> }) {
  const animatedProps = useAnimatedProps(() => {
    const { x, y } = polar({ ...RING, radius: PACE.radius }, at.value);
    return { cx: x, cy: y, fillOpacity: opacity.value };
  });
  return <AnimatedCircle animatedProps={animatedProps} r={PACE.size} fill={colors.ink} />;
}

const styles = StyleSheet.create({ drawing: { position: 'absolute', left: 0 } });
