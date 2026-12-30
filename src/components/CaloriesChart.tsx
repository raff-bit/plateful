import { memo, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';
import { weekday } from '../lib/dayLabels';
import { formatShortDay } from '../lib/format';
import type { DayTotal } from '../lib/trend';
import { timing } from '../motion';
import { colors, space } from '../theme';
import { Txt } from './Txt';
import { useScrub } from './useScrub';

const HEIGHT = 180;
const RIGHT = 44;
/** Um dia sem registos deixa só uma marca, para não parecer que se comeu zero. */
const EMPTY = 3;

type Props = {
  days: DayTotal[];
  goal: number;
  today: string;
  play: boolean;
  picked: number | null;
  onPick: (index: number | null) => void;
};

/** Uma barra por dia contra a linha do objetivo. */
export const CaloriesChart = memo(function CaloriesChart({ days, goal, today, play, picked, onPick }: Props) {
  const [width, setWidth] = useState(0);
  const many = days.length > 7;
  const gap = many ? 3 : 10;
  const plot = Math.max(0, width - RIGHT);
  const step = (plot + gap) / days.length;
  const top = Math.max(goal * 1.18, ...days.map((day) => day.kcal), 1);
  const count = days.length;

  const gesture = useScrub((x) => {
    'worklet';
    return Math.min(count - 1, Math.max(0, Math.floor(x / Math.max(1, step))));
  }, onPick);

  const goalY = HEIGHT - (goal / top) * HEIGHT;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Calorias por dia, últimos ${count} dias, objetivo ${goal}`}
    >
      <GestureDetector gesture={gesture}>
        <View style={styles.plot} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
          {width > 0 &&
            days.map((day, index) => (
              <Bar
                key={`${count}-${index}`}
                left={index * step}
                width={step - gap}
                height={day.recorded ? Math.max(EMPTY, (day.kcal / top) * HEIGHT) : EMPTY}
                corner={many ? 3 : 9}
                delay={(index / count) * 280}
                play={play}
                tone={day.kcal > goal ? 'over' : day.day === today || picked === index ? 'bright' : 'soft'}
                strong={picked === index}
                faded={(picked !== null && picked !== index) || !day.recorded}
              />
            ))}
          {width > 0 && (
            <>
              <Svg style={[styles.goal, { top: goalY - 1 }]} width={plot} height={2}>
                <Line x1={0} y1={1} x2={plot} y2={1} stroke={colors.guide} strokeWidth={1.5} strokeDasharray={[5, 5]} />
              </Svg>
              <Txt size="caption" color={colors.dim} align="right" style={[styles.goalLabel, { top: goalY - 10 }]}>
                {goal}
              </Txt>
            </>
          )}
        </View>
      </GestureDetector>
      <View style={[styles.axis, { gap: many ? 0 : gap }]}>
        {many ? (
          <>
            <Txt size="caption" color={colors.dim}>
              {formatShortDay(days[0].day)}
            </Txt>
            <View style={styles.flex} />
            <Txt size="caption" color={colors.dim}>
              hoje
            </Txt>
          </>
        ) : (
          days.map((day) => (
            <Txt
              key={day.day}
              size="caption"
              color={day.day === today ? colors.ink : colors.dim}
              align="center"
              style={styles.weekday}
              numberOfLines={1}
            >
              {weekday(day.day).slice(0, 3)}
            </Txt>
          ))
        )}
      </View>
    </View>
  );
});

type BarProps = {
  left: number;
  width: number;
  height: number;
  corner: number;
  delay: number;
  play: boolean;
  tone: 'soft' | 'bright' | 'over';
  strong: boolean;
  faded: boolean;
};

function Bar({ left, width, height, corner, delay, play, tone, strong, faded }: BarProps) {
  const grown = useSharedValue(0);
  const bright = useSharedValue(0);
  const opacity = useSharedValue(faded ? 0.38 : 1);

  useEffect(() => {
    grown.value = play ? withDelay(delay, withTiming(height, timing(900))) : 0;
  }, [play, height, delay, grown]);
  useEffect(() => {
    bright.value = withTiming(strong || tone === 'bright' ? 1 : 0, timing(200));
    opacity.value = withTiming(faded ? 0.38 : 1, timing(250));
  }, [strong, tone, faded, bright, opacity]);

  const [low, high] = tone === 'over' ? [colors.barOver, colors.over] : [colors.bar, colors.lime];
  // A barra inteira sobe de dentro de uma janela: só se mexe, nunca muda de tamanho.
  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    backgroundColor: interpolateColor(bright.value, [0, 1], [low, high]),
    transform: [{ translateY: HEIGHT - grown.value }],
  }));

  return (
    <View style={[styles.window, { left, width }]} pointerEvents="none">
      <Animated.View
        style={[styles.bar, { borderTopLeftRadius: corner, borderTopRightRadius: corner }, style]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  // Pode passar um pouco da barra: num ecrã estreito a barra é mais fina do que o nome do dia.
  weekday: { flex: 1, marginHorizontal: -space.xs },
  plot: { height: HEIGHT, marginTop: space.lg },
  window: { position: 'absolute', top: 0, bottom: 0, overflow: 'hidden' },
  bar: { height: HEIGHT },
  goal: { position: 'absolute', left: 0 },
  goalLabel: { position: 'absolute', right: 0 },
  axis: { flexDirection: 'row', marginTop: space.sm, paddingRight: RIGHT },
});
