import { forwardRef, useState } from 'react';
import { StyleSheet, TextInput, View, type StyleProp, type TextInputInstance, type TextInputProps, type ViewStyle } from 'react-native';
import { colors, fonts, MAX_FONT_SCALE, radius, space, TOUCH, type } from '../theme';
import { Txt } from './Txt';

type Props = Omit<TextInputProps, 'style'> & { label: string; style?: StyleProp<ViewStyle>; center?: boolean };

export const Field = forwardRef<TextInputInstance, Props>(function Field(
  { label, style, center = false, onFocus, onBlur, ...rest },
  ref,
) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={style}>
      <Txt size="caption" color={colors.dim} align={center ? 'center' : 'left'} style={styles.label} numberOfLines={1}>
        {label}
      </Txt>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        placeholderTextColor={colors.dim}
        cursorColor={colors.lime}
        selectionColor={colors.lime}
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        {...rest}
        style={[styles.input, center && styles.center, focused && styles.focused]}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  label: { marginBottom: space.xs, marginHorizontal: space.xs },
  input: {
    minHeight: TOUCH + 4,
    paddingHorizontal: 14,
    paddingVertical: space.sm,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: colors.fill,
    fontFamily: fonts.medium,
    fontSize: type.lead.fontSize,
    color: colors.ink,
  },
  center: { paddingHorizontal: space.xs, textAlign: 'center' },
  focused: { borderColor: colors.lime },
});
