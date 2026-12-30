import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Keyboard, StyleSheet, TextInput, View, type TextInputInstance, type ViewInstance } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import {
  canSave,
  changeGrams,
  changeManualValue,
  changeName,
  draftTotals,
  MAX_GRAMS,
  type DraftItem,
  type ManualField,
} from '../lib/draft';
import { lisbonMinute } from '../lib/lisbonTime';
import { startPoint } from '../lib/measure';
import { mealTitle, mealTotals, type Meal } from '../lib/meal';
import { suggestMeals } from '../lib/usual';
import { timing } from '../motion';
import { useData } from '../state/data';
import { useLog } from '../state/log';
import { colors, fonts, MAX_FONT_SCALE, numbers, radius, space, TOUCH, type } from '../theme';
import { MainButton, SoftButton } from './Buttons';
import { Collapsible } from './Collapsible';
import { Field } from './Field';
import { Icon } from './Icon';
import { Press } from './Press';
import { Rise } from './Rise';
import { RollingNumber } from './RollingNumber';
import { SheetBody, useScrollToRow } from './SheetBody';
import { Txt } from './Txt';
import { useLingering } from './useLingering';
import { ValuePill } from './ValuePill';

export function MealForm() {
  const { draft } = useLog();
  return draft ? <Review items={draft.items} /> : <Write />;
}

/* ---------- escrever, ou repetir uma refeição ---------- */

function Write() {
  const { text, setText, problem, thinking, interpret, startManual } = useLog();
  const { meals, today, now } = useData();
  const input = useRef<TextInputInstance>(null);

  const suggestions = useMemo(
    () => suggestMeals(meals.filter((meal) => meal.day < today), lisbonMinute(now)),
    [meals, today, now],
  );

  useEffect(() => {
    // Um instante depois de a folha nascer, para o teclado não lhe roubar os primeiros passos.
    const timer = setTimeout(() => input.current?.focus(), 90);
    return () => clearTimeout(timer);
  }, []);

  const empty = text.trim() === '';

  return (
    <SheetBody
      footer={
        <Rise delay={160}>
          <Exchange
            // Sem texto não há nada para calcular: o lugar fica para quem prefere registar à mão.
            showSecond={!empty}
            first={<SoftButton label="Registar à mão" onPress={startManual} style={styles.manual} />}
            second={
              <MainButton onPress={interpret} busy={thinking}>
                {thinking ? 'A calcular' : problem?.canRetry ? 'Tentar outra vez' : 'Calcular'}
              </MainButton>
            }
          />
        </Rise>
      }
    >
      <Rise delay={60}>
        <Pulse active={thinking}>
          <TextInput
            ref={input}
            value={text}
            onChangeText={setText}
            editable={!thinking}
            multiline
            submitBehavior="blurAndSubmit"
            returnKeyType="go"
            onSubmitEditing={() => !empty && interpret()}
            accessibilityLabel="O que comeu?"
            placeholder="O que comeu? Ex.: bife com arroz e salada"
            placeholderTextColor={colors.dim}
            cursorColor={colors.lime}
            selectionColor={colors.lime}
            maxFontSizeMultiplier={MAX_FONT_SCALE}
            style={styles.input}
          />
        </Pulse>
      </Rise>

      <Collapsible open={problem !== null} startOpen={false}>
        <Txt size="small" color={colors.over} style={styles.problem} accessibilityLiveRegion="polite">
          {problem?.text ?? ''}
        </Txt>
        <SoftButton label="Registar à mão" onPress={startManual} style={styles.fallback} />
      </Collapsible>

      <Collapsible open={!thinking && problem === null} startOpen={problem === null}>
        {suggestions.meals.length > 0 && (
          <Rise delay={110}>
            <Txt size="small" color={colors.dim} style={styles.heading} accessibilityRole="header">
              {suggestions.kind === 'usual' ? 'A esta hora costuma comer' : 'Refeições recentes'}
            </Txt>
            <View style={styles.suggestions}>
              {suggestions.meals.map((meal) => (
                <Suggestion key={meal.key} meal={meal} />
              ))}
            </View>
          </Rise>
        )}
      </Collapsible>
    </SheetBody>
  );
}

function Suggestion({ meal }: { meal: Meal }) {
  const { repeat, hold } = useLog();
  const row = useRef<ViewInstance>(null);
  const totals = mealTotals(meal);
  const title = mealTitle(meal);
  const kcal = Math.round(totals.kcal);

  const add = async () => {
    const start = await startPoint(row.current);
    // Um ponto por alimento, a sair lado a lado do mesmo botão.
    repeat(meal, start ? meal.items.map((_, index) => ({ x: start.x + index * 34, y: start.y })) : []);
  };

  return (
    <View ref={row} collapsable={false}>
      <Press
        style={styles.suggestion}
        scaleTo={0.97}
        accessibilityLabel={`Registar ${title}, ${kcal} quilocalorias`}
        // Com o dedo em cima já se vê no mostrador onde o dia ficaria.
        onPressIn={() => hold(totals)}
        onPressOut={() => hold(null)}
        onPress={add}
      >
        <Txt style={styles.flex} numberOfLines={2}>
          {title}
        </Txt>
        <Txt weight="medium">{kcal}</Txt>
        <Icon name="plus" size={18} color={colors.lime} weight={2.3} />
      </Press>
    </View>
  );
}

