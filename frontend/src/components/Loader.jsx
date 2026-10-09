import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';

export default function Loader({ label = 'Loading...', fullScreen = false }) {
  const content = (
    <div className="flex flex-col items-center justify-center gap-3 py-8">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
      >
        <Loader2 className="text-teal-500" size={32} />
      </motion.div>
      <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-navy-950">
        {content}
      </div>
    );
  }
  return content;
}
