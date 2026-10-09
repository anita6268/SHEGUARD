import { Shield } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Logo({ size = 'md', showText = true }) {
  const sizes = { sm: 'w-8 h-8', md: 'w-10 h-10', lg: 'w-14 h-14' };
  const iconSizes = { sm: 18, md: 24, lg: 32 };
  const textSizes = { sm: 'text-base', md: 'text-xl', lg: 'text-2xl' };

  return (
    <div className="flex items-center gap-2.5">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
                className={`${sizes[size]} rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 flex items-center justify-center shadow-lg shadow-teal-500/30`}
      >
        <Shield size={iconSizes[size]} className="text-white" />
      </motion.div>
      {showText && (
        <div className="flex flex-col leading-none">
                    <span className={`font-extrabold ${textSizes[size]} tracking-tight text-navy-800 dark:text-white`}>
            SHE<span className="text-teal-600">GUARD</span>
          </span>
          {size !== 'sm' && (
            <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 font-medium tracking-wide">
              Safety Journey Intelligence
            </span>
          )}
        </div>
      )}
    </div>
  );
}
