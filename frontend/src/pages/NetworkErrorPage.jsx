import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { WifiOff, RefreshCw } from 'lucide-react';
import api from '../services/api';

export default function NetworkErrorPage() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(false);

  const checkConnection = async () => {
    setChecking(true);
    try {
      await api.get('/health');
      navigate('/dashboard');
    } catch {
      // still down
    }
    setChecking(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card max-w-md w-full text-center"
      >
        <div className="w-16 h-16 rounded-2xl bg-coral-100 dark:bg-coral-900/30 flex items-center justify-center mx-auto mb-4">
          <WifiOff className="text-coral-500" size={32} />
        </div>
        <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-2">Connection Error</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          Unable to connect to the SHEGUARD backend server. Please make sure the backend is running and your network connection is active.
        </p>
        <button onClick={checkConnection} disabled={checking} className="btn-primary px-6 py-2.5 flex items-center gap-2 text-sm mx-auto">
          <RefreshCw size={16} className={checking ? 'animate-spin' : ''} />
          {checking ? 'Checking...' : 'Retry Connection'}
        </button>
      </motion.div>
    </div>
  );
}
