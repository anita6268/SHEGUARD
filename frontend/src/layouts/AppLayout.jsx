import { Outlet, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import MobileNav from '../components/MobileNav';
import useAuthStore from '../store/authStore';
import useThemeStore from '../store/themeStore';
import useToastStore from '../store/toastStore';
import { connectSocket, disconnectSocket, onNotification, setupNotificationListeners, removeNotificationListeners } from '../services/socketService';
import { setupPushNotifications } from '../services/pushService';

export default function AppLayout() {
  const { token, user, refreshUser } = useAuthStore();
  const { theme, setTheme } = useThemeStore();
  const { addToast } = useToastStore();
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }
    if (!user) refreshUser();
    const socket = connectSocket();
    setTheme(theme);

    // Set up notification listeners
    setupNotificationListeners();
    const unsub = onNotification((notification) => {
      const title = notification?.title || notification?.type || 'New notification';
      const body = notification?.body || notification?.message || '';
      addToast(`${title}: ${body}`, 'info');
    });

    // Register for push notifications (with permission flow)
    setupPushNotifications().catch((err) => {
      console.warn('[push] Auto-setup failed:', err.message || err);
    });

    return () => {
      unsub();
      removeNotificationListeners();
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-navy-950 flex" data-theme={theme}>
      <Sidebar />
      <main className="flex-1 min-w-0 pb-16 lg:pb-0 safe-bottom">
        <Outlet />
      </main>
      <MobileNav />
    </div>
  );
}
