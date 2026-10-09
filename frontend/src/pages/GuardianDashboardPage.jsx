import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Eye, AlertTriangle, Siren, Clock, MapPin, Shield } from 'lucide-react';
import { guardianDashboardService } from '../services/guardianDashboardService';
import { useSocket } from '../hooks/useSocket';
import { getSocket, joinGuardianRoom } from '../services/socketService';
import useToastStore from '../store/toastStore';
import { getJourneyStateInfo, formatTime, formatDateTime } from '../utils';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';

export default function GuardianDashboardPage() {
  const { addToast } = useToastStore();
  const [data, setData] = useState({ journeys: [] });
  const [loading, setLoading] = useState(true);
  const [selectedJourney, setSelectedJourney] = useState(null);

  useSocket();

  useEffect(() => {
    (async () => {
      try {
        const result = await guardianDashboardService.overview();
        setData(result);
      } catch {
        addToast('Failed to load guardian dashboard', 'error');
      }
      setLoading(false);
    })();

            const socket = getSocket();
    const onConnect = () => joinGuardianRoom();
    if (socket.connected) joinGuardianRoom();
    socket.on('connect', onConnect);
    const onNotify = (payload) => {
      addToast(payload.message || 'Journey update received', payload.status === 'EMERGENCY' ? 'error' : 'info');
      (async () => {
        try {
          const result = await guardianDashboardService.overview();
          setData(result);
        } catch {}
      })();
    };
    socket.on('journey:started', onNotify);
    socket.on('journey:updated', onNotify);
    socket.on('journey:checkin', onNotify);
    socket.on('journey:attention', onNotify);
    socket.on('journey:emergency', onNotify);
    socket.on('journey:completed', onNotify);
    socket.on('journey:resolved', onNotify);
    return () => {
      socket.off('journey:started', onNotify);
      socket.off('journey:updated', onNotify);
      socket.off('journey:checkin', onNotify);
      socket.off('journey:attention', onNotify);
      socket.off('journey:emergency', onNotify);
      socket.off('journey:completed', onNotify);
            socket.off('journey:resolved', onNotify);
      socket.off('connect', onConnect);
    };
  }, []);

  if (loading) return <Loader />;

  if (data.journeys.length === 0) {
    return (
      <div className="p-4 lg:p-6 max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-6">Guardian Dashboard</h1>
        <EmptyState icon={Shield} title="No Active Journeys to Monitor" message="You are not currently a guardian for any active safety journeys. When someone adds you as a guardian, their journey status will appear here in real time." />
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6 max-w-3xl mx-auto space-y-5">
      <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Guardian Dashboard</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400">Real-time monitoring for journeys you are authorized to see.</p>

      {data.journeys.map((j) => {
        const info = getJourneyStateInfo(j.status);
        const isEmergency = j.status === 'EMERGENCY';
        const isAttention = j.status === 'ATTENTION_NEEDED';
        return (
          <motion.div
            key={j._id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`glass-card ${isEmergency ? 'border-coral-300 dark:border-coral-800 bg-coral-50/50 dark:bg-coral-900/20' : isAttention ? 'border-orange-300 dark:border-orange-800 bg-orange-50/50 dark:bg-orange-900/20' : ''}`}
          >
            <div className="flex items-start justify-between mb-3">
              <div>
                <p className="font-bold text-slate-800 dark:text-slate-100">{j.user?.name || 'User'}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">{j.name} → {j.destination}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`status-dot ${info.dot}`} />
                <span className={`text-xs font-medium ${info.text}`}>{info.label}</span>
              </div>
            </div>

            {isEmergency && (
              <motion.div
                initial={{ scale: 0.95 }}
                animate={{ scale: 1 }}
                className="flex items-center gap-2 bg-coral-500 text-white rounded-xl px-4 py-2.5 mb-3"
              >
                <Siren size={20} className="animate-pulse" />
                <span className="font-bold">EMERGENCY ACTIVE</span>
              </motion.div>
            )}

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-slate-400">Expected Arrival</p>
                <p className="text-slate-600 dark:text-slate-300 font-medium">{formatTime(j.expectedArrival)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Last Check-in</p>
                <p className="text-slate-600 dark:text-slate-300 font-medium">{formatTime(j.lastCheckIn)}</p>
              </div>
              {j.lastLocation?.lat && (
                <div className="col-span-2">
                  <p className="text-xs text-slate-400 flex items-center gap-1"><MapPin size={12} /> Last Known Location</p>
                  <p className="text-slate-600 dark:text-slate-300 font-medium">{j.lastLocation.lat.toFixed(4)}, {j.lastLocation.lng.toFixed(4)}</p>
                </div>
              )}
            </div>

            {j.recentEvents && j.recentEvents.length > 0 && (
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/50">
                <p className="text-xs font-medium text-slate-500 mb-2">Recent Activity</p>
                <div className="space-y-1">
                  {j.recentEvents.slice(0, 3).map((e) => (
                    <div key={e._id} className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <Clock size={12} />
                      <span>{e.message || e.type}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
