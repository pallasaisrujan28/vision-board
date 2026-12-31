import React, { useState, useEffect } from 'react';
import { Plus, X, Trash2, Pencil, Check, Flag, Loader2, Target, ImagePlus } from 'lucide-react';
import { visionGoalService } from '../services/visionGoalService';
import { SummitHero } from '../components/SummitHero';
import { readImage } from '../services/imageService';
import { VisionGoal, VisionGoalInput } from '../types';

const YEAR = 2027;

const EMPTY_GOAL: VisionGoalInput = {
  title: '', description: '', image_url: '', progress: 0,
};

const inputClass = 'w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900/20 text-gray-900 placeholder-gray-400 bg-gray-50 focus:bg-white transition-all';

export const VisionBoard2027: React.FC = () => {
  const [goals, setGoals] = useState<VisionGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<VisionGoalInput | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [openGoal, setOpenGoal] = useState<VisionGoal | null>(null);
  const [goalToDelete, setGoalToDelete] = useState<VisionGoal | null>(null);

  const fetchGoals = async () => {
    setLoading(true);
    setError(null);
    try {
      setGoals(await visionGoalService.getGoals(YEAR));
    } catch (err) {
      console.error(err);
      setError(`Could not load your ${YEAR} goals.`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchGoals(); }, []);

  const openAdd = () => { setError(null); setEditingId(null); setForm({ ...EMPTY_GOAL }); };

  const openEdit = ({ id, title, description, image_url, progress }: VisionGoal) => {
    setError(null);
    setEditingId(id);
    setForm({ title, description, image_url, progress });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || !form.title.trim()) return;
    setSaving(true);
    setError(null);
    const input = { ...form, title: form.title.trim() };
    try {
      if (editingId) {
        const saved = await visionGoalService.updateGoal(editingId, input);
        setGoals(prev => prev.map(g => (g.id === saved.id ? saved : g)));
      } else {
        const saved = await visionGoalService.addGoal(YEAR, input);
        setGoals(prev => [...prev, saved]);
      }
      setForm(null);
    } catch (err) {
      console.error(err);
      setError('Could not save this goal. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const saveProgress = async (id: string, progress: number) => {
    setError(null);
    try {
      const saved = await visionGoalService.updateGoal(id, { progress });
      setGoals(prev => prev.map(g => (g.id === id ? saved : g)));
    } catch (err) {
      console.error(err);
      setError('Could not save that. Please try again.');
      throw err;
    }
  };

  const confirmDelete = async () => {
    if (!goalToDelete) return;
    const { id } = goalToDelete;
    setGoalToDelete(null);
    setError(null);
    try {
      await visionGoalService.deleteGoal(id);
      setGoals(prev => prev.filter(g => g.id !== id));
    } catch (err) {
      console.error(err);
      setError('Could not remove this goal. Please try again.');
    }
  };

  const doneCount = goals.filter(g => g.progress >= 100).length;

  return (
    <div className="space-y-6">
      {error && !form && (
        <div role="alert" className="bg-red-50 border border-red-200 text-red-800 rounded-xl px-4 py-3 flex items-center justify-between gap-4">
          <span>{error}</span>
          <button onClick={fetchGoals} className="font-semibold underline">Reload</button>
        </div>
      )}

      {/* The frame: summit on top, goals on the rock face, the promise at the base */}
      <div className="rounded-2xl overflow-hidden border-[10px] border-[#150a0e] shadow-2xl bg-[#241318]">
        <SummitHero year={YEAR}>
          <div className="flex flex-col items-start gap-4">
            <button onClick={openAdd} className="bg-[#ffc53d] hover:bg-[#ffd368] text-[#150a0e] px-5 py-3 rounded-lg transition-colors flex items-center gap-2 font-bold">
              <Plus size={20} /> Pin New Goal
            </button>
            {goals.length > 0 && (
              <p className="text-white font-semibold">{doneCount} of {goals.length} done</p>
            )}
          </div>
        </SummitHero>

        <div className="p-5 sm:p-8 min-h-[20rem]">
          {loading ? (
            <div className="h-64 flex flex-col items-center justify-center text-white">
              <Loader2 className="animate-spin mb-3" size={40} />
              Loading your {YEAR} goals...
            </div>
          ) : goals.length === 0 ? (
            !error && (
              <div className="h-64 flex flex-col items-center justify-center text-center text-white">
                <Flag size={44} className="mb-4 text-[#ffc53d]" />
                <p className="text-2xl font-bold">Your climb starts here</p>
                <p className="mt-1 text-white/80">Pin the first goal you are going to win in {YEAR}.</p>
              </div>
            )
          ) : (
            <div className="goal-grid">
              {goals.map(goal => (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  onProgress={saveProgress}
                  onOpen={() => setOpenGoal(goal)}
                  onEdit={() => openEdit(goal)}
                  onDelete={() => setGoalToDelete(goal)}
                />
              ))}
            </div>
          )}
        </div>

        <p className="font-display uppercase text-center text-[#150a0e] bg-[#ffc53d] text-2xl sm:text-4xl px-4 py-5">This is the beginning of my best</p>
      </div>

      {form && (
        <Modal title={editingId ? 'Edit goal' : `New ${YEAR} goal`} onClose={() => setForm(null)}>
          <form onSubmit={handleSave} className="space-y-4">
            <label className="block text-sm font-bold text-gray-700">What is your goal?
              <input autoFocus required className={`${inputClass} mt-2 font-normal`} value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Run a half marathon" />
            </label>
            <label className="block text-sm font-bold text-gray-700">Why do you want this?
              <textarea className={`${inputClass} mt-2 font-normal h-40`} value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Write it up in your own words: why it matters, what done looks like, your first step..." />
            </label>
            <PicturePicker value={form.image_url} onChange={image_url => setForm(prev => prev && { ...prev, image_url })} />
            {error && <p role="alert" className="text-red-700 font-medium">{error}</p>}
            <button disabled={saving} className="w-full bg-gray-900 text-white font-bold py-4 rounded-xl hover:bg-black transition-colors disabled:opacity-60">
              {saving ? 'Saving...' : editingId ? 'Save changes' : 'Pin to Board'}
            </button>
          </form>
        </Modal>
      )}

      {openGoal && (
        <Modal title={openGoal.title} onClose={() => setOpenGoal(null)} closeOnBackdrop>
          <p className="text-gray-800 text-lg leading-relaxed whitespace-pre-line break-words">
            {openGoal.description || 'You have not written anything for this goal yet. Use the pencil on the card to add it.'}
          </p>
        </Modal>
      )}

      {goalToDelete && (
        <Modal title="Unpin goal?" onClose={() => setGoalToDelete(null)}>
          <p className="text-gray-700 mb-6">"{goalToDelete.title}" will be permanently removed.</p>
          <div className="flex gap-3">
            <button onClick={() => setGoalToDelete(null)} className="flex-1 py-3 rounded-xl font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors">Cancel</button>
            <button onClick={confirmDelete} className="flex-1 py-3 rounded-xl font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors">Unpin</button>
          </div>
        </Modal>
      )}
    </div>
  );
};

interface GoalCardProps {
  goal: VisionGoal;
  onProgress: (id: string, progress: number) => Promise<void>;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

const GoalCard: React.FC<GoalCardProps> = ({ goal, onProgress, onOpen, onEdit, onDelete }) => {
  const [imageFailed, setImageFailed] = useState(false);
  const done = goal.progress >= 100;

  useEffect(() => { setImageFailed(false); }, [goal.image_url]);

  // The board shows the error message if saving fails.
  const toggleDone = () => { onProgress(goal.id, done ? 0 : 100).catch(() => {}); };

  return (
    <article className={`goal-card relative bg-white rounded-lg p-4 sm:p-5 shadow-xl ${done ? 'ring-4 ring-green-500' : ''}`}>
      {done && (
        <div role="img" aria-label="Done" className="tick-in absolute -top-4 -right-3 z-10 w-12 h-12 rounded-full bg-green-600 border-4 border-white shadow-lg flex items-center justify-center text-white">
          <Check size={26} strokeWidth={4} />
        </div>
      )}

      <div className="flex flex-col gap-4">
        <button onClick={onOpen} aria-haspopup="dialog" className="group flex flex-col gap-4 w-full text-left rounded-md focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-gray-900">
          {goal.image_url && !imageFailed
            ? <img src={goal.image_url} alt="" onError={() => setImageFailed(true)} className="block w-full h-auto rounded-md group-hover:opacity-90 transition-opacity" />
            : <span className="w-full aspect-[4/3] rounded-md bg-gray-100 flex items-center justify-center"><Target size={48} className="text-gray-400" /></span>}
          <span className="text-xl font-bold text-gray-900 leading-tight break-words max-w-full group-hover:underline" style={{ textWrap: 'balance' } as React.CSSProperties}>{goal.title}</span>
        </button>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={toggleDone}
            aria-pressed={done}
            className={`flex-[1_1_9.5rem] whitespace-nowrap py-3 rounded-lg font-bold flex items-center justify-center gap-2 transition-colors ${done ? 'bg-green-100 text-green-900 hover:bg-green-200' : 'bg-green-700 text-white hover:bg-green-800'}`}
          >
            {done ? <>Done <span className="font-normal underline">Undo</span></> : <><Check size={18} /> Mark as done</>}
          </button>
          <button onClick={onEdit} aria-label={`Edit ${goal.title}`} className="p-3 rounded-lg text-gray-600 bg-gray-100 hover:bg-gray-200"><Pencil size={18} /></button>
          <button onClick={onDelete} aria-label={`Unpin ${goal.title}`} className="p-3 rounded-lg text-gray-600 bg-gray-100 hover:bg-red-100 hover:text-red-700"><Trash2 size={18} /></button>
        </div>
      </div>
    </article>
  );
};

const PicturePicker: React.FC<{ value: string; onChange: (value: string) => void }> = ({ value, onChange }) => {
  const [dragging, setDragging] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const useFile = async (file?: File) => {
    if (!file) return;
    setProblem(null);
    try {
      onChange(await readImage(file));
    } catch (err: any) {
      setProblem(err.message);
    }
  };

  return (
    <div>
      <p className="text-sm font-bold text-gray-700 mb-2">Picture (optional)</p>
      {value ? (
        <div className="relative">
          <img src={value} alt="Your chosen picture" className="w-full max-h-72 object-contain rounded-xl border border-gray-200 bg-gray-50" />
          <button type="button" onClick={() => onChange('')} className="absolute top-2 right-2 bg-white text-gray-900 text-sm font-semibold px-3 py-2 rounded-lg shadow hover:bg-gray-100">Remove</button>
        </div>
      ) : (
        <label
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => { e.preventDefault(); setDragging(false); useFile(e.dataTransfer.files[0]); }}
          className={`flex flex-col items-center justify-center h-36 rounded-xl border-2 border-dashed cursor-pointer text-gray-600 focus-within:ring-2 focus-within:ring-gray-900/20 ${dragging ? 'border-gray-900 bg-gray-100' : 'border-gray-300 bg-gray-50 hover:bg-gray-100'}`}
        >
          <ImagePlus size={28} className="mb-2" />
          <span className="font-semibold text-gray-900">Upload a picture</span>
          <span className="text-sm">or drop one here</span>
          <input type="file" accept="image/*" className="sr-only" onChange={e => { useFile(e.target.files?.[0]); e.target.value = ''; }} />
        </label>
      )}
      {problem && <p role="alert" className="text-red-700 text-sm font-medium mt-2">{problem}</p>}
    </div>
  );
};

const Modal: React.FC<{ title: string; onClose: () => void; closeOnBackdrop?: boolean; children: React.ReactNode }> = ({ title, onClose, closeOnBackdrop, children }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div onClick={e => { if (closeOnBackdrop && e.target === e.currentTarget) onClose(); }} className="fixed inset-0 !mt-0 bg-black/60 z-[110] flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" aria-label={title} className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-full overflow-y-auto">
        <div className="p-6 border-b border-gray-100 flex justify-between items-start gap-4">
          <h3 className="font-bold text-xl text-gray-900 min-w-0 break-words">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="text-gray-500 hover:text-gray-900"><X size={24} /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};
