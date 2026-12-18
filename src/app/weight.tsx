import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { lisbonDay } from '../lib/dayTotals';
import { formatDay, formatKg, formatShortDay } from '../lib/format';
import { MAX_KG, MIN_KG, parseWeight } from '../lib/weight';
import { addDays, type Period, type Weighing } from '../lib/weightChart';
import { deleteWeight, fetchWeights, saveWeight } from '../lib/weightsApi';
import { WeightChart } from '../components/WeightChart';
import { disableReminder, enableReminder, getReminder } from '../lib/reminder';
import { formatReminderTime, parseReminderTime } from '../lib/reminderTime';

const DAYS_BACK = 7;

const PERIODS: { value: Period; label: string }[] = [
    { value: 30, label: '30 dias' },
    { value: 90, label: '90 dias' },
    { value: 'all', label: 'Tudo' },
];

function dayLabel(day: string, today: string): string {
    if (day === today) return 'Hoje';
    if (day === addDays(today, -1)) return 'Ontem';
    return formatShortDay(day);
}

export default function WeightScreen() {
    const today = lisbonDay(new Date());
    const { width } = useWindowDimensions();
    const headerHeight = useHeaderHeight();
    const days = Array.from({ length: DAYS_BACK + 1 }, (_, n) => addDays(today, -n));

    const [weighings, setWeighings] = useState<Weighing[]>([]);
    const [text, setText] = useState('');
    const [day, setDay] = useState(today);
    const [period, setPeriod] = useState<Period>(30);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [reminderOn, setReminderOn] = useState(false);
    const [reminderText, setReminderText] = useState('');
    const [reminderMessage, setReminderMessage] = useState<string | null>(null);
    const [reminderBusy, setReminderBusy] = useState(false);

    async function reload() {
        try {
            setWeighings(await fetchWeights());
            setError(null);
        } catch {
            setError('Não consegui carregar as pesagens.');
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        reload();
        getReminder()
            .then((reminder) => {
                setReminderOn(reminder.enabled);
                setReminderText(formatReminderTime(reminder.time));
            })
            .catch(() => setReminderMessage('Não consegui ler o lembrete.'));
    }, []);

    async function scheduleReminder() {
        const time = parseReminderTime(reminderText);
        if (time === null) {
            setReminderMessage('Escreva a hora como 08:00.');
            return;
        }
        if ((await enableReminder(time)) === 'denied') {
            setReminderOn(false);
            setReminderMessage('Sem permissão para notificações. Pode ativá-la nas definições do Android.');
            return;
        }
        setReminderOn(true);
        setReminderText(formatReminderTime(time));
        setReminderMessage(`Lembrete todos os dias às ${formatReminderTime(time)}.`);
    }

    async function handleReminder(turnOn: boolean) {
        setReminderBusy(true);
        setReminderMessage(null);
        try {
            if (turnOn) {
                await scheduleReminder();
            } else {
                await disableReminder();
                setReminderOn(false);
            }
        } catch {
            setReminderMessage('Não consegui alterar o lembrete. Tente outra vez.');
        } finally {
            setReminderBusy(false);
        }
    }

    async function handleSave() {
        const kg = parseWeight(text);
        if (kg === null) {
            setError(`Escreva um peso entre ${MIN_KG} e ${MAX_KG} kg.`);
            return;
        }
        setSaving(true);
        try {
            await saveWeight({ day, kg });
            setText('');
            await reload();
        } catch {
            setError('Não consegui guardar a pesagem. Tente outra vez.');
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete(weighingDay: string) {
        try {
            await deleteWeight(weighingDay);
            await reload();
        } catch {
            setError('Não consegui apagar a pesagem.');
        }
    }

    if (loading) {
        return <ActivityIndicator style={styles.loading} />;
    }

    return (
        <KeyboardAvoidingView style={styles.flex} behavior="padding" keyboardVerticalOffset={headerHeight}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
            <TextInput
                style={styles.input}
                value={text}
                onChangeText={setText}
                placeholder="Peso em kg (ex.: 72,5)"
                keyboardType="decimal-pad"
            />
            <ScrollView horizontal contentContainerStyle={styles.days} showsHorizontalScrollIndicator={false}>
                {days.map((option) => (
                    <Pressable
                        key={option}
                        style={[styles.chip, option === day && styles.chipSelected]}
                        onPress={() => setDay(option)}
                    >
                        <Text style={option === day ? styles.chipTextSelected : undefined}>{dayLabel(option, today)}</Text>
                    </Pressable>
                ))}
            </ScrollView>
            <Pressable style={[styles.button, saving && styles.disabled]} onPress={handleSave} disabled={saving}>
                <Text style={styles.buttonText}>Guardar</Text>
            </Pressable>
            {error && <Text style={styles.error}>{error}</Text>}

            <Text style={styles.section}>Evolução</Text>
            <View style={styles.days}>
                {PERIODS.map((option) => (
                    <Pressable
                        key={option.label}
                        style={[styles.chip, option.value === period && styles.chipSelected]}
                        onPress={() => setPeriod(option.value)}
                    >
                        <Text style={option.value === period ? styles.chipTextSelected : undefined}>{option.label}</Text>
                    </Pressable>
                ))}
            </View>
            <WeightChart weighings={weighings} period={period} today={today} width={width - 48} />

            <Text style={styles.section}>Pesagens</Text>
            {weighings.length === 0 && <Text style={styles.muted}>Ainda não há pesagens.</Text>}
            {weighings.map((weighing) => (
                <View key={weighing.day} style={styles.row}>
                    <Text style={styles.flex}>{formatDay(weighing.day)}</Text>
                    <Text>{formatKg(weighing.kg)}</Text>
                    <Pressable onPress={() => handleDelete(weighing.day)} hitSlop={8}>
                        <Text style={styles.remove}>Apagar</Text>
                    </Pressable>
                </View>
            ))}

            <Text style={styles.section}>Lembrete diário</Text>
            <View style={styles.row}>
                <TextInput
                    style={[styles.input, styles.flex]}
                    value={reminderText}
                    onChangeText={setReminderText}
                    placeholder="Hora (ex.: 08:00)"
                    keyboardType="numbers-and-punctuation"
                />
                <Switch value={reminderOn} onValueChange={handleReminder} disabled={reminderBusy} />
            </View>
            {reminderOn && (
                <Pressable style={[styles.button, reminderBusy && styles.disabled]} onPress={() => handleReminder(true)} disabled={reminderBusy}>
                    <Text style={styles.buttonText}>Guardar hora</Text>
                </Pressable>
            )}
            {reminderMessage && <Text style={styles.muted}>{reminderMessage}</Text>}
        </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    loading: { marginTop: 32 },
    container: { padding: 24, gap: 12, backgroundColor: '#fff' },
    input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12 },
    days: { flexDirection: 'row', gap: 8 },
    chip: { borderWidth: 1, borderColor: '#ccc', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
    chipSelected: { backgroundColor: '#222', borderColor: '#222' },
    chipTextSelected: { color: '#fff' },
    button: { backgroundColor: '#222', borderRadius: 8, padding: 14, alignItems: 'center' },
    buttonText: { color: '#fff', fontWeight: 'bold' },
    disabled: { opacity: 0.4 },
    error: { color: '#c00', textAlign: 'center' },
    section: { fontWeight: 'bold', marginTop: 8 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    flex: { flex: 1 },
    muted: { color: '#666' },
    remove: { color: '#c00' },
});