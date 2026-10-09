import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Flag, MapPin } from 'lucide-react';
import { reportService } from '../services/reportService';
import useToastStore from '../store/toastStore';
import useAuthStore from '../store/authStore';
import { REPORT_CATEGORIES } from '../constants';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import { getCurrentLocation, formatDateTime } from '../utils';
import { LucideIcons } from '../lib/icons';

export default function ReportsPage() {
  const { addToast } = useToastStore();
  const { user } = useAuthStore();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ category: 'poor_lighting', description: '', severity: 'medium', location: null });
  const [submitting, setSubmitting] = useState(false);

  const fetch = async () => {
    try {
      const data = await reportService.list();
      setReports(data);
    } catch {
      addToast('Failed to load reports', 'error');
    }
    setLoading(false);
  };

  useEffect(() => { fetch(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      let location = null;
      try { location = await getCurrentLocation(); } catch {}
      await reportService.create({ ...form, location });
      addToast('Report submitted. Thank you for contributing to community safety.', 'success');
      setShowForm(false);
      setForm({ category: 'poor_lighting', description: '', severity: 'medium', location: null });
      fetch();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to submit report', 'error');
    }
    setSubmitting(false);
  };

  const handleDelete = async (id) => {
    try {
      await reportService.remove(id);
      addToast('Report removed', 'info');
      fetch();
    } catch {
      addToast('Failed to remove report', 'error');
    }
  };

  if (loading) return <Loader />;

  return (
    <div className="p-4 lg:p-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Community Reports</h1>
        <button onClick={() => setShowForm(true)} className="btn-primary px-4 py-2.5 flex items-center gap-2 text-sm">
          <Plus size={18} /> New Report
        </button>
      </div>

      <div className="bg-orange-50 dark:bg-orange-900/20 rounded-xl p-3 mb-4 text-sm text-orange-600 dark:text-orange-300">
        Community-reported information. Verify locally. Do not include personal information in reports.
      </div>

      {reports.length === 0 ? (
        <EmptyState icon={Flag} title="No Reports Yet" message="Submit a community safety report to help others stay informed." />
      ) : (
        <div className="space-y-3">
          {reports.map((r) => {
            const cat = REPORT_CATEGORIES[r.category] || REPORT_CATEGORIES.other;
            const Icon = LucideIcons[cat.icon] || Flag;
            return (
              <motion.div
                key={r._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card"
              >
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-xl bg-${cat.color}-100 dark:bg-${cat.color}-900/30 flex items-center justify-center flex-shrink-0`}>
                    <Icon className={`text-${cat.color}-500`} size={20} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-slate-700 dark:text-slate-200">{cat.label}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        r.status === 'PENDING' ? 'bg-yellow-100 text-yellow-600' :
                        r.status === 'REVIEWED' ? 'bg-blue-100 text-blue-600' :
                        'bg-green-100 text-green-600'
                      }`}>{r.status}</span>
                    </div>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{r.description}</p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-slate-400">
                      <span className="flex items-center gap-1"><MapPin size={12} /> {r.location?.label || (r.location?.lat ? `${r.location.lat.toFixed(2)}, ${r.location.lng.toFixed(2)}` : 'No location')}</span>
                      <span>{formatDateTime(r.createdAt)}</span>
                      <span className="capitalize">Severity: {r.severity}</span>
                    </div>
                    {r.user?._id === user?._id && (
                      <button onClick={() => handleDelete(r._id)} className="text-xs text-coral-500 hover:text-coral-600 mt-2 min-h-[44px] min-w-[44px] px-3 rounded-lg">Delete</button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {showForm && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onClick={() => setShowForm(false)}
          className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
        >
          <motion.div
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-card max-w-md w-full p-6"
          >
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-4">Submit Safety Report</h3>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="text-sm text-slate-600 dark:text-slate-300 mb-1.5 block">Category</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-field">
                  {Object.entries(REPORT_CATEGORIES).map(([key, val]) => (
                    <option key={key} value={key}>{val.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm text-slate-600 dark:text-slate-300 mb-1.5 block">Description</label>
                <textarea
                  placeholder="Describe the safety concern... (no personal information)"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="input-field resize-none"
                  rows={3}
                  required
                  minLength={5}
                />
              </div>
              <div>
                <label className="text-sm text-slate-600 dark:text-slate-300 mb-1.5 block">Severity</label>
                <select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })} className="input-field">
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <p className="text-xs text-slate-400">Your current location will be attached if available.</p>
              <button type="submit" disabled={submitting} className="btn-primary w-full py-3">{submitting ? 'Submitting...' : 'Submit Report'}</button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
