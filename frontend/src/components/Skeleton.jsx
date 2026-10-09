import { motion } from 'framer-motion';

export default function Skeleton({ className = '', rounded = 'rounded-xl' }) {
  return (
    <div className={`${rounded} bg-slate-200 dark:bg-navy-800 overflow-hidden ${className}`}>
      <motion.div
        initial={{ x: '-100%' }}
        animate={{ x: '100%' }}
        transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
        className="h-full w-full bg-gradient-to-r from-transparent via-white/20 to-transparent"
      />
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="glass-card space-y-3 p-5">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-3 w-2/3" />
      <Skeleton className="h-3 w-1/2" />
    </div>
  );
}
