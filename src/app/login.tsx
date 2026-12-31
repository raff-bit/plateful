import { useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, type TextInputInstance } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MainButton } from '../components/Buttons';
import { Collapsible } from '../components/Collapsible';
import { Dial, DIAL_RATIO } from '../components/Dial';
import { Field } from '../components/Field';
import { Rise } from '../components/Rise';
import { Txt } from '../components/Txt';
import { useKeyboardHeight } from '../components/useKeyboardHeight';
import { haptics } from '../lib/haptics';
import { loginErrorMessage } from '../lib/loginErrorMessage';
import { supabase } from '../lib/supabase';
import { colors, dialWidth, lensColor, numbers, space } from '../theme';

const NOTHING: number[] = [];

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { width: screen, height } = useWindowDimensions();
  const keyboard = useKeyboardHeight();
  const passwordInput = useRef<TextInputInstance>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const canSubmit = email.trim() !== '' && password !== '' && !loading;

  async function signIn() {
    if (!canSubmit) return;
    setLoading(true);
    setError(null);
    const { error: failure } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (failure) {
      haptics.warning();
      setError(loginErrorMessage(failure.code));
    }
    setLoading(false);
  }

  const width = dialWidth(screen);
  // Com o teclado aberto o formulário sobe e o mostrador recolhe-se atrás dele.
  const form = useAnimatedStyle(() => ({ transform: [{ translateY: -Math.max(0, keyboard.value - insets.bottom) }] }));
  const hero = useAnimatedStyle(() => {
    const typing = Math.min(1, keyboard.value / 200);
    return {
      opacity: 1 - typing * (height < 720 ? 1 : 0.25),
      transform: [{ translateY: -40 * typing }, { scale: 1 - 0.2 * typing }],
    };
  });

  return (
    <Animated.View
      style={[
        styles.screen,
        { paddingTop: insets.top + space.xl, paddingBottom: insets.bottom + space.xl },
      ]}
    >
      <Animated.View style={[styles.hero, hero]}>
        <Dial width={width} phase="live" color={lensColor.kcal} values={NOTHING} goal={1} thinking={loading} />
        <Rise delay={160} duration={800} y={0} style={[styles.name, { height: width * DIAL_RATIO }]}>
          <Txt weight="light" style={styles.brand} accessibilityRole="header" maxFontSizeMultiplier={1}>
            Plateful
          </Txt>
          <Txt color={colors.dim} align="center">
            {'Diga o que comeu.\nAs contas são connosco.'}
          </Txt>
        </Rise>
      </Animated.View>

      <Animated.View style={[styles.form, form]}>
        <Rise delay={260}>
          <Field
            label="Email"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              setError(null);
            }}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => passwordInput.current?.focus()}
          />
        </Rise>
        <Rise delay={320}>
          <Field
            ref={passwordInput}
            label="Palavra-passe"
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              setError(null);
            }}
            secureTextEntry
            autoComplete="password"
            returnKeyType="go"
            onSubmitEditing={signIn}
          />
        </Rise>
        <Collapsible open={error !== null}>
          <Txt size="small" color={colors.over} accessibilityLiveRegion="polite">
            {error ?? ''}
          </Txt>
        </Collapsible>
        <Rise delay={380}>
          <MainButton onPress={signIn} disabled={!canSubmit} busy={loading}>
            {loading ? 'A entrar' : 'Entrar'}
          </MainButton>
        </Rise>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'space-between', backgroundColor: colors.bg },
  hero: { alignItems: 'center', marginTop: space.xl },
  name: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  brand: { fontSize: numbers.card, lineHeight: numbers.card * 1.25, letterSpacing: numbers.card * -0.03 },
  form: { gap: space.md, paddingHorizontal: space.xl },
});
