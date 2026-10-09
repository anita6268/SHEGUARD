import { motion, AnimatePresence } from 'framer-motion';
import { Phone, X, PhoneCall } from 'lucide-react';
import { useEffect, useState } from 'react';
import useAuthStore from '../store/authStore';

/**
 * EmergencyCallModal — real phone-call options via device tel: links.
 * Optionally shows a Twilio Voice button when configured on the backend.
 * No simulated/fake calls remain.
 */
export default function EmergencyCallModal({ open, onClose, contacts = [] }) {
  const { user } = useAuthStore();
  const [voiceAvailable, setVoiceAvailable] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!open) return;
    fetch(import.meta.env.VITE_API_URL + '/health')
      .then((r) => r.json())
      .then((d) => { if (!cancelled) setVoiceAvailable(!!d.features?.twilioVoice); })
      .catch(() => { if (!cancelled) setVoiceAvailable(false); });
    return () => { cancelled = true; };
  }, [open]);

  const allContacts = [...(user?.emergencyContacts || []), ...contacts];
  const seen = new Set();
  const unique = allContacts.filter((c) => { if (seen.has(c.phone)) return false; seen.add(c.phone); return true; });

  if (!open) return null;

  const triggerVoiceCall = async () => {
    try {
      const r = await fetch(import.meta.env.VITE_API_URL + '/emergency/voice-call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: unique[0]?.phone, journeyId: user?.activeJourney }),
      });
      const data = await r.json();
      if (data.status === 'not_configured') alert('Twilio Voice is not configured on the server.');
      else alert('Voice call initiated via Twilio.');
    } catch { alert('Failed to initiate voice call.'); }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-[9999] bg-black/60 flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}              className="glass-card shadow-2xl max-w-md w-full p-0"
        >
          <div className="bg-coral-50 dark:bg-coral-900/30 px-4 py-3 border-b flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PhoneCall size={20} className="text-coral-600 dark:text-coral-400" />
              <span className="font-semibold text-coral-600 dark:text-coral-300">Emergency Call</span>
            </div>
                        <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 min-h-[44px] min-w-[44px] flex items-center justify-center">
              <X size={20} className="text-slate-600 dark:text-slate-300" />
            </button>
          </div>

          <div className="p-4 space-y-3">
            {unique.length > 0 ? (
              <>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                  Select a contact to call. Calls use your device phone app.
                </p>
                {unique.map((c, i) => (
                  <motion.a
                    key={i} href={`tel:${c.phone}`} whileTap={{ scale: 0.97 }}
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-400 to-teal-600 flex items-center justify-center text-white font-bold">
                        {c.name?.charAt(0).toUpperCase() || 'C'}
                      </div>
                      <div>
                        <p className="font-medium text-slate-800 dark:text-slate-200">{c.name}</p>
                        <p className="text-sm text-slate-500 dark:text-slate-400">{c.phone}</p>
                      </div>
                    </div>
                    <Phone size={18} className="text-green-600 dark:text-green-400 group-hover:scale-110" />
                  </motion.a>
                ))}
                {voiceAvailable && (
                  <motion.button
                    whileTap={{ scale: 0.97 }} onClick={triggerVoiceCall}
                    className="w-full flex items-center justify-center gap-2 py-2.5 text-sm font-medium text-white bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl shadow-lg"
                  >
                    <Phone size={18} /> Call via SHEGUARD Voice (Twilio)
                  </motion.button>
                )}
              </>
            ) : (
              <div className="text-center py-6">
                <Phone size={40} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
                <p className="text-slate-500 dark:text-slate-400 text-sm">No emergency contacts configured.</p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">Add contacts in Settings.</p>
              </div>
            )}
          </div>

          <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border-t">
            <button onClick={onClose} className="w-full py-3 text-sm font-medium text-slate-600 dark:text-slate-300 min-h-[44px]">
              Close
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}