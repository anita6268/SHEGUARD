import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Users, Phone, Mail, Star, Trash2, Edit2, X } from 'lucide-react';
import { guardianService } from '../services/guardianService';
import useToastStore from '../store/toastStore';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import ConfirmDialog from '../components/ConfirmDialog';

export default function GuardiansPage() {
  const { addToast } = useToastStore();
  const [guardians, setGuardians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [form, setForm] = useState({ name: '', relationship: '', phone: '', email: '', priority: 1, isPrimary: false, active: true });

  const fetch = async () => {
    try {
      const data = await guardianService.list();
      setGuardians(data);
    } catch (err) {
      addToast('Failed to load guardians', 'error');
    }
    setLoading(false);
  };

  useEffect(() => { fetch(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await guardianService.update(editing, form);
        addToast('Guardian updated', 'success');
      } else {
        await guardianService.create(form);
        addToast('Guardian added', 'success');
      }
      setShowForm(false);
      setEditing(null);
      setForm({ name: '', relationship: '', phone: '', email: '', priority: 1, isPrimary: false, active: true });
      fetch();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save guardian', 'error');
    }
  };

  const handleEdit = (g) => {
    setEditing(g._id);
    setForm({ name: g.name, relationship: g.relationship, phone: g.phone, email: g.email, priority: g.priority, isPrimary: g.isPrimary, active: g.active });
    setShowForm(true);
  };

  const handleDelete = async () => {
    try {
      await guardianService.remove(deleteId);
      addToast('Guardian removed', 'info');
      setDeleteId(null);
      fetch();
    } catch (err) {
      addToast('Failed to remove guardian', 'error');
    }
  };

  const handleSetPrimary = async (id) => {
    try {
      await guardianService.setPrimary(id);
      addToast('Primary guardian updated', 'success');
      fetch();
    } catch (err) {
      addToast('Failed to set primary', 'error');
    }
  };

  if (loading) return <Loader />;

  return (
          <div className="p-4 lg:p-6 safe-bottom pb-20 lg:pb-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Guardians</h1>
        <button onClick={() => { setShowForm(true); setEditing(null); setForm({ name: '', relationship: '', phone: '', email: '', priority: 1, isPrimary: false, active: true }); }} className="btn-primary px-4 py-2.5 flex items-center gap-2 text-sm">
          <Plus size={18} /> Add Guardian
        </button>
      </div>

      {guardians.length === 0 ? (
        <EmptyState icon={Users} title="No Guardians Yet" message="Add trusted contacts who will be notified during your safety journeys and emergencies." />
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {guardians.map((g) => (
            <motion.div
              key={g._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-teal-100 dark:bg-teal-900 flex items-center justify-center text-teal-600 font-semibold">
                    {g.name?.charAt(0)}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-700 dark:text-slate-200">{g.name}</p>
                    <p className="text-xs text-slate-400">{g.relationship || 'Contact'}</p>
                  </div>
                </div>
                {g.isPrimary && <span className="text-xs bg-teal-100 dark:bg-teal-900 text-teal-600 px-2 py-1 rounded-full font-medium flex items-center gap-1"><Star size={12} /> Primary</span>}
              </div>
              <div className="space-y-1 text-sm">
                {g.phone && <p className="text-slate-500 dark:text-slate-400 flex items-center gap-2"><Phone size={14} /> {g.phone}</p>}
                {g.email && <p className="text-slate-500 dark:text-slate-400 flex items-center gap-2"><Mail size={14} /> {g.email}</p>}
              </div>
              <div className="flex gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/50">
                                {!g.isPrimary && <button onClick={() => handleSetPrimary(g._id)} className="text-xs text-teal-600 font-medium hover:underline min-h-[44px] min-w-[44px] px-2 rounded-lg">Set Primary</button>}
                <button onClick={() => handleEdit(g)} className="text-xs text-slate-500 hover:text-teal-600 flex items-center gap-1 min-h-[44px] min-w-[44px] px-2"><Edit2 size={12} /> Edit</button>
                <button onClick={() => setDeleteId(g._id)} className="text-xs text-coral-500 hover:text-coral-600 flex items-center gap-1 min-h-[44px] min-w-[44px] px-2 ml-auto"><Trash2 size={12} /> Remove</button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowForm(false)}
            className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-card max-w-md w-full p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">{editing ? 'Edit Guardian' : 'Add Guardian'}</h3>
                <button onClick={() => setShowForm(false)} className="min-h-[44px] min-w-[44px] flex items-center justify-center"><X className="text-slate-400" size={20} /></button>
              </div>
              <form onSubmit={handleSubmit} className="space-y-3">
                <input type="text" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" required />
                <input type="text" placeholder="Relationship (e.g. Mother, Friend)" value={form.relationship} onChange={(e) => setForm({ ...form, relationship: e.target.value })} className="input-field" />
                <input type="tel" placeholder="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
                <input type="email" placeholder="Email (optional)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" />
                <div className="flex items-center gap-3">
                  <label className="text-sm text-slate-600 dark:text-slate-300">Priority</label>
                  <select value={form.priority} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })} className="input-field flex-1">
                    {[1, 2, 3, 4, 5].map((p) => <option key={p} value={p}>Priority {p}</option>)}
                  </select>
                </div>
                <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                  <input type="checkbox" checked={form.isPrimary} onChange={(e) => setForm({ ...form, isPrimary: e.target.checked })} className="w-4 h-4 accent-teal-600" />
                  Set as primary guardian
                </label>
                <button type="submit" className="btn-primary w-full py-3">{editing ? 'Update Guardian' : 'Add Guardian'}</button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog open={!!deleteId} danger title="Remove Guardian?" message="This guardian will no longer receive journey notifications." confirmText="Remove" onConfirm={handleDelete} onCancel={() => setDeleteId(null)} />
    </div>
  );
}
