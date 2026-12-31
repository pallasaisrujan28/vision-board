import React, { useState, useEffect } from 'react';
import { BookOpen, Plus, Search, Book as BookIcon, CheckCircle2, Circle, MoreHorizontal, X, Loader2 } from 'lucide-react';
import { bookService } from '../services/bookService';
import { Book } from '../types';
import { supabase } from '../supabaseClient';

export const Bookshelf: React.FC = () => {
    const [books, setBooks] = useState<Book[]>([]);
    const [filter, setFilter] = useState<'All' | 'Reading' | 'To Read' | 'Completed'>('All');
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    
    // New Book Form State
    const [newBook, setNewBook] = useState({
        title: '',
        author: '',
        category: '',
        total_pages: 0,
        cover_url: ''
    });

    const fetchBooks = async () => {
        setLoading(true);
        const data = await bookService.getBooks();
        setBooks(data);
        setLoading(false);
    };

    useEffect(() => {
        fetchBooks();
    }, []);

    const handleAddBook = async () => {
        if (!newBook.title || !newBook.author) return;
        const user = (await supabase.auth.getUser()).data.user;
        if (!user) return;

        // Use a placeholder if no image provided
        const finalCover = newBook.cover_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(newBook.title)}&background=random&size=512`;

        const bookToAdd: Omit<Book, 'id' | 'created_at'> = {
            user_id: user.id,
            title: newBook.title,
            author: newBook.author,
            category: newBook.category || 'General',
            total_pages: Number(newBook.total_pages),
            current_page: 0,
            status: 'To Read',
            cover_url: finalCover
        };

        const added = await bookService.addBook(bookToAdd);
        
        // Optimistic update
        setBooks([added, ...books]);
        setShowAddModal(false);
        setNewBook({ title: '', author: '', category: '', total_pages: 0, cover_url: '' });
    };

    const handleProgressUpdate = async (id: string, newPage: number, total: number) => {
        const status: Book['status'] = newPage >= total ? 'Completed' : (newPage > 0 ? 'Reading' : 'To Read');
        
        // Optimistic
        const updatedBooks = books.map(b => 
            b.id === id ? { ...b, current_page: newPage, status } : b
        );
        setBooks(updatedBooks);

        await bookService.updateProgress(id, newPage, status);
    };

    const filteredBooks = filter === 'All' ? books : books.filter(b => b.status === filter);

    return (
        <div className="space-y-8 pb-10 h-[calc(100vh-100px)] flex flex-col">
            {/* Header - Fixed */}
            <div className="flex-shrink-0">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                    <div>
                        <h2 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                            <BookOpen className="text-indigo-600" />
                            My Library
                        </h2>
                        <p className="text-gray-500 mt-1">Track your reading journey</p>
                    </div>
                    <button 
                        onClick={() => setShowAddModal(true)}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-xl font-medium flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-all"
                    >
                        <Plus size={20} /> Add Book
                    </button>
                </div>

                {/* Filters */}
                <div className="flex gap-2 overflow-x-auto pb-2">
                    {['All', 'Reading', 'To Read', 'Completed'].map((f) => (
                        <button
                            key={f}
                            onClick={() => setFilter(f as any)}
                            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                                filter === f 
                                    ? 'bg-indigo-100 text-indigo-700' 
                                    : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
                            }`}
                        >
                            {f}
                        </button>
                    ))}
                </div>
            </div>

            {/* Book Grid - Scrollable */}
            <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 min-h-0">
                {loading ? (
                    <div className="flex justify-center py-20"><Loader2 className="animate-spin text-indigo-500" /></div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 pb-8">
                        {filteredBooks.map((book) => {
                            const progress = book.total_pages > 0 ? Math.round((book.current_page / book.total_pages) * 100) : 0;
                            
                            return (
                                <div key={book.id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex flex-col hover:shadow-md transition-shadow group">
                                    <div className="flex gap-4 mb-4">
                                        {/* Cover */}
                                        <div className="w-24 h-36 flex-shrink-0 rounded-lg shadow-md overflow-hidden bg-gray-100 relative">
                                            {book.cover_url ? (
                                                <img src={book.cover_url} alt={book.title} className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-gray-400">
                                                    <BookIcon size={32} />
                                                </div>
                                            )}
                                            {book.status === 'Completed' && (
                                                <div className="absolute inset-0 bg-green-900/40 flex items-center justify-center backdrop-blur-[1px]">
                                                    <CheckCircle2 className="text-white drop-shadow-md" size={32} />
                                                </div>
                                            )}
                                        </div>

                                        {/* Info */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex justify-between items-start">
                                                <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide bg-gray-100 text-gray-500 mb-1 truncate max-w-full">
                                                    {book.category}
                                                </span>
                                            </div>
                                            <h3 className="font-bold text-gray-900 leading-tight mb-1 line-clamp-2" title={book.title}>{book.title}</h3>
                                            <p className="text-sm text-gray-500 mb-2 truncate">{book.author}</p>
                                            
                                            <div className={`text-xs font-semibold px-2 py-1 rounded-md inline-block ${
                                                book.status === 'Reading' ? 'bg-indigo-50 text-indigo-600' :
                                                book.status === 'Completed' ? 'bg-green-50 text-green-600' :
                                                'bg-gray-50 text-gray-600'
                                            }`}>
                                                {book.status}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Progress */}
                                    <div className="mt-auto space-y-2">
                                        <div className="flex justify-between text-xs text-gray-500 font-medium">
                                            <span>{progress}% Read</span>
                                            <span>{book.current_page} / {book.total_pages}</span>
                                        </div>
                                        <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                                            <div 
                                                className={`h-full rounded-full transition-all duration-500 ${
                                                    book.status === 'Completed' ? 'bg-green-500' : 'bg-indigo-500'
                                                }`}
                                                style={{ width: `${progress}%` }}
                                            />
                                        </div>
                                        
                                        {/* Quick Input */}
                                        {book.status !== 'Completed' && (
                                            <div className="pt-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <input 
                                                    type="number" 
                                                    className="w-full bg-gray-50 border border-gray-200 rounded px-2 py-1 text-xs"
                                                    placeholder="Page..."
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter') {
                                                            const val = parseInt(e.currentTarget.value);
                                                            if (!isNaN(val)) handleProgressUpdate(book.id, val, book.total_pages);
                                                            e.currentTarget.value = '';
                                                        }
                                                    }}
                                                />
                                                <button className="text-xs bg-indigo-100 text-indigo-700 px-2 rounded font-medium hover:bg-indigo-200">
                                                    Update
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
            
            {/* Add Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 animate-fade-in">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-xl font-bold text-gray-800">Add New Book</h3>
                            <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600"><X /></button>
                        </div>
                        
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Book Title</label>
                                <input 
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 outline-none"
                                    value={newBook.title}
                                    onChange={e => setNewBook({...newBook, title: e.target.value})}
                                    placeholder="e.g. Atomic Habits"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Author</label>
                                    <input 
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 outline-none"
                                        value={newBook.author}
                                        onChange={e => setNewBook({...newBook, author: e.target.value})}
                                        placeholder="James Clear"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                                    <input 
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 outline-none"
                                        value={newBook.category}
                                        onChange={e => setNewBook({...newBook, category: e.target.value})}
                                        placeholder="Productivity"
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Total Pages</label>
                                    <input 
                                        type="number"
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 outline-none"
                                        value={newBook.total_pages || ''}
                                        onChange={e => setNewBook({...newBook, total_pages: parseInt(e.target.value)})}
                                        placeholder="300"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Cover URL (Optional)</label>
                                <input 
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 outline-none"
                                    value={newBook.cover_url}
                                    onChange={e => setNewBook({...newBook, cover_url: e.target.value})}
                                    placeholder="https://..."
                                />
                                <p className="text-xs text-gray-400 mt-1">Leave blank for auto-generated avatar</p>
                            </div>

                            <button 
                                onClick={handleAddBook}
                                className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 transition-colors mt-4"
                            >
                                Add to Library
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};