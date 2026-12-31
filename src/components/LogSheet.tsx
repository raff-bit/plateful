import { useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { springTouch, timing } from '../motion';
import { useLog, type LogMode } from '../state/log';
import { colors, dock, radius, space } from '../theme';
import { RoundButton } from './Buttons';
import { DIAL_RATIO } from './Dial';
import { Icon } from './Icon';
import { MealForm } from './MealForm';
import { Segmented } from './Segmented';
import { SheetProvider } from './SheetBody';
import { useKeyboardHeight } from './useKeyboardHeight';
import { WeightForm } from './WeightForm';

const GRAB = 24;
const HEADER = 60;
const TOP_GAP = 8;

/** O mostrador encolhe para isto enquanto se regista; com o teclado aberto pode encolher mais. */
export const LIFTED_DIAL = 0.9;

const MODES: { value: LogMode; label: string }[] = [
  { value: 'meal', label: 'Refeição' },
  { value: 'weight', label: 'Peso' },
];

/** Folha de registo. Nasce do botão + e cresce até ao que o conteúdo pedir, sempre acima do teclado. */
export function LogSheet({ dialWidth }: { dialWidth: number }) {
  const { shown, mode, progress, lift, room, close, switchTo } = useLog();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const { width: W, height: H } = frame;

  const content = useSharedValue(0);
  const footer = useSharedValue(0);
  const body = useSharedValue(0);
  const drag = useSharedValue(0);

  // A altura segue o conteúdo com calma; ao abrir, começa já no tamanho certo.
  useAnimatedReaction(
    () => content.value + footer.value,
    (next, previous) => {
      if (next === previous) return;
      const opening = previous === null || previous === 0 || progress.value < 0.2;
      body.value = opening ? next : withTiming(next, timing(520));
    },
  );

  const free = insets.top + TOP_GAP + dialWidth * DIAL_RATIO * LIFTED_DIAL + space.lg;
  const height = useDerivedValue(() => {
    const typing = Math.min(1, keyboard.value / 200);
    const bottom = interpolate(typing, [0, 1], [insets.bottom + space.lg, space.md]);
    const natural = GRAB + HEADER + body.value + bottom;
    // Com o teclado aberto pode tapar o mostrador; sem ele, deixa-o sempre à vista.
    const top = interpolate(typing * lift.value + (1 - lift.value), [0, 1], [free, insets.top + TOP_GAP]);
    return Math.min(natural, Math.max(H - keyboard.value - top, 240));
  });

  useAnimatedReaction(
    () => H - keyboard.value - height.value,
    (next) => {
      if (H > 0) room.set(next);
    },
  );

  const add = {
    x: (W - dock.add) / 2,
    y: H - insets.bottom - dock.gap - dock.height + (dock.height - dock.add) / 2,
  };

  const box = useAnimatedStyle(() => {
    const p = progress.value;
    const top = H - keyboard.value - height.value + drag.value;
    return {
      opacity: p > 0.001 ? 1 : 0,
      left: interpolate(p, [0, 1], [add.x, 0]),
      top: interpolate(p, [0, 1], [add.y, top]),
      width: interpolate(p, [0, 1], [dock.add, W]),
      height: interpolate(p, [0, 1], [dock.add, height.value + keyboard.value]),
      borderTopLeftRadius: interpolate(p, [0, 1], [dock.add / 2, radius.sheet]),
      borderTopRightRadius: interpolate(p, [0, 1], [dock.add / 2, radius.sheet]),
      borderBottomLeftRadius: interpolate(p, [0, 1], [dock.add / 2, 0]),
      borderBottomRightRadius: interpolate(p, [0, 1], [dock.add / 2, 0]),
    };
  });

  // O conteúdo já está no sítio final; é a caixa que cresce e o vai destapando.
  const inside = useAnimatedStyle(() => {
    const p = progress.value;
    const top = H - keyboard.value - height.value + drag.value;
    return {
      height: height.value,
      opacity: interpolate(p, [0.35, 0.85], [0, 1], 'clamp'),
      transform: [
        { translateX: -interpolate(p, [0, 1], [add.x, 0]) },
        { translateY: top - interpolate(p, [0, 1], [add.y, top]) },
      ],
    };
  });

  const cover = useAnimatedStyle(() => ({ opacity: interpolate(progress.value, [0, 0.45], [1, 0], 'clamp') }));
  const plus = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${interpolate(progress.value, [0, 0.45], [0, 90], 'clamp')}deg` },
      { scale: interpolate(progress.value, [0, 0.45], [1, 1.6], 'clamp') },
    ],
  }));
  // Ao registar o peso o ecrã escurece; numa refeição não, porque o mostrador faz parte do registo.
  const scrim = useAnimatedStyle(() => ({ opacity: Math.max(0, progress.value - lift.value) }));

  useEffect(() => {
    if (!mode) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => back.remove();
  }, [mode, close]);

  const pull = usePanGesture({
    activeOffsetY: [-6, 6],
    onUpdate: (event) => {
      drag.set(event.translationY > 0 ? event.translationY : event.translationY * 0.12);
    },
    onDeactivate: (event) => {
      if (event.translationY > 110 || event.velocityY > 700) scheduleOnRN(close);
      drag.set(withSpring(0, springTouch));
    },
  });

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents={mode ? 'auto' : 'none'}
      onLayout={(event) => setFrame(event.nativeEvent.layout)}
    >
      {shown && W > 0 && (
        <>
          <Animated.View style={[StyleSheet.absoluteFill, styles.scrim, scrim]} />
          <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Fechar o registo" />
          <Animated.View style={[styles.sheet, box]} accessibilityViewIsModal>
            <Animated.View style={[styles.inside, { width: W }, inside]}>
              <GestureDetector gesture={pull}>
                <View style={styles.grab}>
                  <View style={styles.handle} />
                </View>
              </GestureDetector>
              <View style={styles.header}>
                <Segmented options={MODES} value={shown} onChange={switchTo} />
                <RoundButton icon="close" size={20} label="Fechar" onPress={close} />
              </View>
              <SheetProvider content={content} footer={footer}>
                {shown === 'meal' ? <MealForm /> : <WeightForm />}
              </SheetProvider>
            </Animated.View>
            <Animated.View style={[StyleSheet.absoluteFill, styles.cover, cover]} pointerEvents="none">
              <Animated.View style={plus}>
                <Icon name="plus" size={28} color={colors.onLime} weight={2.2} />
              </Animated.View>
            </Animated.View>
          </Animated.View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: { backgroundColor: colors.scrim },
  sheet: { position: 'absolute', overflow: 'hidden', backgroundColor: colors.sheet },
  inside: { position: 'absolute', top: 0, left: 0 },
  grab: { height: GRAB, alignItems: 'center', justifyContent: 'center' },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: colors.handle },
  header: {
    height: HEADER,
    paddingHorizontal: 18,
    paddingBottom: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cover: { alignItems: 'center', justifyContent: 'flex-end', paddingBottom: (dock.add - 28) / 2, backgroundColor: colors.lime },
});
