import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { supabase } from '../lib/supabase';
import {
    canSave,
    changeGrams,
    changeManualValue,
    changeName,
    draftFromInterpretation,
    manualItem,
    type Draft,
    type DraftItem,
    type InterpretedResultItem,
    type ManualField,
    type ManualFood,
} from '../lib/draft';
import { dayTotals, lisbonDay } from '../lib/dayTotals';
import { deleteMeal, fetchTodayMeals, saveMeal, type MealOfDay } from '../lib/meals';
import { sumNutrition } from '../../supabase/functions/_shared/nutrition';
import { router, useFocusEffect } from 'expo-router';
import { progress, type Goals } from '../lib/goals';
import { fetchGoals } from '../lib/goalsApi';
import { invokeErrorMessage } from '../lib/invokeErrorMessage';
import { formatNutrition } from '../lib/format';
import { exportMealsCsv } from '../lib/exportMeals';

const INSA_CITATION =
    'Fonte: Instituto Nacional de Saúde Doutor Ricardo Jorge, I. P.- INSA. Tabela da Composição de Alimentos, v 7.1 [base de dados online]. Lisboa. 2026, [consult. 2026-12-05]. Disponível em: https://portfir.insa.min-saude.pt/pt/';
const INTERPRET_TIMEOUT_MS = 15_000;

function ProgressRow({ label, unit, total, goal }: { label: string; unit: string; total: number; goal: number }) {
    const p = progress(total, goal);
    const hint =
        p.status === 'below' ? `faltam ${p.remaining} ${unit}` : p.status === 'reached' ? 'atingido' : `+${-p.remaining} ${unit}`;
    return (
        <View style={styles.progress}>
            <View style={styles.row}>
                <Text style={styles.flex}>
                    {label}: {p.total} / {p.goal} {unit}
                </Text>
                <Text style={styles.muted}>{hint}</Text>
            </View>
            <View style={styles.track}>
                <View
                    style={[
                        styles.fill,
                        { width: `${Math.round(p.fraction * 100)}%`, backgroundColor: p.status === 'above' ? '#d80' : '#2a7' },
                    ]}
                />
            </View>
        </View>
    );
}

const MANUAL_FIELDS: { field: ManualField; label: string }[] = [
    { field: 'kcal', label: 'kcal' },
    { field: 'protein', label: 'P' },
    { field: 'carbs', label: 'H' },
    { field: 'fat', label: 'G' },
];

function ManualValues({ food, onChange }: { food: ManualFood; onChange: (field: ManualField, text: string) => void }) {
    return (
        <View style={styles.row}>
            <Text style={styles.muted}>Por 100 g:</Text>
            {MANUAL_FIELDS.map(({ field, label }) => (
                <TextInput
                    key={field}
                    style={[styles.field, styles.flex]}
                    placeholder={label}
                    value={food.input[field]}
                    keyboardType="numeric"
                    onChangeText={(text) => onChange(field, text)}
                />
            ))}
        </View>
    );
}

