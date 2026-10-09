import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Bell,
  BellOff,
  CheckCircle,
  AlertCircle,
  XCircle,
  ShieldCheck,
  Send,
  RefreshCw,
} from 'lucide-react';
import api from '../services/api';
import { checkPushStatus, setupPushNotifications } from '../services/pushService';
import useToastStore from '../store/toastStore';

const statusConfig = {
  subscribed: {
    icon: ShieldCheck,
    color: 'text-green-500',
    bg: 'bg-green-500/10 border-green-500/30',
    label: 'Push Enabled',
    desc: 'Guardian devices will receive real-time push notifications.',
  },
  permission_required: {
    icon: AlertCircle,
    color: 'text-yellow-500',
    bg: 'bg-yellow-500/10 border-yellow-500/30',
    label: 'Permission Required',
    desc: 'Click "Enable Push" and allow notifications to receive SOS alerts.',
  },
  permission_denied: {
    icon: XCircle,
    color: 'text-coral-500',
    bg: 'bg-coral-500/10 border-coral-500/30',
    label: 'Permission Denied',
    desc: 'Notifications were blocked. Update your browser site settings to allow notifications.',
  },
  not_configured: {
    icon: BellOff,
    color: 'text-slate-500',
    bg: 'bg-slate-500/10 border-slate-300/30',
    label: 'Not Configured',
    desc: 'VAPID keys are not configured on the server. Push notifications are unavailable.',
  },
  not_supported: {
    icon: BellOff,
    color: 'text-slate-500',
    bg: 'bg-slate-500/10 border-slate-300/30',
    label: 'Not Supported',
    desc: 'Your browser does not support web push notifications.',
  },
  error: {
    icon: XCircle,
    color: 'text-coral-500',
    bg: 'bg-coral-500/10 border-coral-500/30',
    label: 'Delivery Error',
    desc: 'Something went wrong while setting up push notifications.',
  },
};

const getConfig = (status) => statusConfig[status] || statusConfig.error;

export default function PushStatusCard() {
  const { addToast } = useToastStore();
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const refresh = async () => {
    setLoading(true);
    try {
      const s = await checkPushStatus();
      setStatus(s);
    } catch (err) {
      setStatus({ supported: false, status: 'error', reason: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const handleEnable = async () => {
    setActionLoading(true);
    try {
      const result = await setupPushNotifications();
      setStatus(result);
      if (result.status === 'subscribed') {
        addToast('Push notifications enabled successfully!', 'success');
      } else if (result.status === 'permission_required') {
        addToast('Permission required — please allow notifications in the browser prompt.', 'warning');
      } else if (result.status === 'permission_denied') {
        addToast('Permission denied. Update your browser site settings.', 'error');
      } else {
        addToast(result.reason || 'Unable to enable push notifications.', 'error');
      }
    } catch (err) {
      addToast('Failed to set up push notifications.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleTestPush = async () => {
    setActionLoading(true);
    try {
      const res = await api.post('/notifications/test-push');
      if (res.data.sent) {
        addToast('Test push notification sent! Check your device.', 'success');
      } else {
        addToast(res.data.error || 'Test notification was not delivered.', 'error');
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to send test push.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-4">
        <div className="flex items-center gap-3">
          <RefreshCw size={20} className="text-slate-400 animate-spin" />
          <p className="text-sm text-slate-500 dark:text-slate-400">Checking push notification status…</p>
        </div>
      </motion.div>
    );
  }

  const cfg = getConfig(status?.status);
  const Icon = cfg.icon;
  const canTest = status?.status === 'subscribed' || !!status?.subscribed;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`glass-card p-4 border transition-colors ${cfg.bg}`}
    >
      <div className="flex items-start gap-3">
        <div className={`mt-0.5 flex-shrink-0 ${cfg.color}`}>
          <Icon size={20} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{cfg.label}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{cfg.desc}</p>
          {status?.reason && status.status !== 'subscribed' && status.status !== 'permission_required' && (
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 italic">{status.reason}</p>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-col sm:flex-row gap-2">
        {status?.status !== 'subscribed' &&
          status?.status !== 'permission_denied' &&
          status?.status !== 'not_supported' &&
          status?.status !== 'not_configured' && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleEnable}
              disabled={actionLoading || !status?.supported}
              className="btn-primary px-4 py-2 text-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {actionLoading ? <RefreshCw size={14} className="animate-spin" /> : <Bell size={14} />}
              {actionLoading ? 'Enabling…' : 'Enable Push'}
            </motion.button>
          )}

        {canTest && (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleTestPush}
            disabled={actionLoading}
            className="btn-secondary px-4 py-2 text-sm flex items-center justify-center gap-2"
          >
            {actionLoading ? <RefreshCw size={14} className="animate-spin" /> : <Send size={14} />}
            {actionLoading ? 'Sending…' : 'Send Test Push'}
          </motion.button>
        )}

        <button
          onClick={refresh}
          disabled={actionLoading}
          className="ml-auto btn-ghost px-2 py-1 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
        >
          <RefreshCw size={12} />
        </button>
      </div>
    </motion.div>
  );
}
