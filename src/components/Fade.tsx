import { useId } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

type Props = {
  color: string;
  /** Lado onde a cor é cheia. */
  side: 'left' | 'right' | 'bottom';
  style?: StyleProp<ViewStyle>;
};

/** Esbate o que está por baixo contra uma cor de fundo. */
export function Fade({ color, side, style }: Props) {
  const id = `fade${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const line = side === 'bottom' ? { x1: 0, y1: 0, x2: 0, y2: 1 } : { x1: side === 'left' ? 1 : 0, y1: 0, x2: side === 'left' ? 0 : 1, y2: 0 };
  return (
    <View style={style} pointerEvents="none">
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={id} {...line}>
            <Stop offset="0" stopColor={color} stopOpacity={0} />
            <Stop offset="0.8" stopColor={color} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
