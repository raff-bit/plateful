import { useEffect, useMemo, useRef } from 'react';
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { Circle, Path } from 'react-native-svg';
import type { Point } from '../lib/dial';
import { smoothPath } from '../lib/trend';
import { easeInOut, timing } from '../motion';
import { colors } from '../theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export type LinePoint = Point & { day: string };

type Props = {
  points: LinePoint[];
  strokeWidth: number;
  dot: number;
  /** A linha desenha-se da esquerda para a direita quando isto passa a verdade. */
  play?: boolean;
  delay?: number;
};

/** Linha do peso. Quando os dados mudam, cada ponto desliza do sítio onde estava para o novo. */
export function WeightLine({ points, strokeWidth, dot, play = true, delay = 0 }: Props) {
  const shown = useRef<LinePoint[]>(points);
  const from = useSharedValue<Point[]>(points);
  const to = useSharedValue<Point[]>(points);
  const moved = useSharedValue(1);
  const drawn = useSharedValue(0);

  useEffect(() => {
    if (shown.current === points) return;
    from.value = origins(points, shown.current);
    to.value = points;
    shown.current = points;
    moved.value = 0;
    moved.value = withTiming(1, timing(700));
  }, [points, from, to, moved]);

  useEffect(() => {
    drawn.value = play ? withDelay(delay, withTiming(1, timing(1100, easeInOut))) : 0;
  }, [play, delay, drawn]);

  // Comprimento por excesso: só serve para esconder a linha enquanto ela se desenha.
  const length = useMemo(() => {
    let total = 4;
    for (let i = 1; i < points.length; i += 1) {
      total += Math.abs(points[i].x - points[i - 1].x) + Math.abs(points[i].y - points[i - 1].y);
    }
    return total;
  }, [points]);

  const line = useAnimatedProps(() => {
    const at = to.value.map((point, index) => {
      const start = from.value[index] ?? point;
      return {
        x: start.x + (point.x - start.x) * moved.value,
        y: start.y + (point.y - start.y) * moved.value,
      };
    });
    return { d: smoothPath(at), strokeDashoffset: length * (1 - drawn.value) };
  });
  const end = useAnimatedProps(() => {
    const last = to.value[to.value.length - 1];
    const start = from.value[to.value.length - 1] ?? last;
    if (!last) return { cx: 0, cy: 0, r: 0 };
    return {
      cx: start.x + (last.x - start.x) * moved.value,
      cy: start.y + (last.y - start.y) * moved.value,
      r: dot * Math.max(0, (drawn.value - 0.8) * 5),
    };
  });

  return (
    <>
      <AnimatedPath
        animatedProps={line}
        stroke={colors.lime}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={[length, length]}
        fill="none"
      />
      <AnimatedCircle animatedProps={end} fill={colors.ink} />
    </>
  );
}

/** De onde parte cada ponto novo: do mesmo dia na linha antiga ou do dia mais próximo antes dele. */
function origins(next: LinePoint[], before: LinePoint[]): Point[] {
  return next.map((point) => {
    let origin = before[0];
    for (const candidate of before) {
      if (candidate.day <= point.day) origin = candidate;
    }
    return origin ? { x: origin.x, y: origin.y } : point;
  });
}
