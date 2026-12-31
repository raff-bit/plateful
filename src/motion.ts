import { Easing, type WithSpringConfig, type WithTimingConfig } from 'react-native-reanimated';

// As curvas e os tempos da app. O Reanimated respeita sozinho a opção
// "reduzir movimento" do telemóvel: nesse caso as animações saltam para o fim.

export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeInOut = Easing.bezier(0.6, 0, 0.15, 1);
export const easeSweep = Easing.bezier(0.5, 0, 0.25, 1);

export function timing(duration: number, easing?: WithTimingConfig['easing']): WithTimingConfig {
  'worklet';
  // A curva escolhe-se aqui dentro: na thread da interface, um valor por omissão nos parâmetros não vê `easeOut`.
  return { duration, easing: easing ?? easeOut };
}

/** Mola curta para coisas que se tocam. */
export const springTouch: WithSpringConfig = { mass: 1, stiffness: 260, damping: 22 };

/** Mola do ponteiro: passa um pouco do sítio e volta, como um mostrador a sério. */
export const springNeedle: WithSpringConfig = { mass: 1, stiffness: 110, damping: 13 };

/** Momentos do arranque, em milissegundos. */
export const intro = { sweep: 500, hold: 640, cards: 260, step: 70 } as const;
