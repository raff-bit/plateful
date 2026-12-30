import { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { haptics } from '../lib/haptics';
import { springTouch, timing } from '../motion';
import { colors, TOUCH } from '../theme';

type Props = { value: boolean; label: string; disabled?: boolean; onChange: (value: boolean) => void };

export function Switch({ value, label, disabled, onChange }: Props) {
  const slide = useSharedValue(value ? 1 : 0);
  const tint = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    slide.value = withSpring(value ? 1 : 0, springTouch);
    tint.value = withTiming(value ? 1 : 0, timing(300));
  }, [value, slide, tint]);

  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(tint.value, [0, 1], [colors.switchOff, colors.lime]),
  }));
  const thumb = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(tint.value, [0, 1], [colors.ink, colors.onLime]),
    transform: [{ translateX: 24 * slide.value }],
  }));

  return (
    <Pressable
      style={styles.target}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled }}
      onPress={() => {
        haptics.select();
        onChange(!value);
      }}
    >
      <Animated.View style={[styles.track, track]}>
        <Animated.View style={[styles.thumb, thumb]} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: { width: 58, height: TOUCH, justifyContent: 'center' },
  track: { height: 34, borderRadius: 17, paddingHorizontal: 4, justifyContent: 'center' },
  thumb: { width: 26, height: 26, borderRadius: 13 },
});
