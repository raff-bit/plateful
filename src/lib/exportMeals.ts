import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { supabase } from './supabase';
import { mealsToCsv, toExportRows, type ExportRow } from './csv';
import { lisbonDay } from './lisbonTime';

const PAGE_SIZE = 1000;

async function fetchAllRows(): Promise<ExportRow[]> {
  const rows: ExportRow[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('meals')
      .select('eaten_at, original_text, meal_items(name, grams, estimated, source, kcal, protein, carbs, fat)')
      .order('eaten_at', { ascending: true })
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    rows.push(...toExportRows(data));
    if (data.length < PAGE_SIZE) return rows;
  }
}

export async function exportMealsCsv(): Promise<'shared' | 'empty'> {
  const rows = await fetchAllRows();
  if (rows.length === 0) return 'empty';

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('A partilha não está disponível neste telemóvel.');
  }

  const file = new File(Paths.cache, `plateful-${lisbonDay(new Date())}.csv`);
  file.create({ overwrite: true });
  await file.write(mealsToCsv(rows));

  await Sharing.shareAsync(file.uri, { mimeType: 'text/csv', dialogTitle: 'Exportar refeições' });
  return 'shared';
}
