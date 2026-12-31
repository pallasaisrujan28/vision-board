import React, { useState, useEffect } from 'react';
import { DollarSign, PieChart, TrendingUp, Plus, Trash2, ArrowUpRight, ArrowDownRight, Briefcase, Calendar as CalendarIcon, Filter, Tag, Activity, ChevronLeft, ChevronRight } from 'lucide-react';
import { expenseService } from '../services/expenseService';
import { Expense, ExpenseCategory } from '../types';
import { supabase } from '../supabaseClient';
import { PieChart as RechartsPie, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, AreaChart, Area } from 'recharts';

const CATEGORIES: ExpenseCategory[] = ['Rent', 'Food', 'Bills', 'Travel', 'Home', 'Stock Portfolio', 'Other'];
const COLORS = ['#ef4444', '#f97316', '#eab308', '#3b82f6', '#8b5cf6', '#10b981', '#6b7280'];

export const FinanceTracker: React.FC = () => {
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    
    // Initialize with local time month instead of UTC to prevent timezone offsets showing wrong starting month
    const [selectedMonth, setSelectedMonth] = useState<string>(() => {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        return `${year}-${month}`;
    });
    
    // New Expense Form
    const [newExpense, setNewExpense] = useState<{
        category: ExpenseCategory;
        amount: string;
        description: string;
        date: string;
    }>({
        category: 'Food',
        amount: '',
        description: '',
        date: new Date().toISOString().split('T')[0]
    });

    // Specific state for "Other" category custom name
    const [customOtherTitle, setCustomOtherTitle] = useState('');

    const fetchExpenses = async () => {
        setLoading(true);
        const data = await expenseService.getExpenses();
        setExpenses(data);
        setLoading(false);
    };

    useEffect(() => {
        fetchExpenses();
    }, []);

    const changeMonth = (direction: number) => {
        const [year, month] = selectedMonth.split('-').map(Number);
        const date = new Date(year, month - 1 + direction, 1);
        const newYear = date.getFullYear();
        const newMonth = String(date.getMonth() + 1).padStart(2, '0');
        setSelectedMonth(`${newYear}-${newMonth}`);
    };

    const openAddModal = () => {
        const today = new Date();
        // Use local time for comparison
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const currentMonthStr = `${year}-${month}`;
        
        // Default to today in local time
        let defaultDate = today.toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
        
        if (selectedMonth !== currentMonthStr) {
             defaultDate = `${selectedMonth}-01`;
        }

        setNewExpense({
            category: 'Food',
            amount: '',
            description: '',
            date: defaultDate
        });
        setCustomOtherTitle('');
        setShowAddModal(true);
    };

    const handleAddExpense = async () => {
        if (!newExpense.amount || !newExpense.description) return;
        const user = (await supabase.auth.getUser()).data.user;
        if (!user) return;

        let finalDescription = newExpense.description;
        if (newExpense.category === 'Other' && customOtherTitle.trim()) {
            finalDescription = `[${customOtherTitle}] ${newExpense.description}`;
        }

        const expenseToAdd = {
            user_id: user.id,
            category: newExpense.category,
            amount: parseFloat(newExpense.amount),
            description: finalDescription,
            date: newExpense.date
        };

        const added = await expenseService.addExpense(expenseToAdd);
        setExpenses([added, ...expenses]);
        setShowAddModal(false);
    };

    const handleDelete = async (id: string) => {
        await expenseService.deleteExpense(id);
        setExpenses(expenses.filter(e => e.id !== id));
    };

    // Filtering logic
    const filteredExpenses = expenses.filter(e => e.date.startsWith(selectedMonth));

    // Analytics
    const totalSpent = filteredExpenses.reduce((sum, item) => item.category !== 'Stock Portfolio' ? sum + Number(item.amount) : sum, 0);
    const totalInvested = filteredExpenses.reduce((sum, item) => item.category === 'Stock Portfolio' ? sum + Number(item.amount) : sum, 0);
    
    const chartData = CATEGORIES.map(cat => ({
        name: cat,
        value: filteredExpenses.filter(e => e.category === cat).reduce((sum, e) => sum + Number(e.amount), 0)
    })).filter(d => d.value > 0);

    // Trend Data Calculation
    const getDaysInMonth = (yearMonth: string) => {
        const [y, m] = yearMonth.split('-').map(Number);
        return new Date(y, m, 0).getDate();
    };

    const trendData = [];
    const daysInMonth = getDaysInMonth(selectedMonth);
    let cumulativeSpend = 0;

    for (let d = 1; d <= daysInMonth; d++) {
        const dayStr = String(d).padStart(2, '0');
        const dateStr = `${selectedMonth}-${dayStr}`;
        
        // Daily total excluding investments
        const dailyTotal = filteredExpenses
            .filter(e => e.date === dateStr && e.category !== 'Stock Portfolio')
            .reduce((sum, e) => sum + Number(e.amount), 0);
        
        cumulativeSpend += dailyTotal;

        trendData.push({
            day: d,
            daily: dailyTotal,
            cumulative: cumulativeSpend
        });
    }

    return (
        <div className="space-y-8 pb-10">
            {/* Header with Month Selector */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                        <DollarSign className="text-green-600" />
                        Financial Overview
                    </h2>
                    <p className="text-gray-500 mt-1">Track expenses & investments</p>
                </div>
                
                <div className="flex flex-col sm:flex-row gap-3">
                    {/* Enhanced Month Selector */}
                    <div className="bg-white p-1 rounded-xl border border-gray-200 flex items-center shadow-sm">
                        <button 
                            onClick={() => changeMonth(-1)}
                            className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 transition-colors"
                        >
                            <ChevronLeft size={20} />
                        </button>
                        
                        <div className="flex items-center gap-2 px-2 border-l border-r border-gray-100 mx-1">
                            <CalendarIcon size={16} className="text-gray-400" />
                            <input 
                                type="month" 
                                value={selectedMonth}
                                onChange={(e) => setSelectedMonth(e.target.value)}
                                className="bg-transparent text-gray-800 font-bold outline-none cursor-pointer text-sm font-sans"
                            />
                        </div>

                        <button 
                            onClick={() => changeMonth(1)}
                            className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 transition-colors"
                        >
                            <ChevronRight size={20} />
                        </button>
                    </div>
                    
                    <button 
                        onClick={openAddModal}
                        className="bg-green-600 hover:bg-green-700 text-white px-5 py-3 rounded-xl font-medium flex items-center gap-2 shadow-lg shadow-green-500/20 transition-all justify-center"
                    >
                        <Plus size={20} /> Add Transaction
                    </button>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between h-32 relative overflow-hidden group">
                    <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <ArrowDownRight size={64} className="text-red-500" />
                    </div>
                    <div>
                        <p className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Total Expenses</p>
                        <h3 className="text-3xl font-bold text-gray-800 mt-1">${totalSpent.toLocaleString()}</h3>
                    </div>
                    <div className="flex items-center gap-1 text-red-500 text-sm font-medium">
                        <ArrowDownRight size={16} /> Money Out
                    </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between h-32 relative overflow-hidden group">
                    <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <Briefcase size={64} className="text-green-500" />
                    </div>
                    <div>
                        <p className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Stock Portfolio</p>
                        <h3 className="text-3xl font-bold text-gray-800 mt-1">${totalInvested.toLocaleString()}</h3>
                    </div>
                    <div className="flex items-center gap-1 text-green-500 text-sm font-medium">
                        <ArrowUpRight size={16} /> Invested
                    </div>
                </div>

                <div className="bg-gradient-to-br from-gray-800 to-black text-white p-6 rounded-2xl shadow-lg flex flex-col justify-between h-32">
                    <div>
                        <p className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Total Flow</p>
                        <h3 className="text-3xl font-bold mt-1">${(totalSpent + totalInvested).toLocaleString()}</h3>
                    </div>
                    <div className="text-xs text-gray-400">Total tracked transactions</div>
                </div>
            </div>

            {/* Charts Section */}
            {chartData.length > 0 ? (
                <div className="space-y-8">
                    {/* Spending Trend (Full Width) */}
                    <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 h-80">
                         <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2">
                            <Activity size={20} className="text-blue-500" /> Spending Trend ({selectedMonth})
                        </h3>
                        <ResponsiveContainer width="100%" height="80%">
                            <AreaChart data={trendData}>
                                <defs>
                                    <linearGradient id="colorDaily" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis 
                                    dataKey="day" 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{fill: '#94a3b8', fontSize: 12}} 
                                    interval={Math.floor(daysInMonth / 10)} 
                                />
                                <YAxis hide />
                                <Tooltip 
                                    contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                                    formatter={(value: number) => [`$${value.toFixed(2)}`, 'Spent']}
                                    labelFormatter={(label) => `${selectedMonth}-${String(label).padStart(2, '0')}`}
                                />
                                <Area type="monotone" dataKey="daily" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorDaily)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        {/* Breakdown Pie */}
                        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 h-96">
                            <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2">
                                <PieChart size={20} className="text-gray-400" /> Spending Breakdown
                            </h3>
                            <ResponsiveContainer width="100%" height="85%">
                                <RechartsPie>
                                    <Pie
                                        data={chartData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={100}
                                        paddingAngle={5}
                                        dataKey="value"
                                    >
                                        {chartData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[CATEGORIES.indexOf(entry.name as ExpenseCategory) % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip formatter={(value) => `$${value}`} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                                    <Legend verticalAlign="middle" align="right" layout="vertical" iconType="circle" />
                                </RechartsPie>
                            </ResponsiveContainer>
                        </div>

                        {/* Bar Chart Overview */}
                        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 h-96">
                            <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2">
                                <TrendingUp size={20} className="text-gray-400" /> Category Analysis
                            </h3>
                            <ResponsiveContainer width="100%" height="85%">
                                <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 10 }}>
                                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
                                    <XAxis type="number" hide />
                                    <YAxis dataKey="name" type="category" width={100} axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#6b7280'}} />
                                    <Tooltip cursor={{fill: '#f8fafc'}} formatter={(value) => `$${value}`} contentStyle={{borderRadius: '8px', border: 'none'}} />
                                    <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={24}>
                                        {chartData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[CATEGORIES.indexOf(entry.name as ExpenseCategory) % COLORS.length]} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="p-12 text-center bg-white rounded-3xl border border-dashed border-gray-200 text-gray-400">
                    <Filter className="mx-auto mb-2 opacity-50" size={32} />
                    <p>No expenses found for {selectedMonth}. Add a transaction to see analytics.</p>
                </div>
            )}

            {/* Recent Transactions List - Scrollable */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col max-h-[400px]">
                <div className="p-6 border-b border-gray-100 flex-shrink-0 sticky top-0 bg-white z-10">
                    <h3 className="font-bold text-gray-800">Transactions ({selectedMonth})</h3>
                </div>
                <div className="divide-y divide-gray-100 overflow-y-auto custom-scrollbar flex-1">
                    {filteredExpenses.map((expense) => (
                        <div key={expense.id} className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors group">
                            <div className="flex items-center gap-4">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white shadow-sm font-bold
                                    ${expense.category === 'Stock Portfolio' ? 'bg-green-500' : 'bg-blue-500'}`}
                                >
                                    {expense.category.charAt(0)}
                                </div>
                                <div>
                                    <p className="font-medium text-gray-900">{expense.description}</p>
                                    <div className="flex gap-2 text-xs text-gray-500">
                                        <span>{expense.date}</span>
                                        <span>•</span>
                                        <span className="bg-gray-100 px-2 py-0.5 rounded text-gray-600 font-medium">{expense.category}</span>
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <span className={`font-bold text-lg ${expense.category === 'Stock Portfolio' ? 'text-green-600' : 'text-gray-800'}`}>
                                    ${Number(expense.amount).toFixed(2)}
                                </span>
                                <button 
                                    onClick={() => handleDelete(expense.id)}
                                    className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        </div>
                    ))}
                    {filteredExpenses.length === 0 && (
                        <div className="p-8 text-center text-gray-400">No transactions recorded for this month.</div>
                    )}
                </div>
            </div>

            {/* Add Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 animate-fade-in">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-xl font-bold text-gray-800">Add Transaction</h3>
                            <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600"><Trash2 className="rotate-45" /></button>
                        </div>
                        
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                                <select 
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-500/20 outline-none"
                                    value={newExpense.category}
                                    onChange={(e) => setNewExpense({...newExpense, category: e.target.value as ExpenseCategory})}
                                >
                                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                                </select>
                            </div>

                            {/* Conditional Input for "Other" Category */}
                            {newExpense.category === 'Other' && (
                                <div className="animate-fade-in">
                                    <label className="block text-sm font-medium text-blue-600 mb-1 flex items-center gap-1">
                                        <Tag size={14} /> What is this expense?
                                    </label>
                                    <input 
                                        className="w-full px-4 py-3 rounded-xl border border-blue-200 bg-blue-50 focus:bg-white focus:ring-2 focus:ring-blue-500/20 outline-none"
                                        placeholder="e.g. Gym Membership"
                                        value={customOtherTitle}
                                        onChange={(e) => setCustomOtherTitle(e.target.value)}
                                        autoFocus
                                    />
                                </div>
                            )}
                            
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Amount ($)</label>
                                <input 
                                    type="number"
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-500/20 outline-none"
                                    placeholder="0.00"
                                    value={newExpense.amount}
                                    onChange={(e) => setNewExpense({...newExpense, amount: e.target.value})}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                                <input 
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-500/20 outline-none"
                                    placeholder="e.g. Monthly Rent"
                                    value={newExpense.description}
                                    onChange={(e) => setNewExpense({...newExpense, description: e.target.value})}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                                <input 
                                    type="date"
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-green-500/20 outline-none"
                                    value={newExpense.date}
                                    onChange={(e) => setNewExpense({...newExpense, date: e.target.value})}
                                />
                            </div>

                            <button 
                                onClick={handleAddExpense}
                                className="w-full bg-green-600 text-white font-bold py-3 rounded-xl hover:bg-green-700 transition-colors mt-2"
                            >
                                Add Transaction
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};