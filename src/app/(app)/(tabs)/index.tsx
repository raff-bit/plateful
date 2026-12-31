import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  scrollTo,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import { sumNutrition } from '../../../../supabase/functions/_shared/nutrition';
import { RoundButton, SoftButton } from '../../../components/Buttons';
import { Card } from '../../../components/Card';
import { DayStrip, type StripDay } from '../../../components/DayStrip';
import { Dial, DIAL_RATIO, type DialPhase } from '../../../components/Dial';
import { LIFTED_DIAL } from '../../../components/LogSheet';
import { MacroCards } from '../../../components/MacroCards';
import { MealList } from '../../../components/MealList';
import { Press } from '../../../components/Press';
import { Rise } from '../../../components/Rise';
import { RollingNumber } from '../../../components/RollingNumber';
import { SwapText } from '../../../components/SwapText';
import { Txt } from '../../../components/Txt';
import { WeightCard } from '../../../components/WeightCard';
import { dayTitle, lastDays, weekday } from '../../../lib/dayLabels';
import { dialText } from '../../../lib/dialText';
import { haptics } from '../../../lib/haptics';
import { lisbonMinute } from '../../../lib/lisbonTime';
import { mealsByDay, mealsTotals, type Meal } from '../../../lib/meal';
import { DAYS_SHOWN } from '../../../lib/meals';
import { usualPace } from '../../../lib/usual';
import { intro, springTouch, timing } from '../../../motion';
import { useData } from '../../../state/data';
import { useLog } from '../../../state/log';
import { ToastHost, useToast } from '../../../state/toast';
import { colors, dialWidth, dock, lensColor, numbers, space, type Lens } from '../../../theme';

const NO_MEALS: Meal[] = [];
const PACE_ROW = 34;
const SWIPE = 44;
const SMALLEST_DIAL = 0.36;

