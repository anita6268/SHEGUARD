import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Siren, Send, RefreshCw, CheckCircle2 } from 'lucide-react';
import ConfirmDialog from './ConfirmDialog';

export default function SOSButton({ onTrigger, disabled = false, size = 'md', status = 'idle', onRetry }) {
  const [confirm, setConfirm] = useState(false);
  const [pressing, setPressing] = useState(false);
  const timerRef = useRef(null);

  const sizes = {
    sm: 'w-24 h-24 text-sm',
    md: 'w-32 h-32 text-base',
    lg: 'w-40 h-40 text-lg',
    xl: 'w-48 h-48 text-xl',
    full: 'w-full h-48 text-xl',
  };

  const handlePressStart = () => {
    if (disabled || status === 'sending' || status === 'sent') return;
    setPressing(true);
    timerRef.current = setTimeout(() => {
      setConfirm(true);
      setPressing(false);
    }, 600);
  };

  const handlePressEnd = () => {
    setPressing(false);
    if (timerRef.current) clearTimeout(timerRef.current);
  };

  const handleConfirm = () => {
    setConfirm(false);
    onTrigger?.();
  };

  if (status === 'sent') {
    return (
      <div className="flex flex-col items-center justify-center gap-2 text-center">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="rounded-full bg-coral-500 flex items-center justify-center shadow-2xl shadow-coral-500/40"
        >
          <CheckCircle2 className="text-white" size={20} />
        </motion.div>
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">SOS Sent</p>
        <p className="text-xs text-slate-400">Guardians have been notified.</p>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="flex flex-col items-center justify-center gap-2 text-center">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="rounded-full bg-slate-400 flex items-center justify-center shadow-lg"
        >
          <Siren className="text-white" size={20} />
        </motion.div>
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">SOS Failed</p>
        <p className="text-xs text-slate-400 mb-2">Could not send alert.</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="btn-coral px-4 py-2 text-sm flex items-center gap-1"
          >
            <RefreshCw size={14} /> Retry
          </button>
        )}
      </div>
    );
  }

  return (
    <>
      <motion.button
        whileTap={{ scale: 0.95 }}
        onPointerDown={handlePressStart}
        onPointerUp={handlePressEnd}
        onPointerLeave={handlePressEnd}
        disabled={disabled || status === 'sending'}
        className={`${sizes[size]} rounded-full bg-gradient-to-br from-coral-500 to-coral-700 text-white font-bold flex flex-col items-center justify-center gap-2 shadow-2xl shadow-coral-500/40 transition-all ${pressing ? 'sos-pulse scale-105' : 'hover:shadow-coral-500/60'} ${disabled || status === 'sending' ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        {status === 'sending' ? (
          <RefreshCw size={24} className="animate-spin" />
        ) : (
          <>
            <Siren size={size === 'sm' ? 24 : size === 'xl' || size === 'full' ? 40 : 32} />
            <span>SOS</span>
            <span className="text-[10px] font-normal opacity-80">Press &amp; hold</span>
          </>
        )}
      </motion.button>

      <ConfirmDialog
        open={confirm}
        danger
        title="Activate SOS Emergency?"
        message="This will notify your guardians and create an emergency record. Only activate in a real emergency."
        confirmText="ACTIVATE SOS"
        onConfirm={handleConfirm}
        onCancel={() => setConfirm(false)}
      />
    </>
  );
}