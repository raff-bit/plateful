export type InterpretedItem = {
    namePt: string;
    nameEn: string;
    quantity: string;
    grams: number;
    estimated: boolean;
};

export type Interpretation = { items: InterpretedItem[] };

export type ValidationResult =
    | { ok: true; interpretation: Interpretation }
    | { ok: false; error: string };

const MAX_GRAMS = 5000;

function isNonEmptyString(value: unknown): value is string {
    return typeof value === 'string' && value.trim().length > 0;
}

function isItem(value: unknown): value is InterpretedItem {
    if (typeof value !== 'object' || value === null) return false;
    const item = value as Record<string, unknown>;
    return (
        isNonEmptyString(item.namePt) &&
        isNonEmptyString(item.nameEn) &&
        isNonEmptyString(item.quantity) &&
        typeof item.grams === 'number' &&
        Number.isFinite(item.grams) &&
        item.grams > 0 &&
        item.grams <= MAX_GRAMS &&
        typeof item.estimated === 'boolean'
    );
}

export function validateInterpretation(raw: unknown): ValidationResult {
    if (typeof raw !== 'object' || raw === null) {
        return { ok: false, error: 'A resposta não é um objeto.' };
    }
    const items = (raw as Record<string, unknown>).items;
    if (!Array.isArray(items) || items.length === 0) {
        return { ok: false, error: 'A resposta não tem itens.' };
    }
    const index = items.findIndex((item) => !isItem(item));
    if (index !== -1) {
        return { ok: false, error: `O item ${index + 1} é inválido.` };
    }
    return { ok: true, interpretation: { items: items as InterpretedItem[] } };
}