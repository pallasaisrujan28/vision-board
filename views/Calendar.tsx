import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CalendarProps {
  onDateClick: (date: string) => void;
}

export const Calendar: React.FC<CalendarProps> = ({ onDateClick }) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const renderDays = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const totalDays = daysInMonth(year, month);
    const startDay = firstDayOfMonth(year, month); // 0 = Sun
    
    // Adjust for Mon start if desired, but std calendar usually Sun. Let's do Mon start for consistency with weekly view
    // Mon = 1 ... Sun = 0.
    // To make Mon first col:
    const adjustedStartDay = startDay === 0 ? 6 : startDay - 1;

    const days = [];
    // Empty cells
    for (let i = 0; i < adjustedStartDay; i++) {
      days.push(<div key={`empty-${i}`} className="h-32 bg-gray-50/50 border border-gray-100"></div>);
    }

    // Days
    for (let d = 1; d <= totalDays; d++) {
      const dateObj = new Date(year, month, d);
      const dateStr = dateObj.toISOString().split('T')[0];
      const isToday = new Date().toDateString() === dateObj.toDateString();

      days.push(
        <div 
          key={d} 
          onClick={() => onDateClick(dateStr)}
          className={`h-32 border border-gray-100 p-2 cursor-pointer transition-colors hover:bg-blue-50/50 group relative bg-white`}
        >
          <div className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-medium mb-1 ${
            isToday ? 'bg-blue-600 text-white' : 'text-gray-700'
          }`}>
            {d}
          </div>
          <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 text-xs text-blue-500 font-medium">
            Open Journal
          </div>
        </div>
      );
    }
    return days;
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="p-6 border-b border-gray-100 flex items-center justify-between">
         <h2 className="text-2xl font-bold text-gray-800">
           {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
         </h2>
         <div className="flex gap-2">
            <button onClick={handlePrevMonth} className="p-2 hover:bg-gray-100 rounded-lg text-gray-600"><ChevronLeft/></button>
            <button onClick={handleNextMonth} className="p-2 hover:bg-gray-100 rounded-lg text-gray-600"><ChevronRight/></button>
         </div>
      </div>
      
      <div className="grid grid-cols-7 text-center bg-gray-50 border-b border-gray-100">
         {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
           <div key={day} className="py-3 text-sm font-semibold text-gray-500 uppercase tracking-wide">
             {day}
           </div>
         ))}
      </div>
      
      <div className="grid grid-cols-7 bg-gray-100 gap-px border-l border-t border-gray-100">
        {renderDays()}
      </div>
    </div>
  );
};
