export function loginErrorMessage(code: string | undefined): string {
  if (code === 'invalid_credentials') {
    return 'Email ou palavra-passe errados.';
  }
  return 'Não foi possível entrar. Verifique a ligação e tente outra vez.';
}