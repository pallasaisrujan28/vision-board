import { supabase } from '../supabaseClient';
import { VisionGoal, VisionGoalInput } from '../types';

// Goals for 2027 onwards. The 2026 board keeps its own table (vision_board).
export const visionGoalService = {
  async getGoals(year: number) {
    const { data, error } = await supabase
      .from('vision_goals')
      .select('*')
      .eq('year', year)
      .order('sort_order', { ascending: true, nullsFirst: false }) // new goals go last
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

  // Saves each goal's place on the board, in the order the ids are given
  async saveOrder(ids: string[]) {
    const results = await Promise.all(ids.map((id, sort_order) =>
      supabase.from('vision_goals').update({ sort_order }).eq('id', id).select('id').single()
    ));
    const failed = results.find(r => r.error);
    if (failed) throw failed.error;
  },

  async deleteGoal(id: string) {
    const { error } = await supabase.from('vision_goals').delete().eq('id', id);
    if (error) throw error;
  }
};
