import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { timing } from '../motion';
import { colors, radius } from '../theme';
import { Press } from './Press';
import { Txt } from './Txt';

type Props<T extends string | number> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** Escolha entre poucas opções; o fundo claro desliza até à escolhida. */
export function Segmented<T extends string | number>({ options, value, onChange }: Props<T>) {
  const [places, setPlaces] = useState<Record<string, { x: number; width: number }>>({});
  const place = places[String(value)];
  const x = useSharedValue(0);
  const width = useSharedValue(0);

  useEffect(() => {
    if (!place) return;
    const first = width.value === 0;
    x.value = first ? place.x : withTiming(place.x, timing(500));
    width.value = first ? place.width : withTiming(place.width, timing(500));
  }, [place, x, width]);

  const style = useAnimatedStyle(() => ({ width: width.value, transform: [{ translateX: x.value }] }));

  return (
    <View style={styles.track} accessibilityRole="tablist">
      <Animated.View style={[styles.thumb, style]} />
      {options.map((option) => (
        <Press
          key={option.value}
          scaleTo={0.95}
          style={styles.option}
          accessibilityRole="tab"
          accessibilityState={{ selected: option.value === value }}
          onPress={() => option.value !== value && onChange(option.value)}
          onLayout={({ nativeEvent: { layout } }) =>
            setPlaces((current) => ({ ...current, [option.value]: { x: layout.x, width: layout.width } }))
          }
        >
          <Txt size="small" weight="medium" color={option.value === value ? colors.bg : colors.ink}>
            {option.label}
          </Txt>
        </Press>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', padding: 3, borderRadius: radius.round, backgroundColor: colors.fill },
  thumb: { position: 'absolute', left: 0, top: 3, bottom: 3, borderRadius: radius.round, backgroundColor: colors.ink },
  option: { minHeight: 40, paddingHorizontal: 14, justifyContent: 'center' },
});
