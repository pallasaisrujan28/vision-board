import React, { useState, useEffect } from 'react';
import { Plus, X, Pencil, Move, ArrowLeft, ArrowRight, GripHorizontal, Flag, Loader2, Target, ImagePlus } from 'lucide-react';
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
  const [order, setOrder] = useState<string[] | null>(null); // goal ids while arranging, otherwise null
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [openGoal, setOpenGoal] = useState<VisionGoal | null>(null);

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
    setOpenGoal(null);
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

  const moveTo = (id: string, to: number) => setOrder(prev => {
    if (!prev || to < 0 || to >= prev.length || prev[to] === id) return prev;
    const next = prev.filter(x => x !== id);
    next.splice(to, 0, id);
    return next;
  });

  // While a card is held, it takes the place of whichever card it is over.
  useEffect(() => {
    if (!draggedId) return;
    const onMove = (e: PointerEvent) => {
      const edge = 90;
      if (e.clientY < edge) window.scrollBy(0, -14);
      else if (e.clientY > window.innerHeight - edge) window.scrollBy(0, 14);
      const over = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-goal]')?.dataset.goal;
      if (over && over !== draggedId) {
        setOrder(prev => {
          if (!prev) return prev;
          const to = prev.indexOf(over);
          const next = prev.filter(x => x !== draggedId);
          next.splice(to, 0, draggedId);
          return next;
        });
      }
    };
    const stop = () => setDraggedId(null);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
  }, [draggedId]);

  const saveOrder = async () => {
    if (!order) return;
    setSaving(true);
    setError(null);
    try {
      await visionGoalService.saveOrder(order);
      setGoals(prev => [...prev].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)));
      setOrder(null);
    } catch (err) {
      console.error(err);
      setError('Could not save the new order. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && !form && (
        <div role="alert" className="bg-red-50 border border-red-200 text-red-800 rounded-xl px-4 py-3 flex items-center justify-between gap-4">
          <span>{error}</span>
          <button onClick={fetchGoals} className="font-semibold underline">Reload</button>
        </div>
      )}

      {/* The frame: summit on top, goals on the rock face, the promise at the base */}
      <div className="rounded-2xl overflow-clip border-[10px] border-[#150a0e] shadow-2xl bg-[#241318]">
        <SummitHero year={YEAR}>
          {!order && (
            <div className="flex flex-wrap gap-3">
              <button onClick={openAdd} className="bg-[#ffc53d] hover:bg-[#ffd368] text-[#150a0e] px-5 py-3 rounded-lg transition-colors flex items-center gap-2 font-bold">
                <Plus size={20} /> Pin New Goal
              </button>
              {goals.length > 1 && (
                <button onClick={() => { setError(null); setOrder(goals.map(g => g.id)); }} className="bg-[#150a0e] hover:bg-black text-white px-5 py-3 rounded-lg transition-colors flex items-center gap-2 font-bold">
                  <Move size={20} /> Arrange
                </button>
              )}
            </div>
          )}
        </SummitHero>

        <div className="goal-wall p-4 sm:p-8 min-h-[20rem]">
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
            <>
              {order && (
                <div className="arrange-bar">
                  <p className="text-white font-semibold">Hold the dots and drag, or use the arrows.</p>
                  <div className="flex gap-2">
                    <button onClick={() => setOrder(null)} disabled={saving} className="px-4 py-2.5 rounded-lg font-bold text-white bg-white/15 hover:bg-white/25 transition-colors">Cancel</button>
                    <button onClick={saveOrder} disabled={saving} className="px-4 py-2.5 rounded-lg font-bold text-[#150a0e] bg-[#ffc53d] hover:bg-[#ffd368] transition-colors disabled:opacity-60">{saving ? 'Saving...' : 'Save order'}</button>
                  </div>
                </div>
              )}
              <div className="goal-grid">
                {goals.map(goal => {
                  if (!order) return <GoalCard key={goal.id} goal={goal} onOpen={() => setOpenGoal(goal)} />;
                  const place = order.indexOf(goal.id);
                  return (
                    <ArrangeCard
                      key={goal.id} goal={goal} place={place} last={place === order.length - 1} dragged={goal.id === draggedId}
                      onGrab={() => setDraggedId(goal.id)}
                      onMove={step => moveTo(goal.id, place + step)}
                    />
                  );
                })}
              </div>
            </>
          )}
        </div>

        <p className="font-display uppercase text-center text-[#150a0e] bg-[#ffc53d] text-2xl sm:text-4xl px-4 py-5" style={{ textWrap: 'balance' } as React.CSSProperties}>I am in my best era, and I have just begun</p>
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
            {openGoal.description || 'Nothing written for this goal.'}
          </p>
          <button onClick={() => openEdit(openGoal)} className="mt-6 px-5 py-3 rounded-lg font-bold text-gray-900 bg-gray-100 hover:bg-gray-200 transition-colors flex items-center gap-2">
            <Pencil size={18} /> Edit
          </button>
        </Modal>
      )}

    </div>
  );
};

const GoalFace: React.FC<{ goal: VisionGoal }> = ({ goal }) => {
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => { setImageFailed(false); }, [goal.image_url]);

  return (
    <>
      {/* Every frame is the same size. The whole picture shows, over a blurred copy that fills the gaps. */}
      <span className="goal-frame">
        {goal.image_url && !imageFailed ? (
          <>
            <img src={goal.image_url} alt="" aria-hidden="true" draggable={false} className="goal-frame-fill" />
            <img src={goal.image_url} alt="" draggable={false} onError={() => setImageFailed(true)} className="goal-frame-picture" />
          </>
        ) : <Target size={48} className="text-gray-500 absolute inset-0 m-auto" />}
      </span>
      <span className="goal-title">{goal.title}</span>
    </>
  );
};

const GoalCard: React.FC<{ goal: VisionGoal; onOpen: () => void }> = ({ goal, onOpen }) => (
  <button onClick={onOpen} aria-haspopup="dialog" className="goal-card"><GoalFace goal={goal} /></button>
);

interface ArrangeCardProps {
  goal: VisionGoal;
  place: number;
  last: boolean;
  dragged: boolean;
  onGrab: () => void;
  onMove: (step: number) => void;
}

const ArrangeCard: React.FC<ArrangeCardProps> = ({ goal, place, last, dragged, onGrab, onMove }) => {
  const arrowClass = 'p-2 rounded-md text-gray-800 bg-gray-100 hover:bg-gray-200 disabled:opacity-30';
  return (
    // A mouse can drag the whole card. A finger drags the grip, so the page still scrolls.
    <div
      data-goal={goal.id} style={{ order: place }} className={`goal-card arranging ${dragged ? 'dragged' : ''}`}
      onPointerDown={e => { if (e.pointerType === 'mouse' && e.button === 0 && !(e.target as HTMLElement).closest('button')) { e.preventDefault(); onGrab(); } }}
    >
      <GoalFace goal={goal} />
      <div className="flex items-center justify-between gap-1 mt-auto pt-3">
        <button onClick={() => onMove(-1)} disabled={place === 0} aria-label={`Move ${goal.title} earlier`} className={arrowClass}><ArrowLeft size={18} /></button>
        <span
          className="goal-grip"
          onPointerDown={e => { if (e.pointerType !== 'mouse') { e.currentTarget.releasePointerCapture?.(e.pointerId); onGrab(); } }}
        ><GripHorizontal size={22} /></span>
        <button onClick={() => onMove(1)} disabled={last} aria-label={`Move ${goal.title} later`} className={arrowClass}><ArrowRight size={18} /></button>
      </div>
    </div>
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
