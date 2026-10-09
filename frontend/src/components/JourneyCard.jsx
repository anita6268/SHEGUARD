import { Link } from 'react-router-dom';
import { getJourneyStateInfo, formatDateTime } from '../utils';

export default function JourneyCard({ journey, onClick }) {
  const stateInfo = getJourneyStateInfo(journey.status);

  return (
    <div
      onClick={onClick}
      className="glass-card cursor-pointer hover:shadow-xl transition-all duration-200"
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-bold text-slate-800 dark:text-slate-100">{journey.name}</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{journey.destination}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={`status-dot ${stateInfo.dot}`} />
          <span className={`text-xs font-medium ${stateInfo.text}`}>{stateInfo.label}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        <div>
          <p className="text-slate-400">Expected Arrival</p>
          <p className="text-slate-600 dark:text-slate-300 font-medium">{formatDateTime(journey.expectedArrival)}</p>
        </div>
        <div>
          <p className="text-slate-400">Check-in Interval</p>
          <p className="text-slate-600 dark:text-slate-300 font-medium">{journey.checkInIntervalMin} min</p>
        </div>
      </div>

      {journey.lastCheckIn && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/50">
          <p className="text-xs text-slate-400">Last Check-in: {formatDateTime(journey.lastCheckIn)}</p>
        </div>
      )}
    </div>
  );
}
