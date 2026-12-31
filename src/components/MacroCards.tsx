import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { Nutrition } from '../../supabase/functions/_shared/nutrition';
import { progress, type Goals } from '../lib/goals';
import { intro, timing } from '../motion';
import { colors, lensColor, mix, numbers, radius, space, type Lens } from '../theme';
import type { DialPhase } from './Dial';
import { MiniGauge } from './MiniGauge';
import { Press } from './Press';
import { Rise } from './Rise';
import { RollingNumber } from './RollingNumber';
import { Txt } from './Txt';

export const MACROS: { lens: Exclude<Lens, 'kcal'>; name: string }[] = [
  { lens: 'protein', name: 'Proteína' },
  { lens: 'carbs', name: 'Hidratos' },
  { lens: 'fat', name: 'Gordura' },
];

const GAP = 10;

type Props = {
  width: number;
  phase: DialPhase;
  totals: Nutrition;
  goals: Goals;
  lens: Lens;
  onLens: (lens: Lens) => void;
};

/** Os três macros. Tocar num deles muda o mostrador grande para esse macro. */
export const MacroCards = memo(function MacroCards({ width, phase, totals, goals, lens, onLens }: Props) {
  const cardWidth = (width - 2 * GAP) / 3;
  return (
    <View style={styles.row}>
      {MACROS.map((macro, index) => (
        <Rise key={macro.lens} delay={intro.cards + index * intro.step} duration={800} y={30}>
          <MacroCard
            {...macro}
            width={cardWidth}
            phase={phase}
            total={totals[macro.lens]}
            goal={goals[macro.lens]}
            selected={lens === macro.lens}
            onPress={onLens}
          />
        </Rise>
      ))}
    </View>
  );
});

type CardProps = {
  lens: Lens;
  name: string;
  width: number;
  phase: DialPhase;
  total: number;
  goal: number;
  selected: boolean;
  onPress: (lens: Lens) => void;
};

const MacroCard = memo(function MacroCard({ lens, name, width, phase, total, goal, selected, onPress }: CardProps) {
  const accent = lensColor[lens];
  const picked = useSharedValue(0);
  const state = progress(total, goal);
  const live = phase === 'live';
  const gauge = Math.min(90, width - 2 * space.sm);

  useEffect(() => {
    picked.value = withTiming(selected ? 1 : 0, timing(350));
  }, [selected, picked]);

  const lit = mix(accent, colors.card, 0.17);
  const edge = mix(accent, colors.card, 0.62);
  const style = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(picked.value, [0, 1], [colors.card, lit]),
    borderColor: interpolateColor(picked.value, [0, 1], [colors.line, edge]),
  }));

  const hint =
    state.status === 'above'
      ? `${-state.remaining} g a mais`
      : state.status === 'reached'
        ? 'no objetivo'
        : `faltam ${state.remaining} g`;

  return (
    <Press
      scaleTo={0.95}
      accessibilityLabel={`${name}: ${state.total} de ${goal} gramas`}
      accessibilityHint={selected ? 'Volta às calorias' : 'Mostra este macro no mostrador'}
      accessibilityState={{ selected }}
      onPress={() => onPress(selected ? 'kcal' : lens)}
    >
      <Animated.View style={[styles.card, { width }, style]}>
        <Txt size="small" weight="medium">
          {name}
        </Txt>
        <View style={[styles.gauge, { width: gauge }]}>
          <MiniGauge
            width={gauge}
            phase={phase}
            fraction={state.goal > 0 ? state.total / state.goal : state.fraction}
            over={state.status === 'above'}
            color={accent}
          />
          <View style={styles.number}>
            <RollingNumber
              play={live}
              value={state.total}
              size={numbers.macro}
              weight="medium"
              tracking={-0.02}
              align="center"
            />
          </View>
        </View>
        <Txt size="caption" color={state.status === 'above' ? colors.over : colors.dim} numberOfLines={1}>
          {live ? hint : ' '}
        </Txt>
      </Animated.View>
    </Press>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: GAP },
  card: {
    alignItems: 'center',
    paddingTop: space.md,
    paddingBottom: 11,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  gauge: { marginTop: 7, marginBottom: 3 },
  number: { position: 'absolute', left: 0, right: 0, top: '34%', alignItems: 'center' },
});
