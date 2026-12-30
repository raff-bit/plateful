import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { foodFromInsa, pickBest, searchWords, type InsaFood } from './foodSearch.ts';
import { searchUsda, type FoundFood } from './usda.ts';

async function searchInsa(db: SupabaseClient, namePt: string): Promise<FoundFood | null> {
  const words = searchWords(namePt);
  if (words.length === 0) return null;
  const { data, error } = await db
    .from('foods')
    .select('code, name, search_words, kcal, protein, carbs, fat')
    .contains('search_words', words);
  if (error) throw new Error(`A tabela do INSA falhou: ${error.message}`);
  const best = pickBest(words, (data ?? []) as InsaFood[]);
  return best ? foodFromInsa(best) : null;
}

export async function findFood(
  db: SupabaseClient,
  item: { namePt: string; nameEn: string },
  usdaKey: string,
): Promise<FoundFood | null> {
  return (await searchInsa(db, item.namePt)) ?? (await searchUsda(item.nameEn, usdaKey));
}
