import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LucideIcons } from '../lib/icons';

export default function QuickAction({ to, icon, label, color = 'teal', onClick }) {
  const Icon = LucideIcons[icon] || LucideIcons.Circle;
  const colorMap = {
    teal: 'from-teal-500 to-teal-700 shadow-teal-500/30',
    brand: 'from-teal-500 to-teal-700 shadow-teal-500/30',
    coral: 'from-coral-500 to-coral-700 shadow-coral-500/30',
    green: 'from-green-500 to-emerald-600 shadow-green-500/30',
    amber: 'from-amber-500 to-orange-600 shadow-amber-500/30',
    purple: 'from-violet-500 to-purple-600 shadow-violet-500/30',
    blue: 'from-blue-500 to-cyan-600 shadow-blue-500/30',
    navy: 'from-navy-500 to-navy-700 shadow-navy-500/30',
  };

  const content = (
    <motion.div
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      className="flex flex-col items-center gap-2 cursor-pointer"
    >
      <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${colorMap[color]} flex items-center justify-center shadow-lg`}>
        <Icon className="text-white" size={24} />
      </div>
      <span className="text-xs font-medium text-slate-600 dark:text-slate-300 text-center">{label}</span>
    </motion.div>
  );

  if (to) return <Link to={to}>{content}</Link>;
  return <div onClick={onClick}>{content}</div>;
}
