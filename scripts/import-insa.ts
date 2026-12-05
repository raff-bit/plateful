/// <reference types="node" />
import ExcelJS from 'exceljs';
import { createClient } from '@supabase/supabase-js';
import { searchWords, type InsaFood } from '../supabase/functions/_shared/foodSearch.ts';

const FIRST_DATA_ROW = 3;
const COLUMNS = { code: 1, name: 2, kcal: 6, fat: 8, carbs: 14, protein: 20 };
const BATCH_SIZE = 500;

function numberAt(row: ExcelJS.Row, column: number): number {
  const value = Number(row.getCell(column).value);
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`Linha ${row.number}, coluna ${column}: valor inválido`);
  }
  return value;
}

async function readFoods(path: string): Promise<InsaFood[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(path);
  const sheet = workbook.worksheets[0];
  const foods: InsaFood[] = [];
  sheet.eachRow((row) => {
    if (row.number < FIRST_DATA_ROW) return;
    const name = String(row.getCell(COLUMNS.name).value ?? '').trim();
    foods.push({
      code: String(row.getCell(COLUMNS.code).value ?? '').trim(),
      name,
      search_words: searchWords(name),
      kcal: numberAt(row, COLUMNS.kcal),
      protein: numberAt(row, COLUMNS.protein),
      carbs: numberAt(row, COLUMNS.carbs),
      fat: numberAt(row, COLUMNS.fat),
    });
  });
  return foods;
}

async function main() {
  const path = process.argv[2];
  const url = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!path || !url || !secretKey) {
    throw new Error('Uso: node --env-file=<.env> scripts/import-insa.ts <ficheiro.xlsx>');
  }

  const foods = await readFoods(path);
  console.log(`Li ${foods.length} alimentos. Primeiro:`, foods[0]);

  const supabase = createClient(url, secretKey, { auth: { persistSession: false } });
  for (let start = 0; start < foods.length; start += BATCH_SIZE) {
    const batch = foods.slice(start, start + BATCH_SIZE);
    const { error } = await supabase.from('foods').upsert(batch, { onConflict: 'code' });
    if (error) throw error;
    console.log(`Enviados ${start + batch.length} de ${foods.length}.`);
  }
  console.log('Importação concluída.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});