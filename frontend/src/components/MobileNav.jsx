import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LucideIcons } from '../lib/icons';
import { MOBILE_NAV } from '../constants';

export default function MobileNav() {
  const location = useLocation();

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 glass-nav safe-bottom">
      <div className="flex items-center justify-around px-2 py-2">
        {MOBILE_NAV.map((item) => {
          const Icon = LucideIcons[item.icon] || LucideIcons.Circle;
          const active = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
          return (
            <Link key={item.path} to={item.path} className="flex-1">
              <motion.div
                whileTap={{ scale: 0.9 }}
                className={`flex flex-col items-center gap-1 py-2.5 rounded-xl transition-all ${
                  active ? 'text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-900/20' : 'text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300'
                }`}
              >
                <div className="w-10 h-10 flex items-center justify-center touch-target">
                  <Icon size={22} />
                </div>
                <span className="text-[10px] font-medium mt-0.5" style={{ fontSize: '10px' }}>{item.label}</span>
              </motion.div>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
