import { supabase } from './supabase';
import type { Weighing } from './weightChart';

export async function fetchWeights(): Promise<Weighing[]> {
  const { data, error } = await supabase.from('weights').select('day, kg').order('day', { ascending: false });
  if (error) throw error;
  return data.map((row) => ({ day: row.day, kg: Number(row.kg) }));
}

export async function saveWeight(weighing: Weighing): Promise<void> {
  const { error } = await supabase.from('weights').upsert(weighing, { onConflict: 'user_id,day' });
  if (error) throw error;
}

export async function deleteWeight(day: string): Promise<void> {
  const { error } = await supabase.from('weights').delete().eq('day', day);
  if (error) throw error;
}