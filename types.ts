export interface Habit {
  id: string;
  user_id: string;
  name: string;
  color: string;
  icon: string;
  target_days_per_week: number;
  created_at: string;
}

export interface HabitLog {
  id: string;
  user_id: string;
  habit_id: string;
  date: string; // YYYY-MM-DD
  completed: boolean;
}

export interface JournalEntry {
  id: string;
  user_id: string;
  date: string; // YYYY-MM-DD
  note: string;
  images: string[] | null; // Storing image URLs or Base64
}

export interface VisionBoardItem {
  id: string;
  user_id: string;
  title: string;
  description: string;
  image_url: string;
  created_at: string;
}

// A tracked goal on the 2027 (and later) vision boards
export interface VisionGoal {
  id: string;
  user_id: string;
  year: number;
  title: string;
  description: string;
  image_url: string;
  target_date: string | null; // YYYY-MM-DD
  progress: number; // 0-100, status is derived from this
  created_at: string;
}

export type VisionGoalInput = Pick<VisionGoal, 'title' | 'description' | 'image_url' | 'target_date' | 'progress'>;

export interface Book {
  id: string;
  user_id: string;
  title: string;
  author: string;
  cover_url: string;
  category: string;
  total_pages: number;
  current_page: number;
  status: 'To Read' | 'Reading' | 'Completed';
  created_at?: string;
}

export type ExpenseCategory = 'Rent' | 'Food' | 'Bills' | 'Travel' | 'Home' | 'Stock Portfolio' | 'Other';

export interface Expense {
  id: string;
  user_id: string;
  category: ExpenseCategory;
  amount: number;
  description: string;
  date: string;
  created_at?: string;
}

export interface StockData {
  ticker: string;
  name: string;
  currentPrice: number;
  changePercent: number;
  marketCap: string;
  peRatio: number;
  logoUrl: string;
  description: string;
}

export interface StockHolding {
  id: string;
  user_id: string;
  ticker: string;
  quantity: number;
  avg_buy_price: number; // Changed to match DB column naming convention slightly better, mapped in service
}

export interface StockNews {
  id: string;
  headline: string;
  source: string;
  time: string;
  imageUrl: string;
}

export interface User {
  id: string;
  email?: string;
}