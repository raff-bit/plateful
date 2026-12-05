import { GoogleGenAI, ThinkingLevel } from 'npm:@google/genai@3.7.0';
import { validateInterpretation, type Interpretation } from './validateInterpretation.ts';

const MODEL = 'gemini-3.5-flash-lite';

const SYSTEM_PROMPT = `És o interpretador de refeições de uma app de contagem de calorias.
Recebes o que o utilizador comeu, em português de Portugal, e devolves a lista de alimentos.
Regras:
- Um item por alimento. Pratos compostos (ex.: "bitoque") decompõem-se nos ingredientes principais.
- namePt: nome curto em português, no singular, com a preparação (ex.: "costeleta de porco grelhada", "ovo cozido", "arroz cozido", "pão de trigo"). Se a preparação não for dita, usa a mais comum em Portugal. nameEn: nome genérico em inglês, como na base de dados USDA (ex.: "egg, whole, boiled", "bread, white, toasted").- quantity: a quantidade como o utilizador a escreveu ("2 ovos", "uma torrada").
- grams: o peso da porção comida. Se o utilizador deu gramas, usa-as com estimated=false. Se a medida é vaga (unidades, colheres, "um prato"), estima uma porção típica portuguesa com estimated=true.
- Não inventes alimentos que não foram mencionados. Nunca dês calorias nem macros.`;

const SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        properties: {
          namePt: { type: 'string' },
          nameEn: { type: 'string' },
          quantity: { type: 'string' },
          grams: { type: 'number', minimum: 1, maximum: 5000 },
          estimated: { type: 'boolean' },
        },
        required: ['namePt', 'nameEn', 'quantity', 'grams', 'estimated'],
        additionalProperties: false,
      },
    },
  },
  required: ['items'],
  additionalProperties: false,
};

export async function interpretMeal(text: string, apiKey: string): Promise<Interpretation> {
  const ai = new GoogleGenAI({ apiKey });
  let lastError = '';
    for (let attempt = 1; attempt <= 2; attempt++) {
    let responseText: string | undefined;
    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: text,
        config: {
          systemInstruction: SYSTEM_PROMPT,
          responseMimeType: 'application/json',
          responseJsonSchema: SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          abortSignal: AbortSignal.timeout(6000),
        },
      });
      responseText = response.text;
    } catch (error) {
      lastError = `o Gemini falhou: ${error instanceof Error ? error.message : String(error)}`;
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