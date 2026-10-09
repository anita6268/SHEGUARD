import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LucideIcons } from '../lib/icons';
import { NAV_ITEMS } from '../constants';
import useAuthStore from '../store/authStore';
import Logo from './Logo';
import useThemeStore from '../store/themeStore';
import { Sun, Moon, LogOut, Home, Route, Shield, Users, Map, Flag, History, Phone, Settings, User } from 'lucide-react';

export default function Sidebar() {
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();

  return (
    <aside className="hidden lg:flex flex-col w-64 h-screen sticky top-0 glass-nav border-r border-white/20 dark:border-navy-700/50 p-4 overflow-y-auto">
      <div className="px-2 py-3 mb-6">
        <Logo />
      </div>

      <nav className="flex-1 overflow-y-auto scrollbar-hide space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = LucideIcons[item.icon] || LucideIcons.Circle;
          const active = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
          return (
            <Link key={item.path} to={item.path}>
              <motion.div
                whileHover={{ x: 4 }}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                  active
                    ? 'bg-teal-600 text-white shadow-lg shadow-teal-500/30'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800'
                }`}
              >
                <Icon size={20} />
                <span className="text-sm font-medium">{item.label}</span>
              </motion.div>
            </Link>
          );
        })}
      </nav>

      <div className="pt-3 border-t border-slate-200 dark:border-navy-700 space-y-1">
        <button
          onClick={toggleTheme}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800 transition-all"
        >
          {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
          <span className="text-sm font-medium">{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
        </button>
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="w-9 h-9 rounded-full bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center text-teal-600 dark:text-teal-300 font-semibold text-sm flex-shrink-0">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">{user?.name || 'User'}</p>
            <p className="text-xs text-slate-400 truncate">{user?.email || ''}</p>
          </div>
          <button onClick={logout} className="text-slate-400 hover:text-coral-500 transition-colors" title="Logout">
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </aside>
  );
}
