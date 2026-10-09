import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Bell, Check } from 'lucide-react';
import { notificationService } from '../services/authService';
import useAuthStore from '../store/authStore';
import useToastStore from '../store/toastStore';
import { formatDateTime } from '../utils';

const STATUS_COLORS = {
  sent: 'bg-green-500',
  delivered: 'bg-green-400',
  queued: 'bg-amber-500',
  failed: 'bg-coral-500',
  not_configured: 'bg-slate-400',
  read: 'bg-blue-400',
};

export default function NotificationCenter({ maxItems = 20, compact = false }) {
  const { user } = useAuthStore();
  const { addToast } = useToastStore();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(null);

  const fetchNotifications = async () => {
    try {
      const data = await notificationService.list({ limit: maxItems });
      setNotifications(data);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    fetchNotifications();
  }, [user, maxItems]);

  const handleMarkRead = async (id) => {
    setMarking(id);
    try {
      await notificationService.markRead(id);
      setNotifications((prev) =>
        prev.map((n) =>
          n._id === id ? { ...n, status: 'read', readAt: new Date().toISOString() } : n
        )
      );
    } catch (err) {
      addToast('Failed to mark notification as read', 'error');
    } finally {
      setMarking(null);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, status: 'read', readAt: new Date().toISOString() }))
      );
      addToast('All notifications marked as read', 'success');
    } catch (err) {
      addToast('Failed to mark notifications', 'error');
    }
  };

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  if (loading) return <div className={compact ? 'p-2' : 'p-4'}>Loading...</div>;

  if (compact) {
    return (
      <div className="relative">
        <Bell size={20} className="text-slate-600 dark:text-slate-300 cursor-pointer" onClick={fetchNotifications} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-coral-500 text-white text-xs rounded-full flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="glass-card p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Notifications</h3>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="text-xs font-medium text-teal-600 hover:underline"
          >
            Mark all read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="text-center py-8 text-slate-400 dark:text-slate-500">
          <Bell size={32} className="mx-auto mb-2 opacity-30" />
          <p>No notifications yet.</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {notifications.map((n) => (
            <motion.div
              key={n._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
                          className={`glass-card border border-slate-200 dark:border-navy-700/50 p-3 ${!n.readAt ? 'ring-2 ring-teal-400/30' : ''} transition-all`}
            >
              <div className="flex items-start gap-3">
                <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${STATUS_COLORS[n.status] || STATUS_COLORS.sent}`} />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm text-slate-800 dark:text-slate-200">{n.title}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">{n.message}</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">{formatDateTime(n.createdAt)}</p>
                </div>
                {!n.readAt && (
                  <button
                    onClick={() => handleMarkRead(n._id)}
                    disabled={marking === n._id}
                    className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                    title="Mark as read"
                  >
                    <Check size={14} className="text-slate-600 dark:text-slate-300" />
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
