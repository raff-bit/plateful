import { memo, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Line } from 'react-native-svg';
import { formatShortDay } from '../lib/format';
import { weightChart, type Period, type Weighing } from '../lib/weightChart';
import { timing } from '../motion';
import { colors, space } from '../theme';
import { Txt } from './Txt';
import { useScrub } from './useScrub';
import { WeightLine } from './WeightLine';

const AnimatedLine = Animated.createAnimatedComponent(Line);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const HEIGHT = 150;
const PAD = 8;
const RIGHT = 44;

type Props = {
  weights: Weighing[];
  period: Period;
  today: string;
  play: boolean;
  /** Dia por baixo do dedo. */
  picked: string | null;
  onPick: (day: string | null) => void;
};

/** A linha do peso, com escala em quilos e leitura com o dedo. */
export const WeightChart = memo(function WeightChart({ weights, period, today, play, picked, onPick }: Props) {
  const [width, setWidth] = useState(0);
  const chart = useMemo(
    () => (width > 0 ? weightChart(weights, period, today, width - RIGHT - PAD, HEIGHT - 2 * PAD) : null),
    [weights, period, today, width],
  );
  const points = useMemo(
    () => (chart ? chart.points.map(({ day, x, y }) => ({ day, x: x + PAD / 2, y: y + PAD })) : []),
    [chart],
  );
  const xs = points.map((point) => point.x);

  const gesture = useScrub(
    (x) => {
      'worklet';
      let nearest = 0;
      for (let i = 1; i < xs.length; i += 1) {
        if (Math.abs(xs[i] - x) < Math.abs(xs[nearest] - x)) nearest = i;
      }
      return nearest;
    },
    (index) => onPick(index === null ? null : (points[index]?.day ?? null)),
  );

  const target = points.find((point) => point.day === picked);
  const at = useSharedValue({ x: 0, y: 0 });
  const shown = useSharedValue(0);
  useEffect(() => {
    // Ao aparecer salta para o ponto; depois desliza de um para o outro.
    if (target) at.value = shown.value === 0 ? { x: target.x, y: target.y } : withTiming({ x: target.x, y: target.y }, timing(280));
    shown.value = withTiming(target ? 1 : 0, timing(200));
  }, [target, at, shown]);

  const guide = useAnimatedProps(() => ({ x1: at.value.x, x2: at.value.x, strokeOpacity: 0.3 * shown.value }));
  const dot = useAnimatedProps(() => ({ cx: at.value.x, cy: at.value.y, r: 6 * shown.value }));

  if (weights.length === 0) return null;

  const grid = chart ? [chart.maxKg, (chart.maxKg + chart.minKg) / 2, chart.minKg] : [];
  const latest = weights[0]?.kg.toFixed(1).replace('.', ',');

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Gráfico do peso. Última pesagem: ${latest} quilos`}>
      <GestureDetector gesture={gesture}>
        <View style={styles.plot} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
          {width > 0 && (
            <Svg width={width} height={HEIGHT}>
              {grid.map((kg, index) => {
                const y = PAD + (index * (HEIGHT - 2 * PAD)) / 2;
                return <Line key={index} x1={0} x2={width - RIGHT + PAD} y1={y} y2={y} stroke={colors.line} />;
              })}
              <AnimatedLine animatedProps={guide} y1={0} y2={HEIGHT} stroke={colors.ink} />
              {points.length > 0 && <WeightLine points={points} strokeWidth={3} dot={5} play={play} delay={200} />}
              <AnimatedCircle animatedProps={dot} fill={colors.ink} stroke={colors.card} strokeWidth={3} />
            </Svg>
          )}
          {grid.map((kg, index) => (
            <Txt
              key={index}
              size="caption"
              color={colors.dim}
              align="right"
              style={[styles.scale, { top: PAD + (index * (HEIGHT - 2 * PAD)) / 2 - 10 }]}
            >
              {kg.toFixed(1).replace('.', ',')}
            </Txt>
          ))}
          {width > 0 && !chart && (
            <Txt color={colors.dim} align="center" style={styles.none}>
              Sem pesagens neste período.
            </Txt>
          )}
        </View>
      </GestureDetector>
      {chart && (
        <View style={styles.axis}>
          <Txt size="caption" color={colors.dim}>
            {formatShortDay(chart.fromDay)}
          </Txt>
          <Txt size="caption" color={colors.dim}>
            hoje
          </Txt>
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  plot: { height: HEIGHT, marginTop: space.md, justifyContent: 'center' },
  scale: { position: 'absolute', right: 0 },
  none: { position: 'absolute', left: 0, right: 0 },
  axis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: space.xs, paddingRight: RIGHT },
});
