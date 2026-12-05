import { withSupabase } from 'npm:@supabase/server@1';
import { interpretMeal } from '../_shared/interpreter.ts';
import { searchUsda, type FoundFood } from '../_shared/usda.ts';
import { foodFromInsa, pickBest, searchWords, type InsaFood } from '../_shared/foodSearch.ts'; import { nutritionForGrams, sumNutrition } from '../_shared/nutrition.ts';

const MAX_TEXT_LENGTH = 500;

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    const { text } = await req.json().catch(() => ({}));
    if (typeof text !== 'string' || text.trim() === '' || text.length > MAX_TEXT_LENGTH) {
      return Response.json({ error: 'Escreva o que comeu (até 500 caracteres).' }, { status: 400 });
    }

    const geminiKey = Deno.env.get('GEMINI_API_KEY');
    const usdaKey = Deno.env.get('USDA_API_KEY');
    if (!geminiKey || !usdaKey) {
      return Response.json({ error: 'Servidor mal configurado.' }, { status: 500 });
    }

    const searchInsa = async (namePt: string): Promise<FoundFood | null> => {
      const words = searchWords(namePt);
      if (words.length === 0) return null;
      const { data, error } = await ctx.supabase
        .from('foods')
        .select('code, name, search_words, kcal, protein, carbs, fat')
        .contains('search_words', words);
      if (error) throw new Error(`A tabela do INSA falhou: ${error.message}`);
      const best = pickBest(words, (data ?? []) as InsaFood[]);
      return best ? foodFromInsa(best) : null;
    };

    try {
      const interpretation = await interpretMeal(text, geminiKey);
      const items = await Promise.all(
        interpretation.items.map(async (item) => {
          const food = (await searchInsa(item.namePt)) ?? (await searchUsda(item.nameEn, usdaKey)); return { ...item, food, nutrition: food ? nutritionForGrams(item.grams, food.per100g) : null };
        }),
      );
      const total = sumNutrition(items.flatMap((item) => (item.nutrition ? [item.nutrition] : [])));
      return Response.json({ items, total });
    } catch (error) {
      console.error(error);
      return Response.json({ error: 'Não consegui interpretar a refeição. Tente outra vez.' }, { status: 502 });
    }
  }),
};