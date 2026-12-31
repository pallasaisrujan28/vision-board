import { supabase } from '../supabaseClient';
import { Expense } from '../types';

export const expenseService = {
    async getExpenses() {
        try {
            const { data, error } = await supabase
                .from('expenses')
                .select('*')
                .order('date', { ascending: false });

            if (error) throw error;
            
            // Return empty array if no data, do NOT use seed data
            if (!data) return [];
            
            return data as Expense[];
        } catch (error) {
            console.warn("Could not fetch expenses from Supabase (Table might not exist). Returning empty list.", error);
            return [];
        }
    },

    async addExpense(expense: Omit<Expense, 'id' | 'created_at'>) {
        try {
            const { data, error } = await supabase
                .from('expenses')
                .insert([expense])
                .select()
                .single();
            if (error) throw error;
            return data as Expense;
        } catch (error) {
            console.error("Error adding expense:", error);
            // Return fake expense for UI optimism in local mode
            return {
                ...expense,
                id: `temp-${Date.now()}`,
                created_at: new Date().toISOString()
            } as Expense;
        }
    },

    async deleteExpense(id: string) {
        if (id.startsWith('seed-') || id.startsWith('temp-')) return;
        
        const { error } = await supabase
            .from('expenses')
            .delete()
            .eq('id', id);
        if (error) throw error;
    }
};