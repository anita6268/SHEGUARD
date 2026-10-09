import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Route, Plus, Phone, Users, MapPin, Flag, PhoneCall, ShieldCheck, Bell } from 'lucide-react';
import useAuthStore from '../store/authStore';
import useJourneyStore from '../store/journeyStore';
import useToastStore from '../store/toastStore';
import ShieldStatus from '../components/ShieldStatus';
import QuickAction from '../components/QuickAction';
import JourneyCard from '../components/JourneyCard';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';
import EmergencyCallModal from '../components/EmergencyCallModal';
import NotificationCenter from '../components/NotificationCenter';
import { getJourneyProgress, timeRemaining, formatTime } from '../utils';
import { reportService } from '../services/reportService';
import { resourceService } from '../services/resourceService';

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { activeJourney, fetchActive } = useJourneyStore();
  const { addToast } = useToastStore();
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState([]);
  const [resources, setResources] = useState([]);
  const [emergencyCallOpen, setEmergencyCallOpen] = useState(false);

  useEffect(() => {
    (async () => {
      await fetchActive();
      try {
        const r = await reportService.list({ status: 'PENDING' });
        setReports(r.slice(0, 3));
      } catch {}
      try {
        const res = await resourceService.list();
        setResources(res.slice(0, 4));
      } catch {}
      setLoading(false);
    })();
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 18 ? 'Good Afternoon' : 'Good Evening';

  if (loading) return <Loader fullScreen />;

  return (
    <div className="p-4 lg:p-6 safe-bottom pb-20 lg:pb-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">{greeting}, {user?.name?.split(' ')[0] || 'User'}!</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Stay safe on your journey</p>
        </div>
        <Link to="/journey/new">
          <motion.button whileTap={{ scale: 0.95 }} className="btn-primary px-4 py-2.5 flex items-center gap-2 text-sm">
            <Plus size={18} /> New Journey
          </motion.button>
        </Link>
      </div>

      <ShieldStatus journey={activeJourney} size="lg" />

      <div>
        <h2 className="text-sm font-semibold text-slate-600 dark:text-slate-300 mb-3">Quick Actions</h2>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-4">
          <QuickAction to="/journey/new" icon="Route" label="Start Journey" color="teal" />
          <QuickAction to="/shield-mode" icon="Shield" label="Shield Mode" color="green" />
          <QuickAction to="/sos" icon="Siren" label="SOS" color="coral" />
          <QuickAction to="/journey" icon="CheckCircle2" label="Check-in" color="amber" />
          <QuickAction onClick={() => setEmergencyCallOpen(true)} icon="PhoneCall" label="Emergency Call" color="blue" />
          <QuickAction to="/guardians" icon="Users" label="Guardians" color="purple" />
        </div>
      </div>

      {activeJourney ? (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-600 dark:text-slate-300">Active Safety Journey</h2>
            <Link to={`/journey/${activeJourney._id}`} className="text-xs text-teal-600 font-medium hover:underline">View Live Monitor</Link>
          </div>
          <JourneyCard journey={activeJourney} />
          <div className="mt-3 glass-card">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-slate-500 dark:text-slate-400">Journey Progress</span>
              <span className="text-sm font-semibold text-teal-600">{getJourneyProgress(activeJourney)}%</span>
            </div>
            <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${getJourneyProgress(activeJourney)}%` }}
                className="h-full bg-gradient-to-r from-teal-500 to-teal-700 rounded-full"
              />
            </div>
            <div className="grid grid-cols-3 gap-3 mt-4 text-xs">
              <div>
                <p className="text-slate-400">Next Check-in</p>
                <p className="text-slate-600 dark:text-slate-300 font-medium">{timeRemaining(activeJourney.nextCheckIn) || formatTime(activeJourney.nextCheckIn)}</p>
              </div>
              <div>
                <p className="text-slate-400">Last Check-in</p>
                <p className="text-slate-600 dark:text-slate-300 font-medium">{formatTime(activeJourney.lastCheckIn)}</p>
              </div>
              <div>
                <p className="text-slate-400">Time Remaining</p>
                <p className="text-slate-600 dark:text-slate-300 font-medium">{timeRemaining(activeJourney.expectedArrival)}</p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="glass-card">
          <EmptyState
            icon={Route}
            title="No Active Journey"
            message="Start a safety journey to enable check-ins, shield mode, and guardian notifications."
            action={<Link to="/journey/new"><button className="btn-primary px-5 py-2.5 text-sm">Start a Journey</button></Link>}
          />
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        <div className="glass-card">
          <div className="flex items-center gap-2 mb-3">
            <Flag size={18} className="text-orange-500" />
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Community Safety Alerts</h3>
          </div>
          {reports.length > 0 ? (
            <div className="space-y-2">
              {reports.map((r) => (
                <div key={r._id} className="flex items-start gap-2 text-sm">
                  <span className="status-dot bg-orange-500 mt-1.5" />
                  <div>
                    <p className="text-slate-600 dark:text-slate-300 font-medium capitalize">{r.category.replace(/_/g, ' ')}</p>
                    <p className="text-xs text-slate-400 truncate">{r.description}</p>
                  </div>
                </div>
              ))}
              <Link to="/reports" className="text-xs text-teal-600 font-medium hover:underline">View all reports</Link>
            </div>
          ) : (
            <p className="text-sm text-slate-400">No recent community alerts.</p>
          )}
          <p className="text-xs text-slate-400 mt-2 italic">Community-reported information. Verify locally.</p>
        </div>

        <div className="glass-card">
          <div className="flex items-center gap-2 mb-3">
            <Phone size={18} className="text-coral-500" />
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Emergency Resources</h3>
          </div>
          <div className="space-y-2">
            {resources.map((r) => (
              <a key={r._id} href={`tel:${r.phone}`} className="flex items-center justify-between text-sm hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg p-2 transition-all">
                <div>
                  <p className="text-slate-600 dark:text-slate-300 font-medium">{r.name}</p>
                  <p className="text-xs text-slate-400">{r.phone}</p>
                </div>
                <PhoneCall size={16} className="text-teal-500" />
              </a>
            ))}
            <Link to="/resources" className="text-xs text-teal-600 font-medium hover:underline">View all resources</Link>
          </div>
        </div>
      </div>

      {/* Notification Center */}
      <div className="glass-card">
        <div className="flex items-center gap-2 mb-3">
          <Bell size={18} className="text-teal-500" />
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Recent Notifications</h3>
        </div>
        <NotificationCenter maxItems={10} />
      </div>

      <EmergencyCallModal open={emergencyCallOpen} onClose={() => setEmergencyCallOpen(false)} contacts={user?.emergencyContacts || []} />
    </div>
  );
}
