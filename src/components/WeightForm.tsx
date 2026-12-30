import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, useWindowDimensions, type TextInputInstance } from 'react-native';
import { dayTitle, lastDays, weekday } from '../lib/dayLabels';
import { formatKg } from '../lib/format';
import { haptics } from '../lib/haptics';
import { MAX_KG, MIN_KG, parseWeight } from '../lib/weight';
import { useData } from '../state/data';
import { useLog } from '../state/log';
import { useToast } from '../state/toast';
import { colors, fonts, numbers, radius, space, TOUCH } from '../theme';
import { MainButton } from './Buttons';
import { Collapsible } from './Collapsible';
import { Press } from './Press';
import { Rise } from './Rise';
import { RollingNumber, textWidth } from './RollingNumber';
import { SheetBody } from './SheetBody';
import { Txt } from './Txt';
import { WeightRuler } from './WeightRuler';

const FIRST_KG = 70;
const DAYS_BACK = 7;
const TRACKING = -0.055;

export function WeightForm() {
  const { weights, today, putWeight, removeWeight } = useData();
  const { close } = useLog();
  const { show } = useToast();
  const { width } = useWindowDimensions();

  const [day, setDay] = useState(today);
  const [kg, setKg] = useState(() => weights[0]?.kg ?? FIRST_KG);
  // Texto enquanto se escreve o peso; null quando o número vem da régua.
  const [typed, setTyped] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const input = useRef<TextInputInstance>(null);

  const days = useMemo(() => lastDays(today, DAYS_BACK + 1).reverse(), [today]);
  const existing = weights.find((weighing) => weighing.day === day);

  const pickDay = (next: string) => {
    haptics.select();
    setDay(next);
    const saved = weights.find((weighing) => weighing.day === next);
    if (saved) setKg(saved.kg);
  };

  /** Fecha a escrita; devolve o peso ou, se não for válido, null e mostra porquê. */
  const finishTyping = (): number | null => {
    if (typed === null) return kg;
    const parsed = parseWeight(typed);
    if (parsed === null) {
      setInvalid(true);
      haptics.warning();
      return null;
    }
    setKg(parsed);
    setTyped(null);
    setInvalid(false);
    return parsed;
  };

  const save = () => {
    const value = finishTyping();
    if (value === null) return;
    const before = existing;
    haptics.success();
    close();
    router.navigate('/progress');
    putWeight({ day, kg: value }).catch(() => show('Não consegui guardar o peso. Tente outra vez.'));
    show(`Peso guardado: ${formatKg(value)}`, {
      undo: () => {
        (before ? putWeight(before) : removeWeight(day)).catch(() => show('Não consegui anular. Tente outra vez.'));
      },
    });
  };

  const note = invalid
    ? `Escreva um peso entre ${MIN_KG} e ${MAX_KG} kg.`
    : existing
      ? `Já há uma pesagem neste dia (${formatKg(existing.kg)}). Guardar substitui-a.`
      : null;

  return (
    <SheetBody
      footer={
        <Rise delay={180}>
          <MainButton onPress={save}>Guardar peso</MainButton>
        </Rise>
      }
    >
      <Rise delay={50} style={styles.number}>
        {typed === null ? (
          <Press
            style={styles.reading}
            scaleTo={0.97}
            accessibilityLabel={`${formatKg(kg)}. Tocar para escrever`}
            onPress={() => {
              setTyped(kg.toFixed(1).replace('.', ','));
              setTimeout(() => input.current?.focus(), 50);
            }}
          >
            <RollingNumber value={kg} decimals={1} size={numbers.dial} tracking={TRACKING} pace="quick" slots={5} />
          </Press>
        ) : (
          <TextInput
            ref={input}
            value={typed}
            onChangeText={(text) => {
              setTyped(text);
              setInvalid(false);
            }}
            onSubmitEditing={finishTyping}
            onBlur={finishTyping}
            keyboardType="decimal-pad"
            returnKeyType="done"
            selectTextOnFocus
            maxLength={5}
            allowFontScaling={false}
            accessibilityLabel="Peso em quilos"
            cursorColor={colors.lime}
            selectionColor={colors.lime}
            style={[styles.typing, { width: typingWidth(typed) }]}
          />
        )}
        <Txt size="unit" color={colors.dim} style={styles.unit}>
          kg
        </Txt>
      </Rise>

      <Rise delay={90} style={styles.bleed}>
        <WeightRuler
          width={width}
          value={kg}
          onChange={(next) => {
            setTyped(null);
            setInvalid(false);
            setKg(next);
          }}
        />
      </Rise>

      <Rise delay={130} style={styles.bleed}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.days}
        >
          {days.map((option) => {
            const selected = option === day;
            return (
              <Press
                key={option}
                style={[styles.day, selected && styles.selected]}
                accessibilityState={{ selected }}
                accessibilityLabel={dayTitle(option, today)}
                onPress={() => pickDay(option)}
              >
                <Txt size="small" weight="medium" color={selected ? colors.bg : colors.ink}>
                  {chipLabel(option, today)}
                </Txt>
              </Press>
            );
          })}
        </ScrollView>
      </Rise>

      <Collapsible open={note !== null} startOpen={note !== null}>
        <Txt
          size="small"
          color={invalid ? colors.over : colors.dim}
          align="center"
          style={styles.note}
          accessibilityLiveRegion="polite"
        >
          {note ?? ''}
        </Txt>
      </Collapsible>
    </SheetBody>
  );
}

/** O campo tem a largura do que lá está escrito, para o número continuar ao centro. */
function typingWidth(text: string): number {
  const shown = text === '' ? '0' : text;
  return textWidth(shown, numbers.dial, 'light') + shown.length * numbers.dial * TRACKING + 12;
}

function chipLabel(day: string, today: string): string {
  const title = dayTitle(day, today);
  if (title === 'Hoje' || title === 'Ontem') return title;
  return `${weekday(day).slice(0, 3)} ${Number(day.slice(8))}`;
}

const styles = StyleSheet.create({
  number: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', paddingTop: space.xs },
  reading: { minWidth: 120, alignItems: 'flex-end' },
  unit: { marginLeft: space.sm, marginBottom: 18 },
  typing: {
    height: 100,
    padding: 0,
    textAlign: 'right',
    fontFamily: fonts.light,
    fontSize: numbers.dial,
    letterSpacing: numbers.dial * TRACKING,
    color: colors.ink,
    includeFontPadding: false,
  },
  bleed: { marginHorizontal: -18, marginTop: space.md },
  days: { gap: space.sm, paddingHorizontal: 18 },
  day: {
    minHeight: TOUCH,
    paddingHorizontal: 14,
    borderRadius: radius.round,
    justifyContent: 'center',
    backgroundColor: colors.fill,
  },
  selected: { backgroundColor: colors.ink },
  note: { paddingTop: space.md, paddingHorizontal: space.sm },
});
