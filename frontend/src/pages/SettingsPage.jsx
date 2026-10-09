import { useState } from 'react';
import { motion } from 'framer-motion';
import { Sun, Moon, Bell, Lock, Save, Shield } from 'lucide-react';
import useThemeStore from '../store/themeStore';
import useAuthStore from '../store/authStore';
import useToastStore from '../store/toastStore';
import { authService } from '../services/authService';
import PushStatusCard from '../components/PushStatusCard';

export default function SettingsPage() {
  const { theme, toggleTheme } = useThemeStore();
  const { user } = useAuthStore();
  const { addToast } = useToastStore();
  const [saving, setSaving] = useState(false);
  const [notificationPrefs, setNotificationPrefs] = useState({
    sms: user?.notificationPrefs?.sms ?? true,
    email: user?.notificationPrefs?.email ?? true,
    push: user?.notificationPrefs?.push ?? true,
  });

  const handleSaveNotifications = async () => {
    setSaving(true);
    try {
      await authService.updateProfile({ notificationPrefs });
      addToast('Notification settings saved', 'success');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save settings', 'error');
    }
    setSaving(false);
  };


  const ToggleRow = ({ label, desc, checked, onChange }) => (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <Bell size={16} className={`text-${checked ? 'green' : 'slate'}-500`} />
        <div>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{label}</p>
          <p className="text-xs text-slate-400">{desc}</p>
        </div>
      </div>
      <label className="relative inline-flex h-6 w-10 items-center rounded-full">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="h-6 w-10 rounded-full"
        />
      </label>
    </div>
  );


  return (
    <div className="p-4 lg:p-6 max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Settings</h1>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card">
        <div className="flex items-center gap-2 mb-4">
          <Shield size={18} className="text-teal-500" />
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Appearance</h3>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {theme === 'light' ? <Sun className="text-yellow-500" size={20} /> : <Moon className="text-teal-400" size={20} />}
            <div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{theme === 'light' ? 'Light Mode' : 'Dark Mode'}</p>
              <p className="text-xs text-slate-400">Toggle theme appearance</p>
            </div>
          </div>
          <button
            onClick={toggleTheme}
            className={`w-12 h-7 rounded-full transition-colors ${theme === 'dark' ? 'bg-teal-600' : 'bg-slate-300'} relative`}
          >
            <motion.div
              layout
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              className={`w-5 h-5 rounded-full bg-white absolute top-1 ${theme === 'dark' ? 'right-1' : 'left-1'}`}
            />
          </button>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card">
        <div className="flex items-center gap-2 mb-4">
          <Bell size={18} className="text-teal-500" />
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Notification Preferences</h3>
        </div>
        <p className="text-xs text-slate-400 dark:text-slate-500 mb-4">
          Choose which channels you receive safety alerts on.
        </p>
        <div className="space-y-3">
          <ToggleRow label="SMS" desc="Receive text messages for emergencies"
            checked={notificationPrefs.sms}
            onChange={(v) => setNotificationPrefs({ ...notificationPrefs, sms: v })} />
          <ToggleRow label="Email" desc="Receive email alerts for emergencies"
            checked={notificationPrefs.email}
            onChange={(v) => setNotificationPrefs({ ...notificationPrefs, email: v })} />
          <ToggleRow label="Push" desc="Receive push notifications in your browser"
            checked={notificationPrefs.push}
            onChange={(v) => setNotificationPrefs({ ...notificationPrefs, push: v })} />
        </div>
        <button
          onClick={handleSaveNotifications}
          disabled={saving}
          className="mt-4 btn-primary px-6 py-2.5 flex items-center gap-2 text-sm"
        >
          {saving ? 'Saving...' : <><Save size={16} /> Save Preferences</>}
        </button>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card">
        <div className="flex items-center gap-2 mb-3">
          <Bell size={18} className="text-teal-500" />
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Push Notifications</h3>
        </div>
        <p className="text-xs text-slate-400 dark:text-slate-500 mb-4">
          Receive real-time push notifications on this device. Guardian devices
          will receive SOS alerts via web push even when the app is closed.
        </p>
        <PushStatusCard />
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card">
        <div className="flex items-center gap-2 mb-3">
          <Lock size={18} className="text-teal-500" />
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Privacy</h3>
        </div>
        <div className="space-y-2 text-sm text-slate-500 dark:text-slate-400">
          <p>• Location is only tracked during active safety journeys.</p>
          <p>• Tracking stops automatically when a journey ends or is cancelled.</p>
          <p>• You control when a journey starts and ends.</p>
          <p>• Private journey data is visible only to you and authorized guardians.</p>
          <p>• Community reports should not include personal information.</p>
          <p>• SHEGUARD does not guarantee personal safety.</p>
        </div>
      </motion.div>
    </div>
  );
}
