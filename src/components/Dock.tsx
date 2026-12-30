import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptics } from '../lib/haptics';
import { springNeedle, springTouch, timing } from '../motion';
import { useLog } from '../state/log';
import { colors, dock, radius } from '../theme';
import { Fade } from './Fade';
import { Icon, type IconName } from './Icon';
import { Press } from './Press';
import { Txt } from './Txt';

export type DockTab = 'index' | 'progress';

const TABS: { name: DockTab; label: string; icon: IconName }[] = [
  { name: 'index', label: 'Hoje', icon: 'gauge' },
  { name: 'progress', label: 'Evolução', icon: 'bars' },
];

type Props = { active: DockTab; onTab: (tab: DockTab) => void };

/** Barra de baixo: os dois ecrãs e, ao meio, o botão de que nasce o registo. */
export function Dock({ active, onTab }: Props) {
  const { open, progress, shown } = useLog();
  const insets = useSafeAreaInsets();
  const [places, setPlaces] = useState<Partial<Record<DockTab, number>>>({});

  const rise = useSharedValue(0);
  const add = useSharedValue(0);
  const marker = useSharedValue(0);
  const place = places[active];

  useEffect(() => {
    rise.value = withDelay(420, withTiming(1, timing(900)));
    add.value = withDelay(700, withSpring(1, springNeedle));
  }, [rise, add]);

  useEffect(() => {
    if (place !== undefined) marker.value = withTiming(place, timing(550));
  }, [place, marker]);

  useEffect(() => {
    // Quando a folha acaba de se recolher, o botão recebe-a com um pequeno ressalto.
    if (shown === null) return;
    return () => {
      add.value = 0.86;
      add.value = withSpring(1, springTouch);
    };
  }, [shown, add]);

  const bar = useAnimatedStyle(() => ({ transform: [{ translateY: 130 * (1 - rise.value) }] }));
  const under = useAnimatedStyle(() => ({ transform: [{ translateX: marker.value }] }));
  const button = useAnimatedStyle(() => ({
    // Enquanto há folha, o botão é ela.
    opacity: progress.value > 0.001 ? 0 : 1,
    transform: [{ scale: add.value }, { rotate: `${-120 * (1 - Math.min(1, add.value))}deg` }],
  }));

  const tab = ({ name, label, icon }: (typeof TABS)[number]) => {
    const selected = active === name;
    const color = selected ? colors.ink : colors.dim;
    return (
      <Press
        key={name}
        style={styles.tab}
        scaleTo={0.93}
        accessibilityRole="tab"
        accessibilityLabel={label}
        accessibilityState={{ selected }}
        onLayout={(event) => setPlaces((current) => ({ ...current, [name]: event.nativeEvent.layout.x }))}
        onPress={() => {
          haptics.select();
          onTab(name);
        }}
      >
        <Icon name={icon} color={color} weight={icon === 'bars' ? 2.4 : 1.9} />
        <Txt size="caption" weight="medium" color={color}>
          {label}
        </Txt>
      </Press>
    );
  };

  return (
    <View style={styles.area} pointerEvents="box-none">
      <Fade color={colors.bg} side="bottom" style={{ height: dock.height + dock.gap * 2 + insets.bottom + 28 }} />
      <Animated.View style={[styles.dock, { bottom: dock.gap + insets.bottom }, bar]}>
        <Animated.View style={[styles.marker, under]} />
        {tab(TABS[0])}
        <Press scaleTo={0.88} accessibilityLabel="Registar" onPress={() => open('meal')}>
          <Animated.View style={[styles.add, button]}>
            <Icon name="plus" size={28} color={colors.onLime} weight={2.2} />
          </Animated.View>
        </Press>
        {tab(TABS[1])}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  area: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'stretch' },
  dock: {
    position: 'absolute',
    alignSelf: 'center',
    height: dock.height,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 7,
    borderRadius: radius.round,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.dock,
    boxShadow: [{ offsetX: 0, offsetY: 12, blurRadius: 30, color: colors.shadow }],
  },
  marker: {
    position: 'absolute',
    left: 0,
    top: (dock.height - dock.item) / 2 - 1,
    width: dock.itemWidth,
    height: dock.item,
    borderRadius: radius.round,
    backgroundColor: colors.fill,
  },
  tab: { width: dock.itemWidth, height: dock.item, alignItems: 'center', justifyContent: 'center', gap: 1 },
  add: {
    width: dock.add,
    height: dock.add,
    borderRadius: dock.add / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lime,
  },
});