/** Duas ações que ocupam o mesmo lugar: uma cede à outra sem nada à volta se mexer. */
function Exchange({ showSecond, first, second }: { showSecond: boolean; first: ReactNode; second: ReactNode }) {
  const swapped = useSharedValue(showSecond ? 1 : 0);
  useEffect(() => {
    swapped.value = withTiming(showSecond ? 1 : 0, timing(360));
  }, [showSecond, swapped]);
  const leaving = useAnimatedStyle(() => ({
    opacity: 1 - swapped.value,
    transform: [{ scale: 1 - 0.04 * swapped.value }],
  }));
  const entering = useAnimatedStyle(() => ({
    opacity: swapped.value,
    transform: [{ scale: 0.94 + 0.06 * swapped.value }],
  }));
  return (
    <View>
      <Animated.View
        style={leaving}
        pointerEvents={showSecond ? 'none' : 'auto'}
        importantForAccessibility={showSecond ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={showSecond}
      >
        {first}
      </Animated.View>
      <Animated.View
        style={[StyleSheet.absoluteFill, entering]}
        pointerEvents={showSecond ? 'auto' : 'none'}
        importantForAccessibility={showSecond ? 'auto' : 'no-hide-descendants'}
        accessibilityElementsHidden={!showSecond}
      >
        {second}
      </Animated.View>
    </View>
  );
}

function Pulse({ active, children }: { active: boolean; children: ReactNode }) {
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.value = active ? withRepeat(withTiming(0.45, timing(480)), -1, true) : withTiming(1, timing(300));
  }, [active, opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/* ---------- confirmar o que se comeu ---------- */

const itemKey = (item: DraftItem) => item.id;

function Review({ items }: { items: DraftItem[] }) {
  const { text, problem, backToText, addItem, saveDraft } = useLog();
  const { rows, forget } = useLingering(items, itemKey, 'draft');
  const views = useRef(new Map<string, ViewInstance>());

  const draft = { items };
  const ready = canSave(draft);
  const kcal = Math.round(draftTotals(draft).kcal);

  const save = async () => {
    const starts = await Promise.all(items.map((item) => startPoint(views.current.get(item.id) ?? null, 14)));
    saveDraft(starts.filter((start) => start !== null));
  };

  return (
    <SheetBody
      footer={
        <Rise delay={200}>
          <MainButton onPress={save} disabled={!ready} accessibilityLabel={`Guardar, ${kcal} quilocalorias`}>
            <Txt size="button" weight="semibold" color={colors.onLime}>
              Guardar
            </Txt>
            <RollingNumber value={kcal} size={numbers.button} weight="semibold" color={colors.onLime} pace="quick" slots={4} />
            <Txt size="button" weight="semibold" color={colors.onLime}>
              kcal
            </Txt>
          </MainButton>
        </Rise>
      }
    >
      <Rise duration={520} style={styles.said}>
        <Press style={styles.back} scaleTo={0.88} accessibilityLabel="Voltar ao texto" onPress={backToText}>
          <Icon name="back" size={20} color={colors.dim} weight={2.1} />
        </Press>
        <Txt size="lead" color={colors.dim} style={styles.flex} numberOfLines={2}>
          {text.trim() || 'Registo à mão'}
        </Txt>
      </Rise>

      <Collapsible open={problem !== null} startOpen={false}>
        <Txt size="small" color={colors.over} style={styles.problem} accessibilityLiveRegion="polite">
          {problem?.text ?? ''}
        </Txt>
      </Collapsible>

      {rows.map((row, index) => (
        <Collapsible
          key={row.key}
          open={!row.leaving}
          startOpen={!row.fresh}
          onClosed={() => {
            views.current.delete(row.key);
            forget(row.key);
          }}
        >
          <Rise delay={row.fresh ? 0 : 60 + index * 75}>
            <View
              ref={(view) => {
                if (view) views.current.set(row.key, view);
              }}
              collapsable={false}
            >
              <Item item={row.item} />
            </View>
          </Rise>
        </Collapsible>
      ))}

      <Rise delay={100 + rows.length * 75}>
        <SoftButton icon="plus" label="Adicionar à mão" onPress={addItem} style={styles.add} />
      </Rise>
    </SheetBody>
  );
}

function Item({ item }: { item: DraftItem }) {
  const { changeItem, removeItem } = useLog();
  const scrollToRow = useScrollToRow();
  const row = useRef<ViewInstance>(null);
  const manual = item.food.source === 'manual' ? item.food : null;

  const reveal = () => scrollToRow(row.current);

  // "Seguinte" no teclado leva do nome às calorias e daí aos macros.
  const fields = useRef<(TextInputInstance | null)[]>([]);
  const focusField = (index: number) => {
    const next = fields.current[index];
    if (next) next.focus();
    else Keyboard.dismiss();
  };

  return (
    <View ref={row} style={styles.item} collapsable={false}>
      <View style={styles.itemRow}>
        <View style={styles.flex}>
          {manual ? (
            <TextInput
              value={item.name}
              onChangeText={(name) => changeItem(item.id, (current) => changeName(current, name))}
              placeholder="Nome do alimento"
              placeholderTextColor={colors.dim}
              cursorColor={colors.lime}
              selectionColor={colors.lime}
              accessibilityLabel="Nome do alimento"
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              autoFocus={item.name === ''}
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => focusField(0)}
              onFocus={reveal}
              style={styles.name}
            />
          ) : (
            <Txt size="lead">{item.name}</Txt>
          )}
          <Detail item={item} />
        </View>
        <ValuePill
          label={`Gramas de ${item.name || 'alimento'}`}
          unit="g"
          value={Math.round(item.grams)}
          step={5}
          min={1}
          max={MAX_GRAMS}
          onChange={(grams) => changeItem(item.id, (current) => changeGrams(current, grams))}
          onFocus={reveal}
        />
        <Press
          style={styles.remove}
          scaleTo={0.85}
          accessibilityLabel={`Remover ${item.name || 'alimento'}`}
          onPress={() => removeItem(item.id)}
        >
          <Icon name="close" size={17} color={colors.dim} weight={2.1} />
        </Press>
      </View>
      {manual && (
        <View style={styles.fields}>
          {MANUAL_FIELDS.map(({ field, label, spoken }, index) => (
            <Field
              key={field}
              ref={(input) => {
                fields.current[index] = input;
              }}
              label={label}
              accessibilityLabel={spoken}
              returnKeyType={index === MANUAL_FIELDS.length - 1 ? 'done' : 'next'}
              submitBehavior="submit"
              onSubmitEditing={() => focusField(index + 1)}
              center
              style={styles.flex}
              value={manual.input[field]}
              keyboardType="decimal-pad"
              onFocus={reveal}
              onChangeText={(value) => changeItem(item.id, (current) => changeManualValue(current, field, value))}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const MANUAL_FIELDS: { field: ManualField; label: string; spoken: string }[] = [
  { field: 'kcal', label: 'kcal', spoken: 'Quilocalorias por 100 g' },
  { field: 'protein', label: 'Proteína', spoken: 'Gramas de proteína por 100 g' },
  { field: 'carbs', label: 'Hidratos', spoken: 'Gramas de hidratos por 100 g' },
  { field: 'fat', label: 'Gordura', spoken: 'Gramas de gordura por 100 g' },
];

/** Quanto vale a linha e de onde vêm os valores. */
function Detail({ item }: { item: DraftItem }) {
  if (!item.nutrition) {
    return (
      <Txt size="caption" color={colors.dim}>
        Preencha os valores por 100 g
      </Txt>
    );
  }
  const source = item.food.source === 'manual' ? 'Valores por 100 g' : `${item.food.source.toUpperCase()}: ${item.food.name}`;
  return (
    <>
      <View style={styles.kcal}>
        <RollingNumber
          value={item.nutrition.kcal}
          size={numbers.detail}
          weight="regular"
          color={colors.dim}
          pace="quick"
          slots={4}
        />
        <Txt size="small" color={colors.dim}>
          {item.estimated ? 'kcal, estimativa' : 'kcal'}
        </Txt>
      </View>
      <Txt size="caption" color={colors.dim} numberOfLines={1}>
        {source}
      </Txt>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  input: {
    ...type.input,
    minHeight: type.input.lineHeight * 2 + 4,
    maxHeight: type.input.lineHeight * 4,
    padding: 2,
    fontFamily: fonts.regular,
    color: colors.ink,
    textAlignVertical: 'top',
  },
  problem: { paddingHorizontal: 2, paddingTop: space.sm },
  heading: { marginTop: space.md, marginHorizontal: 2 },
  suggestions: { gap: 6, marginTop: space.sm },
  suggestion: {
    minHeight: 46,
    paddingHorizontal: 14,
    paddingVertical: space.sm,
    borderRadius: radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.fill,
  },
  manual: { minHeight: 58 },
  fallback: { alignSelf: 'flex-start', marginTop: space.md },
  said: { flexDirection: 'row', alignItems: 'center' },
  back: { width: TOUCH, height: TOUCH, marginLeft: -12, alignItems: 'center', justifyContent: 'center' },
  item: { borderTopWidth: 1, borderTopColor: colors.line, paddingVertical: space.sm },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  name: { fontFamily: fonts.regular, fontSize: type.lead.fontSize, color: colors.ink, padding: 0, minHeight: 30 },
  kcal: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  remove: { width: TOUCH, height: TOUCH, marginRight: -10, alignItems: 'center', justifyContent: 'center' },
  fields: { flexDirection: 'row', gap: space.sm, marginTop: space.sm, marginBottom: space.xs },
  add: { alignSelf: 'flex-start', marginTop: space.sm },
});
