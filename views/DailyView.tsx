import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Save, Upload, Check, Camera, Plus, Trash2, ImageIcon } from 'lucide-react';
import { habitService } from '../services/habitService';
import { Habit, HabitLog } from '../types';
import { supabase } from '../supabaseClient';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

interface DailyViewProps {
  dateStr: string;
  onBack: () => void;
}

export const DailyView: React.FC<DailyViewProps> = ({ dateStr, onBack }) => {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<HabitLog[]>([]);
  const [journal, setJournal] = useState<string>('');
  const [images, setImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [loading, setLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Date Formatting
  const dateObj = new Date(dateStr);
  const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'long' });
  const fullDate = dateObj.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [fetchedHabits, fetchedLogs, fetchedJournal] = await Promise.all([
        habitService.getHabits(),
        habitService.getLogs(dateStr, dateStr),
        habitService.getJournalEntry(dateStr)
      ]);

      setHabits(fetchedHabits);
      setLogs(fetchedLogs);
      if (fetchedJournal) {
        setJournal(fetchedJournal.note || '');
        setImages(fetchedJournal.images || []);
      } else {
        setJournal('');
        setImages([]);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [dateStr]);

  const handleToggle = async (habitId: string) => {
      const log = logs.find(l => l.habit_id === habitId);
      const isCompleted = !!log?.completed;
      const user = (await supabase.auth.getUser()).data.user;
      if(!user) return;

      // Optimistic Update
      let newLogs = [...logs];
      if(log) {
          const index = newLogs.findIndex(l => l.id === log.id);
          newLogs[index] = { ...log, completed: !isCompleted };
      } else {
          newLogs.push({ id: 'temp-' + Date.now(), user_id: user.id, habit_id: habitId, date: dateStr, completed: true });
      }
      setLogs(newLogs);

      try {
        await habitService.toggleLog(habitId, dateStr, isCompleted, user.id);
        fetchData(); // Sync real ID
      } catch (error) {
        console.error("Error toggling habit", error);
        setLogs(logs); // Revert on error
      }
  };

  const handleSave = async () => {
      try {
          const user = (await supabase.auth.getUser()).data.user;
          if(!user) return;
          await habitService.saveJournalEntry({
              date: dateStr,
              note: journal,
              images
          });
          alert('Entry saved successfully!');
      } catch (error) {
          console.error(error);
          alert('Error saving entry');
      }
  };

  const handleAddImageUrl = () => {
      if(imageUrlInput) {
          setImages([...images, imageUrlInput]);
          setImageUrlInput('');
      }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      try {
        const compressedImage = await processImageFile(file);
        setImages([...images, compressedImage]);
      } catch (error) {
        console.error("Error processing image:", error);
        alert("Failed to upload image. Please try again.");
      }
      if(fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const processImageFile = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1024;
          const MAX_HEIGHT = 1024;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.7)); 
        };
        img.onerror = (err) => reject(err);
      };
      reader.onerror = (err) => reject(err);
    });
  };

  // Stats
  const completedCount = logs.filter(l => l.completed).length;
  const totalHabits = habits.length;
  const percentage = totalHabits > 0 ? Math.round((completedCount / totalHabits) * 100) : 0;
  
  // Dynamic Color Logic
  const getProgressColor = (percent: number) => {
      if (percent < 30) return '#ef4444'; // Red-500 (<30%)
      if (percent < 70) return '#f97316'; // Orange-500 (30-70%)
      return '#22c55e'; // Green-500 (>70%)
  };
  const currentColor = getProgressColor(percentage);

  const pieData = [
      { name: 'Completed', value: percentage }, 
      { name: 'Remaining', value: 100 - percentage } 
  ];

  return (
    <div className="space-y-4 max-w-6xl mx-auto pb-4 h-[calc(100vh-100px)] flex flex-col">
      <div className="flex justify-between items-center mb-2 flex-shrink-0">
        <button onClick={onBack} className="flex items-center text-gray-600 hover:text-gray-900 transition-colors font-medium group">
          <ArrowLeft size={20} className="mr-2 group-hover:-translate-x-1 transition-transform"/> Back to Calendar
        </button>
        <button onClick={handleSave} className="bg-gray-900 hover:bg-black text-white px-5 py-2 rounded-xl font-bold flex items-center gap-2 shadow-lg hover:shadow-xl transition-all text-sm">
            <Save size={16} /> Save
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-6 flex-1 min-h-0">
         {/* Left Column: Daily Summary & Progress */}
         <div className="md:col-span-2 bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex flex-col items-center justify-center text-center overflow-hidden">
             <h2 className="text-2xl font-bold text-gray-800 mb-0.5">{dayName}</h2>
             <p className="text-gray-500 font-medium mb-6 text-sm">{fullDate}</p>
             
             {/* Enlarged Chart Container */}
             <div className="w-48 h-48 relative mb-4">
                 <ResponsiveContainer>
                     <PieChart>
                         <Pie
                           data={pieData}
                           innerRadius={65}
                           outerRadius={85}
                           startAngle={90}
                           endAngle={-270}
                           dataKey="value"
                           stroke="none"
                           cornerRadius={8}
                           paddingAngle={3}
                         >
                             <Cell fill={currentColor} />
                             <Cell fill="#f1f5f9" />
                         </Pie>
                     </PieChart>
                 </ResponsiveContainer>
                 <div className="absolute inset-0 flex flex-col items-center justify-center">
                     <span className="text-4xl font-bold text-gray-800" style={{ color: currentColor }}>{percentage}%</span>
                     <span className="text-xs text-gray-400 font-bold uppercase tracking-wider mt-1">Done</span>
                 </div>
             </div>
             
             <div className="flex gap-6 text-center mt-2">
                 <div className="bg-gray-50 rounded-xl px-4 py-2">
                     <span className="block text-xl font-bold text-gray-800">{completedCount}</span>
                     <span className="text-[10px] text-gray-500 uppercase font-bold">Done</span>
                 </div>
                 <div className="bg-gray-50 rounded-xl px-4 py-2">
                     <span className="block text-xl font-bold text-gray-800">{totalHabits - completedCount}</span>
                     <span className="text-[10px] text-gray-500 uppercase font-bold">Left</span>
                 </div>
             </div>
         </div>

         {/* Right Column: Checklist - SCROLLABLE */}
         <div className="md:col-span-3 bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex flex-col overflow-hidden">
             <div className="flex items-center justify-between mb-4 flex-shrink-0">
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                    <Check className="text-gray-400" size={20} /> Daily Checklist
                </h3>
             </div>
             
             <div className="grid grid-cols-1 gap-2 overflow-y-auto custom-scrollbar pr-2 flex-1">
                 {habits.map(habit => {
                     const isCompleted = !!logs.find(l => l.habit_id === habit.id && l.completed);
                     return (
                         <div key={habit.id} 
                              onClick={() => handleToggle(habit.id)}
                              className={`flex items-center p-3 rounded-xl border transition-all cursor-pointer group ${isCompleted ? 'bg-gray-50 border-gray-100' : 'bg-white border-gray-200 hover:border-blue-300 hover:shadow-sm'}`}>
                             
                             {/* Smaller Checkbox */}
                             <div className={`w-3.5 h-3.5 rounded mr-3 flex-shrink-0 flex items-center justify-center transition-all duration-300 ${isCompleted ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-300 group-hover:bg-gray-200'}`}>
                                 {isCompleted && <Check size={8} strokeWidth={4} />}
                             </div>
                             
                             <div className="flex-1">
                                 <span className={`text-sm font-medium transition-colors ${isCompleted ? 'text-gray-400 line-through decoration-2 decoration-gray-300' : 'text-gray-800'}`}>
                                    {habit.name}
                                 </span>
                             </div>
                         </div>
                     )
                 })}
                 {habits.length === 0 && (
                     <div className="text-center py-10 text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                         <p className="text-sm">No habits scheduled.</p>
                     </div>
                 )}
             </div>
         </div>
      </div>

      {/* Bottom Section: Journal & Photos - Fixed Height Container */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-64 flex-shrink-0">
         {/* Journal Card */}
         <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 flex flex-col">
             <h3 className="text-lg font-bold text-gray-800 mb-3 flex-shrink-0">Daily Note</h3>
             <div className="flex-1">
                <textarea 
                   className="w-full h-full p-4 rounded-xl bg-gray-50 border-0 focus:ring-2 focus:ring-gray-200 resize-none text-gray-900 placeholder-gray-400 text-base leading-relaxed shadow-inner custom-scrollbar"
                   placeholder="How was your day? What are you grateful for?"
                   value={journal}
                   onChange={(e) => setJournal(e.target.value)}
                ></textarea>
             </div>
         </div>

         {/* Photo Memories Card */}
         <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 flex flex-col overflow-hidden">
             <div className="flex items-center justify-between mb-3 flex-shrink-0">
                 <h3 className="text-lg font-bold text-gray-800">Photo Memories</h3>
                 <span className="text-[10px] font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">{images.length} Photos</span>
             </div>
             
             <div className="space-y-3 flex-1 flex flex-col min-h-0">
                 <div className="flex gap-2 flex-shrink-0">
                     <button 
                       onClick={() => fileInputRef.current?.click()} 
                       className="flex-1 py-2 px-3 bg-gray-900 text-white rounded-xl hover:bg-black transition-colors flex items-center justify-center gap-2 font-bold shadow-lg shadow-gray-200 text-sm"
                     >
                         <Camera size={16} />
                         <span>Upload</span>
                     </button>
                     <input 
                       type="file" 
                       ref={fileInputRef} 
                       onChange={handleFileSelect} 
                       accept="image/*" 
                       className="hidden" 
                     />
                 </div>
                 
                 <div className="flex gap-2 flex-shrink-0">
                     <div className="relative flex-1">
                        <ImageIcon className="absolute left-3 top-2.5 text-gray-400" size={16} />
                        <input 
                          type="text" 
                          className="w-full pl-9 pr-3 py-2 rounded-xl bg-gray-50 border-0 text-sm text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-gray-200"
                          placeholder="Paste URL..."
                          value={imageUrlInput}
                          onChange={(e) => setImageUrlInput(e.target.value)}
                        />
                     </div>
                     <button onClick={handleAddImageUrl} className="p-2 bg-gray-100 hover:bg-gray-200 rounded-xl text-gray-600 transition-colors">
                        <Plus size={18} />
                     </button>
                 </div>

                 {/* Image Grid - Scrollable */}
                 <div className="grid grid-cols-3 gap-2 mt-2 overflow-y-auto pr-1 custom-scrollbar flex-1">
                     {images.length > 0 ? images.map((img, i) => (
                         <div key={i} className="aspect-square rounded-xl overflow-hidden bg-gray-100 relative group border border-gray-200 shadow-sm cursor-pointer h-full">
                             <img src={img} alt={`Memory ${i}`} className="w-full h-full object-cover" />
                             {/* Persistent Delete Button */}
                             <button 
                               onClick={(e) => { 
                                 e.stopPropagation(); 
                                 setImages(images.filter((_, idx) => idx !== i)); 
                               }}
                               className="absolute top-1 right-1 bg-black/50 hover:bg-red-600 text-white p-1 rounded-full backdrop-blur-sm transition-colors"
                               type="button"
                             >
                                 <Trash2 size={12} />
                             </button>
                         </div>
                     )) : (
                         <div className="col-span-3 py-4 text-center text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-200 h-full flex flex-col justify-center">
                             <ImageIcon className="mx-auto mb-1 opacity-30" size={24} />
                             <p className="text-xs font-medium">Capture your moments</p>
                         </div>
                     )}
                 </div>
             </div>
         </div>
      </div>
    </div>
  );
};