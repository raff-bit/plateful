import { memo, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';
import { formatKg } from '../lib/format';
import { weightChart, type Weighing } from '../lib/weightChart';
import { colors, numbers, space } from '../theme';
import { cardStyle } from './Card';
import { Icon } from './Icon';
import { Press } from './Press';
import { RollingNumber } from './RollingNumber';
import { Txt } from './Txt';
import { WeightLine } from './WeightLine';

const HEIGHT = 52;
const PAD = 6;

type Props = { weights: Weighing[]; today: string; play: boolean; onPress: () => void };

/** O último peso e a sua linha; leva à Evolução. */
export const WeightCard = memo(function WeightCard({ weights, today, play, onPress }: Props) {
  const [width, setWidth] = useState(0);
  const latest = weights[0];

  const points = useMemo(() => {
    const chart = width > 0 ? weightChart(weights, 30, today, width - 2 * PAD, HEIGHT - 2 * PAD) : null;
    return chart ? chart.points.map(({ day, x, y }) => ({ day, x: x + PAD, y: y + PAD })) : [];
  }, [weights, today, width]);

  return (
    <Press
      style={[cardStyle, styles.card]}
      scaleTo={0.975}
      accessibilityLabel={latest ? `Peso, ${formatKg(latest.kg)}. Ver evolução` : 'Registar o primeiro peso'}
      onPress={onPress}
    >
      <View>
        <Txt weight="medium">Peso</Txt>
        {latest ? (
          <View style={styles.reading}>
            <RollingNumber value={latest.kg} decimals={1} size={numbers.weight} weight="regular" tracking={-0.02} slots={4} />
            <Txt color={colors.dim} style={styles.unit}>
              kg
            </Txt>
          </View>
        ) : (
          <Txt color={colors.dim}>Registe o primeiro</Txt>
        )}
      </View>
      <View style={styles.chart} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {points.length > 1 && (
          <Svg width={width} height={HEIGHT}>
            <WeightLine points={points} strokeWidth={2.6} dot={4} play={play} />
          </Svg>
        )}
      </View>
      {points.length <= 1 && <Icon name="next" size={20} color={colors.dim} />}
    </Press>
  );
});

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space.xl },
  reading: { flexDirection: 'row', alignItems: 'flex-end', gap: space.xs },
  unit: { marginBottom: 5 },
  chart: { flex: 1, height: HEIGHT },
});
