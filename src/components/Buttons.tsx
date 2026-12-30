import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius, space, TOUCH } from '../theme';
import { Icon, type IconName } from './Icon';
import { Press } from './Press';
import { Txt } from './Txt';

type RoundProps = { icon: IconName; label: string; onPress: () => void; size?: number; style?: StyleProp<ViewStyle> };

export function RoundButton({ icon, label, onPress, size = 22, style }: RoundProps) {
  return (
    <Press style={[styles.round, style]} scaleTo={0.88} accessibilityLabel={label} onPress={onPress}>
      <Icon name={icon} size={size} color={colors.ink} weight={2} />
    </Press>
  );
}

type SoftProps = { icon?: IconName; label: string; onPress: () => void; disabled?: boolean; style?: StyleProp<ViewStyle> };

/** Ação secundária. */
export function SoftButton({ icon, label, onPress, disabled, style }: SoftProps) {
  return (
    <Press style={[styles.soft, disabled && styles.off, style]} onPress={onPress} disabled={disabled}>
      {icon && <Icon name={icon} size={18} color={colors.ink} weight={2.2} />}
      <Txt weight="medium">{label}</Txt>
    </Press>
  );
}

type MainProps = {
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  accessibilityLabel?: string;
  children: ReactNode;
};

/** A ação principal do ecrã: só há uma de cada vez. */
export function MainButton({ onPress, disabled, busy, accessibilityLabel, children }: MainProps) {
  return (
    <Press
      style={[styles.main, (disabled || busy) && styles.off]}
      scaleTo={0.965}
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: disabled || busy, busy }}
    >
      {typeof children === 'string' ? (
        <Txt size="button" weight="semibold" color={colors.onLime}>
          {children}
        </Txt>
      ) : (
        children
      )}
      {busy && <ActivityIndicator color={colors.onLime} />}
    </Press>
  );
}

const styles = StyleSheet.create({
  round: {
    width: TOUCH,
    height: TOUCH,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.fill,
  },
  soft: {
    minHeight: 46,
    paddingHorizontal: space.lg,
    borderRadius: radius.round,
    flexDirection: 'row',
    gap: space.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.fill,
  },
  main: {
    minHeight: 58,
    paddingHorizontal: space.lg,
    borderRadius: radius.round,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lime,
  },
  off: { opacity: 0.45 },
});
