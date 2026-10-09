import { motion } from 'framer-motion';
import { getShieldStatus } from '../utils';
import { SHIELD_DISCLAIMER } from '../constants';
import { ShieldCheck, Clock, AlertTriangle, Siren, ShieldOff } from 'lucide-react';

const iconMap = { ShieldCheck, Clock, AlertTriangle, Siren, ShieldOff };

export default function ShieldStatus({ journey, size = 'md' }) {
  const status = getShieldStatus(journey);
  const Icon = iconMap[status.icon] || ShieldOff;

  const sizes = {
    sm: { card: 'p-3', icon: 'w-8 h-8', iconSize: 16, label: 'text-sm', desc: 'text-xs' },
    md: { card: 'p-4', icon: 'w-10 h-10', iconSize: 20, label: 'text-base', desc: 'text-xs' },
    lg: { card: 'p-6', icon: 'w-14 h-14', iconSize: 28, label: 'text-xl', desc: 'text-sm' },
  };
  const s = sizes[size];

  return (
    <div className={`glass-card ${s.card} bg-gradient-to-br ${status.bg} text-white border-0`}>
      <div className="flex items-center gap-3">
        <div className={`${s.icon} rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0`}>
          <Icon size={s.iconSize} />
        </div>
        <div className="flex-1 min-w-0">
          <p className={`${s.label} font-bold leading-tight`}>{status.label}</p>
          <p className={`${s.desc} text-white/80 mt-0.5`}>{status.description}</p>
        </div>
      </div>
      {size === 'lg' && (
        <p className="text-xs text-white/60 mt-3 pt-3 border-t border-white/20">
          {SHIELD_DISCLAIMER}
        </p>
      )}
    </div>
  );
}
