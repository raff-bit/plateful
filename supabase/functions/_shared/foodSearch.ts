import type { FoundFood } from './usda.ts';

export type InsaFood = {
    code: string;
    name: string;
    search_words: string[];
    kcal: number;
    protein: number;
    carbs: number;
    fat: number;
};

const STOP_WORDS = new Set([
    'de', 'da', 'do', 'das', 'dos', 'e', 'a', 'o', 'as', 'os',
    'em', 'na', 'no', 'nas', 'nos', 'ao', 'aos', 'um', 'uma',
]);

// Versões em pó ou secas têm várias vezes as calorias do alimento normal:
// só servem se a pesquisa as pedir.
const DRY_WORDS = ['po', 'soluvel', 'seco', 'seca', 'desidratado', 'desidratada'];

function normalize(text: string): string {
    return text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, ' ');
}

export function singular(word: string): string {
    if (word.length <= 3) return word;
    if (word.endsWith('oes') || word.endsWith('aes')) return word.slice(0, -3) + 'ao';
    if (word.endsWith('ais')) return word.slice(0, -3) + 'al';
    if (word.endsWith('eis')) return word.slice(0, -3) + 'el';
    if (word.endsWith('res') || word.endsWith('zes')) return word.slice(0, -2);
    if (word.endsWith('s')) return word.slice(0, -1);
    return word;
}

export function searchWords(text: string): string[] {
    const words = normalize(text)
        .split(' ')
        .filter((word) => word !== '' && !STOP_WORDS.has(word))
        .map(singular);
    return [...new Set(words)];
}

export function pickBest(queryWords: string[], foods: InsaFood[]): InsaFood | null {
    if (queryWords.length === 0) return null;
    const matches = foods.filter(
        (food) =>
            queryWords.includes(food.search_words[0]) &&
            queryWords.every((word) => food.search_words.includes(word)) &&
            !DRY_WORDS.some((word) => food.search_words.includes(word) && !queryWords.includes(word)),
    );
    matches.sort((a, b) => a.search_words.length - b.search_words.length || a.name.length - b.name.length);
    return matches[0] ?? null;
}

export function foodFromInsa(food: InsaFood): FoundFood {
    return {
        source: 'insa',
        foodId: food.code,
        name: food.name,
        per100g: { kcal: food.kcal, protein: food.protein, carbs: food.carbs, fat: food.fat },
    };
}