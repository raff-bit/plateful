import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { parseGoal, type Goals } from '../lib/goals';
import { fetchGoals, saveGoals } from '../lib/goalsApi';

const FIELDS: { key: keyof Goals; label: string; unit: string }[] = [
    { key: 'kcal', label: 'Calorias', unit: 'kcal' },
    { key: 'protein', label: 'Proteína', unit: 'g' },
    { key: 'carbs', label: 'Hidratos', unit: 'g' },
    { key: 'fat', label: 'Gordura', unit: 'g' },
];

type GoalTexts = Record<keyof Goals, string>;

export default function GoalsScreen() {
    const [texts, setTexts] = useState<GoalTexts>({ kcal: '', protein: '', carbs: '', fat: '' });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetchGoals()
            .then((goals) => {
                if (goals) {
                    setTexts({
                        kcal: String(goals.kcal),
                        protein: String(goals.protein),
                        carbs: String(goals.carbs),
                        fat: String(goals.fat),
                    });
                }
            })
            .catch(() => setError('Não consegui carregar os objetivos.'))
            .finally(() => setLoading(false));
    }, []);

    async function handleSave() {
        const goals = {
            kcal: parseGoal(texts.kcal),
            protein: parseGoal(texts.protein),
            carbs: parseGoal(texts.carbs),
            fat: parseGoal(texts.fat),
        };
        if (goals.kcal === null || goals.protein === null || goals.carbs === null || goals.fat === null) {
            setError('Preencha os 4 campos com números entre 0 e 20000.');
            return;
        }
        setLoading(true);
        setError(null);
        try {
            await saveGoals({ kcal: goals.kcal, protein: goals.protein, carbs: goals.carbs, fat: goals.fat });
            router.back();
        } catch {
            setError('Não consegui guardar. Tente outra vez.');
            setLoading(false);
        }
    }

    return (
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
            {FIELDS.map((field) => (
                <View key={field.key} style={styles.row}>
                    <Text style={styles.label}>{field.label}</Text>
                    <TextInput
                        style={styles.input}
                        value={texts[field.key]}
                        onChangeText={(value) => setTexts({ ...texts, [field.key]: value })}
                        keyboardType="numeric"
                        placeholder="0"
                    />
                    <Text style={styles.unit}>{field.unit}</Text>
                </View>
            ))}
            {error && <Text style={styles.error}>{error}</Text>}
            <Pressable style={styles.button} onPress={handleSave} disabled={loading}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Guardar</Text>}
            </Pressable>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { padding: 24, gap: 16, backgroundColor: '#fff', flexGrow: 1 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    label: { flex: 1, fontSize: 16 },
    input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 6, minWidth: 90, textAlign: 'right' },
    unit: { width: 36, color: '#666' },
    error: { color: '#c00', textAlign: 'center' },
    button: { backgroundColor: '#222', borderRadius: 8, padding: 14, alignItems: 'center' },
    buttonText: { color: '#fff', fontWeight: 'bold' },
});