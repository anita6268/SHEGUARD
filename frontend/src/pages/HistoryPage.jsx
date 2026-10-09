import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { History, CheckCircle2, XCircle, AlertTriangle, Siren, Clock } from 'lucide-react';
import { journeyService } from '../services/journeyService';
import { getJourneyStateInfo, formatDateTime } from '../utils';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';

export default function HistoryPage() {
  const [data, setData] = useState({ journeys: [], events: [] });
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState('all');

  useEffect(() => {
    (async () => {
      try {
        const result = await journeyService.getHistory(range);
        setData(result);
      } catch {}
      setLoading(false);
    })();
  }, [range]);

  const eventIcons = {
    checkin_completed: CheckCircle2,
    checkin_missed: XCircle,
    attention_needed: AlertTriangle,
    sos_activated: Siren,
    journey_completed: CheckCircle2,
    journey_cancelled: XCircle,
  };

  if (loading) return <Loader />;

  return (
    <div className="p-4 lg:p-6 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-6">Safety History</h1>

      <div className="flex gap-2 mb-4 overflow-x-auto scrollbar-hide">
        {[
          { label: 'Today', value: 'today' },
          { label: '7 Days', value: '7' },
          { label: '30 Days', value: '30' },
          { label: 'All', value: 'all' },
        ].map((r) => (
          <button
            key={r.value}
            onClick={() => setRange(r.value)}
            className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap ${range === r.value ? 'bg-teal-600 text-white' : 'glass'}`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {data.journeys.length === 0 && data.events.length === 0 ? (
        <EmptyState icon={History} title="No History" message="Your completed journeys and safety events will appear here." />
      ) : (
        <div className="space-y-5">
          {data.journeys.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-3">Journeys</h3>
              <div className="space-y-3">
                {data.journeys.map((j) => {
                  const info = getJourneyStateInfo(j.status);
                  return (
                    <motion.div
                      key={j._id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="glass-card"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-semibold text-slate-700 dark:text-slate-200">{j.name}</p>
                          <p className="text-xs text-slate-400">{j.destination}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className={`status-dot ${info.dot}`} />
                          <span className={`text-xs font-medium ${info.text}`}>{info.label}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 mt-2 text-xs text-slate-400">
                        <span>{formatDateTime(j.createdAt)}</span>
                        {j.completedAt && <span>Completed: {formatDateTime(j.completedAt)}</span>}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}

          {data.events.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-3">Recent Events</h3>
              <div className="space-y-2">
                {data.events.slice(0, 20).map((e) => {
                  const Icon = eventIcons[e.type] || Clock;
                  return (
                    <div key={e._id} className="flex items-center gap-3 glass-card py-2.5 px-4">
                      <Icon size={16} className="text-teal-500 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-sm text-slate-600 dark:text-slate-300">{e.message || e.type}</p>
                        <p className="text-xs text-slate-400">{formatDateTime(e.createdAt)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
