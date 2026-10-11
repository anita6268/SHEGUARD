import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Siren, MapPin, Shield, Phone } from 'lucide-react';
import useJourneyStore from '../store/journeyStore';
import useToastStore from '../store/toastStore';
import SOSButton from '../components/SOSButton';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { getCurrentLocation } from '../utils';
import { resourceService } from '../services/resourceService';

export default function SOSPage() {
  const { activeJourney, fetchActive, triggerSOS } = useJourneyStore();
  const { addToast } = useToastStore();
  const [loading, setLoading] = useState(true);
  const [resources, setResources] = useState([]);
  const [triggered, setTriggered] = useState(false);

  useEffect(() => {
    (async () => {
      await fetchActive();
      try { const r = await resourceService.list(); setResources(r); } catch {}
      setLoading(false);
    })();
  }, []);

  const handleSOS = async () => {
    try {
      let location = null;
      try { location = await getCurrentLocation(); } catch {}
      await triggerSOS(activeJourney?._id, location);
      addToast('SOS ACTIVATED. Guardians have been notified.', 'error');
      setTriggered(true);
    } catch (err) {
      addToast(err.response?.data?.message || 'SOS failed. Start a journey first.', 'error');
    }
  };

  if (loading) return <Loader fullScreen />;

  return (
    <div className="p-4 lg:p-6 max-w-md mx-auto space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Emergency SOS</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Press and hold to activate</p>
      </div>

      {triggered ? (
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="glass-card bg-coral-50 dark:bg-coral-900/30 text-center"
        >
          <Siren className="text-coral-500 mx-auto mb-3" size={48} />
          <h2 className="text-xl font-bold text-coral-600 mb-2">Emergency Activated</h2>
          <p className="text-sm text-coral-500/80 mb-4">Your guardians have been notified with your last known location.</p>
          <button onClick={() => setTriggered(false)} className="bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl px-4 py-2 text-sm font-medium">
            Back to SOS
          </button>
        </motion.div>
      ) : (
        <>
          {!activeJourney && (
            <div className="glass-card bg-orange-50 dark:bg-orange-900/30">
              <EmptyState icon={Shield} title="No Active Journey" message="SOS requires an active safety journey. Start one from the dashboard first." />
            </div>
          )}
          {activeJourney?.status === 'EMERGENCY' && (
            <div className="glass-card bg-red-50 dark:bg-red-900/30">
              <EmptyState icon={Siren} title="Emergency Already Active" message="An emergency has already been triggered. Resolve it from Shield Mode or use the emergency hotline below." />
            </div>
          )}
          <div className="flex flex-col items-center py-8">
            <SOSButton onTrigger={handleSOS} disabled={!activeJourney || activeJourney?.status === 'EMERGENCY'} size="xl" />
          </div>
        </>
      )}

      <div className="glass-card">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3 flex items-center gap-2">
          <Phone size={16} className="text-coral-500" /> Emergency Hotlines
        </h3>
        <div className="space-y-2">
          {resources.map((r) => (
            <a key={r._id} href={`tel:${r.phone}`} className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">
              <div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{r.name}</p>
                <p className="text-xs text-slate-400">{r.phone}</p>
              </div>
              <Phone size={16} className="text-teal-500" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
