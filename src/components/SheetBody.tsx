import { createContext, useContext, useMemo, useRef, type ReactNode, type RefObject } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewInstance, type ViewInstance } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { space } from '../theme';

type Sizes = { content: SharedValue<number>; footer: SharedValue<number> };
type SheetContextValue = Sizes & {
  scroller: RefObject<ScrollViewInstance | null>;
  box: RefObject<ViewInstance | null>;
  scrolledRef: RefObject<number>;
};

const SheetContext = createContext<SheetContextValue | null>(null);

function useSheet(): SheetContextValue {
  const sheet = useContext(SheetContext);
  if (!sheet) throw new Error('SheetBody só funciona dentro da folha de registo.');
  return sheet;
}

export function SheetProvider({ content, footer, children }: Sizes & { children: ReactNode }) {
  const scroller = useRef<ScrollViewInstance | null>(null);
  const box = useRef<ViewInstance | null>(null);
  const scrolledRef = useRef(0);
  const value = useMemo(() => ({ content, footer, scroller, box, scrolledRef }), [content, footer]);
  return <SheetContext.Provider value={value}>{children}</SheetContext.Provider>;
}

/** Leva uma linha para o cimo da folha, por exemplo quando o teclado abre por causa dela. */
export function useScrollToRow() {
  const { scroller, box, scrolledRef } = useSheet();
  return (row: ViewInstance | null) => {
    // O teclado ainda está a subir: espera que a folha tenha a altura nova.
    setTimeout(() => {
      box.current?.measureInWindow((_x, top) => {
        row?.measureInWindow((_rowX, y) => {
          scroller.current?.scrollTo({ y: Math.max(0, scrolledRef.current + y - top - space.xs), animated: true });
        });
      });
    }, 300);
  };
}

/** Conteúdo da folha: a parte que desliza e, sempre à vista, a ação principal. Diz à folha quanto mede. */
export function SheetBody({ footer, children }: { footer: ReactNode; children: ReactNode }) {
  const { scroller, box, scrolledRef, content, footer: footerHeight } = useSheet();
  return (
    <View ref={box} style={styles.body} collapsable={false}>
      <ScrollView
        ref={scroller}
        style={styles.body}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
        bounces={false}
        scrollEventThrottle={32}
        onScroll={(event) => {
          scrolledRef.current = event.nativeEvent.contentOffset.y;
        }}
        onContentSizeChange={(_width, height) => {
          content.set(height);
        }}
      >
        {children}
      </ScrollView>
      <View
        style={styles.footer}
        onLayout={(event) => {
          footerHeight.set(event.nativeEvent.layout.height);
        }}
      >
        {footer}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1 },
  content: { paddingHorizontal: 18, paddingBottom: space.md },
  footer: { paddingHorizontal: 18, paddingTop: space.xs },
});
