import React, { useState, useEffect } from 'react';
import { Plus, X, Trash2, Pin, AlertTriangle, Loader2 } from 'lucide-react';
import { habitService } from '../services/habitService';
import { VisionBoardItem } from '../types';
import { supabase } from '../supabaseClient';

export const VisionBoard: React.FC = () => {
  const [items, setItems] = useState<VisionBoardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);
  const [newItem, setNewItem] = useState({ title: '', description: '', image_url: '' });

  const fetchItems = async () => {
    try {
      setLoading(true);
      setLoadFailed(false);
      const data = await habitService.getVisionBoard();
      setItems(data);
    } catch (error) {
      console.error(error);
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const handleAdd = async () => {
    if (!newItem.title || !newItem.image_url) return;
    const user = (await supabase.auth.getUser()).data.user;
    if (!user) return;

    try {
      await habitService.addVisionItem({
        user_id: user.id,
        ...newItem
      });
      setShowModal(false);
      setNewItem({ title: '', description: '', image_url: '' });
      fetchItems();
    } catch (error) {
      console.error(error);
    }
  };

  const handleDeleteClick = (e: React.MouseEvent, id: string) => {
    e.stopPropagation(); 
    e.preventDefault();
    setItemToDelete(id);
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    try {
        await habitService.deleteVisionItem(itemToDelete);
        setItemToDelete(null);
        fetchItems();
    } catch (error) {
        console.error("Failed to delete vision item", error);
        alert("Could not delete item. Please try again.");
    }
  };

  return (
    <div className="h-[calc(100vh-100px)] rounded-3xl p-4 md:p-8 relative overflow-hidden shadow-2xl flex flex-col">
      {/* Corkboard Background */}
      <div 
        className="absolute inset-0 z-0"
        style={{
            backgroundColor: '#c1a57b',
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%239c825a' fill-opacity='0.2' fill-rule='evenodd'%3E%3Cpath d='M0 38.59l2.83-2.83 1.41 1.41L1.41 40H0v-1.41zM0 1.4l2.83 2.83 1.41-1.41L1.41 0H0v1.41zM38.59 40l-2.83-2.83 1.41-1.41L40 38.59V40h-1.41zM40 1.41l-2.83 2.83-1.41-1.41L38.59 0H40v1.41zM20 18.6l2.83-2.83 1.41 1.41L21.41 20l2.83 2.83-1.41 1.41L20 21.41l-2.83 2.83-1.41-1.41L18.59 20l-2.83-2.83 1.41-1.41L20 18.59z'/%3E%3C/g%3E%3C/svg%3E")`,
            boxShadow: 'inset 0 0 80px rgba(0,0,0,0.4)'
        }}
      />

      <div className="relative z-10 flex flex-col h-full">
        <div className="flex flex-wrap gap-4 justify-between items-center mb-10 flex-shrink-0">
            <div className="bg-white/90 backdrop-blur-sm p-4 rounded-xl shadow-lg border border-amber-900/10 transform -rotate-1">
                <h2 className="text-4xl font-extrabold text-gray-800 tracking-tight">VISION BOARD</h2>
                <p className="text-amber-900/60 font-bold font-serif italic mt-1">Dream it. Believe it. Achieve it.</p>
            </div>
            <button 
            onClick={() => setShowModal(true)}
            className="bg-gray-800 hover:bg-black text-white px-6 py-4 rounded-xl shadow-2xl hover:shadow-gray-900/40 transition-all transform hover:-translate-y-1 flex items-center gap-2 font-bold"
            >
            <Plus size={24} /> Pin New Goal
            </button>
        </div>

        {/* Scrollable Area for Pins */}
        <div className="flex-1 overflow-y-auto custom-scrollbar pt-4 pr-4 -mr-4 pb-8">
            {loading ? (
                <div className="h-full flex flex-col items-center justify-center">
                    <Loader2 className="animate-spin text-white mb-4" size={48} />
                    <p className="text-white font-medium text-lg text-shadow">Loading your dreams...</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-10">
                    {items.map((item, index) => {
                        const rotate = index % 3 === 0 ? 'rotate-2' : (index % 3 === 1 ? '-rotate-1' : 'rotate-0');
                        
                        return (
                            <div 
                                key={item.id} 
                                className={`relative group bg-white p-4 pb-12 shadow-[0_10px_20px_rgba(0,0,0,0.2)] transition-all duration-300 hover:scale-105 hover:shadow-[0_20px_40px_rgba(0,0,0,0.3)] hover:z-20 transform ${rotate}`}
                            >
                                {/* Realistic Pin */}
                                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 z-20 drop-shadow-md">
                                    <div className="w-4 h-4 rounded-full bg-red-600 border border-red-800 inset-shadow"></div>
                                    <div className="w-0.5 h-3 bg-gray-400 mx-auto opacity-80"></div>
                                </div>

                                {/* Image Container */}
                                <div className="relative aspect-[4/5] bg-gray-100 mb-4 overflow-hidden shadow-inner cursor-default">
                                    <img src={item.image_url} alt={item.title} className="w-full h-full object-cover" />
                                    
                                    {/* Hover Overlay with Description */}
                                    <div className="absolute inset-0 bg-black/80 text-white p-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-center items-center">
                                        <div className="max-h-full w-full overflow-y-auto custom-scrollbar px-2">
                                            <p className="text-base leading-relaxed font-medium text-center">{item.description}</p>
                                        </div>
                                    </div>
                                    
                                    {/* Delete Button (Always visible on top right) */}
                                    <button 
                                        onClick={(e) => handleDeleteClick(e, item.id)}
                                        className="absolute top-2 right-2 bg-white/90 hover:bg-red-500 text-gray-600 hover:text-white p-2 rounded-full shadow-md transition-all duration-200 z-50 cursor-pointer"
                                        title="Remove Pin"
                                        type="button"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>

                                {/* Title */}
                                <div className="text-center">
                                    <h3 className="text-2xl text-gray-800 font-serif leading-tight">{item.title}</h3>
                                </div>
                            </div>
                        );
                    })}
                    
                    {/* Empty State - Only show if NOT loading and NO items */}
                    {items.length === 0 && (
                        <div className="col-span-full h-96 flex flex-col items-center justify-center text-white/80 border-4 border-dashed border-white/30 rounded-3xl bg-black/10 backdrop-blur-sm">
                            <Pin size={64} className="mb-4 text-white" />
                            <p className="text-3xl font-bold text-white drop-shadow-md">{loadFailed ? 'Could not load your board.' : 'Your board is empty.'}</p>
                            <p className="text-xl text-white/90 mt-2 font-medium drop-shadow-sm">{loadFailed ? 'Your goals are not deleted. Refresh to try again.' : 'Start pinning your dreams!'}</p>
                        </div>
                    )}
                </div>
            )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fade-in transform scale-100">
             <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                <h3 className="font-bold text-xl text-gray-800">New Vision Card</h3>
                <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 transition-colors"><X size={24}/></button>
             </div>
             <div className="p-6 space-y-4">
                <div>
                   <label className="block text-sm font-bold text-gray-700 mb-2">What is your goal?</label>
                   <input 
                     className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900/20 text-gray-900 placeholder-gray-400 bg-gray-50 focus:bg-white transition-all"
                     value={newItem.title}
                     onChange={e => setNewItem({...newItem, title: e.target.value})}
                     placeholder="e.g. Financial Freedom"
                   />
                </div>
                <div>
                   <label className="block text-sm font-bold text-gray-700 mb-2">Why do you want this?</label>
                   <textarea 
                     className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900/20 resize-none h-32 text-gray-900 placeholder-gray-400 bg-gray-50 focus:bg-white transition-all"
                     value={newItem.description}
                     onChange={e => setNewItem({...newItem, description: e.target.value})}
                     placeholder="Describe your motivation..."
                   />
                </div>
                <div>
                   <label className="block text-sm font-bold text-gray-700 mb-2">Visualization Image</label>
                   <input 
                     className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900/20 text-gray-900 placeholder-gray-400 bg-gray-50 focus:bg-white transition-all"
                     value={newItem.image_url}
                     onChange={e => setNewItem({...newItem, image_url: e.target.value})}
                     placeholder="https://example.com/image.jpg"
                   />
                </div>
                <div className="pt-2">
                    <button 
                    onClick={handleAdd}
                    className="w-full bg-gray-900 text-white font-bold py-4 rounded-xl hover:bg-black transition-all shadow-lg hover:shadow-xl transform active:scale-95"
                    >
                    Pin to Board
                    </button>
                </div>
             </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {itemToDelete && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 animate-fade-in transform transition-all scale-100">
             <div className="flex items-center gap-3 mb-4 text-red-600">
                 <div className="bg-red-100 p-2 rounded-full">
                    <AlertTriangle size={24} />
                 </div>
                 <h3 className="text-xl font-bold text-gray-900">Unpin Goal?</h3>
             </div>
             <p className="text-gray-600 mb-6">
                 Are you sure you want to remove this goal from your vision board?
             </p>
             <div className="flex gap-3">
               <button 
                 onClick={() => setItemToDelete(null)}
                 className="flex-1 py-3 rounded-xl font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
               >
                 Cancel
               </button>
               <button 
                 onClick={confirmDelete}
                 className="flex-1 py-3 rounded-xl font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors shadow-lg shadow-red-600/20"
               >
                 Unpin
               </button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};