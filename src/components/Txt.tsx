import { Text, type TextProps } from 'react-native';
import { colors, fonts, MAX_FONT_SCALE, type, type FontWeight, type TypeSize } from '../theme';

type Props = TextProps & {
  size?: TypeSize;
  weight?: FontWeight;
  color?: string;
  align?: 'left' | 'center' | 'right';
};

/** Todo o texto da app passa por aqui, para a letra e os tamanhos virem sempre do tema. */
export function Txt({ size = 'body', weight = 'regular', color = colors.ink, align, style, ...rest }: Props) {
  return (
    <Text
      maxFontSizeMultiplier={MAX_FONT_SCALE}
      {...rest}
      style={[type[size], { fontFamily: fonts[weight], color, textAlign: align }, style]}
    />
  );
}
