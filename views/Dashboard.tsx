import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2, Check, X, Loader2, AlertTriangle } from 'lucide-react';
import { habitService } from '../services/habitService';
import { Habit, HabitLog } from '../types';
import { supabase } from '../supabaseClient';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export const Dashboard: React.FC = () => {
  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(new Date());
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<HabitLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [habitToDelete, setHabitToDelete] = useState<string | null>(null);
  const [newHabitName, setNewHabitName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Align currentWeekStart to the previous Monday
  useEffect(() => {
    const d = new Date();
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
    const monday = new Date(d.setDate(diff));
    monday.setHours(0, 0, 0, 0);
    setCurrentWeekStart(monday);
  }, []);

  const weekDates = useMemo(() => {
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(currentWeekStart);
      d.setDate(d.getDate() + i);
      dates.push(d);
    }
    return dates;
  }, [currentWeekStart]);

  const weekDateStrings = useMemo(() => weekDates.map(d => d.toISOString().split('T')[0]), [weekDates]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [fetchedHabits, fetchedLogs] = await Promise.all([
        habitService.getHabits(),
        habitService.getLogs(weekDateStrings[0], weekDateStrings[6])
      ]);
      setHabits(fetchedHabits);
      setLogs(fetchedLogs);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentWeekStart) {
      fetchData();
    }
  }, [currentWeekStart, weekDateStrings]);

  const handleToggle = async (habitId: string, date: string) => {
    try {
      const log = logs.find(l => l.habit_id === habitId && l.date === date);
      const isCompleted = !!log?.completed;
      const user = (await supabase.auth.getUser()).data.user;
      
      if (!user) return;

      // Optimistic Update
      const newLogs = [...logs];
      if (log) {
        const index = newLogs.findIndex(l => l.id === log.id);
        newLogs[index] = { ...log, completed: !isCompleted };
      } else {
        newLogs.push({
          id: 'temp-' + Date.now(),
          user_id: user.id,
          habit_id: habitId,
          date,
          completed: true
        });
      }
      setLogs(newLogs);

      await habitService.toggleLog(habitId, date, isCompleted, user.id);
      // Re-fetch to sync IDs
      fetchData();
    } catch (error) {
      console.error(error);
      fetchData(); // Revert on error
    }
  };

  const handleAddHabit = async () => {
    if (!newHabitName.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) return;

      await habitService.addHabit({
        user_id: user.id,
        name: newHabitName,
        color: 'blue',
        icon: 'check',
        target_days_per_week: 7
      });
      setNewHabitName('');
      setShowAddModal(false);
      fetchData();
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteClick = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setHabitToDelete(id);
  };

  const confirmDeleteHabit = async () => {
    if (!habitToDelete) return;
    try {
      await habitService.deleteHabit(habitToDelete);
      setHabitToDelete(null);
      fetchData();
    } catch (error) {
      console.error(error);
      alert('Failed to delete habit. Please try again.');
    }
  };

  const changeWeek = (direction: number) => {
    const newDate = new Date(currentWeekStart);
    newDate.setDate(newDate.getDate() + (direction * 7));
    setCurrentWeekStart(newDate);
  };

  // Chart Data Preparation
  const chartData = weekDates.map((date, idx) => {
    const dateStr = date.toISOString().split('T')[0];
    const dayLogs = logs.filter(l => l.date === dateStr && l.completed);
    const totalHabits = habits.length;
    const completionRate = totalHabits > 0 ? (dayLogs.length / totalHabits) * 100 : 0;
    return {
      name: date.toLocaleDateString('en-US', { weekday: 'short' }),
      rate: Math.round(completionRate),
    };
  });

  const overallCompletion = useMemo(() => {
    if (habits.length === 0) return 0;
    const totalPossible = habits.length * 7;
    const totalCompleted = logs.filter(l => l.completed).length;
    return Math.round((totalCompleted / totalPossible) * 100);
  }, [habits, logs]);

  return (
    <div className="space-y-8 h-[calc(100vh-100px)] flex flex-col">
      {/* Header & Stats - Fixed Height */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 flex-shrink-0">
        <div className="md:col-span-3 bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-64 flex flex-col">
           <div className="flex justify-between items-center mb-4 shrink-0">
             <h3 className="font-semibold text-gray-700">Weekly Progress</h3>
             <div className="flex gap-2">
                <button onClick={() => changeWeek(-1)} className="p-1 hover:bg-gray-100 rounded"><ChevronLeft size={20}/></button>
                <span className="text-sm font-medium text-gray-600">
                  {currentWeekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - 
                  {weekDates[6]?.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </span>
                <button onClick={() => changeWeek(1)} className="p-1 hover:bg-gray-100 rounded"><ChevronRight size={20}/></button>
             </div>
           </div>
           <div className="flex-1 w-full min-h-0">
             <ResponsiveContainer width="100%" height="100%">
               <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
                  <YAxis hide domain={[0, 100]} />
                  <Tooltip 
                    contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                    cursor={{stroke: '#cbd5e1', strokeWidth: 1}}
                  />
                  <Line type="monotone" dataKey="rate" stroke="#0ea5e9" strokeWidth={3} dot={{r: 4, fill: '#0ea5e9', strokeWidth: 2, stroke: '#fff'}} activeDot={{r: 6}} />
               </LineChart>
             </ResponsiveContainer>
           </div>
        </div>
        <div className="space-y-4">
           <div className="bg-blue-900 text-white p-6 rounded-2xl shadow-sm flex flex-col justify-center items-center text-center h-full">
              <span className="text-4xl font-bold mb-1">{overallCompletion}%</span>
              <span className="text-blue-200 text-sm">Weekly Completion</span>
           </div>
        </div>
      </div>

      {/* Habit Grid - Scrollable Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col flex-1 overflow-hidden min-h-0">
        <div className="overflow-y-auto custom-scrollbar flex-1 relative">
            <div className="grid grid-cols-[200px_repeat(7,1fr)_80px] border-b border-gray-100 bg-gray-50/95 sticky top-0 z-10 backdrop-blur-sm shadow-sm">
            <div className="p-4 font-semibold text-gray-700 flex items-center">Habit Name</div>
            {weekDates.map((date, i) => (
                <div key={i} className={`p-3 text-center border-l border-gray-100 ${date.getDate() === new Date().getDate() && date.getMonth() === new Date().getMonth() ? 'bg-blue-50/50' : ''}`}>
                <div className="text-xs text-gray-500 uppercase font-bold">{date.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                <div className="text-sm font-medium text-gray-800">{date.getDate()}</div>
                </div>
            ))}
            <div className="p-4 text-center font-semibold text-gray-700 border-l border-gray-100">Total</div>
            </div>

            {loading ? (
            <div className="p-8 text-center text-gray-400">Loading habits...</div>
            ) : (
            habits.map(habit => {
                const habitLogs = logs.filter(l => l.habit_id === habit.id && l.completed);
                const totalForHabit = habitLogs.length;
                const percentage = Math.round((totalForHabit / 7) * 100);

                return (
                <div key={habit.id} className="grid grid-cols-[200px_repeat(7,1fr)_80px] border-b border-gray-50 hover:bg-gray-50/30 transition-colors group">
                    <div className="p-4 flex items-center justify-between">
                    <span className="font-medium text-gray-700 truncate mr-2">{habit.name}</span>
                    {/* Delete Button */}
                    <button 
                        onClick={(e) => handleDeleteClick(e, habit.id)}
                        className="text-gray-400 hover:text-red-600 transition-colors p-2 rounded-lg hover:bg-red-50"
                        title="Delete Habit"
                        type="button"
                    >
                        <Trash2 size={18} />
                    </button>
                    </div>
                    {weekDateStrings.map(dateStr => {
                    const isCompleted = !!logs.find(l => l.habit_id === habit.id && l.date === dateStr && l.completed);
                    return (
                        <div key={dateStr} className="p-3 flex items-center justify-center border-l border-gray-50">
                        <button
                            onClick={() => handleToggle(habit.id, dateStr)}
                            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 ${
                            isCompleted 
                                ? 'bg-green-500 text-white shadow-sm scale-100' 
                                : 'bg-gray-100 text-gray-300 hover:bg-gray-200'
                            }`}
                        >
                            {isCompleted && <Check size={18} strokeWidth={3} />}
                        </button>
                        </div>
                    );
                    })}
                    <div className="p-3 flex items-center justify-center border-l border-gray-50">
                        <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                        <div className="bg-green-500 h-full rounded-full" style={{ width: `${percentage}%` }}></div>
                        </div>
                    </div>
                </div>
                );
            })
            )}
            
            {/* Add Habit Row */}
            <div className="p-4 border-t border-gray-50">
                <button 
                    onClick={() => setShowAddModal(true)}
                    className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium px-2 py-1 rounded-lg hover:bg-blue-50 transition-colors"
                >
                    <Plus size={18} />
                    Add New Habit
                </button>
            </div>
        </div>
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[100] flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 m-4 animate-fade-in">
             <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-gray-800">New Habit</h3>
                <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600"><X size={24}/></button>
             </div>
             <div className="space-y-4">
               <div>
                 <label className="block text-sm font-medium text-gray-700 mb-1">Habit Name</label>
                 <input 
                   type="text" 
                   value={newHabitName}
                   onChange={(e) => setNewHabitName(e.target.value)}
                   className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-gray-900 placeholder-gray-400"
                   placeholder="e.g., Read 10 pages"
                   autoFocus
                   disabled={isSubmitting}
                 />
               </div>
               <button 
                 onClick={handleAddHabit}
                 disabled={isSubmitting}
                 className={`w-full bg-blue-600 text-white font-semibold py-3 rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/20 flex justify-center items-center ${isSubmitting ? 'opacity-70 cursor-not-allowed' : ''}`}
               >
                 {isSubmitting ? <Loader2 className="animate-spin" size={20} /> : 'Create Habit'}
               </button>
             </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {habitToDelete && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 animate-fade-in transform transition-all scale-100">
             <div className="flex items-center gap-3 mb-4 text-red-600">
                 <div className="bg-red-100 p-2 rounded-full">
                    <AlertTriangle size={24} />
                 </div>
                 <h3 className="text-xl font-bold text-gray-900">Delete Habit?</h3>
             </div>
             <p className="text-gray-600 mb-6">
                 Are you sure you want to delete this habit? All associated logs and history will be permanently removed.
             </p>
             <div className="flex gap-3">
               <button 
                 onClick={() => setHabitToDelete(null)}
                 className="flex-1 py-3 rounded-xl font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
               >
                 Cancel
               </button>
               <button 
                 onClick={confirmDeleteHabit}
                 className="flex-1 py-3 rounded-xl font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors shadow-lg shadow-red-600/20"
               >
                 Delete
               </button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};