import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Play, CheckCircle2, XCircle, MapPin, Clock, Navigation, Users, CheckCircle, Hand, Siren, RefreshCw } from 'lucide-react';
import useJourneyStore from '../store/journeyStore';
import useToastStore from '../store/toastStore';
import { useSocket } from '../hooks/useSocket';
import { getSocket } from '../services/socketService';
import ShieldStatus from '../components/ShieldStatus';
import Timeline from '../components/Timeline';
import SOSButton from '../components/SOSButton';
import Loader from '../components/Loader';
import ConfirmDialog from '../components/ConfirmDialog';
import { getJourneyProgress, timeRemaining, formatTime, formatDateTime, getCurrentLocation } from '../utils';

export default function JourneyDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentJourney, timeline, fetchJourney, fetchTimeline, startJourney, completeJourney, cancelJourney, checkIn, resolveJourney, updateActiveJourney } = useJourneyStore();
  const { addToast } = useToastStore();
  const [loading, setLoading] = useState(true);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [completing, setCompleting] = useState(false);

  useSocket(id);

  useEffect(() => {
    (async () => {
      await fetchJourney(id);
      await fetchTimeline(id);
      setLoading(false);
    })();

    const socket = getSocket();
    const onUpdate = (data) => {
      if (data.journeyId === id) {
        fetchJourney(id);
        fetchTimeline(id);
      }
    };
    socket.on('journey:updated', onUpdate);
    socket.on('journey:checkin', onUpdate);
    socket.on('journey:attention', onUpdate);
    socket.on('journey:emergency', onUpdate);
    socket.on('journey:completed', onUpdate);
    socket.on('journey:resolved', onUpdate);
    socket.on('location:updated', onUpdate);
    return () => {
      socket.off('journey:updated', onUpdate);
      socket.off('journey:checkin', onUpdate);
      socket.off('journey:attention', onUpdate);
      socket.off('journey:emergency', onUpdate);
      socket.off('journey:completed', onUpdate);
      socket.off('journey:resolved', onUpdate);
      socket.off('location:updated', onUpdate);
    };
  }, [id]);

  const handleStart = async () => {
    try {
      await startJourney(id);
      addToast('Journey started! Stay safe.', 'success');
      fetchTimeline(id);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to start journey', 'error');
    }
  };

  const handleCheckIn = async (status) => {
    setCheckInOpen(false);
    try {
      let location = null;
      try { location = await getCurrentLocation(); } catch {}
      await checkIn(id, { status, location });
      addToast(status === 'safe' ? 'Check-in successful!' : status === 'help' ? 'Guardians notified you need help.' : 'SOS activated!', status === 'safe' ? 'success' : 'warning');
      fetchTimeline(id);
    } catch (err) {
      addToast(err.response?.data?.message || 'Check-in failed', 'error');
    }
  };

  const handleComplete = async () => {
    setCompleting(true);
    try {
      await completeJourney(id);
      addToast('Journey completed! You arrived safely.', 'success');
      fetchTimeline(id);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to complete journey', 'error');
    }
    setCompleting(false);
  };

  const handleCancel = async () => {
    setCancelOpen(false);
    try {
      await cancelJourney(id);
      addToast('Journey cancelled.', 'info');
      navigate('/journey');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to cancel', 'error');
    }
  };

  const handleResolveEmergency = async () => {
    try {
      await resolveJourney(id);
      addToast('Emergency and journey resolved.', 'success');
      fetchJourney(id);
      fetchTimeline(id);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to resolve', 'error');
    }
  };

  const handleSOS = async () => {
    try {
      let location = null;
      try { location = await getCurrentLocation(); } catch {}
      const { triggerSOS } = useJourneyStore.getState();
      await triggerSOS(id, location);
      addToast('SOS ACTIVATED. Guardians have been notified.', 'error');
      fetchTimeline(id);
    } catch (err) {
      addToast(err.response?.data?.message || 'SOS failed', 'error');
    }
  };

  if (loading) return <Loader fullScreen />;
  if (!currentJourney) return <div className="p-6 text-center text-slate-500">Journey not found.</div>;

  const isActive = ['ACTIVE', 'CHECK_IN_REQUIRED', 'ATTENTION_NEEDED'].includes(currentJourney.status);
  const isTerminal = ['RESOLVED', 'COMPLETED', 'CANCELLED'].includes(currentJourney.status);
  const statusLabel = { RESOLVED: 'Journey Resolved', COMPLETED: 'Journey Completed', CANCELLED: 'Journey Cancelled' };

  return (
    <div className="p-4 lg:p-6 max-w-4xl mx-auto space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">{currentJourney.name}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{currentJourney.destination}</p>
        </div>
        <span className="text-xs text-slate-400">{formatDateTime(currentJourney.createdAt)}</span>
      </div>

      <ShieldStatus journey={currentJourney} size="lg" />

      {currentJourney.status === 'CREATED' && (
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleStart}
          className="btn-primary w-full py-4 flex items-center justify-center gap-2 text-base"
        >
          <Play size={22} /> Start Journey
        </motion.button>
      )}

      {isActive && (
        <div className="glass-card">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">Are you safe?</h3>
          <div className="grid grid-cols-3 gap-3">
            <button onClick={() => handleCheckIn('safe')} className="flex flex-col items-center gap-2 py-4 bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-300 rounded-xl hover:bg-green-100 transition-all active:scale-95">
              <CheckCircle size={28} />
              <span className="text-sm font-semibold">I'm Safe</span>
            </button>
            <button onClick={() => handleCheckIn('help')} className="flex flex-col items-center gap-2 py-4 bg-orange-50 dark:bg-orange-900/30 text-orange-600 dark:text-orange-300 rounded-xl hover:bg-orange-100 transition-all active:scale-95">
              <Hand size={28} />
              <span className="text-sm font-semibold">Need Help</span>
            </button>
            <button onClick={() => handleCheckIn('sos')} className="flex flex-col items-center gap-2 py-4 bg-coral-50 dark:bg-coral-900/30 text-coral-600 dark:text-coral-300 rounded-xl hover:bg-coral-100 transition-all active:scale-95">
              <Siren size={28} />
              <span className="text-sm font-semibold">SOS</span>
            </button>
          </div>
        </div>
      )}

      {currentJourney.status === 'EMERGENCY' && (
        <div className="glass-card bg-coral-50 dark:bg-coral-900/30 border-coral-200 dark:border-coral-800">
          <div className="flex items-center gap-3 mb-3">
            <Siren className="text-coral-500" size={28} />
            <div>
              <h3 className="font-bold text-coral-600 dark:text-coral-300">EMERGENCY ACTIVE</h3>
              <p className="text-sm text-coral-500/80">Your guardians have been notified.</p>
            </div>
          </div>
          <button onClick={handleResolveEmergency} className="bg-green-600 hover:bg-green-700 text-white font-semibold rounded-xl px-4 py-2.5 text-sm transition-all">
            Resolve Emergency
          </button>
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="glass-card">
          <div className="flex items-center gap-2 mb-3">
            <Navigation size={16} className="text-teal-500" />
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Journey Details</h3>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-slate-400">From</span><span className="text-slate-600 dark:text-slate-300">{currentJourney.startLocation || '--'}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">To</span><span className="text-slate-600 dark:text-slate-300">{currentJourney.destination}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Expected Arrival</span><span className="text-slate-600 dark:text-slate-300">{formatDateTime(currentJourney.expectedArrival)}</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Check-in Interval</span><span className="text-slate-600 dark:text-slate-300">{currentJourney.checkInIntervalMin} min</span></div>
            <div className="flex justify-between"><span className="text-slate-400">Started</span><span className="text-slate-600 dark:text-slate-300">{formatDateTime(currentJourney.startedAt)}</span></div>
          </div>
        </div>

        <div className="glass-card">
          <div className="flex items-center gap-2 mb-3">
            <Clock size={16} className="text-teal-500" />
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Status</h3>
          </div>
          <div className="space-y-2 text-sm">
            {isTerminal ? (
              <>
                <div className="flex justify-between">
                  <span className="text-slate-400">Journey Status</span>
                  <span className={`font-semibold ${
                    currentJourney.status === 'COMPLETED'
                      ? 'text-green-600 dark:text-green-400'
                      : currentJourney.status === 'CANCELLED'
                      ? 'text-slate-500 dark:text-slate-400'
                      : 'text-teal-600 dark:text-teal-400'
                  }`}>{statusLabel[currentJourney.status] || currentJourney.status}</span>
                </div>
                <div className="flex justify-between"><span className="text-slate-400">Expected Arrival</span><span className="text-slate-600 dark:text-slate-300">{formatDateTime(currentJourney.expectedArrival)}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Started</span><span className="text-slate-600 dark:text-slate-300">{formatDateTime(currentJourney.startedAt)}</span></div>
              </>
            ) : (
              <>
                <div className="flex justify-between"><span className="text-slate-400">Last Check-in</span><span className="text-slate-600 dark:text-slate-300">{formatTime(currentJourney.lastCheckIn)}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Next Check-in</span><span className="text-slate-600 dark:text-slate-300">{timeRemaining(currentJourney.nextCheckIn) || '--'}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Time Remaining</span><span className="text-slate-600 dark:text-slate-300">{timeRemaining(currentJourney.expectedArrival)}</span></div>
              </>
            )}
            {currentJourney.lastLocation?.lat && (
              <div className="flex justify-between"><span className="text-slate-400">Location</span><span className="text-slate-600 dark:text-slate-300">{currentJourney.lastLocation.lat.toFixed(4)}, {currentJourney.lastLocation.lng.toFixed(4)}</span></div>
            )}
          </div>
        </div>
      </div>

      {isActive && (
        <div className="glass-card">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-slate-500 dark:text-slate-400">Journey Progress</span>
            <span className="text-sm font-semibold text-teal-600">{getJourneyProgress(currentJourney)}%</span>
          </div>
          <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
            <motion.div animate={{ width: `${getJourneyProgress(currentJourney)}%` }} className="h-full bg-gradient-to-r from-teal-500 to-teal-700 rounded-full" />
          </div>
        </div>
      )}

      <div className="glass-card">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-4">Journey Timeline</h3>
        <Timeline events={timeline} />
      </div>

      {currentJourney.guardians && currentJourney.guardians.length > 0 && (
        <div className="glass-card">
          <div className="flex items-center gap-2 mb-3">
            <Users size={16} className="text-teal-500" />
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Connected Guardians</h3>
          </div>
          <div className="space-y-2">
            {currentJourney.guardians.map((g) => (
              <div key={g._id || g} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-teal-100 dark:bg-teal-900 flex items-center justify-center text-teal-600 text-sm font-semibold">{g.name?.charAt(0)}</div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{g.name}</p>
                  <p className="text-xs text-slate-400">{g.relationship}</p>
                </div>
                <span className={`status-dot ${g.active ? 'bg-green-500' : 'bg-slate-300'}`} />
              </div>
            ))}
          </div>
        </div>
      )}

      {isActive && (
        <div className="flex flex-col items-center gap-4 py-4">
          <SOSButton onTrigger={handleSOS} size="lg" />
        </div>
      )}

      <div className="flex gap-3">
        {isActive && (
          <button onClick={handleComplete} disabled={completing} className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-xl py-3 flex items-center justify-center gap-2 transition-all active:scale-95">
            <CheckCircle2 size={20} /> Complete Journey
          </button>
        )}
        {!['COMPLETED', 'CANCELLED'].includes(currentJourney.status) && (
          <button onClick={() => setCancelOpen(true)} className="flex-1 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-semibold rounded-xl py-3 flex items-center justify-center gap-2 transition-all active:scale-95">
            <XCircle size={20} /> Cancel
          </button>
        )}
      </div>

      <ConfirmDialog
        open={cancelOpen}
        danger
        title="Cancel Journey?"
        message="This will end your current safety journey. Guardians will be notified."
        confirmText="Cancel Journey"
        onConfirm={handleCancel}
        onCancel={() => setCancelOpen(false)}
      />
    </div>
  );
}
