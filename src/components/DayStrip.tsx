import { memo, useCallback, useEffect, useRef, type ComponentRef } from 'react';
import { StyleSheet, View, type ListRenderItemInfo } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedProps,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { springTouch, timing } from '../motion';
import { colors, radius, space } from '../theme';
import { Press } from './Press';
import { Rise } from './Rise';
import { Txt } from './Txt';

const AnimatedPath = Animated.createAnimatedComponent(Path);

export const DAYS_IN_VIEW = 7;
const HEIGHT = 82;
const RING = 42;
const RING_PATH = 'M20 3A17 17 0 1 1 19.99 3';
const RING_LENGTH = 2 * Math.PI * 17;

export type StripDay = {
  day: string;
  weekday: string;
  number: number;
  label: string;
  /** Parte do objetivo de calorias; passa de 1 quando se come acima dele. */
  fraction: number;
};

type Props = {
  width: number;
  days: StripDay[];
  selected: number;
  /** Os anéis só enchem quando o mostrador assenta. */
  live: boolean;
  onSelect: (index: number) => void;
};

/** Os últimos dias, cada um com o seu anel. Toca-se para ver esse dia. */
export const DayStrip = memo(function DayStrip({ width, days, selected, live, onSelect }: Props) {
  const cell = (width - 2 * space.lg) / DAYS_IN_VIEW;
  const first = Math.max(0, days.length - DAYS_IN_VIEW);
  const list = useRef<ComponentRef<typeof Animated.FlatList<StripDay>>>(null);
  const scrolled = useSharedValue(first * cell);
  const at = useSharedValue(selected);
  const visible = useRef(first);

  const onScroll = useAnimatedScrollHandler((event) => {
    scrolled.value = event.contentOffset.x;
  });

  useEffect(() => {
    at.value = withTiming(selected, timing(600));
    const from = visible.current;
    if (selected < from || selected > from + DAYS_IN_VIEW - 1) {
      const target = Math.min(first, Math.max(0, selected - Math.floor(DAYS_IN_VIEW / 2)));
      list.current?.scrollToOffset({ offset: target * cell, animated: true });
    }
  }, [selected, at, cell, first]);

  const marker = useAnimatedStyle(() => ({
    transform: [{ translateX: space.lg + at.value * cell - scrolled.value }],
  }));

  const renderItem = useCallback(
    ({ item, index }: ListRenderItemInfo<StripDay>) => (
      <DayCell
        day={item}
        index={index}
        order={Math.max(0, index - first)}
        width={cell}
        selected={index === selected}
        live={live}
        onSelect={onSelect}
      />
    ),
    [cell, first, selected, live, onSelect],
  );

  return (
    <View style={styles.strip}>
      <Rise delay={420} duration={400} y={0} style={StyleSheet.absoluteFill}>
        <Animated.View style={[styles.marker, { width: cell }, marker]} />
      </Rise>
      <Animated.FlatList
        ref={list}
        horizontal
        data={days}
        renderItem={renderItem}
        keyExtractor={(item) => item.day}
        getItemLayout={(_data, index) => ({ length: cell, offset: cell * index, index })}
        initialScrollIndex={first}
        initialNumToRender={DAYS_IN_VIEW + 1}
        windowSize={5}
        showsHorizontalScrollIndicator={false}
        snapToInterval={cell}
        decelerationRate="fast"
        contentContainerStyle={styles.content}
        onScroll={onScroll}
        onMomentumScrollEnd={(event) => {
          visible.current = Math.round(event.nativeEvent.contentOffset.x / cell);
        }}
        scrollEventThrottle={16}
      />
    </View>
  );
});

type CellProps = {
  day: StripDay;
  index: number;
  /** Lugar a contar da esquerda, para as entradas virem em fila. */
  order: number;
  width: number;
  selected: boolean;
  live: boolean;
  onSelect: (index: number) => void;
};

const DayCell = memo(function DayCell({ day, index, order, width, selected, live, onSelect }: CellProps) {
  const enter = useSharedValue(0);
  const filled = useSharedValue(0);
  const picked = useSharedValue(selected ? 1 : 0);
  const over = day.fraction > 1;

  useEffect(() => {
    const timer = setTimeout(() => (enter.value = withSpring(1, springTouch)), 60 + order * 35);
    return () => clearTimeout(timer);
  }, [enter, order]);

  useEffect(() => {
    filled.value = withTiming(live ? Math.min(1, day.fraction) : 0, timing(1000));
  }, [live, day.fraction, filled]);

  useEffect(() => {
    picked.value = withTiming(selected ? 1 : 0, timing(300));
  }, [selected, picked]);

  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, enter.value),
    transform: [{ translateY: -14 * (1 - enter.value) }, { scale: 0.8 + 0.2 * enter.value }],
  }));
  const ring = useAnimatedProps(() => ({
    strokeDashoffset: RING_LENGTH * (1 - filled.value),
    strokeOpacity: filled.value > 0.004 ? 1 : 0,
    stroke: over ? colors.over : interpolateColor(picked.value, [0, 1], [colors.limeRing, colors.lime]),
  }));

  return (
    <Animated.View style={[{ width }, style]}>
      <Press
        style={styles.cell}
        scaleTo={0.92}
        accessibilityLabel={day.label}
        accessibilityState={{ selected }}
        onPress={() => onSelect(index)}
      >
        <Txt size="caption" color={selected ? colors.ink : colors.dim}>
          {day.weekday}
        </Txt>
        <View style={styles.ring}>
          <Svg width={RING} height={RING} viewBox="0 0 40 40" style={StyleSheet.absoluteFill} fill="none" strokeWidth={3.4}>
            <Path d={RING_PATH} stroke={colors.track} />
            <AnimatedPath
              animatedProps={ring}
              d={RING_PATH}
              strokeLinecap="round"
              strokeDasharray={[RING_LENGTH, RING_LENGTH]}
            />
          </Svg>
          <Txt weight="medium">{day.number}</Txt>
        </View>
      </Press>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  strip: { height: HEIGHT, overflow: 'hidden' },
  content: { paddingHorizontal: space.lg },
  marker: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: radius.md,
    backgroundColor: colors.fill,
  },
  cell: { height: HEIGHT, alignItems: 'center', justifyContent: 'center', gap: space.xs },
  ring: { width: RING, height: RING, alignItems: 'center', justifyContent: 'center' },
});
