import { FunctionsFetchError } from '@supabase/supabase-js';

export function invokeErrorMessage(error: unknown): string {
  if (error instanceof FunctionsFetchError) {
    if (error.context?.name === 'AbortError') {
      return 'Demorou demasiado (mais de 15 s). Tente outra vez.';
    }
    return 'Sem ligação. Verifique a rede e tente outra vez.';
  }
  return 'Não consegui interpretar a refeição. Tente outra vez ou registe-a à mão.';
}