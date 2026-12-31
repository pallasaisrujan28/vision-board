import React, { useState, useEffect } from 'react';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell, LineChart, Line, PieChart, Pie, Legend } from 'recharts';
import { habitService } from '../services/habitService';
import { Habit, HabitLog } from '../types';
import { TrendingUp, Award, Calendar, Target, Activity, PieChart as PieChartIcon } from 'lucide-react';

export const Analytics: React.FC = () => {
    const [habits, setHabits] = useState<Habit[]>([]);
    const [logs, setLogs] = useState<HabitLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        totalCompletions: 0,
        currentStreak: 0,
        activeHabits: 0,
        monthlyRate: 0,
        growth: 0
    });

    useEffect(() => {
        const fetchAnalyticsData = async () => {
            try {
                // Fetch last 60 days of data for comparison
                const endDate = new Date();
                const startDate = new Date();
                startDate.setDate(startDate.getDate() - 60);
                
                const [h, l] = await Promise.all([
                    habitService.getHabits(),
                    habitService.getLogs(startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0])
                ]);
                setHabits(h);
                setLogs(l);

                // --- CALCULATIONS ---
                const today = new Date();
                const last30DaysDate = new Date();
                last30DaysDate.setDate(today.getDate() - 30);
                const last30DaysStr = last30DaysDate.toISOString().split('T')[0];

                const recentLogs = l.filter(log => log.date >= last30DaysStr && log.completed);
                const previousLogs = l.filter(log => log.date < last30DaysStr && log.completed);

                // 1. Total Completions (Last 30 days)
                const totalCompletions = recentLogs.length;

                // 2. Streak Calculation (Consecutive days with at least 1 completion)
                const activityDates = Array.from(new Set(l.filter(log => log.completed).map(log => log.date))).sort().reverse();
                
                let streak = 0;
                const todayStr = today.toISOString().split('T')[0];
                const yesterday = new Date();
                yesterday.setDate(yesterday.getDate() - 1);
                const yesterdayStr = yesterday.toISOString().split('T')[0];
                
                // Determine start point for streak (Today or Yesterday)
                let checkDate = activityDates.includes(todayStr) ? todayStr : (activityDates.includes(yesterdayStr) ? yesterdayStr : null);
                
                if (checkDate) {
                    streak = 1;
                    let currentCheck = new Date(checkDate);
                    // Prevent infinite loops or excessive checks
                    for (let i = 0; i < 365; i++) {
                        currentCheck.setDate(currentCheck.getDate() - 1);
                        const dateStr = currentCheck.toISOString().split('T')[0];
                        if (activityDates.includes(dateStr)) {
                            streak++;
                        } else {
                            break;
                        }
                    }
                }

                // 3. Monthly Rate & Growth
                const totalHabits = h.length;
                let currentRate = 0;
                let prevRate = 0;

                if (totalHabits > 0) {
                     // Completion Rate = (Completed / (Habits * Days))
                     currentRate = Math.round((recentLogs.length / (totalHabits * 30)) * 100);
                     prevRate = Math.round((previousLogs.length / (totalHabits * 30)) * 100);
                }

                // Cap rate at 100 in case of data anomalies
                currentRate = Math.min(currentRate, 100);
                prevRate = Math.min(prevRate, 100);

                const growth = currentRate - prevRate;

                setStats({
                    totalCompletions,
                    currentStreak: streak,
                    activeHabits: totalHabits,
                    monthlyRate: currentRate,
                    growth
                });

            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };
        fetchAnalyticsData();
    }, []);

    // Calculate Weekly Trend (Last 7 days)
    const trendData = Array.from({ length: 7 }).map((_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (6 - i));
        const dateStr = d.toISOString().split('T')[0];
        
        const completed = logs.filter(l => l.date === dateStr && l.completed).length;
        const total = habits.length;
        const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
        
        return {
            name: d.toLocaleDateString('en-US', { weekday: 'short' }),
            value: percentage
        };
    });

    // Calculate Monthly Trend (Last 30 days)
    const monthlyTrendData = Array.from({ length: 30 }).map((_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (29 - i));
        const dateStr = d.toISOString().split('T')[0];
        
        const completed = logs.filter(l => l.date === dateStr && l.completed).length;
        const total = habits.length;
        const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
        
        return {
            name: d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' }),
            fullDate: dateStr,
            value: percentage
        };
    });

    // Calculate Per-Habit Performance (Ranking)
    // Filter logs to last 30 days for ranking relevance
    const last30DaysStart = new Date();
    last30DaysStart.setDate(last30DaysStart.getDate() - 30);
    const last30DaysStr = last30DaysStart.toISOString().split('T')[0];
    
    const relevantLogs = logs.filter(l => l.date >= last30DaysStr);

    const habitPerformance = habits.map(h => {
        const count = relevantLogs.filter(l => l.habit_id === h.id && l.completed).length;
        return {
            name: h.name,
            count: count
        };
    }).sort((a, b) => b.count - a.count);

    // Calculate Habit Distribution (Pie Chart)
    const habitDistributionData = habits.map(h => {
        const count = relevantLogs.filter(l => l.habit_id === h.id && l.completed).length;
        return {
            name: h.name,
            value: count
        };
    }).filter(item => item.value > 0);

    const COLORS = ['#0ea5e9', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#6366f1'];

    if (loading) return <div className="p-10 text-center text-gray-500">Loading analytics...</div>;

    return (
        <div className="space-y-8 pb-10">
            <h2 className="text-3xl font-bold text-gray-800">Analytics Dashboard</h2>
            
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-6 text-white shadow-lg shadow-blue-500/20">
                    <div className="flex items-center gap-3 mb-2 opacity-90">
                        <TrendingUp size={20} />
                        <span className="font-medium">Total Completions</span>
                    </div>
                    <div className="text-4xl font-bold">{stats.totalCompletions}</div>
                    <div className="text-sm mt-2 opacity-75">In the last 30 days</div>
                </div>

                <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                     <div className="flex items-center gap-3 mb-2 text-gray-500">
                        <Award size={20} className="text-orange-500" />
                        <span className="font-medium">Current Streak</span>
                    </div>
                    <div className="text-4xl font-bold text-gray-800">{stats.currentStreak} <span className="text-lg text-gray-400 font-normal">days</span></div>
                </div>

                <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                     <div className="flex items-center gap-3 mb-2 text-gray-500">
                        <Target size={20} className="text-purple-500" />
                        <span className="font-medium">Active Habits</span>
                    </div>
                    <div className="text-4xl font-bold text-gray-800">{stats.activeHabits}</div>
                </div>

                <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                     <div className="flex items-center gap-3 mb-2 text-gray-500">
                        <Calendar size={20} className="text-green-500" />
                        <span className="font-medium">Monthly Rate</span>
                    </div>
                    <div className="text-4xl font-bold text-gray-800">{stats.monthlyRate}%</div>
                    <div className={`text-sm font-medium mt-1 ${stats.growth >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {stats.growth >= 0 ? '↑' : '↓'} {Math.abs(stats.growth)}% vs last month
                    </div>
                </div>
            </div>

            {/* Row 1: Weekly & Ranking */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Trend Chart */}
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 h-96">
                    <div className="flex items-center gap-2 mb-6">
                        <Activity className="text-blue-500" size={20} />
                        <h3 className="text-lg font-bold text-gray-800">Weekly Focus</h3>
                    </div>
                    <ResponsiveContainer width="100%" height="85%">
                        <AreaChart data={trendData}>
                            <defs>
                                <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
                            <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} domain={[0, 100]} />
                            <Tooltip 
                                contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                                formatter={(value: number) => [`${value}%`, 'Completed']}
                            />
                            <Area type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorValue)" />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
                
                {/* Habit Performance */}
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 h-96">
                    <div className="flex items-center gap-2 mb-6">
                        <Award className="text-yellow-500" size={20} />
                        <h3 className="text-lg font-bold text-gray-800">Consistency Ranking</h3>
                    </div>
                    <ResponsiveContainer width="100%" height="85%">
                        <BarChart data={habitPerformance} layout="vertical" margin={{ left: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
                            <XAxis type="number" hide />
                            <YAxis dataKey="name" type="category" width={100} axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                            <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '8px', border: 'none'}} />
                            <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={20}>
                                {habitPerformance.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={index < 3 ? '#10b981' : '#cbd5e1'} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Row 2: Monthly Trend & Distribution */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Monthly Trend Chart */}
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 h-96">
                     <div className="flex items-center gap-2 mb-6">
                        <TrendingUp className="text-purple-500" size={20} />
                        <h3 className="text-lg font-bold text-gray-800">30-Day Activity Trend</h3>
                    </div>
                    <ResponsiveContainer width="100%" height="85%">
                        <LineChart data={monthlyTrendData}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis 
                                dataKey="name" 
                                axisLine={false} 
                                tickLine={false} 
                                tick={{fill: '#94a3b8', fontSize: 10}} 
                                dy={10} 
                                interval={6}
                            />
                            <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} domain={[0, 100]} />
                            <Tooltip 
                                contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                                labelFormatter={(label, payload) => payload[0]?.payload.fullDate || label}
                                formatter={(value: number) => [`${value}%`, 'Completed']}
                            />
                            <Line 
                                type="monotone" 
                                dataKey="value" 
                                stroke="#8b5cf6" 
                                strokeWidth={3} 
                                dot={false}
                                activeDot={{r: 6, fill: '#8b5cf6', stroke: '#fff', strokeWidth: 2}} 
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                {/* Habit Breakdown Pie Chart */}
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 h-96">
                    <div className="flex items-center gap-2 mb-6">
                        <PieChartIcon className="text-pink-500" size={20} />
                        <h3 className="text-lg font-bold text-gray-800">Completion Distribution</h3>
                    </div>
                    <ResponsiveContainer width="100%" height="85%">
                        <PieChart>
                            <Pie
                                data={habitDistributionData}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={100}
                                paddingAngle={5}
                                dataKey="value"
                            >
                                {habitDistributionData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                            <Legend 
                                verticalAlign="middle" 
                                align="right" 
                                layout="vertical" 
                                iconType="circle"
                                wrapperStyle={{fontSize: '12px', color: '#64748b'}}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
};