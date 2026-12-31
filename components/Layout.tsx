import React, { useState } from 'react';
import { Target, Pin, LogOut, Menu, ChevronLeft } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { User } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  user: User | null;
  currentView: string;
  onNavigate: (view: string) => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, user, currentView, onNavigate }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const navItems = [
    { id: 'vision2027', label: 'Vision 2027', icon: Target },
    { id: 'vision2026', label: 'Vision 2026', icon: Pin },
  ];

  return (
    <div className="min-h-screen md:flex bg-gray-50 text-gray-900 font-sans">
      {/* Phone menu */}
      <header className="md:hidden sticky top-0 z-50 bg-white border-b border-gray-200 flex items-center gap-1 px-2 py-2">
        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            aria-current={currentView === item.id ? 'page' : undefined}
            className={`flex-1 py-3 rounded-lg text-sm font-semibold ${currentView === item.id ? 'bg-blue-50 text-blue-700' : 'text-gray-700'}`}
          >
            {item.label}
          </button>
        ))}
        <button onClick={handleLogout} aria-label="Sign out" className="p-3 rounded-lg text-red-600"><LogOut size={20} /></button>
      </header>

      {/* Sidebar */}
      <aside 
        className={`bg-white border-r border-gray-200 fixed inset-y-0 left-0 z-50 transition-all duration-300 ease-in-out hidden md:flex flex-col ${
          isSidebarOpen ? 'w-[280px]' : 'w-20'
        }`}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-gray-100">
          {isSidebarOpen && <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-teal-500">ViSioN</span>}
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
          >
            {isSidebarOpen ? <ChevronLeft size={20} /> : <Menu size={20} />}
          </button>
        </div>

        <nav className="flex-1 py-6 px-3 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                  isActive 
                    ? 'bg-blue-50 text-blue-600 font-medium shadow-sm' 
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <Icon size={24} className={isActive ? 'text-blue-600' : 'text-gray-400 group-hover:text-gray-600'} />
                {isSidebarOpen && <span className="whitespace-nowrap">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-100">
          <button
            onClick={handleLogout}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-600 hover:bg-red-50 transition-colors ${
              !isSidebarOpen && 'justify-center'
            }`}
          >
            <LogOut size={24} />
            {isSidebarOpen && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main 
        className={`flex-1 min-w-0 transition-all duration-300 ${
          isSidebarOpen ? 'md:ml-[280px]' : 'md:ml-20'
        }`}
      >
        <div className="p-3 sm:p-5 md:p-8 max-w-7xl mx-auto animate-fade-in">
          {children}
        </div>
      </main>
    </div>
  );
};