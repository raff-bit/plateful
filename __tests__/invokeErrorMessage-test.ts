import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';
import { invokeErrorMessage } from '../src/lib/invokeErrorMessage.ts';

function abortError() {
  const error = new Error('Aborted');
  error.name = 'AbortError';
  return error;
}

describe('invokeErrorMessage', () => {
  it('sem rede diz "Sem ligação"', () => {
    const error = new FunctionsFetchError(new TypeError('Network request failed'));
    expect(invokeErrorMessage(error)).toMatch(/^Sem ligação/);
  });

  it('quando passa o timeout diz que demorou demasiado', () => {
    const error = new FunctionsFetchError(abortError());
    expect(invokeErrorMessage(error)).toMatch(/^Demorou demasiado/);
  });

  it('quando o servidor não consegue interpretar sugere o registo manual', () => {
    const error = new FunctionsHttpError({ status: 502 });
    expect(invokeErrorMessage(error)).toMatch(/^Não consegui interpretar.*à mão/);
  });
});