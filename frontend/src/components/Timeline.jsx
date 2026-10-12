import { getJourneyStateInfo, formatTime } from '../utils';
import { motion } from 'framer-motion';
import { LucideIcons } from '../lib/icons';

const eventIconMap = {
  journey_created: 'PlayCircle',
  journey_started: 'Navigation',
  journey_updated: 'RefreshCw',
  checkin_required: 'Clock',
  checkin_completed: 'CheckCircle2',
  checkin_missed: 'XCircle',
  grace_period_started: 'Timer',
  attention_needed: 'AlertTriangle',
  guardian_notified: 'Bell',
  help_requested: 'Hand',
  sos_activated: 'Siren',
  location_updated: 'MapPin',
  emergency_created: 'AlertOctagon',
  emergency_resolved: 'ShieldCheck',
  journey_completed: 'Flag',
  journey_cancelled: 'Ban',
  journey_resolved: 'CheckCircle2',
};

const eventLabelMap = {
  journey_created: 'Journey created',
  journey_started: 'Journey started',
  journey_updated: 'Journey updated',
  checkin_required: 'Check-in required',
  checkin_completed: 'Check-in completed',
  checkin_missed: 'Check-in missed',
  grace_period_started: 'Grace period started',
  attention_needed: 'Attention needed',
  guardian_notified: 'Guardian notified',
  help_requested: 'Help requested',
  sos_activated: 'SOS activated',
  location_updated: 'Location updated',
  emergency_created: 'Emergency created',
  emergency_resolved: 'Emergency resolved',
  journey_completed: 'Journey completed',
  journey_cancelled: 'Journey cancelled',
  journey_resolved: 'Journey resolved',
};

export default function Timeline({ events }) {
  if (!events || events.length === 0) {
    return <p className="text-sm text-slate-400 dark:text-slate-500 text-center py-6">No events yet.</p>;
  }

  return (
    <div className="relative pl-6">
      <div className="absolute left-2 top-0 bottom-0 w-px bg-slate-200 dark:bg-navy-700" />
      {events.map((event, i) => {
        const iconName = event.kind === 'checkin' ? 'CheckCircle2' : eventIconMap[event.type] || 'Circle';
        const Icon = LucideIcons[iconName] || LucideIcons.Circle;
        const stateInfo = getJourneyStateInfo(event.status) || {};
        const isEmergency = event.type === 'sos_activated' || event.type === 'emergency_created' || event.type === 'attention_needed';
        const iconColor = isEmergency ? 'text-coral-500' : (stateInfo.dot ? 'text-teal-500' : 'text-slate-400');
        const dotColor = isEmergency ? 'bg-coral-500' : (stateInfo.dot || 'bg-slate-400');

        return (
          <motion.div
            key={event._id || `timeline-event-${i}`}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05 }}
            className="relative mb-4 group"
          >
            <div className={`absolute -left-4 w-4 h-4 rounded-full ring-4 ring-white dark:ring-navy-900 flex items-center justify-center ${dotColor} transition-colors`}>
              <div className="w-1 h-1 rounded-full bg-white" />
            </div>
            <div className="flex items-start gap-2">
              <Icon size={16} className={`mt-0.5 flex-shrink-0 transition-colors group-hover:scale-110 ${iconColor}`} />
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium ${isEmergency ? 'text-coral-600 dark:text-coral-400' : 'text-slate-700 dark:text-slate-200'}`}>{event.message || eventLabelMap[event.type] || event.type}</p>
                <p className="text-xs text-slate-400 dark:text-slate-500">{formatTime(event.createdAt)}</p>
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
