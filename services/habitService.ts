import { supabase } from '../supabaseClient';
import { Habit, HabitLog, JournalEntry, VisionBoardItem } from '../types';

export const habitService = {
  // Habits
  async getHabits() {
    const { data, error } = await supabase
      .from('habits')
      .select('*')
      .order('created_at', { ascending: true });
    if (error) throw error;
    return data as Habit[];
  },

  async addHabit(habit: Omit<Habit, 'id' | 'created_at'>) {
    const { data, error } = await supabase
      .from('habits')
      .insert([habit])
      .select()
      .single();
    if (error) throw error;
    return data as Habit;
  },

  async deleteHabit(id: string) {
    // 1. Delete associated logs first (Manual Cascade)
    const { error: logsError } = await supabase
        .from('habit_logs')
        .delete()
        .eq('habit_id', id);
    
    if (logsError) {
        console.error("Error deleting logs:", logsError);
        throw logsError;
    }

    // 2. Delete the habit
    const { error } = await supabase
        .from('habits')
        .delete()
        .eq('id', id);
        
    if (error) {
        console.error("Error deleting habit:", error);
        throw error;
    }
  },

  // Logs
  async getLogs(startDate: string, endDate: string) {
    const { data, error } = await supabase
      .from('habit_logs')
      .select('*')
      .gte('date', startDate)
      .lte('date', endDate);
    if (error) throw error;
    return data as HabitLog[];
  },

  async toggleLog(habitId: string, date: string, currentStatus: boolean, userId: string) {
    // Check if exists
    const { data: existing } = await supabase
      .from('habit_logs')
      .select('*')
      .eq('habit_id', habitId)
      .eq('date', date)
      .single();

    if (existing) {
        const { data, error } = await supabase
            .from('habit_logs')
            .update({ completed: !currentStatus })
            .eq('id', existing.id)
            .select()
            .single();
        if (error) throw error;
        return data;
    } else {
        const { data, error } = await supabase
            .from('habit_logs')
            .insert([{ habit_id: habitId, date, completed: true, user_id: userId }])
            .select()
            .single();
        if (error) throw error;
        return data;
    }
  },

  // Journal
  async getJournalEntry(date: string) {
    const { data, error } = await supabase
      .from('journal_entries')
      .select('*')
      .eq('date', date)
      .single();
    
    // It's okay if not found (Supabase returns error code PGRST116 for single() on empty)
    if (error && error.code !== 'PGRST116') throw error;
    return data as JournalEntry | null;
  },

  async saveJournalEntry(entry: Omit<JournalEntry, 'id' | 'user_id'>) {
    const user = (await supabase.auth.getUser()).data.user;
    if (!user) throw new Error('Not authenticated');

    const { data: existing } = await supabase
        .from('journal_entries')
        .select('id')
        .eq('date', entry.date)
        .single();

    if (existing) {
        const { data, error } = await supabase
            .from('journal_entries')
            .update({ note: entry.note, images: entry.images })
            .eq('id', existing.id)
            .select()
            .single();
        if(error) throw error;
        return data;
    } else {
        const { data, error } = await supabase
            .from('journal_entries')
            .insert([{ ...entry, user_id: user.id }])
            .select()
            .single();
        if(error) throw error;
        return data;
    }
  },

  // Vision Board
  async getVisionBoard() {
    const { data, error } = await supabase
      .from('vision_board')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data as VisionBoardItem[];
  },

  async addVisionItem(item: Omit<VisionBoardItem, 'id' | 'created_at'>) {
    const { data, error } = await supabase
      .from('vision_board')
      .insert([item])
      .select()
      .single();
    if (error) throw error;
    return data as VisionBoardItem;
  },

  async deleteVisionItem(id: string) {
    const { error } = await supabase.from('vision_board').delete().eq('id', id);
    if(error) throw error;
  }
};