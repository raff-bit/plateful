import type { ViewInstance } from 'react-native';
import type { Point } from './dial';

/** Centro vertical de uma vista, um pouco para dentro da margem esquerda. */
export function startPoint(view: ViewInstance | null, inset = 24): Promise<Point | null> {
  return new Promise((resolve) => {
    if (!view) resolve(null);
    else view.measureInWindow((x, y, _width, height) => resolve({ x: x + inset, y: y + height / 2 }));
  });
}
