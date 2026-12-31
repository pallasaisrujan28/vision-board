import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { User } from './types';
import { Auth } from './views/Auth';
import { Layout } from './components/Layout';
import { VisionBoard } from './views/VisionBoard';
import { VisionBoard2027 } from './views/VisionBoard2027';

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState('vision2027');

  useEffect(() => {
    const initSession = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        setUser(data.session?.user as User ?? null);
      } catch (err) {
        console.error("Failed to fetch session:", err);
      } finally {
        setLoading(false);
      }
    };

    initSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user as User ?? null);
      // Ensure loading is turned off if auth state changes (e.g. after login)
      setLoading(false); 
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  return (
    <Layout user={user} currentView={currentView} onNavigate={setCurrentView}>
        {currentView === 'vision2026' ? <VisionBoard /> : <VisionBoard2027 />}
    </Layout>
  );
}

export default App;
