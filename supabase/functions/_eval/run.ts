import { createClient } from 'npm:@supabase/supabase-js@2';
import { findFood } from '../_shared/findFood.ts';
import { interpretMeal } from '../_shared/interpreter.ts';
import { CASES } from './cases.ts';
import { compare } from './compare.ts';

const PAUSE_MS = 4500;

function requiredEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) {
    console.error(`Falta a ${name} no ficheiro .env.`);
    Deno.exit(1);
  }
  return value;
}

const geminiKey = requiredEnv('GEMINI_API_KEY');
const usdaKey = requiredEnv('USDA_API_KEY');
const db = createClient(requiredEnv('SUPABASE_URL'), requiredEnv('SUPABASE_SECRET_KEY'), {
  auth: { persistSession: false },
});

let passed = 0;
let unanswered = 0;

for (const [index, { text, expected }] of CASES.entries()) {
  if (index > 0) await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
  try {
    const interpretation = await interpretMeal(text, geminiKey);
    const items = await Promise.all(
      interpretation.items.map(async (item) => ({ ...item, food: await findFood(db, item, usdaKey) })),
    );
    const differences = compare(expected, items);
    if (differences.length === 0) passed++;
    console.log(`${differences.length === 0 ? '✓' : '✗'} ${text}`);
    for (const { namePt, food } of items) {
      if (food) console.log(`    ${namePt} → ${food.source}: ${food.name} (${food.per100g.kcal} kcal/100 g)`);
    }
    for (const difference of differences) console.log(`  ! ${difference}`);
  } catch (error) {
    unanswered++;
    console.log(`? ${text}`);
    const message = error instanceof Error ? error.message : String(error);
    console.log(`    ${message.replaceAll(usdaKey, '***')}`);
  }
}

console.log(`\nPassaram ${passed} de ${CASES.length}. Sem resposta: ${unanswered}.`);
