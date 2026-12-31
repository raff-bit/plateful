import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RoundButton, SoftButton } from '../../../components/Buttons';
import { CaloriesChart } from '../../../components/CaloriesChart';
import { Card } from '../../../components/Card';
import { Collapsible } from '../../../components/Collapsible';
import { Icon } from '../../../components/Icon';
import { Press } from '../../../components/Press';
import { Rise } from '../../../components/Rise';
import { RollingNumber } from '../../../components/RollingNumber';
import { Segmented } from '../../../components/Segmented';
import { Txt } from '../../../components/Txt';
import { useLingering } from '../../../components/useLingering';
import { WeightChart } from '../../../components/WeightChart';
import { dayTitle, lastDays } from '../../../lib/dayLabels';
import { formatDay, formatKg } from '../../../lib/format';
import { haptics } from '../../../lib/haptics';
import { averageKcal, dailyKcal } from '../../../lib/trend';
import { addDays, type Period, type Weighing } from '../../../lib/weightChart';
import { useData } from '../../../state/data';
import { useLog } from '../../../state/log';
import { useToast } from '../../../state/toast';
import { colors, dock, numbers, radius, space, TOUCH } from '../../../theme';

const RANGES = [
  { value: 7, label: '7 dias' },
  { value: 30, label: '30 dias' },
];

const PERIODS: { value: Period; label: string }[] = [
  { value: 30, label: '30 dias' },
  { value: 90, label: '90 dias' },
  { value: 'all', label: 'Tudo' },
];

export default function ProgressScreen() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { status } = useData();
  const { open } = useLog();
  const play = focused && status === 'ready';

  // Vem-se de um lembrete com pressa de registar: a folha do peso abre logo.
  const { weigh } = useLocalSearchParams<{ weigh?: string }>();
  useEffect(() => {
    if (!weigh || status !== 'ready') return;
    router.setParams({ weigh: undefined });
    open('weight');
  }, [weigh, status, open]);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        gap: space.md,
        paddingTop: insets.top + space.sm,
        paddingBottom: insets.bottom + dock.height + dock.gap * 2 + space.lg,
        paddingHorizontal: space.lg,
      }}
      showsVerticalScrollIndicator={false}
    >
      <Rise play={focused} x={34} y={6} duration={620} style={styles.header}>
        <Txt size="title" weight="medium" accessibilityRole="header">
          Evolução
        </Txt>
      </Rise>
      <Rise play={focused} x={34} y={6} delay={40} duration={620}>
        <CaloriesCard play={play} />
      </Rise>
      <Rise play={focused} x={34} y={6} delay={80} duration={620}>
        <WeightSection play={play} />
      </Rise>
    </ScrollView>
  );
}

function CaloriesCard({ play }: { play: boolean }) {
  const { meals, goals, today } = useData();
  const [range, setRange] = useState(7);
  const [picked, setPicked] = useState<number | null>(null);

  const days = useMemo(() => dailyKcal(meals, lastDays(today, range)), [meals, today, range]);
  const day = picked === null ? null : days[picked];
  const value = day ? day.kcal : averageKcal(days, today);

  return (
    <Card>
      <View style={styles.top}>
        <View style={styles.flex}>
          <Txt color={colors.dim} numberOfLines={1}>
            {day ? shortTitle(day.day, today) : 'Média por dia'}
          </Txt>
          <View style={styles.number}>
            <RollingNumber play={play} value={value} size={numbers.card} tracking={-0.04} pace="quick" slots={4} />
            <Txt color={colors.dim} style={styles.unit}>
              kcal
            </Txt>
          </View>
        </View>
        <Segmented
          options={RANGES}
          value={range}
          onChange={(next) => {
            haptics.select();
            setPicked(null);
            setRange(next);
          }}
        />
      </View>
      <CaloriesChart
        days={days}
        goal={goals.kcal}
        today={today}
        play={play}
        picked={picked}
        onPick={(index) => {
          if (index !== null) haptics.tick();
          setPicked(index);
        }}
      />
    </Card>
  );
}

