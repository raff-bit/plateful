import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import type { SaveItem } from '../lib/draft';
import type { Goals } from '../lib/goals';
import { fetchGoals, saveGoals } from '../lib/goalsApi';
import { lisbonDay } from '../lib/lisbonTime';
import { newestFirst, toMeal, type Meal } from '../lib/meal';
import { deleteMeal, fetchMeals, saveMeal } from '../lib/meals';
import { deleteWeight, fetchWeights, saveWeight } from '../lib/weightsApi';
import type { Weighing } from '../lib/weightChart';

// Os dados da pessoa, num só sítio. As mudanças aparecem logo no ecrã e só depois são
// confirmadas pela base de dados; se falharem, voltam atrás e quem as pediu recebe o erro.

type Status = 'loading' | 'ready' | 'error';

/** Usados até a pessoa definir os seus: valores de referência da UE para um adulto. */
export const REFERENCE_GOALS: Goals = { kcal: 2000, protein: 50, carbs: 260, fat: 70 };

export type NewMeal = {
  originalText: string;
  eatenAt: string;
  items: SaveItem[];
  /** Ao desfazer uma eliminação, a refeição volta com a identidade que tinha no ecrã. */
  key?: string;
};

type Data = {
  status: Status;
  /** Muda sozinho à meia-noite e quando se volta à app. */
  now: Date;
  today: string;
  /** Da mais recente para a mais antiga. */
  meals: Meal[];
  goals: Goals;
  hasGoals: boolean;
  /** Da mais recente para a mais antiga. */
  weights: Weighing[];
  /** Volta a pedir os registos depois de uma falha. */
  retry: () => void;
  addMeal: (meal: NewMeal) => { key: string; saved: Promise<void> };
  removeMeal: (key: string) => Promise<void>;
  changeGoals: (goals: Goals) => Promise<void>;
  putWeight: (weighing: Weighing) => Promise<void>;
  removeWeight: (day: string) => Promise<void>;
};

const DataContext = createContext<Data | null>(null);

export function useData(): Data {
  const data = useContext(DataContext);
  if (!data) throw new Error('useData só funciona dentro de DataProvider.');
  return data;
}

const CLOCK_MS = 60_000;

let lastKey = 0;

function newKey(): string {
  lastKey += 1;
  return `new-${lastKey}`;
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [now, setNow] = useState(() => new Date());
  const [meals, setMeals] = useState<Meal[]>([]);
  const [goals, setGoals] = useState<Goals | null>(null);
  const [weights, setWeights] = useState<Weighing[]>([]);

  // Uma leitura feita a meio de uma escrita já vem desatualizada. Por isso cada leitura espera
  // pelas escritas em curso e, se entretanto começou outra, repete-se. Assim nunca apaga
  // do ecrã o que a pessoa acabou de registar.
  const writes = useRef(0);
  const writing = useRef(new Set<Promise<unknown>>());
  const saving = useRef(new Map<string, Promise<string>>());
  const keys = useRef(new Map<string, string>());

  // O "anular" pode ser tocado segundos depois: tem de ver os dados desse momento.
  const latest = useRef({ meals, goals, weights });
  useEffect(() => {
    latest.current = { meals, goals, weights };
  }, [meals, goals, weights]);

  const reload = useCallback(async () => {
    try {
      for (;;) {
        await Promise.allSettled([...writing.current]);
        const before = writes.current;
        const [newMeals, newGoals, newWeights] = await Promise.all([fetchMeals(), fetchGoals(), fetchWeights()]);
        if (writes.current !== before) continue;
        setMeals(newMeals.map((meal) => ({ ...meal, key: keys.current.get(meal.id) ?? meal.id })));
        setGoals(newGoals);
        setWeights(newWeights);
        setStatus('ready');
        return;
      }
    } catch {
      // Com dados já no ecrã, uma atualização falhada não os deita fora.
      setStatus((current) => (current === 'ready' ? current : 'error'));
    }
  }, []);

  useEffect(() => {
    reload();
    const clock = setInterval(() => setNow(new Date()), CLOCK_MS);
    const listener = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      setNow(new Date());
      reload();
    });
    return () => {
      clearInterval(clock);
      listener.remove();
    };
  }, [reload]);

  const retry = useCallback(() => {
    setStatus('loading');
    reload();
  }, [reload]);

  const write = useCallback(async <T,>(action: () => Promise<T>): Promise<T> => {
    writes.current += 1;
    const running = action();
    writing.current.add(running);
    try {
      return await running;
    } finally {
      writing.current.delete(running);
    }
  }, []);

  const addMeal = useCallback(
    ({ originalText, eatenAt, items, key = newKey() }: NewMeal) => {
      const meal = toMeal({ id: key, eaten_at: eatenAt, original_text: originalText, meal_items: items });
      setMeals((current) => newestFirst([meal, ...current]));

      const request = write(() => saveMeal(originalText, eatenAt, items));
      saving.current.set(key, request);
      const saved = request.then(
        (id) => {
          keys.current.set(id, key);
          setMeals((current) => current.map((other) => (other.key === key ? { ...other, id } : other)));
        },
        (error: unknown) => {
          setMeals((current) => current.filter((other) => other.key !== key));
          throw error;
        },
      );
      const forget = () => saving.current.delete(key);
      request.then(forget, forget);
      return { key, saved };
    },
    [write],
  );

  const removeMeal = useCallback(
    async (key: string) => {
      const meal = latest.current.meals.find((other) => other.key === key);
      if (!meal) return;
      setMeals((current) => current.filter((other) => other.key !== key));
      try {
        // Se ainda estava a ser guardada, primeiro tem de existir para poder ser apagada.
        const request = saving.current.get(key);
        const id = request ? await request.catch(() => null) : meal.id;
        if (id) await write(() => deleteMeal(id));
      } catch (error) {
        setMeals((current) => newestFirst([meal, ...current]));
        throw error;
      }
    },
    [write],
  );

  const changeGoals = useCallback(
    async (next: Goals) => {
      const before = latest.current.goals;
      setGoals(next);
      try {
        await write(() => saveGoals(next));
      } catch (error) {
        setGoals(before);
        throw error;
      }
    },
    [write],
  );

  const changeWeights = useCallback(
    async (next: Weighing[], action: () => Promise<void>) => {
      const before = latest.current.weights;
      setWeights(next);
      try {
        await write(action);
      } catch (error) {
        setWeights(before);
        throw error;
      }
    },
    [write],
  );

  const putWeight = useCallback(
    (weighing: Weighing) => {
      const others = latest.current.weights.filter((other) => other.day !== weighing.day);
      const next = [...others, weighing].sort((a, b) => b.day.localeCompare(a.day));
      return changeWeights(next, () => saveWeight(weighing));
    },
    [changeWeights],
  );

  const removeWeight = useCallback(
    (day: string) =>
      changeWeights(
        latest.current.weights.filter((other) => other.day !== day),
        () => deleteWeight(day),
      ),
    [changeWeights],
  );

  const value = useMemo<Data>(
    () => ({
      status,
      now,
      today: lisbonDay(now),
      meals,
      goals: goals ?? REFERENCE_GOALS,
      hasGoals: goals !== null,
      weights,
      retry,
      addMeal,
      removeMeal,
      changeGoals,
      putWeight,
      removeWeight,
    }),
    [status, now, meals, goals, weights, retry, addMeal, removeMeal, changeGoals, putWeight, removeWeight],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
