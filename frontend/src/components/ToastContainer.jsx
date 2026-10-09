import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, XCircle, X } from 'lucide-react';
import useToastStore from '../store/toastStore';

const icons = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertCircle,
  info: Info,
};

const colors = {
  success: 'text-green-500 bg-green-50 dark:bg-green-900/30',
  error: 'text-coral-500 bg-coral-50 dark:bg-coral-900/30',
  warning: 'text-yellow-500 bg-yellow-50 dark:bg-yellow-900/30',
     info: 'text-teal-500 bg-teal-50 dark:bg-teal-900/30',
};

export default function ToastContainer() {
  const { toasts, removeToast } = useToastStore();

  return (
    <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      <AnimatePresence>
        {toasts.map((t) => {
          const Icon = icons[t.type] || Info;
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 100 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 100 }}
              className={`glass-card flex items-start gap-3 p-4 pointer-events-auto ${colors[t.type] || colors.info}`}
            >
              <Icon size={20} className="flex-shrink-0 mt-0.5" />
              <p className="flex-1 text-sm text-slate-700 dark:text-slate-200">{t.message}</p>
              <button onClick={() => removeToast(t.id)} className="text-slate-400 hover:text-slate-600">
                <X size={16} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
