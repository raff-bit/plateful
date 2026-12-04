import { loginErrorMessage } from '../src/lib/loginErrorMessage';

describe('loginErrorMessage', () => {
  it('diz que as credenciais estão erradas', () => {
    expect(loginErrorMessage('invalid_credentials')).toBe('Email ou palavra-passe errados.');
  });

  it('dá uma mensagem genérica para qualquer outro erro', () => {
    expect(loginErrorMessage(undefined)).toBe('Não foi possível entrar. Verifique a ligação e tente outra vez.');
  });
});