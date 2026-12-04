import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { supabase } from '../lib/supabase';
import type { Nutrition } from '../../supabase/functions/_shared/nutrition';

type ResultItem = { namePt: string; grams: number; estimated: boolean; nutrition: Nutrition | null };
type MealResult = { items: ResultItem[]; total: Nutrition };

export default function HomeScreen() {
    const [text, setText] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<MealResult | null>(null);
    const [error, setError] = useState<string | null>(null);

    async function handleSubmit() {
        setLoading(true);
        setError(null);
        const { data, error: invokeError } = await supabase.functions.invoke<MealResult>('interpret', {
            body: { text },
        });
        setLoading(false);
        if (invokeError || !data) {
            setError('Não consegui calcular. Verifique a rede e tente outra vez.');
            return;
        }
        setResult(data);
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Plateful</Text>
            {result && (
                <View style={styles.result}>
                    <Text style={styles.kcal}>{Math.round(result.total.kcal)} kcal</Text>
                    <Text>
                        P {Math.round(result.total.protein)} g · H {Math.round(result.total.carbs)} g · G{' '}
                        {Math.round(result.total.fat)} g
                    </Text>
                    {result.items.map((item, index) => (
                        <Text key={index} style={styles.item}>
                            {item.namePt}: {item.grams} g{item.estimated ? ' (estimado)' : ''}
                            {item.nutrition ? ` · ${Math.round(item.nutrition.kcal)} kcal` : ' · não encontrado'}
                        </Text>
                    ))}
                </View>
            )}
            <TextInput
                style={styles.input}
                placeholder="O que comeu? Ex.: 2 ovos e uma torrada"
                value={text}
                onChangeText={setText}
                multiline
            />
            {error && <Text style={styles.error}>{error}</Text>}
            <Pressable style={styles.button} onPress={handleSubmit} disabled={loading || text.trim() === ''}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Calcular</Text>}
            </Pressable>
            <Pressable onPress={() => supabase.auth.signOut()}>
                <Text>Sair</Text>
            </Pressable>
            <StatusBar style="auto" />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff', padding: 24, justifyContent: 'center', gap: 12 },
    title: { fontSize: 32, fontWeight: 'bold', textAlign: 'center' },
    result: { alignItems: 'center', gap: 4 },
    kcal: { fontSize: 40, fontWeight: 'bold' },
    item: { color: '#555' },
    input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, minHeight: 80 },
    error: { color: '#c00' },
    button: { backgroundColor: '#222', borderRadius: 8, padding: 14, alignItems: 'center' },
    buttonText: { color: '#fff', fontWeight: 'bold' },
});