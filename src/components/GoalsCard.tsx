import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Goals } from '../lib/goals';
import { useData } from '../state/data';
import { useToast } from '../state/toast';
import { colors, numbers, space, type Lens } from '../theme';
import { Card } from './Card';
import { RollingNumber } from './RollingNumber';
import { Txt } from './Txt';
import { ValuePill } from './ValuePill';

const ROWS: { lens: Lens; label: string; unit: string; step: number; max: number; speed: number }[] = [
  { lens: 'kcal', label: 'Calorias', unit: 'kcal', step: 50, max: 9999, speed: 8 },
  { lens: 'protein', label: 'Proteína', unit: 'g', step: 5, max: 999, speed: 0.8 },
  { lens: 'carbs', label: 'Hidratos', unit: 'g', step: 5, max: 999, speed: 0.8 },
  { lens: 'fat', label: 'Gordura', unit: 'g', step: 5, max: 999, speed: 0.8 },
];

/** Os objetivos do dia. Guardam-se sozinhos quando o dedo sai. */
export function GoalsCard() {
  const { goals, hasGoals, status, changeGoals } = useData();
  const { show } = useToast();
  // Valores enquanto se arrasta; null quando mandam os guardados.
  const [draft, setDraft] = useState<Goals | null>(null);
  const shown = draft ?? goals;
  const pending = useRef<Goals | null>(null);

  const save = (next: Goals) => {
    pending.current = null;
    changeGoals(next)
      .catch(() => show('Não consegui guardar os objetivos. Tente outra vez.'))
      .finally(() => setDraft((current) => (current === next ? null : current)));
  };
  // Sair do ecrã a meio de uma escrita também guarda.
  const flush = useRef(save);
  useEffect(() => {
    flush.current = save;
  });
  useEffect(() => () => {
    if (pending.current) flush.current(pending.current);
  }, []);

  const macros = 4 * shown.protein + 4 * shown.carbs + 9 * shown.fat;

  return (
    <Card>
      <Txt size="lead" weight="medium" accessibilityRole="header">
        Objetivos diários
      </Txt>
      {status === 'ready' && !hasGoals && (
        <Txt size="small" color={colors.dim} style={styles.note}>
          Estes são valores de referência para um adulto médio. Ajuste-os ao que combinou para si.
        </Txt>
      )}
      <View>
        {ROWS.map(({ lens, label, unit, step, max, speed }, index) => (
          <View key={lens} style={[styles.row, index > 0 && styles.line]}>
            <Txt size="lead" style={styles.flex}>
              {label}
            </Txt>
            <ValuePill
              label={label}
              unit={unit}
              value={shown[lens]}
              step={step}
              min={0}
              max={max}
              speed={speed}
              style={styles.pill}
              onChange={(value) => {
                const next = { ...shown, [lens]: value };
                pending.current = next;
                setDraft(next);
              }}
              onSettle={(value) => save({ ...shown, [lens]: value })}
            />
          </View>
        ))}
      </View>
      <View style={styles.sum}>
        <Txt size="small" color={colors.dim}>
          Os macros somam
        </Txt>
        <RollingNumber value={macros} size={numbers.detail} weight="medium" pace="quick" slots={4} />
        <Txt size="small" color={colors.dim}>
          kcal
        </Txt>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  note: { marginTop: space.xs },
  row: { minHeight: 64, flexDirection: 'row', alignItems: 'center' },
  line: { borderTopWidth: 1, borderTopColor: colors.line },
  pill: { width: 136 },
  sum: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: space.xs },
});
