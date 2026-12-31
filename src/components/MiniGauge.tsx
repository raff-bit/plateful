import { useEffect } from 'react';
import Animated, {
  interpolateColor,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { arcPath, type Ring } from '../lib/dial';
import { easeSweep, intro, timing } from '../motion';
import { colors } from '../theme';
import type { DialPhase } from './Dial';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const VIEW = { width: 90, height: 64 };
const RING: Ring = { cx: 45, cy: 42, radius: 36 };
const STROKE = 6.5;

type Props = { width: number; phase: DialPhase; fraction: number; over: boolean; color: string };

/** O mostrador em pequeno, com a mesma forma, para cada macro. */
export function MiniGauge({ width, phase, fraction, over, color }: Props) {
  const filled = useSharedValue(0);
  const alarm = useSharedValue(0);

  useEffect(() => {
    if (phase === 'sweep') filled.value = withTiming(1, timing(intro.sweep, easeSweep));
    else filled.value = withTiming(phase === 'live' ? Math.min(1, fraction) : 0, timing(1000));
  }, [phase, fraction, filled]);

  useEffect(() => {
    alarm.value = withTiming(over ? 1 : 0, timing(400));
  }, [over, alarm]);

  const animatedProps = useAnimatedProps(() => ({
    d: arcPath(RING, 0, Math.max(0.0001, filled.value)),
    stroke: interpolateColor(alarm.value, [0, 1], [color, colors.over]),
    strokeOpacity: filled.value > 0.004 ? 1 : 0,
  }));

  return (
    <Svg
      width={width}
      height={(width * VIEW.height) / VIEW.width}
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      fill="none"
      strokeWidth={STROKE}
      strokeLinecap="round"
    >
      <Path d={arcPath(RING, 0, 1)} stroke={colors.track} />
      <AnimatedPath animatedProps={animatedProps} />
    </Svg>
  );
}
