import React, { useState, useEffect } from 'react';
import { Plus, X, Trash2, Pencil, Check, Flag, Loader2, CalendarDays, Target, ImagePlus } from 'lucide-react';
import { visionGoalService } from '../services/visionGoalService';
import { SummitHero } from '../components/SummitHero';
import { readImage } from '../services/imageService';
import { VisionGoal, VisionGoalInput } from '../types';

const YEAR = 2027;

type Status = 'Not started' | 'In progress' | 'Done';
const FILTERS: ('All' | Status)[] = ['All', 'Not started', 'In progress', 'Done'];

const STATUS_STYLE: Record<Status, string> = {
  'Not started': 'bg-gray-100 text-gray-700',
  'In progress': 'bg-blue-100 text-blue-800',
  'Done': 'bg-green-100 text-green-800',
};

const EMPTY_GOAL: VisionGoalInput = {
  title: '', description: '', image_url: '', target_date: `${YEAR}-12-31`, progress: 0,
};

const getStatus = (progress: number): Status =>
  progress >= 100 ? 'Done' : progress > 0 ? 'In progress' : 'Not started';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const formatDate = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

const inputClass = 'w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-900/20 text-gray-900 placeholder-gray-400 bg-gray-50 focus:bg-white transition-all';

export const VisionBoard2027: React.FC = () => {
  const [goals, setGoals] = useState<VisionGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'All' | Status>('All');
  const [form, setForm] = useState<VisionGoalInput | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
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

  const openEdit = ({ id, title, description, image_url, target_date, progress }: VisionGoal) => {
    setError(null);
    setEditingId(id);
    setForm({ title, description, image_url, target_date, progress });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || !form.title.trim()) return;
    setSaving(true);
    setError(null);
    const input = { ...form, title: form.title.trim(), target_date: form.target_date || null };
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
      setError('Could not save your progress. Please try again.');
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

  const doneCount = goals.filter(g => getStatus(g.progress) === 'Done').length;
  const average = goals.length ? Math.round(goals.reduce((sum, g) => sum + g.progress, 0) / goals.length) : 0;
  const overdueCount = goals.filter(g => g.progress < 100 && g.target_date && g.target_date < today()).length;
  const visible = filter === 'All' ? goals : goals.filter(g => getStatus(g.progress) === filter);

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
        <SummitHero year={YEAR} progress={average}>
          <div className="flex flex-col items-start gap-4">
            <button onClick={openAdd} className="bg-[#ffc53d] hover:bg-[#ffd368] text-[#150a0e] px-5 py-3 rounded-lg transition-colors flex items-center gap-2 font-bold">
              <Plus size={20} /> Pin New Goal
            </button>
            {goals.length > 0 && (
              <p className="text-white font-semibold">
                {doneCount} of {goals.length} done, {average}% to the summit
                {overdueCount > 0 && <span className="block text-[#ffd9a8]">{overdueCount} past target date</span>}
              </p>
            )}
          </div>
        </SummitHero>

        <div className="p-5 sm:p-8 min-h-[20rem]">
          {goals.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-8">
              {FILTERS.map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  aria-pressed={filter === f}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${filter === f ? 'bg-[#ffc53d] text-[#150a0e]' : 'bg-white/10 text-white hover:bg-white/20'}`}
                >
                  {f} ({f === 'All' ? goals.length : goals.filter(g => getStatus(g.progress) === f).length})
                </button>
              ))}
            </div>
          )}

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
          ) : visible.length === 0 ? (
            <p className="h-64 flex items-center justify-center text-white text-lg font-medium">No goals here yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8 items-start">
              {visible.map(goal => (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  onProgress={saveProgress}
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
            <label className="block text-sm font-bold text-gray-700">Target date
              <input type="date" min={`${YEAR}-01-01`} max={`${YEAR}-12-31`} className={`${inputClass} mt-2 font-normal`}
                value={form.target_date ?? ''} onChange={e => setForm({ ...form, target_date: e.target.value })} />
            </label>
            {error && <p role="alert" className="text-red-700 font-medium">{error}</p>}
            <button disabled={saving} className="w-full bg-gray-900 text-white font-bold py-4 rounded-xl hover:bg-black transition-colors disabled:opacity-60">
              {saving ? 'Saving...' : editingId ? 'Save changes' : 'Pin to Board'}
            </button>
          </form>
        </Modal>
      )}

      {goalToDelete && (
        <Modal title="Unpin goal?" onClose={() => setGoalToDelete(null)}>
          <p className="text-gray-700 mb-6">"{goalToDelete.title}" and its progress will be permanently removed.</p>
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
  onEdit: () => void;
  onDelete: () => void;
}

const GoalCard: React.FC<GoalCardProps> = ({ goal, onProgress, onEdit, onDelete }) => {
  // The slider moves freely; the value is saved once it is released.
  const [progress, setProgress] = useState(goal.progress);
  const [imageFailed, setImageFailed] = useState(false);
  const [beforeDone, setBeforeDone] = useState(0); // so Undo returns to where the goal was

  useEffect(() => { setProgress(goal.progress); }, [goal.progress]);
  useEffect(() => { setImageFailed(false); }, [goal.image_url]);

  const commit = async (value: number) => {
    if (value === goal.progress) return;
    setProgress(value);
    try {
      await onProgress(goal.id, value);
    } catch {
      setProgress(goal.progress);
    }
  };

  const toggleDone = () => {
    if (goal.progress >= 100) return commit(beforeDone);
    setBeforeDone(goal.progress);
    return commit(100);
  };

  const status = getStatus(progress);
  // The tick follows the saved value, so it only shows once the database has it
  const done = goal.progress >= 100;
  const overdue = status !== 'Done' && !!goal.target_date && goal.target_date < today();

  return (
    <article className={`relative bg-white rounded-lg p-4 shadow-xl ${done ? 'ring-4 ring-green-500' : ''}`}>
      {done && (
        <div role="img" aria-label="Done" className="tick-in absolute -top-4 -right-3 z-10 w-12 h-12 rounded-full bg-green-600 border-4 border-white shadow-lg flex items-center justify-center text-white">
          <Check size={26} strokeWidth={4} />
        </div>
      )}

      <div className="aspect-[4/3] bg-gray-100 overflow-hidden flex items-center justify-center">
        {goal.image_url && !imageFailed
          ? <img src={goal.image_url} alt="" onError={() => setImageFailed(true)} className="w-full h-full object-cover" />
          : <Target size={48} className="text-gray-400" />}
      </div>

      <div className="flex items-start justify-between gap-2 mt-4">
        <h3 className="text-xl text-gray-900 font-serif leading-tight break-words min-w-0">{goal.title}</h3>
        <div className="flex flex-shrink-0">
          <button onClick={onEdit} aria-label={`Edit ${goal.title}`} className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900"><Pencil size={16} /></button>
          <button onClick={onDelete} aria-label={`Unpin ${goal.title}`} className="p-2 rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-700"><Trash2 size={16} /></button>
        </div>
      </div>

      {goal.description && <p className="text-gray-600 text-sm mt-1 whitespace-pre-line break-words">{goal.description}</p>}

      <div className="flex flex-wrap items-center gap-2 mt-3 text-sm">
        <span className={`px-2.5 py-1 rounded-full font-semibold ${STATUS_STYLE[status]}`}>{status}</span>
        {goal.target_date && (
          <span className={`flex items-center gap-1 ${overdue ? 'text-red-700 font-semibold' : 'text-gray-600'}`}>
            <CalendarDays size={14} /> {overdue ? 'Was due' : 'By'} {formatDate(goal.target_date)}
          </span>
        )}
      </div>

      <div className="flex items-center gap-3 mt-4">
        <input
          type="range" min={0} max={100} step={5} value={progress}
          aria-label={`Progress on ${goal.title}`}
          onChange={e => setProgress(Number(e.target.value))}
          onPointerUp={e => commit(Number(e.currentTarget.value))}
          onKeyUp={e => commit(Number(e.currentTarget.value))}
          onBlur={e => commit(Number(e.currentTarget.value))}
          className="flex-1 min-w-0 accent-green-600 cursor-pointer"
        />
        <span className="w-11 text-right text-sm font-bold text-gray-900 tabular-nums">{progress}%</span>
      </div>

      <button
        onClick={toggleDone}
        aria-pressed={done}
        className={`w-full mt-3 py-3 rounded-lg font-bold flex items-center justify-center gap-2 transition-colors ${done ? 'bg-green-100 text-green-900 hover:bg-green-200' : 'bg-green-700 text-white hover:bg-green-800'}`}
      >
        {done ? <>Done <span className="font-normal underline">Undo</span></> : <><Check size={18} /> Mark as done</>}
      </button>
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
          <img src={value} alt="Your chosen picture" className="w-full h-48 object-cover rounded-xl border border-gray-200" />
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

const Modal: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({ title, onClose, children }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 !mt-0 bg-black/60 z-[110] flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" aria-label={title} className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-full overflow-y-auto">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
          <h3 className="font-bold text-xl text-gray-900">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="text-gray-500 hover:text-gray-900"><X size={24} /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};
