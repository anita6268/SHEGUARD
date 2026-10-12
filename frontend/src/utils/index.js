import { JOURNEY_STATES } from '../constants';

export function getJourneyStateInfo(status) {
  return JOURNEY_STATES[status] || JOURNEY_STATES.CREATED;
}

export function formatTime(date) {
  if (!date) return '--';
  return new Date(date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

export function formatDate(date) {
  if (!date) return '--';
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(date) {
  if (!date) return '--';
  return new Date(date).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export function timeRemaining(targetDate) {
  if (!targetDate) return null;
  const diff = new Date(targetDate).getTime() - Date.now();
  if (diff <= 0) return 'Overdue';
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}h ${remMins}m`;
}

export function getJourneyProgress(journey) {
  if (!journey) return 0;
  if (journey.status === 'COMPLETED' || journey.status === 'RESOLVED') return 100;
  if (!journey.startedAt) return 0;
  const start = new Date(journey.startedAt).getTime();
  const end = new Date(journey.expectedArrival).getTime();
  const now = Date.now();
  if (end <= start) return 50;
  const progress = ((now - start) / (end - start)) * 100;
  return Math.max(0, Math.min(100, Math.round(progress)));
}

export function getShieldStatus(journey) {
  if (!journey || ['COMPLETED', 'CANCELLED'].includes(journey.status)) {
    return { key: 'INACTIVE', label: 'No Active Journey', color: 'slate', bg: 'from-slate-500 to-slate-700', icon: 'ShieldOff', description: 'No active safety journey.' };
  }
  const map = {
    CREATED: { key: 'INACTIVE', label: 'Journey Created', color: 'slate', bg: 'from-slate-500 to-slate-700', icon: 'Shield', description: 'Journey created but not started.' },
    ACTIVE: { key: 'SAFE', label: 'Safe', color: 'green', bg: 'from-green-500 to-emerald-600', icon: 'ShieldCheck', description: 'Recent check-in and active journey.' },
    CHECK_IN_REQUIRED: { key: 'CHECK_IN_DUE', label: 'Check-in Required', color: 'yellow', bg: 'from-yellow-500 to-amber-600', icon: 'Clock', description: 'A check-in is due.' },
        ATTENTION_NEEDED: { key: 'ATTENTION', label: 'Attention Needed', color: 'coral', bg: 'from-coral-500 to-coral-600', icon: 'AlertTriangle', description: 'A check-in was missed or help was requested.' },
    EMERGENCY: { key: 'EMERGENCY', label: 'Emergency', color: 'coral', bg: 'from-coral-500 to-coral-700', icon: 'Siren', description: 'SOS has been activated.' },
    RESOLVED: { key: 'SAFE', label: 'Resolved', color: 'green', bg: 'from-green-500 to-emerald-600', icon: 'ShieldCheck', description: 'Emergency resolved.' },
  };
  return map[journey.status] || map.CREATED;
}

export function getCurrentLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy }),
      (err) => reject(new Error(err.message || 'Unable to retrieve location')),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  });
}

export function watchLocation(onUpdate, onError) {
  if (!navigator.geolocation) {
    onError(new Error('Geolocation not supported'));
    return null;
  }
  return navigator.geolocation.watchPosition(
    (pos) => onUpdate({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy }),
    (err) => onError(new Error(err.message || 'Location error')),
    { enableHighAccuracy: true, maximumAge: 15000, timeout: 20000 }
  );
}

export function clearWatch(watchId) {
  if (watchId !== null && navigator.geolocation) {
    navigator.geolocation.clearWatch(watchId);
  }
}
