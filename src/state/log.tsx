import { router } from 'expo-router';
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { Keyboard } from 'react-native';
import { Easing, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { Nutrition } from '../../supabase/functions/_shared/nutrition';
import type { Token } from '../components/Tokens';
import { bandPoint } from '../components/Dial';
import {
  draftFromInterpretation,
  draftTotals,
  manualItem,
  toSaveItems,
  type Draft,
  type DraftItem,
  type InterpretedResultItem,
  type SaveItem,
} from '../lib/draft';
import type { Point } from '../lib/dial';
import { haptics } from '../lib/haptics';
import { invokeErrorMessage } from '../lib/invokeErrorMessage';
import { MANUAL_TEXT, mealsTotals } from '../lib/meal';
import { supabase } from '../lib/supabase';
import { easeOut, timing } from '../motion';
import type { Lens } from '../theme';
import { useData } from './data';
import { useToast } from './toast';

// O registo: a folha que nasce do botão +, o rascunho que ela edita e a viagem da
// refeição até ao mostrador. O rascunho vive aqui para sobreviver a fechar a folha.

const INTERPRET_TIMEOUT_MS = 15_000;
const FLIGHT_MS = 640;
const MAX_TOKENS = 7;

export type LogMode = 'meal' | 'weight';
/** Onde o mostrador descansa no ecrã e o que está a mostrar. */
export type DialSpot = { x: number; y: number; width: number; lens: Lens; used: number; goal: number };

type Problem = { text: string; canRetry: boolean };

type Log = {
  /** Dia à vista no ecrã Hoje; null é hoje. */
  day: string | null;
  setDay: (day: string | null) => void;
  /** null quando a folha está fechada. */
  mode: LogMode | null;
  /** Continua com o último modo enquanto a folha fecha. */
  shown: LogMode | null;
  /** 0 fechada, 1 aberta. */
  progress: SharedValue<number>;
  /** O mesmo, mas só quando se regista uma refeição: é o que faz o mostrador subir. */
  lift: SharedValue<number>;
  /** Altura livre por cima da folha, onde o mostrador tem de caber. */
  room: SharedValue<number>;
  open: (mode: LogMode) => void;
  close: () => void;
  switchTo: (mode: LogMode) => void;

  text: string;
  setText: (text: string) => void;
  draft: Draft | null;
  problem: Problem | null;
  thinking: boolean;
  interpret: () => void;
  startManual: () => void;
  backToText: () => void;
  changeItem: (id: string, change: (item: DraftItem) => DraftItem) => void;
  addItem: () => void;
  removeItem: (id: string) => void;
  saveDraft: (from: Point[]) => void;
  repeat: (meal: { originalText: string; items: SaveItem[] }, from: Point[]) => void;

  /** O que o dia ganha se o rascunho for guardado. */
  preview: Nutrition | null;
  hold: (nutrition: Nutrition | null) => void;
  /** Sobe sempre que uma refeição chega ao mostrador. */
  waves: number;
  tokens: Token[];
  /** O ecrã Hoje diz onde está o mostrador, para a refeição saber onde aterrar. */
  placeDial: (spot: DialSpot) => void;
  /** Como levar o ecrã Hoje ao topo, para a refeição aterrar num mostrador à vista. Devolve como desligar. */
  onScrollToTop: (scroll: () => void) => () => void;
};

const LogContext = createContext<Log | null>(null);

export function useLog(): Log {
  const log = useContext(LogContext);
  if (!log) throw new Error('useLog só funciona dentro de LogProvider.');
  return log;
}

export function LogProvider({ children }: { children: ReactNode }) {
  const { addMeal, removeMeal } = useData();
  const { show, hide } = useToast();
  const reduced = useReducedMotion();

  const [day, setDay] = useState<string | null>(null);
  const [mode, setMode] = useState<LogMode | null>(null);
  const [shown, setShown] = useState<LogMode | null>(null);
  const progress = useSharedValue(0);
  const lift = useSharedValue(0);
  const room = useSharedValue(Number.MAX_SAFE_INTEGER);

  const [text, setText] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [thinking, setThinking] = useState(false);
  const [held, setHeld] = useState<Nutrition | null>(null);
  // A caminho do mostrador: até aterrar continua a contar como pré-visualização, para o número não recuar.
  const [flying, setFlying] = useState<Nutrition | null>(null);
  const [waves, setWaves] = useState(0);
  const [tokens, setTokens] = useState<Token[]>([]);
  const dialSpot = useRef<DialSpot | null>(null);
  const scrollToTop = useRef<(() => void) | null>(null);
  const placeDial = useCallback((spot: DialSpot) => {
    dialSpot.current = spot;
  }, []);
  const onScrollToTop = useCallback((scroll: () => void) => {
    scrollToTop.current = scroll;
    return () => {
      scrollToTop.current = null;
    };
  }, []);

  // Só conta a última pergunta feita à IA; fechar a folha a meio esquece-a.
  const question = useRef(0);

  const open = useCallback(
    (next: LogMode) => {
      haptics.press();
      hide();
      if (next === 'meal') {
        // Só se regista em hoje, e é o mostrador de hoje que tem de estar à vista.
        setDay(null);
        router.navigate('/');
      }
      setMode(next);
      setShown(next);
      progress.set(withTiming(1, timing(560)));
      lift.set(withTiming(next === 'meal' ? 1 : 0, timing(560)));
    },
    [hide, progress, lift],
  );

  const forgetShown = useCallback(() => setShown(null), []);
  const close = useCallback(() => {
    Keyboard.dismiss();
    question.current += 1;
    setMode(null);
    setThinking(false);
    setHeld(null);
    const config = timing(380, Easing.bezier(0.5, 0, 0.1, 1));
    progress.set(
      withTiming(0, config, (finished) => {
        if (finished) scheduleOnRN(forgetShown);
      }),
    );
    lift.set(withTiming(0, timing(560, easeOut)));
  }, [progress, lift, forgetShown]);

  const switchTo = useCallback(
    (next: LogMode) => {
      haptics.select();
      Keyboard.dismiss();
      if (next === 'meal') {
        setDay(null);
        router.navigate('/');
      }
      setMode(next);
      setShown(next);
      lift.set(withTiming(next === 'meal' ? 1 : 0, timing(560)));
    },
    [lift],
  );

  const interpret = useCallback(async () => {
    const asked = text.trim();
    if (asked === '') return;
    Keyboard.dismiss();
    question.current += 1;
    const mine = question.current;
    setProblem(null);
    setThinking(true);
    const { data, error } = await supabase.functions.invoke<{ items: InterpretedResultItem[] }>('interpret', {
      body: { text: asked },
      timeout: INTERPRET_TIMEOUT_MS,
    });
    if (question.current !== mine) return;
    setThinking(false);
    if (error || !data) {
      haptics.warning();
      setProblem({ text: invokeErrorMessage(error), canRetry: true });
      return;
    }
    haptics.select();
    setDraft(draftFromInterpretation(data.items));
  }, [text]);

  const startManual = useCallback(() => {
    setProblem(null);
    setDraft({ items: [manualItem()] });
  }, []);

  const backToText = useCallback(() => {
    setProblem(null);
    setDraft(null);
  }, []);

  const changeItem = useCallback<Log['changeItem']>((id, change) => {
    setDraft((current) => current && { items: current.items.map((item) => (item.id === id ? change(item) : item)) });
  }, []);

  const addItem = useCallback(() => {
    setDraft((current) => ({ items: [...(current?.items ?? []), manualItem()] }));
  }, []);

  const removeItem = useCallback((id: string) => {
    setDraft((current) => {
      const items = current?.items.filter((item) => item.id !== id) ?? [];
      return items.length > 0 ? { items } : null;
    });
  }, []);

  /** Fecha a folha, faz voar um ponto por alimento até à faixa e regista a refeição quando o primeiro chega. */
  const send = useCallback(
    (meal: { originalText: string; items: SaveItem[] }, from: Point[], onFail: () => void) => {
      const eatenAt = new Date().toISOString();
      const totals = mealsTotals([meal]);

      const land = () => {
        setFlying(null);
        setWaves((count) => count + 1);
        const { key, saved } = addMeal({ ...meal, eatenAt });
        saved.catch(onFail);
        show(`Mais ${Math.round(totals.kcal)} kcal no dia`, {
          place: 'dial',
          undo: () => removeMeal(key).catch(() => show('Não consegui anular. Tente outra vez.')),
        });
      };

      haptics.success();
      close();
      scrollToTop.current?.();
      const spot = dialSpot.current;
      if (reduced || !spot || from.length === 0) {
        land();
        return;
      }

      const value = totals[spot.lens];
      const end = Math.max(spot.goal, spot.used + value, 1);
      const starts = from.slice(0, MAX_TOKENS);
      setTokens(
        starts.map((start, index) => {
          const landing = bandPoint((spot.used + (value * (index + 0.5)) / starts.length) / end, spot.width);
          return { id: `${eatenAt}-${index}`, from: start, to: { x: spot.x + landing.x, y: spot.y + landing.y }, index };
        }),
      );
      setFlying(totals);
      setTimeout(land, FLIGHT_MS);
      setTimeout(() => setTokens([]), FLIGHT_MS + starts.length * 60 + 200);
    },
    [addMeal, removeMeal, close, show, reduced],
  );

  const saveDraft = useCallback(
    (from: Point[]) => {
      if (!draft) return;
      const kept = { text, draft };
      send({ originalText: text.trim() || MANUAL_TEXT, items: toSaveItems(draft.items) }, from, () => {
        haptics.warning();
        setText(kept.text);
        setDraft(kept.draft);
        open('meal');
        setProblem({ text: 'Não consegui guardar. O rascunho continua aqui, tente outra vez.', canRetry: false });
      });
      setText('');
      setDraft(null);
      setProblem(null);
    },
    [draft, text, send, open],
  );

  const repeat = useCallback<Log['repeat']>(
    (meal, from) => {
      send(meal, from, () => {
        haptics.warning();
        show('Não consegui guardar a refeição. Tente outra vez.');
      });
    },
    [send, show],
  );

  const preview = useMemo(() => {
    if (flying) return flying;
    if (mode !== 'meal') return null;
    return held ?? (draft && draftTotals(draft));
  }, [flying, mode, held, draft]);

  const value = useMemo<Log>(
    () => ({
      day,
      setDay,
      mode,
      shown,
      progress,
      lift,
      room,
      open,
      close,
      switchTo,
      text,
      setText,
      draft,
      problem,
      thinking,
      interpret,
      startManual,
      backToText,
      changeItem,
      addItem,
      removeItem,
      saveDraft,
      repeat,
      preview,
      hold: setHeld,
      waves,
      tokens,
      placeDial,
      onScrollToTop,
    }),
    [
      day, mode, shown, progress, lift, room, open, close, switchTo, text, draft, problem, thinking, interpret, startManual,
      backToText, changeItem, addItem, removeItem, saveDraft, repeat, preview, waves, tokens,
      placeDial, onScrollToTop,
    ],
  );

  return <LogContext.Provider value={value}>{children}</LogContext.Provider>;
}
