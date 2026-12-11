import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { sumNutrition } from '../../../supabase/functions/_shared/nutrition';
import { fetchHistory, type MealOfDay } from '../../lib/meals';
import type { HistoryDay } from '../../lib/history';
import { formatDay, formatNutrition, formatTime } from '../../lib/format';

export default function DayScreen() {
    const { day } = useLocalSearchParams<{ day: string }>();
    const [historyDay, setHistoryDay] = useState<HistoryDay<MealOfDay> | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetchHistory()
            .then((days) => setHistoryDay(days.find((d) => d.day === day) ?? null))
            .catch(() => setError('Não consegui carregar este dia.'))
            .finally(() => setLoading(false));
    }, [day]);

    return (
        <ScrollView contentContainerStyle={styles.container}>
            <Stack.Screen options={{ title: formatDay(day) }} />
            {loading && <ActivityIndicator />}
            {error && <Text style={styles.error}>{error}</Text>}
            {!loading && !error && !historyDay && <Text style={styles.muted}>Não há refeições neste dia.</Text>}
            {historyDay && (
                <>
                    <Text style={styles.total}>Total: {formatNutrition(historyDay.totals)}</Text>
                    {historyDay.meals.map((meal) => (
                        <View key={meal.id} style={styles.card}>
                            <Text style={styles.meal}>
                                {formatTime(meal.eatenAt)} · {meal.originalText}
                            </Text>
                            {meal.items.map((item, index) => (
                                <Text key={index} style={styles.muted}>
                                    {item.name}: {formatNutrition(item)}
                                </Text>
                            ))}
                            <Text>{formatNutrition(sumNutrition(meal.items))}</Text>
                        </View>
                    ))}
                </>
            )}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { padding: 24, gap: 12, backgroundColor: '#fff' },
    total: { fontWeight: 'bold' },
    card: { gap: 4, padding: 12, borderWidth: 1, borderColor: '#eee', borderRadius: 12 },
    meal: { fontWeight: 'bold' },
    muted: { color: '#666' },
    error: { color: '#c00', textAlign: 'center' },
});