import { memo, useCallback, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { formatTime } from '../lib/format';
import { mealTitle, mealTotals, type Meal } from '../lib/meal';
import { intro, timing } from '../motion';
import { colors, numbers, radius, space, type Lens } from '../theme';
import { SoftButton } from './Buttons';
import { Card } from './Card';
import { Collapsible } from './Collapsible';
import { Press } from './Press';
import { Rise } from './Rise';
import { RollingNumber } from './RollingNumber';
import { Txt } from './Txt';
import { useLingering } from './useLingering';

type Props = {
  day: string;
  meals: Meal[];
  lens: Lens;
  /** Só as refeições de hoje se podem apagar. */
  editable: boolean;
  open: string | null;
  onOpen: (key: string | null) => void;
  onDelete: (meal: Meal) => void;
  /** De que lado entram as refeições quando se muda de dia. */
  direction: number;
};

const mealKey = (meal: Meal) => meal.key;

export const MealList = memo(function MealList(props: Props) {
  const { day, meals, lens, editable, open, onOpen, onDelete, direction } = props;
  const { rows, forget } = useLingering(meals, mealKey, day);

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Txt size="lead" weight="medium" accessibilityRole="header">
          Refeições
        </Txt>
        <Txt size="caption" color={colors.dim}>
          {lens === 'kcal' ? 'kcal' : 'g'}
        </Txt>
      </View>
      {rows.map((row, index) => (
        <Collapsible key={`${day}-${row.key}`} open={!row.leaving} startOpen={!row.fresh} onClosed={() => forget(row.key)}>
          <Rise
            delay={row.fresh ? 0 : (direction === 0 ? intro.hold : 0) + index * 45}
            x={direction * 30}
            y={direction === 0 ? 16 : 0}
          >
            <MealRow
              meal={row.item}
              lens={lens}
              first={index === 0}
              fresh={row.fresh}
              editable={editable}
              open={open === row.key}
              onOpen={onOpen}
              onDelete={onDelete}
            />
          </Rise>
        </Collapsible>
      ))}
      <Collapsible open={meals.length === 0} startOpen={meals.length === 0}>
        <Txt color={colors.dim} style={styles.empty}>
          {editable ? 'Ainda nada hoje. Toque no + para registar.' : 'Nada registado neste dia.'}
        </Txt>
      </Collapsible>
    </Card>
  );
});

type RowProps = {
  meal: Meal;
  lens: Lens;
  first: boolean;
  fresh: boolean;
  editable: boolean;
  open: boolean;
  onOpen: (key: string | null) => void;
  onDelete: (meal: Meal) => void;
};

const MealRow = memo(function MealRow({ meal, lens, first, fresh, editable, open, onOpen, onDelete }: RowProps) {
  const title = mealTitle(meal);
  const total = mealTotals(meal)[lens];
  const unit = lens === 'kcal' ? 'quilocalorias' : 'gramas';
  const toggle = useCallback(() => onOpen(open ? null : meal.key), [open, meal.key, onOpen]);

  const glow = useSharedValue(fresh ? 1 : 0);
  const background = useSharedValue(0);
  useEffect(() => {
    glow.value = withDelay(250, withTiming(0, timing(1500)));
  }, [glow]);
  useEffect(() => {
    background.value = withTiming(open ? 1 : 0, timing(300));
  }, [open, background]);
  const glowing = useAnimatedStyle(() => ({ opacity: glow.value }));
  const lit = useAnimatedStyle(() => ({ opacity: background.value }));

  return (
    <View style={styles.row}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.lit, lit]} />
      <Animated.View style={[StyleSheet.absoluteFill, styles.glow, glowing]} />
      {!first && !open && <View style={styles.line} />}
      <Press
        style={styles.summary}
        scaleTo={0.985}
        accessibilityLabel={`${formatTime(meal.eatenAt)}, ${title}, ${Math.round(total)} ${unit}`}
        accessibilityState={{ expanded: open }}
        onPress={toggle}
      >
        <Txt size="small" color={colors.dim} style={styles.time}>
          {formatTime(meal.eatenAt)}
        </Txt>
        <Txt style={styles.title} numberOfLines={open ? undefined : 2}>
          {title}
        </Txt>
        <RollingNumber value={total} size={numbers.row} weight="medium" align="right" slots={4} />
      </Press>
      <Collapsible open={open} lazy>
        <View style={styles.details}>
          {meal.items.map((item, index) => (
            <View key={index} style={styles.item}>
              <Txt size="small" color={colors.dim} style={styles.title}>
                {item.name}
              </Txt>
              <Txt size="small" color={colors.dim} align="right" style={styles.grams}>
                {Math.round(item.grams)} g
              </Txt>
              <Txt size="small" color={colors.dim} align="right" style={styles.value}>
                {Math.round(item[lens])} {lens === 'kcal' ? 'kcal' : 'g'}
              </Txt>
            </View>
          ))}
          {editable && <SoftButton label="Apagar refeição" onPress={() => onDelete(meal)} style={styles.delete} />}
        </View>
      </Collapsible>
    </View>
  );
});

const TIME = 54;

const styles = StyleSheet.create({
  card: { paddingHorizontal: 6, paddingTop: 14, paddingBottom: 6 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingHorizontal: 10,
    paddingBottom: space.xs,
  },
  row: { paddingHorizontal: 10 },
  lit: { borderRadius: radius.sm, backgroundColor: colors.rowOpen },
  glow: { borderRadius: radius.sm, backgroundColor: colors.limeSoft },
  line: { position: 'absolute', top: 0, left: 10, right: 10, height: 1, backgroundColor: colors.line },
  summary: { minHeight: 54, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: space.md },
  time: { width: TIME - space.md },
  title: { flex: 1 },
  details: { paddingLeft: TIME, paddingBottom: 14, gap: space.sm },
  item: { flexDirection: 'row' },
  grams: { width: 62 },
  value: { width: 78 },
  delete: { alignSelf: 'flex-start', marginTop: space.sm },
  empty: { paddingHorizontal: 10, paddingTop: space.sm, paddingBottom: 14 },
});
