import { validateInterpretation, type Interpretation } from './validateInterpretation.ts';

export type Generate = () => Promise<string | undefined>;

const MAX_ATTEMPTS = 2;

export async function interpretWithRetry(generate: Generate): Promise<Interpretation> {
  let lastError = '';
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    let responseText: string | undefined;
    try {
      responseText = await generate();
    } catch (error) {
      lastError = `o pedido ao LLM falhou: ${error instanceof Error ? error.message : String(error)}`;
      continue;
    }
    let raw: unknown;
    try {
      raw = JSON.parse(responseText ?? '');
    } catch {
      lastError = 'a resposta não é JSON';
      continue;
    }
    const result = validateInterpretation(raw);
    if (result.ok) return result.interpretation;
    lastError = result.error;
  }
  throw new Error(`Interpretação inválida: ${lastError}`);
}