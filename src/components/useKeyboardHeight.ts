import { useAnimatedKeyboard, type SharedValue } from 'react-native-reanimated';

/**
 * Altura do teclado, imagem a imagem. O Reanimated recomenda hoje o react-native-keyboard-controller,
 * mas esse não vem no Expo Go; isto pode mudar quando a app tiver a sua própria instalação.
 */
export function useKeyboardHeight(): SharedValue<number> {
  return useAnimatedKeyboard({
    isStatusBarTranslucentAndroid: true,
    isNavigationBarTranslucentAndroid: true,
  }).height;
}
