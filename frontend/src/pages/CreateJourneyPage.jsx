import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MapPin, Clock, Users, FileText, Navigation } from 'lucide-react';
import useJourneyStore from '../store/journeyStore';
import useToastStore from '../store/toastStore';
import { guardianService } from '../services/guardianService';
import { CHECK_IN_INTERVALS } from '../constants';
import Loader from '../components/Loader';

export default function CreateJourneyPage() {
  const navigate = useNavigate();
  const { createJourney } = useJourneyStore();
  const { addToast } = useToastStore();
  const [loading, setLoading] = useState(false);
  const [guardians, setGuardians] = useState([]);
  const [form, setForm] = useState({
    name: '', startLocation: '', destination: '', expectedArrival: '',
    checkInIntervalMin: 20, guardians: [], note: '',
  });

  useEffect(() => {
    guardianService.list().then((g) => setGuardians(g)).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const journey = await createJourney(form);
      addToast('Journey created successfully!', 'success');
      navigate(`/journey/${journey._id}`);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to create journey', 'error');
    }
    setLoading(false);
  };

  return (
    <div className="p-4 lg:p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-6">Create Safety Journey</h1>

      <motion.form
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        onSubmit={handleSubmit}
        className="glass-card space-y-5"
      >
        <div>
          <label className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1.5 block">Journey Name</label>
          <input
            type="text"
            placeholder="e.g. Going to College"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="input-field"
            required
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1.5 block flex items-center gap-1.5"><Navigation size={14} /> Starting Location</label>
            <input
              type="text"
              placeholder="e.g. Home"
              value={form.startLocation}
              onChange={(e) => setForm({ ...form, startLocation: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1.5 block flex items-center gap-1.5"><MapPin size={14} /> Destination</label>
            <input
              type="text"
              placeholder="e.g. College"
              value={form.destination}
              onChange={(e) => setForm({ ...form, destination: e.target.value })}
              className="input-field"
              required
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1.5 block flex items-center gap-1.5"><Clock size={14} /> Expected Arrival</label>
            <input
              type="datetime-local"
              value={form.expectedArrival}
              onChange={(e) => setForm({ ...form, expectedArrival: e.target.value })}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1.5 block">Check-in Interval</label>
            <select
              value={form.checkInIntervalMin}
              onChange={(e) => setForm({ ...form, checkInIntervalMin: Number(e.target.value) })}
              className="input-field"
            >
              {CHECK_IN_INTERVALS.map((i) => (
                <option key={i.value} value={i.value}>{i.label}</option>
              ))}
            </select>
          </div>
        </div>

        {guardians.length > 0 && (
          <div>
            <label className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1.5 block flex items-center gap-1.5"><Users size={14} /> Trusted Guardians</label>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {guardians.map((g) => (
                <label key={g._id} className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.guardians.includes(g._id)}
                    onChange={(e) => {
                      if (e.target.checked) setForm({ ...form, guardians: [...form.guardians, g._id] });
                      else setForm({ ...form, guardians: form.guardians.filter((id) => id !== g._id) });
                    }}
                    className="w-4 h-4 accent-teal-600"
                  />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{g.name}</p>
                    <p className="text-xs text-slate-400">{g.relationship} {g.phone && `· ${g.phone}`}</p>
                  </div>
                  {g.isPrimary && <span className="text-xs text-teal-600 font-medium">Primary</span>}
                </label>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="text-sm font-medium text-slate-600 dark:text-slate-300 mb-1.5 block flex items-center gap-1.5"><FileText size={14} /> Note (optional)</label>
          <textarea
            placeholder="Any additional information about your journey..."
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            className="input-field resize-none"
            rows={3}
          />
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full py-3">
          {loading ? <Loader /> : 'Create Journey'}
        </button>
      </motion.form>
    </div>
  );
}