export default function TodayScreen() {
  const { status, now, today, meals, goals, hasGoals, weights, retry, addMeal, removeMeal } = useData();
  const { day: picked, setDay, preview, thinking, waves, lift, room, placeDial, onScrollToTop, close } = useLog();
  const { show, hide } = useToast();
  const { width: screen } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();

  const [lens, setLens] = useState<Lens>('kcal');
  const [openMeal, setOpenMeal] = useState<string | null>(null);
  const [direction, setDirection] = useState(0);

  /* ----- o arranque: o ponteiro vai ao fim e volta, como um motor a ligar ----- */
  const [swept, setSwept] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSwept(true), reduced ? 0 : intro.hold);
    return () => clearTimeout(timer);
  }, [reduced]);
  const phase: DialPhase = !swept ? 'sweep' : status === 'ready' ? 'live' : 'waiting';
  const live = phase === 'live';

  /* ----- o dia à vista ----- */
  const day = picked ?? today;
  const isToday = day === today;
  const byDay = useMemo(() => mealsByDay(meals), [meals]);
  const dayMeals = byDay.get(day) ?? NO_MEALS;
  const totals = useMemo(() => mealsTotals(dayMeals), [dayMeals]);
  const withPreview = useMemo(() => (preview ? sumNutrition([totals, preview]) : totals), [totals, preview]);
  const values = useMemo(
    () => [...dayMeals].reverse().map((meal) => mealsTotals([meal])[lens]),
    [dayMeals, lens],
  );
  const pace = useMemo(
    () => (isToday ? usualPace(meals, today, lisbonMinute(now)) : null),
    [isToday, meals, today, now],
  );
  const focus = openMeal === null ? null : dayMeals.length - 1 - dayMeals.findIndex((meal) => meal.key === openMeal);

  const days = useMemo(() => lastDays(today, DAYS_SHOWN), [today]);
  const strip = useMemo<StripDay[]>(
    () =>
      days.map((date) => {
        const kcal = mealsTotals(byDay.get(date) ?? NO_MEALS).kcal;
        return {
          day: date,
          weekday: weekday(date).slice(0, 3),
          number: Number(date.slice(8)),
          label: `${dayTitle(date, today)}, ${Math.round(kcal)} quilocalorias`,
          fraction: goals.kcal > 0 ? Math.round(kcal) / goals.kcal : 0,
        };
      }),
    [days, byDay, goals.kcal, today],
  );
  const index = Math.max(0, days.indexOf(day));

  const pickDay = useCallback(
    (next: number) => {
      const date = days[next];
      if (!date || next === index) return;
      haptics.select();
      hide();
      setOpenMeal(null);
      setDirection(next > index ? 1 : -1);
      setDay(date === today ? null : date);
    },
    [days, index, today, setDay, hide],
  );

  const pickLens = useCallback((next: Lens) => {
    haptics.select();
    setLens(next);
  }, []);

  const deleteMeal = useCallback(
    (meal: Meal) => {
      setOpenMeal(null);
      haptics.select();
      removeMeal(meal.key).catch(() => show('Não consegui apagar a refeição. Tente outra vez.'));
      show('Refeição apagada', {
        undo: () => {
          const { saved } = addMeal(meal);
          saved.catch(() => show('Não consegui repor a refeição. Tente outra vez.'));
        },
      });
    },
    [removeMeal, addMeal, show],
  );

  /* ----- onde o mostrador está, para os pontos saberem onde aterrar ----- */
  const width = dialWidth(screen);
  const dialHeight = width * DIAL_RATIO;
  const [heroY, setHeroY] = useState(0);
  useEffect(() => {
    placeDial({
      x: (screen - width) / 2,
      y: heroY,
      width,
      lens,
      used: totals[lens],
      goal: goals[lens],
    });
  }, [placeDial, screen, width, heroY, lens, totals, goals]);

  /* ----- ao registar, o mostrador sobe e fica aceso por cima da folha ----- */
  const scroller = useAnimatedRef<Animated.ScrollView>();
  const scrolled = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrolled.value = event.contentOffset.y;
  });
  useEffect(
    () =>
      onScrollToTop(() => {
        scheduleOnUI(() => {
          'worklet';
          scrollTo(scroller, 0, 0, true);
        });
      }),
    [onScrollToTop, scroller],
  );

  const top = insets.top + space.sm;
  const lifted = useAnimatedStyle(() => {
    // Encolhe até caber inteiro entre o cimo do ecrã e a folha, para se ver sempre o número.
    const fits = (room.value - top - space.md) / dialHeight;
    const size = Math.min(LIFTED_DIAL, Math.max(SMALLEST_DIAL, fits));
    return {
      transform: [
        { translateY: (scrolled.value + top - heroY) * lift.value },
        { scale: 1 - (1 - size) * lift.value },
      ],
    };
  });
  const liftedMacros = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: (scrolled.value + top - heroY - PACE_ROW - dialHeight * (1 - LIFTED_DIAL)) * lift.value,
      },
    ],
  }));
  const aside = useAnimatedStyle(() => ({ opacity: 1 - lift.value }));

  /* ----- arrastar o mostrador para o lado muda de dia ----- */
  const slide = useSharedValue(0);
  const swipe = usePanGesture({
    activeOffsetX: [-12, 12],
    failOffsetY: [-14, 14],
    onUpdate: ({ translationX: dx }) => {
      const wall = (dx < 0 && index === days.length - 1) || (dx > 0 && index === 0);
      slide.value = dx * (wall ? 0.08 : 0.28);
    },
    onDeactivate: ({ translationX: dx, velocityX }) => {
      slide.value = withSpring(0, springTouch);
      if (Math.abs(dx) > SWIPE || Math.abs(velocityX) > 600) scheduleOnRN(pickDay, index + (dx < 0 ? 1 : -1));
    },
    onFinalize: () => {
      slide.value = withSpring(0, springTouch);
    },
  });
  const swiped = useAnimatedStyle(() => ({ transform: [{ translateX: slide.value }] }));

  /* ----- o número responde quando a refeição chega ----- */
  const bump = useSharedValue(1);
  useEffect(() => {
    if (waves > 0) bump.value = withSequence(withTiming(1.06, timing(150)), withTiming(1, timing(470)));
  }, [waves, bump]);
  const bumped = useAnimatedStyle(() => ({ transform: [{ scale: bump.value }] }));

  const reading = dialText(lens, withPreview[lens], goals[lens], preview !== null);
  const eaten = Math.round(totals[lens]);
  const unit = lens === 'kcal' ? '' : ' g';
  const contentWidth = screen - 2 * space.lg;

  return (
    <Animated.ScrollView
      ref={scroller}
      style={styles.screen}
      contentContainerStyle={{
        paddingTop: insets.top + space.sm,
        paddingBottom: insets.bottom + dock.height + dock.gap * 2 + space.lg,
      }}
      showsVerticalScrollIndicator={false}
      onScroll={onScroll}
      scrollEventThrottle={16}
    >
      <Animated.View style={aside}>
        <Rise duration={800} y={-16} style={styles.header}>
          <View accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.flex}>
            <SwapText size="title" weight="medium" from={{ x: direction * 22 }} numberOfLines={1} adjustsFontSizeToFit>
              {dayTitle(day, today)}
            </SwapText>
          </View>
          <RoundButton icon="sliders" size={23} label="Definições" onPress={() => router.push('/settings')} />
        </Rise>
        <DayStrip width={screen} days={strip} selected={index} live={live} onSelect={pickDay} />
      </Animated.View>

      <Animated.View
        style={[styles.hero, lifted]}
        onLayout={(event) => setHeroY(event.nativeEvent.layout.y)}
      >
        <GestureDetector gesture={swipe}>
          <Animated.View style={[{ width, height: dialHeight }, swiped]}>
            <Dial
              width={width}
              phase={phase}
              color={lensColor[lens]}
              values={values}
              goal={goals[lens]}
              preview={preview?.[lens] ?? 0}
              pace={pace?.[lens] ?? null}
              focus={preview ? null : focus}
              thinking={thinking || (phase === 'waiting' && status === 'loading')}
              waves={waves}
            />
            <Rise delay={120} duration={800} y={0} style={[styles.center, { top: dialHeight * 0.33 }]}>
              <Press
                disabled={lens === 'kcal'}
                accessibilityRole={lens === 'kcal' ? 'text' : 'button'}
                accessibilityLabel={live ? `${reading.value} ${reading.label}` : 'A carregar'}
                accessibilityHint={lens === 'kcal' ? undefined : 'Volta às calorias'}
                onPress={() => pickLens('kcal')}
                style={styles.reading}
              >
                <Animated.View style={bumped}>
                  <RollingNumber
                    play={live}
                    value={reading.value}
                    size={numbers.dial}
                    tracking={-0.055}
                    align="center"
                    slots={4}
                    pace={preview ? 'quick' : 'calm'}
                  />
                </Animated.View>
                <View style={styles.label}>
                  <SwapText color={colors.dim} align="center">
                    {live ? reading.label : ' '}
                  </SwapText>
                </View>
              </Press>
            </Rise>
            <Rise delay={300} duration={500} y={0} play={live} style={styles.of}>
              <RollingNumber play={live} value={eaten} size={numbers.of} weight="medium" align="right" slots={4} />
              <Txt color={colors.dim}> de </Txt>
              <RollingNumber value={goals[lens]} size={numbers.of} weight="regular" color={colors.dim} slots={4} />
            </Rise>
          </Animated.View>
        </GestureDetector>

        <Animated.View style={[styles.pace, aside]}>
          <Rise delay={500} duration={800} y={10} play={live} style={styles.paceText}>
            {live && !hasGoals ? (
              <Press style={styles.goals} onPress={() => router.push('/settings')}>
                <Txt size="small" weight="medium" color={colors.lime}>
                  Valores de referência. Defina os seus objetivos
                </Txt>
              </Press>
            ) : (
              <>
                {isToday && pace && <View style={styles.dot} />}
                <Txt size="small" color={colors.dim}>
                  {isToday
                    ? pace
                      ? `A esta hora costuma ir em ${Math.round(pace[lens])}${unit}`
                      : mealCount(dayMeals.length, 'hoje')
                    : mealCount(dayMeals.length, 'neste dia')}
                </Txt>
              </>
            )}
          </Rise>
        </Animated.View>
        <ToastHost place="dial" style={styles.toast} />
      </Animated.View>

      {status === 'error' && (
        <Card style={styles.block}>
          <Txt>Não consegui carregar os seus registos.</Txt>
          <Txt color={colors.dim}>Verifique a ligação e tente outra vez.</Txt>
          <SoftButton label="Tentar outra vez" onPress={retry} style={styles.retry} />
        </Card>
      )}

      <Animated.View style={[styles.block, liftedMacros]}>
        <MacroCards
          width={contentWidth}
          phase={phase}
          totals={withPreview}
          goals={goals}
          lens={lens}
          onLens={pickLens}
        />
      </Animated.View>

      <Animated.View style={aside}>
        <Rise delay={460} duration={800} y={40} style={styles.block}>
          {status === 'ready' && (
            <MealList
              day={day}
              meals={dayMeals}
              lens={lens}
              editable={isToday}
              open={openMeal}
              onOpen={setOpenMeal}
              onDelete={deleteMeal}
              direction={direction}
            />
          )}
        </Rise>
        <Rise delay={intro.hold + 60} duration={800} y={40} play={status === 'ready'} style={styles.block}>
          <WeightCard
            weights={weights}
            today={today}
            play={live}
            onPress={() => {
              close();
              router.navigate('/progress');
            }}
          />
        </Rise>
      </Animated.View>
    </Animated.ScrollView>
  );
}

function mealCount(count: number, when: string): string {
  if (count === 0) return `Sem registos ${when}`;
  return `${count} ${count === 1 ? 'refeição' : 'refeições'} ${when}`;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.bg },
  header: {
    minHeight: 48,
    marginHorizontal: space.lg,
    marginBottom: space.sm,
    paddingLeft: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  hero: { alignItems: 'center', marginTop: space.md, zIndex: 1, transformOrigin: 'top' },
  center: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  reading: { alignItems: 'center' },
  label: { marginTop: -space.sm },
  of: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pace: { height: PACE_ROW, justifyContent: 'flex-end' },
  paceText: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.ink },
  goals: { justifyContent: 'center' },
  toast: { bottom: -11 },
  block: { marginHorizontal: space.lg, marginTop: space.md },
  retry: { alignSelf: 'flex-start', marginTop: space.md },
});
