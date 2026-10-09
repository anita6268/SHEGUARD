import { Shield, Eye, MapPin, Clock, Users, AlertTriangle, Lock } from 'lucide-react';
import Logo from '../components/Logo';

export default function PrivacyPage() {
  const sections = [
    { icon: MapPin, title: 'Location Usage', text: 'Location data is only collected during active safety journeys. Tracking stops automatically when a journey ends or is cancelled. You control when a journey starts.' },
    { icon: Users, title: 'Guardian Access', text: 'Private journey information is visible only to you and the guardians you authorize. Guardians see only journeys they are linked to.' },
    { icon: Eye, title: 'Community Reports', text: 'Community reports should avoid including personal information. Reports are user-submitted and not automatically verified by SHEGUARD.' },
    { icon: AlertTriangle, title: 'No Safety Guarantee', text: 'SHEGUARD does not predict crime and does not guarantee personal safety. It is a proactive journey monitoring tool that helps you stay connected with trusted contacts.' },
    { icon: Lock, title: 'Data Security', text: 'Your data is protected with JWT authentication and bcrypt password hashing. Only authenticated users can access their own data.' },
  ];

  return (
    <div className="p-4 lg:p-6 max-w-2xl mx-auto space-y-6">
      <div className="text-center mb-6">
        <Logo size="md" />
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mt-4">Privacy & Safety</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">How SHEGUARD handles your data and safety</p>
      </div>

      {sections.map((s, i) => (
        <div key={i} className="glass-card">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center flex-shrink-0">
              <s.icon className="text-teal-500" size={20} />
            </div>
            <div>
              <h3 className="font-semibold text-slate-700 dark:text-slate-200 mb-1">{s.title}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">{s.text}</p>
            </div>
          </div>
        </div>
      ))}

      <div className="glass-card bg-brand-50 dark:bg-teal-900/20">
        <div className="flex items-center gap-2 mb-2">
          <Shield className="text-teal-500" size={20} />
          <h3 className="font-semibold text-slate-700 dark:text-slate-200">Our Commitment</h3>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Start a journey. Stay connected. Check in. Get help when you need it. Your safety is your control.
        </p>
      </div>
    </div>
  );
}
