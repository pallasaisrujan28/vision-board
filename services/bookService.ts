import { supabase } from '../supabaseClient';
import { Book } from '../types';

// Seed data based on user request
const SEED_BOOKS: Omit<Book, 'id' | 'user_id'>[] = [
    {
        title: "Mastery",
        author: "Robert Greene",
        cover_url: "https://covers.openlibrary.org/b/isbn/9780143124177-L.jpg",
        category: "Productivity",
        total_pages: 352,
        current_page: 0,
        status: 'To Read'
    },
    {
        title: "Is This Anything?",
        author: "Jerry Seinfeld",
        cover_url: "https://covers.openlibrary.org/b/isbn/9781982112691-L.jpg",
        category: "Biography/Humor",
        total_pages: 480,
        current_page: 0,
        status: 'To Read'
    },
    // Finance/Money
    {
        title: "The Psychology of Money",
        author: "Morgan Housel",
        cover_url: "https://covers.openlibrary.org/b/isbn/9780857197689-L.jpg",
        category: "Finance",
        total_pages: 256,
        current_page: 0,
        status: 'To Read'
    },
    {
        title: "The Intelligent Investor",
        author: "Benjamin Graham",
        cover_url: "https://covers.openlibrary.org/b/isbn/9780060555665-L.jpg",
        category: "Finance",
        total_pages: 640,
        current_page: 0,
        status: 'To Read'
    },
    // Technical AI / ML / Python
    {
        title: "Hands-On Machine Learning with Scikit-Learn, Keras, and TensorFlow",
        author: "Aurélien Géron",
        cover_url: "https://covers.openlibrary.org/b/isbn/9781492032649-L.jpg",
        category: "Technical AI",
        total_pages: 850,
        current_page: 0,
        status: 'To Read'
    },
    {
        title: "Designing Large Language Model Applications",
        author: "Shahul Es",
        cover_url: "https://covers.openlibrary.org/b/id/14545934-L.jpg", 
        category: "Agentic AI",
        total_pages: 300,
        current_page: 0,
        status: 'To Read'
    },
    // Stakeholder Management / Business Communication
    {
        title: "Crucial Conversations: Tools for Talking When Stakes Are High",
        author: "Kerry Patterson",
        cover_url: "https://covers.openlibrary.org/b/isbn/9780071401944-L.jpg",
        category: "Communication",
        total_pages: 272,
        current_page: 0,
        status: 'To Read'
    },
    {
        title: "The Phoenix Project",
        author: "Gene Kim",
        cover_url: "https://covers.openlibrary.org/b/isbn/9780988262591-L.jpg",
        category: "Business/IT",
        total_pages: 380,
        current_page: 0,
        status: 'To Read'
    },
    // History / Geopolitics
    {
        title: "Prisoners of Geography",
        author: "Tim Marshall",
        cover_url: "https://covers.openlibrary.org/b/isbn/9781783961412-L.jpg",
        category: "History",
        total_pages: 304,
        current_page: 0,
        status: 'To Read'
    },
    {
        title: "Guns, Germs, and Steel",
        author: "Jared Diamond",
        cover_url: "https://covers.openlibrary.org/b/isbn/9780393317558-L.jpg",
        category: "History",
        total_pages: 480,
        current_page: 0,
        status: 'To Read'
    }
];

export const bookService = {
    async getBooks() {
        try {
            const { data, error } = await supabase
                .from('books')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            
            // If DB is empty, return seed data mapped with fake IDs for display
            if (!data || data.length === 0) {
                 return SEED_BOOKS.map((b, i) => ({
                     ...b,
                     id: `seed-${i}`,
                     user_id: 'local',
                     created_at: new Date().toISOString()
                 })) as Book[];
            }
            return data as Book[];
        } catch (error) {
            console.warn("Could not fetch books from Supabase (Table might not exist). Using local seed data.", error);
            // Fallback to seed data so the UI works immediately
            return SEED_BOOKS.map((b, i) => ({
                ...b,
                id: `seed-${i}`,
                user_id: 'local',
                created_at: new Date().toISOString()
            })) as Book[];
        }
    },

    async addBook(book: Omit<Book, 'id' | 'created_at'>) {
        try {
            const { data, error } = await supabase
                .from('books')
                .insert([book])
                .select()
                .single();
            if (error) throw error;
            return data as Book;
        } catch (error) {
            console.error("Error adding book:", error);
            // Return a fake book for UI optimism
            return {
                ...book,
                id: `temp-${Date.now()}`,
                created_at: new Date().toISOString()
            } as Book;
        }
    },

    async updateProgress(id: string, currentPage: number, status: Book['status']) {
        if (id.startsWith('seed-') || id.startsWith('temp-')) return; // Can't update seed data in DB

        const { error } = await supabase
            .from('books')
            .update({ current_page: currentPage, status })
            .eq('id', id);
        
        if (error) throw error;
    },

    async deleteBook(id: string) {
        if (id.startsWith('seed-') || id.startsWith('temp-')) return;
        
        const { error } = await supabase
            .from('books')
            .delete()
            .eq('id', id);
        if (error) throw error;
    }
};