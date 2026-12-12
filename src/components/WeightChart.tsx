import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Polyline } from 'react-native-svg';
import { formatKg, formatShortDay } from '../lib/format';
import { weightChart, type Period, type Weighing } from '../lib/weightChart';

const HEIGHT = 160;
const PAD = 6;

type Props = {
    weighings: Weighing[];
    period: Period;
    today: string;
    width: number;
};

export function WeightChart({ weighings, period, today, width }: Props) {
    const chart = weightChart(weighings, period, today, width - 2 * PAD, HEIGHT - 2 * PAD);

    if (!chart) {
        return <Text style={styles.muted}>Sem pesagens neste período.</Text>;
    }

    const line = chart.points.map((p) => `${p.x},${p.y}`).join(' ');

    return (
        <View style={styles.container}>
            <Text style={styles.muted}>{formatKg(chart.maxKg)}</Text>
            <Svg width={width} height={HEIGHT}>
                <G x={PAD} y={PAD}>
                    <Polyline points={line} fill="none" stroke="#222" strokeWidth={2} />
                    {chart.points.map((p) => (
                        <Circle key={p.day} cx={p.x} cy={p.y} r={4} fill="#222" />
                    ))}
                </G>
            </Svg>
            <Text style={styles.muted}>{formatKg(chart.minKg)}</Text>
            <View style={styles.row}>
                <Text style={styles.muted}>{formatShortDay(chart.fromDay)}</Text>
                <Text style={styles.muted}>{formatShortDay(chart.toDay)}</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { gap: 4 },
    row: { flexDirection: 'row', justifyContent: 'space-between' },
    muted: { color: '#666' },
});
