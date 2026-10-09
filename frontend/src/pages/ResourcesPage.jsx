import { useEffect, useState } from 'react';
import { Phone, Plus, Trash2, Edit2 } from 'lucide-react';
import { resourceService } from '../services/resourceService';
import useToastStore from '../store/toastStore';
import { RESOURCE_CATEGORIES } from '../constants';
import Loader from '../components/Loader';
import { LucideIcons } from '../lib/icons';

export default function ResourcesPage() {
  const { addToast } = useToastStore();
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', category: 'police', phone: '', description: '', region: 'general' });

  const fetch = async () => {
    try {
      const data = await resourceService.list();
      setResources(data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetch(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await resourceService.update(editing, form);
        addToast('Resource updated', 'success');
      } else {
        await resourceService.create(form);
        addToast('Resource added', 'success');
      }
      setShowForm(false);
      setEditing(null);
      setForm({ name: '', category: 'police', phone: '', description: '', region: 'general' });
      fetch();
    } catch (err) {
      addToast('Failed to save resource', 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await resourceService.remove(id);
      addToast('Resource removed', 'info');
      fetch();
    } catch {
      addToast('Failed to remove resource', 'error');
    }
  };

  if (loading) return <Loader />;

  return (
    <div className="p-4 lg:p-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Emergency Resources</h1>
        <button onClick={() => { setShowForm(true); setEditing(null); setForm({ name: '', category: 'police', phone: '', description: '', region: 'general' }); }} className="btn-primary px-4 py-2.5 flex items-center gap-2 text-sm">
          <Plus size={18} /> Add Resource
        </button>
      </div>

      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
        Emergency contact numbers may vary by region. Verify and configure numbers appropriate for your area.
      </p>

      <div className="grid sm:grid-cols-2 gap-4">
        {resources.map((r) => {
          const cat = RESOURCE_CATEGORIES[r.category] || RESOURCE_CATEGORIES.police;
          const Icon = LucideIcons[cat.icon] || Phone;
          return (
            <div key={r._id} className="glass-card">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-coral-100 dark:bg-coral-900/30 flex items-center justify-center">
                    <Icon className="text-coral-500" size={22} />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-700 dark:text-slate-200">{r.name}</p>
                    <p className="text-xs text-slate-400">{cat.label}</p>
                  </div>
                </div>
              </div>
                            {r.phone && (
                <a href={`tel:${r.phone}`} className="flex items-center gap-2 text-lg font-bold text-teal-600 hover:underline mb-2 min-h-[44px] px-2 py-2 rounded-lg">
                  <Phone size={18} /> {r.phone}
                </a>
              )}
              {r.description && <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">{r.description}</p>}
              {r.region && r.region !== 'general' && <p className="text-xs text-slate-400">Region: {r.region}</p>}
              <div className="flex gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/50">
                                <button onClick={() => { setEditing(r._id); setForm({ name: r.name, category: r.category, phone: r.phone, description: r.description, region: r.region }); setShowForm(true); }} className="text-xs text-slate-500 hover:text-teal-600 flex items-center gap-1 min-h-[44px] min-w-[44px] px-3 rounded-lg"><Edit2 size={12} /> Edit</button>
                <button onClick={() => handleDelete(r._id)} className="text-xs text-coral-500 hover:text-coral-600 flex items-center gap-1 min-h-[44px] min-w-[44px] px-3 rounded-lg ml-auto"><Trash2 size={12} /> Remove</button>
              </div>
            </div>
          );
        })}
      </div>

      {showForm && (
        <div onClick={() => setShowForm(false)} className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div onClick={(e) => e.stopPropagation()} className="glass-card max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-4">{editing ? 'Edit Resource' : 'Add Resource'}</h3>
            <form onSubmit={handleSubmit} className="space-y-3">
              <input type="text" placeholder="Resource Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" required />
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-field">
                {Object.entries(RESOURCE_CATEGORIES).map(([key, val]) => <option key={key} value={key}>{val.label}</option>)}
              </select>
              <input type="text" placeholder="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
              <input type="text" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" />
              <input type="text" placeholder="Region (e.g. India, US)" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} className="input-field" />
              <button type="submit" className="btn-primary w-full py-3">{editing ? 'Update' : 'Add Resource'}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
