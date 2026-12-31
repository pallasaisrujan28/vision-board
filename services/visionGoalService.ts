import { supabase } from '../supabaseClient';
import { VisionGoal, VisionGoalInput } from '../types';

// Goals for 2027 onwards. The 2026 board keeps its own table (vision_board).
export const visionGoalService = {
  async getGoals(year: number) {
    const { data, error } = await supabase
      .from('vision_goals')
      .select('*')
      .eq('year', year)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return data as VisionGoal[];
  },

  // user_id is filled in by the database from the signed-in user
  async addGoal(year: number, goal: VisionGoalInput) {
    const { data, error } = await supabase
      .from('vision_goals')
      .insert([{ ...goal, year }])
      .select()
      .single();
    if (error) throw error;
    return data as VisionGoal;
  },

  async updateGoal(id: string, changes: Partial<VisionGoalInput>) {
    const { data, error } = await supabase
      .from('vision_goals')
      .update(changes)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data as VisionGoal;
  },

  async deleteGoal(id: string) {
    const { error } = await supabase.from('vision_goals').delete().eq('id', id);
    if (error) throw error;
  }
};
