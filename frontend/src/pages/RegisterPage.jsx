import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, User, Phone, Shield } from 'lucide-react';
import useAuthStore from '../store/authStore';
import Logo from '../components/Logo';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register, loading, error, clearError } = useAuthStore();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await register(form.name, form.email, form.password, form.phone);
      navigate('/dashboard');
    } catch {}
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-8"
    >
      <div className="flex justify-center mb-6">
        <Logo size="lg" />
      </div>
      <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 text-center mb-1">Create Account</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 text-center mb-6">Join SHEGUARD for safer journeys</p>

      {error && (
        <div className="bg-coral-50 dark:bg-coral-900/30 text-coral-600 dark:text-coral-300 text-sm rounded-xl p-3 mb-4">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="relative">
          <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Full Name"
            value={form.name}
            onChange={(e) => { setForm({ ...form, name: e.target.value }); clearError(); }}
            className="input-field pl-10"
            required
          />
        </div>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="email"
            placeholder="Email Address"
            value={form.email}
            onChange={(e) => { setForm({ ...form, email: e.target.value }); clearError(); }}
            className="input-field pl-10"
            required
          />
        </div>
        <div className="relative">
          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="tel"
            placeholder="Phone (optional)"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="input-field pl-10"
          />
        </div>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="password"
            placeholder="Password (min 6 characters)"
            value={form.password}
            onChange={(e) => { setForm({ ...form, password: e.target.value }); clearError(); }}
            className="input-field pl-10"
            required
          />
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full py-3 flex items-center justify-center gap-2">
          {loading ? <Shield className="animate-pulse" size={20} /> : 'Create Account'}
        </button>
      </form>

      <p className="text-sm text-slate-500 dark:text-slate-400 text-center mt-4">
        Already have an account?{' '}
        <Link to="/login" className="text-teal-600 font-semibold hover:underline">Sign In</Link>
      </p>
    </motion.div>
  );
}
