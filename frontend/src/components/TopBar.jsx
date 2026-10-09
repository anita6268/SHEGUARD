import { Link } from 'react-router-dom';
import { LucideIcons } from '../lib/icons';
import { motion } from 'framer-motion';

export default function TopBar({ title, showBack = false, backTo = '/dashboard', rightAction }) {
  return (
    <div className="sticky top-0 z-30 glass-nav px-4 py-3 flex items-center justify-between safe-top">
      <div className="flex items-center gap-3">
        {showBack && (
          <Link to={backTo}>
            <motion.div whileTap={{ scale: 0.9 }} className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-navy-800 flex items-center justify-center touch-target">
              <LucideIcons.ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
            </motion.div>
          </Link>
        )}
        <h1 className="text-lg font-bold text-slate-800 dark:text-navy-100">{title}</h1>
      </div>
      {rightAction}
    </div>
  );
}
