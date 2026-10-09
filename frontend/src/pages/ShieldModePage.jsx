import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, Clock, MapPin, Users, CheckCircle, Siren, Navigation } from 'lucide-react';
import useJourneyStore from '../store/journeyStore';
import useToastStore from '../store/toastStore';
import { useSocket } from '../hooks/useSocket';
import { getSocket } from '../services/socketService';
import ShieldStatus from '../components/ShieldStatus';
import SOSButton from '../components/SOSButton';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { useCountdown } from '../hooks/useCountdown';
import { timeRemaining, formatTime, getJourneyProgress, getCurrentLocation } from '../utils';

export default function ShieldModePage() {
  const { activeJourney, fetchActive, checkIn, resolveEmergency } = useJourneyStore();
  const { addToast } = useToastStore();
  const [loading, setLoading] = useState(true);

  useSocket(activeJourney?._id);

  useEffect(() => {
    (async () => {
      await fetchActive();
      setLoading(false);
    })();

    const socket = getSocket();
    const onUpdate = () => fetchActive();
    socket.on('journey:updated', onUpdate);
    socket.on('journey:checkin', onUpdate);
    socket.on('journey:attention', onUpdate);
    socket.on('journey:emergency', onUpdate);
    return () => {
      socket.off('journey:updated', onUpdate);
      socket.off('journey:checkin', onUpdate);
      socket.off('journey:attention', onUpdate);
      socket.off('journey:emergency', onUpdate);
    };
  }, []);

  const countdown = useCountdown(activeJourney?.nextCheckIn);

  const handleCheckIn = async (status) => {
    try {
      let location = null;
      try { location = await getCurrentLocation(); } catch {}
      await checkIn(activeJourney._id, { status, location });
      addToast(status === 'safe' ? 'Check-in done!' : 'Guardians notified', status === 'safe' ? 'success' : 'warning');
    } catch (err) {
      addToast(err.response?.data?.message || 'Check-in failed', 'error');
    }
  };

  const handleSOS = async () => {
    try {
      let location = null;
      try { location = await getCurrentLocation(); } catch {}
      const { triggerSOS } = useJourneyStore.getState();
      await triggerSOS(activeJourney._id, location);
      addToast('SOS ACTIVATED. Guardians notified.', 'error');
    } catch (err) {
      addToast(err.response?.data?.message || 'SOS failed', 'error');
    }
  };

  const handleResolve = async () => {
    try {
      await resolveEmergency(activeJourney._id);
      addToast('Emergency resolved.', 'success');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to resolve', 'error');
    }
  };

  if (loading) return <Loader fullScreen />;

  if (!activeJourney) {
    return (
      <div className="p-4 lg:p-6 max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-6">Shield Mode</h1>
        <EmptyState icon={Shield} title="No Active Journey" message="Shield Mode requires an active safety journey. Start one to enable simplified safety monitoring." />
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6 max-w-md mx-auto space-y-5">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Shield Mode</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{activeJourney.name}</p>
      </div>

      <ShieldStatus journey={activeJourney} size="lg" />

      <div className="glass-card text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Clock size={18} className="text-teal-500" />
          <span className="text-sm text-slate-500 dark:text-slate-400">Next Check-in</span>
        </div>
                {countdown && typeof countdown === 'object' ? (
          <motion.p
            key={countdown.total}
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            className="text-4xl font-bold text-teal-600 font-mono"
          >
            {String(countdown.mins).padStart(2, '0')}:{String(countdown.secs).padStart(2, '0')}
          </motion.p>
        ) : (
          <p className="text-2xl font-bold text-orange-500">Check-in due now!</p>
        )}
      </div>

      <div className="glass-card">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm text-slate-500 dark:text-slate-400">Journey Progress</span>
          <span className="text-sm font-semibold text-teal-600">{getJourneyProgress(activeJourney)}%</span>
        </div>
        <div className="w-full h-3 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
          <motion.div animate={{ width: `${getJourneyProgress(activeJourney)}%` }} className="h-full bg-gradient-to-r from-teal-500 to-teal-700 rounded-full" />
        </div>
        <div className="flex justify-between mt-2 text-xs text-slate-400">
          <span>{activeJourney.startLocation || 'Start'}</span>
          <span>{timeRemaining(activeJourney.expectedArrival)} left</span>
          <span>{activeJourney.destination}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="glass-card text-center">
          <MapPin size={20} className="text-teal-500 mx-auto mb-1" />
          <p className="text-xs text-slate-400">Location</p>
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            {activeJourney.lastLocation?.lat ? `${activeJourney.lastLocation.lat.toFixed(3)}, ${activeJourney.lastLocation.lng.toFixed(3)}` : 'Not available'}
          </p>
        </div>
        <div className="glass-card text-center">
          <Users size={20} className="text-teal-500 mx-auto mb-1" />
          <p className="text-xs text-slate-400">Guardians</p>
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{activeJourney.guardians?.length || 0} connected</p>
        </div>
      </div>

      {activeJourney.status === 'EMERGENCY' ? (
        <div className="glass-card bg-coral-50 dark:bg-coral-900/30 text-center">
          <Siren className="text-coral-500 mx-auto mb-2" size={32} />
          <h3 className="font-bold text-coral-600 mb-3">EMERGENCY ACTIVE</h3>
          <button onClick={handleResolve} className="bg-green-600 hover:bg-green-700 text-white font-semibold rounded-xl px-6 py-3 transition-all">
            Resolve Emergency
          </button>
        </div>
      ) : (
        <>
          <button onClick={() => handleCheckIn('safe')} className="w-full bg-green-600 hover:bg-green-700 text-white font-bold rounded-2xl py-4 flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg shadow-green-500/30">
            <CheckCircle size={24} /> I'm Safe
          </button>
          <div className="flex flex-col items-center pt-2">
            <SOSButton onTrigger={handleSOS} size="xl" />
          </div>
        </>
      )}
    </div>
  );
}