function WeightSection({ play }: { play: boolean }) {
  const { weights, today } = useData();
  const { open } = useLog();
  const [period, setPeriod] = useState<Period>(30);
  const [picked, setPicked] = useState<string | null>(null);
  const [listed, setListed] = useState(false);

  const shown = weights.find((weighing) => weighing.day === picked) ?? weights[0];
  const change = useMemo(() => weightChange(weights, period, today), [weights, period, today]);

  if (!shown) {
    return (
      <Card>
        <Txt size="lead" weight="medium">
          Peso
        </Txt>
        <Txt color={colors.dim} style={styles.invite}>
          Registe o primeiro peso e a linha começa aqui.
        </Txt>
        <SoftButton icon="plus" label="Registar peso" onPress={() => open('weight')} />
      </Card>
    );
  }

  return (
    <Card>
      <View style={styles.top}>
        <View style={styles.flex}>
          <Txt color={colors.dim} numberOfLines={1}>
            {picked ? shortTitle(picked, today) : 'Peso'}
          </Txt>
          <View style={styles.number}>
            <RollingNumber
              play={play}
              value={shown.kg}
              decimals={1}
              size={numbers.card}
              tracking={-0.04}
              pace="quick"
              slots={4}
            />
            <Txt color={colors.dim} style={styles.unit}>
              kg
            </Txt>
          </View>
        </View>
        {change && (
          <View style={styles.chip}>
            <Txt size="small" weight="medium" color={colors.lime}>
              {change}
            </Txt>
          </View>
        )}
      </View>
      <WeightChart
        weights={weights}
        period={period}
        today={today}
        play={play}
        picked={picked}
        onPick={(day) => {
          if (day) haptics.tick();
          setPicked(day);
        }}
      />
      <View style={styles.periods}>
        <Segmented
          options={PERIODS}
          value={period}
          onChange={(next) => {
            haptics.select();
            setPicked(null);
            setPeriod(next);
          }}
        />
        <RoundButton icon="plus" label="Registar peso" onPress={() => open('weight')} />
      </View>
      <Press
        style={styles.listToggle}
        scaleTo={0.985}
        accessibilityState={{ expanded: listed }}
        onPress={() => setListed(!listed)}
      >
        <Txt weight="medium">{listed ? 'Esconder pesagens' : `Ver as pesagens (${weights.length})`}</Txt>
      </Press>
      <Collapsible open={listed} lazy>
        <Weighings weights={weights} today={today} />
      </Collapsible>
    </Card>
  );
}

const weighingKey = (weighing: Weighing) => weighing.day;

function Weighings({ weights, today }: { weights: Weighing[]; today: string }) {
  const { putWeight, removeWeight } = useData();
  const { show } = useToast();
  const { rows, forget } = useLingering(weights, weighingKey, 'weights');

  const remove = (weighing: Weighing) => {
    haptics.select();
    removeWeight(weighing.day).catch(() => show('Não consegui apagar a pesagem. Tente outra vez.'));
    show('Pesagem apagada', {
      undo: () => {
        putWeight(weighing).catch(() => show('Não consegui repor a pesagem. Tente outra vez.'));
      },
    });
  };

  return (
    <View>
      {rows.map((row) => (
        <Collapsible key={row.key} open={!row.leaving} startOpen={!row.fresh} onClosed={() => forget(row.key)}>
          <View style={styles.weighing}>
            <Txt color={colors.dim} style={styles.flex}>
              {dayTitle(row.item.day, today)}
            </Txt>
            <Txt weight="medium">{formatKg(row.item.kg)}</Txt>
            <Press
              style={styles.remove}
              scaleTo={0.85}
              accessibilityLabel={`Apagar a pesagem de ${formatDay(row.item.day)}`}
              onPress={() => remove(row.item)}
            >
              <Icon name="close" size={17} color={colors.dim} weight={2.1} />
            </Press>
          </View>
        </Collapsible>
      ))}
    </View>
  );
}

/** "Quarta, 9 de dezembro" sem o "-feira", que não cabe ao lado dos botões. */
function shortTitle(day: string, today: string): string {
  return dayTitle(day, today).replace('-feira', '');
}

/** Quanto mudou o peso no período à vista; null com uma só pesagem. */
function weightChange(weights: Weighing[], period: Period, today: string): string | null {
  const from = period === 'all' ? '' : addDays(today, -(period - 1));
  const inside = weights.filter((weighing) => weighing.day >= from && weighing.day <= today);
  if (inside.length < 2) return null;
  const change = Math.round((inside[0].kg - inside[inside.length - 1].kg) * 10) / 10;
  if (change === 0) return 'Sem mudança';
  return `${change > 0 ? '+' : '−'}${formatKg(Math.abs(change))}`;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { minHeight: 48, justifyContent: 'center', paddingLeft: 6 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  number: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  unit: { marginBottom: 9 },
  chip: { paddingVertical: 7, paddingHorizontal: space.md, borderRadius: radius.sm, backgroundColor: colors.limeSoft },
  invite: { marginTop: space.xs, marginBottom: space.md },
  periods: { marginTop: space.md, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  listToggle: {
    minHeight: TOUCH,
    marginTop: space.md,
    marginBottom: -space.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  weighing: { minHeight: 48, flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: colors.line },
  remove: { width: TOUCH, height: TOUCH, marginRight: -10, alignItems: 'center', justifyContent: 'center' },
});