export default function HomeScreen() {
    const [text, setText] = useState('');
    const [loading, setLoading] = useState(false);
    const [draft, setDraft] = useState<Draft | null>(null);
    const [meals, setMeals] = useState<MealOfDay[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [canRetry, setCanRetry] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [exportMessage, setExportMessage] = useState<string | null>(null);

    const loadMeals = useCallback(async () => {
        try {
            setMeals(await fetchTodayMeals());
        } catch {
            setError('Não consegui carregar as refeições de hoje.');
        }
    }, []);

    useEffect(() => {
        loadMeals();
    }, [loadMeals]);

    const [goals, setGoals] = useState<Goals | null>(null);

    useFocusEffect(
        useCallback(() => {
            fetchGoals()
                .then(setGoals)
                .catch(() => setError('Não consegui carregar os objetivos.'));
        }, []),
    );

    async function handleCalculate() {
        setLoading(true);
        setError(null);
        setCanRetry(false);
        const { data, error: invokeError } = await supabase.functions.invoke<{ items: InterpretedResultItem[] }>(
            'interpret',
            { body: { text }, timeout: INTERPRET_TIMEOUT_MS },
        );
        setLoading(false);
        if (invokeError || !data) {
            setError(invokeErrorMessage(invokeError));
            setCanRetry(true);
            return;
        }
        setDraft(draftFromInterpretation(data.items));
    }

    function updateItem(index: number, change: (item: DraftItem) => DraftItem) {
        if (!draft) return;
        setDraft({ ...draft, items: draft.items.map((item, i) => (i === index ? change(item) : item)) });
    }

    function handleGramsChange(index: number, value: string) {
        const grams = Number(value.replace(',', '.'));
        if (!(grams > 0 && grams <= 5000)) return;
        updateItem(index, (item) => changeGrams(item, grams));
    }

    function handleAddItem() {
        if (!draft) return;
        setDraft({ ...draft, items: [...draft.items, manualItem()] });
    }

    function handleManualMeal() {
        setError(null);
        setCanRetry(false);
        setDraft({ items: [manualItem()] });
    }

    function handleRemoveItem(index: number) {
        if (!draft) return;
        setDraft({ ...draft, items: draft.items.filter((_, i) => i !== index) });
    }

    async function handleSave() {
        if (!draft) return;
        setLoading(true);
        setError(null);
        try {
            await saveMeal(text.trim() || 'Registo manual', draft.items);
            setDraft(null);
            setText('');
            await loadMeals();
        } catch {
            setError('Não consegui guardar. O rascunho continua aqui, tente outra vez.');
        } finally {
            setLoading(false);
        }
    }

    async function handleDeleteMeal(id: string) {
        try {
            await deleteMeal(id);
            await loadMeals();
        } catch {
            setError('Não consegui apagar a refeição.');
        }
    }

    const todayTotals = dayTotals(meals, lisbonDay(new Date()));

    async function handleExport() {
        setExporting(true);
        setExportMessage(null);
        try {
            const result = await exportMealsCsv();
            if (result === 'empty') setExportMessage('Ainda não há refeições para exportar.');
        } catch {
            setExportMessage('Não consegui exportar. Tente outra vez.');
        } finally {
            setExporting(false);
        }
    }

    return (
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
            <Text style={styles.title}>Hoje</Text>
            <Text style={styles.kcal}>{Math.round(todayTotals.kcal)} kcal</Text>
            {goals ? (
                <View style={styles.card}>
                    <ProgressRow label="Calorias" unit="kcal" total={todayTotals.kcal} goal={goals.kcal} />
                    <ProgressRow label="Proteína" unit="g" total={todayTotals.protein} goal={goals.protein} />
                    <ProgressRow label="Hidratos" unit="g" total={todayTotals.carbs} goal={goals.carbs} />
                    <ProgressRow label="Gordura" unit="g" total={todayTotals.fat} goal={goals.fat} />
                </View>
            ) : (
                <>
                    <Text style={styles.center}>
                        P {Math.round(todayTotals.protein)} g · H {Math.round(todayTotals.carbs)} g · G {Math.round(todayTotals.fat)} g
                    </Text>
                    <Pressable onPress={() => router.push('/goals')}>
                        <Text style={styles.link}>Defina os seus objetivos para ver o progresso do dia</Text>
                    </Pressable>
                </>
            )}

            {draft ? (
                <View style={styles.card}>
                    <Text style={styles.section}>Confirmar refeição</Text>
                    {draft.items.map((item, index) => (
                        <View key={`${item.food.foodId}-${index}`} style={styles.item}>
                            <View style={styles.row}>
                                <View style={styles.flex}>
                                    {item.food.source === 'manual' ? (
                                        <TextInput
                                            style={styles.field}
                                            placeholder="Nome do alimento"
                                            value={item.name}
                                            onChangeText={(value) => updateItem(index, (it) => changeName(it, value))}
                                        />
                                    ) : (
                                        <Text>
                                            {item.name}
                                            {item.estimated ? ' (estimado)' : ''}
                                        </Text>
                                    )}
                                    <Text style={styles.muted}>
                                        {item.nutrition ? formatNutrition(item.nutrition) : 'Por preencher'}
                                    </Text>
                                    {item.food.source !== 'manual' && (
                                        <Text style={styles.muted}>
                                            {item.food.source.toUpperCase()}: {item.food.name}
                                        </Text>
                                    )}
                                </View>
                                <TextInput
                                    style={styles.grams}
                                    defaultValue={String(item.grams)}
                                    keyboardType="numeric"
                                    onChangeText={(value) => handleGramsChange(index, value)}
                                />
                                <Text>g</Text>
                                <Pressable onPress={() => handleRemoveItem(index)} hitSlop={8}>
                                    <Text style={styles.remove}>✕</Text>
                                </Pressable>
                            </View>
                            {item.food.source === 'manual' && (
                                <ManualValues
                                    food={item.food}
                                    onChange={(field, value) => updateItem(index, (it) => changeManualValue(it, field, value))}
                                />
                            )}
                        </View>
                    ))}
                    <Pressable onPress={handleAddItem}>
                        <Text style={styles.link}>+ Adicionar item à mão</Text>
                    </Pressable>
                    {draft.items.some((item) => item.food.source === 'insa') && (
                        <Text style={styles.muted}>{INSA_CITATION}</Text>
                    )}
                    <Text style={styles.section}>
                        Total: {formatNutrition(sumNutrition(draft.items.flatMap((item) => (item.nutrition ? [item.nutrition] : []))))}
                    </Text>
                    <Pressable
                        style={[styles.button, !canSave(draft) && styles.disabled]}
                        onPress={handleSave}
                        disabled={loading || !canSave(draft)}
                    >
                        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Guardar</Text>}
                    </Pressable>
                    <Pressable onPress={() => setDraft(null)}>
                        <Text style={styles.center}>Cancelar</Text>
                    </Pressable>
                </View>
            ) : (
                <View style={styles.card}>
                    <TextInput
                        style={styles.input}
                        placeholder="O que comeu? Ex.: 2 ovos e uma torrada"
                        value={text}
                        onChangeText={setText}
                        multiline
                    />
                    <Pressable style={styles.button} onPress={handleCalculate} disabled={loading || text.trim() === ''}>
                        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Calcular</Text>}
                    </Pressable>
                    <Pressable onPress={handleManualMeal}>
                        <Text style={styles.link}>Registar à mão</Text>
                    </Pressable>
                </View>
            )}

            {error && <Text style={styles.error}>{error}</Text>}
            {canRetry && !draft && (
                <Pressable onPress={handleCalculate} disabled={loading}>
                    <Text style={styles.link}>Tentar outra vez</Text>
                </Pressable>
            )}

            <Text style={styles.section}>Refeições de hoje</Text>
            {meals.length === 0 && <Text style={styles.muted}>Ainda nada registado hoje.</Text>}
            {meals.map((meal) => (
                <View key={meal.id} style={styles.row}>
                    <View style={styles.flex}>
                        <Text>{meal.originalText}</Text>
                        <Text style={styles.muted}>{formatNutrition(sumNutrition(meal.items))}</Text>
                    </View>
                    <Pressable onPress={() => handleDeleteMeal(meal.id)} hitSlop={8}>
                        <Text style={styles.remove}>Apagar</Text>
                    </Pressable>
                </View>
            ))}

            <Pressable onPress={() => router.push('/history')}>
                <Text style={styles.center}>Histórico</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/weight')}>
                <Text style={styles.center}>Peso</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/goals')}>
                <Text style={styles.center}>Objetivos</Text>
            </Pressable>
            <Pressable onPress={handleExport} disabled={exporting}>
                <Text style={[styles.center, exporting && styles.disabled]}>
                    {exporting ? 'A exportar…' : 'Exportar CSV'}
                </Text>
            </Pressable>
            {exportMessage && <Text style={[styles.muted, styles.center]}>{exportMessage}</Text>}
            <Pressable onPress={() => supabase.auth.signOut()}>
                <Text style={styles.center}>Sair</Text>
            </Pressable>
            <StatusBar style="auto" />
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { padding: 24, paddingTop: 64, gap: 12, backgroundColor: '#fff' },
    title: { fontSize: 28, fontWeight: 'bold', textAlign: 'center' },
    kcal: { fontSize: 40, fontWeight: 'bold', textAlign: 'center' },
    center: { textAlign: 'center' },
    card: { gap: 10, padding: 12, borderWidth: 1, borderColor: '#eee', borderRadius: 12 },
    section: { fontWeight: 'bold', marginTop: 8 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    flex: { flex: 1 },
    muted: { color: '#666' },
    grams: { borderWidth: 1, borderColor: '#ccc', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, minWidth: 60, textAlign: 'right' },
    remove: { color: '#c00' },
    input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, minHeight: 80 },
    error: { color: '#c00', textAlign: 'center' },
    button: { backgroundColor: '#222', borderRadius: 8, padding: 14, alignItems: 'center' },
    buttonText: { color: '#fff', fontWeight: 'bold' },
    progress: { gap: 4 },
    track: { height: 8, borderRadius: 4, backgroundColor: '#eee', overflow: 'hidden' },
    fill: { height: '100%', borderRadius: 4 },
    link: { textAlign: 'center', color: '#06c' },
    item: { gap: 6 },
    field: { borderWidth: 1, borderColor: '#ccc', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
    disabled: { opacity: 0.4 },
});