import { supabase } from './supabase';
import type { Goals } from './goals';

export async function fetchGoals(): Promise<Goals | null> {
  const { data, error } = await supabase.from('goals').select('kcal, protein, carbs, fat').maybeSingle();
  if (error) throw error;
  return data;
}

export async function saveGoals(goals: Goals): Promise<void> {
  const { error } = await supabase.from('goals').upsert(goals, { onConflict: 'user_id' });
  if (error) throw error;
}