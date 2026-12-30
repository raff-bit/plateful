import { usePanGesture } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

/**
 * Ler um gráfico com o dedo: devolve o índice por baixo dele, e null quando o dedo sai.
 * `indexAt` corre na thread da interface.
 */
export function useScrub(indexAt: (x: number) => number, onPick: (index: number | null) => void) {
  const current = useSharedValue(-1);
  return usePanGesture({
    activeOffsetX: [-6, 6],
    failOffsetY: [-12, 12],
    onBegin: ({ x }) => {
      current.value = indexAt(x);
      scheduleOnRN(onPick, current.value);
    },
    onUpdate: ({ x }) => {
      const index = indexAt(x);
      if (index === current.value) return;
      current.value = index;
      scheduleOnRN(onPick, index);
    },
    onFinalize: () => {
      current.value = -1;
      scheduleOnRN(onPick, null);
    },
  });
}
