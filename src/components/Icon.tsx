import Svg, { Circle, Path } from 'react-native-svg';

const PATHS = {
  close: 'M6 6l12 12M18 6L6 18',
  plus: 'M12 5v14M5 12h14',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  sliders: 'M4 8h8M18 8h2M4 16h2M12 16h8',
  gauge: 'M4.5 17a8.5 8.5 0 1 1 15 0M12 13l4-4.5',
  bars: 'M5 19v-6M12 19V5M19 19v-9',
} as const;

export type IconName = keyof typeof PATHS;

type Props = { name: IconName; size?: number; color: string; weight?: number };

export function Icon({ name, size = 22, color, weight = 1.9 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={weight}>
      <Path d={PATHS[name]} strokeLinecap="round" strokeLinejoin="round" />
      {name === 'sliders' && (
        <>
          <Circle cx={15} cy={8} r={2.6} />
          <Circle cx={9} cy={16} r={2.6} />
        </>
      )}
    </Svg>
  );
}
