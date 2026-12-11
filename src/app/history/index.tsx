import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { fetchHistory, type MealOfDay } from '../../lib/meals';
import { fetchGoals } from '../../lib/goalsApi';
import type { Goals } from '../../lib/goals';
import type { HistoryDay } from '../../lib/history';
import { formatDay, formatNutrition } from '../../lib/format';

export default function HistoryScreen() {
    const [days, setDays] = useState<HistoryDay<MealOfDay>[]>([]);
    const [goals, setGoals] = useState<Goals | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        Promise.all([fetchHistory(), fetchGoals()])
            .then(([history, currentGoals]) => {
                setDays(history);
                setGoals(currentGoals);
            })
            .catch(() => setError('Não consegui carregar o histórico.'))
            .finally(() => setLoading(false));
    }, []);

    if (loading) {
        return <ActivityIndicator style={styles.loading} />;
    }

    return (
        <ScrollView contentContainerStyle={styles.container}>
            {error && <Text style={styles.error}>{error}</Text>}
            {!error && days.length === 0 && <Text style={styles.muted}>Ainda não há dias anteriores registados.</Text>}
            {goals && days.length > 0 && <Text style={styles.muted}>Comparado com os objetivos atuais.</Text>}
            {days.map(({ day, totals }) => (
                <Pressable
                    key={day}
                    style={styles.card}
                    onPress={() => router.push({ pathname: '/history/[day]', params: { day } })}
                >
                    <Text style={styles.day}>{formatDay(day)}</Text>
                    {goals ? (
                        <View>
                            <Text>
                                {Math.round(totals.kcal)} / {goals.kcal} kcal
                            </Text>
                            <Text style={styles.muted}>
                                P {Math.round(totals.protein)}/{goals.protein} g · H {Math.round(totals.carbs)}/{goals.carbs} g · G{' '}
                                {Math.round(totals.fat)}/{goals.fat} g
                            </Text>
                        </View>
                    ) : (
                        <Text style={styles.muted}>{formatNutrition(totals)}</Text>
                    )}
                </Pressable>
            ))}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    loading: { marginTop: 32 },
    container: { padding: 24, gap: 12, backgroundColor: '#fff' },
    card: { gap: 4, padding: 12, borderWidth: 1, borderColor: '#eee', borderRadius: 12 },
    day: { fontWeight: 'bold' },
    muted: { color: '#666' },
    error: { color: '#c00', textAlign: 'center' },
});