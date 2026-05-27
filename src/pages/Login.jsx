import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { base44 } from '@/api/travelExploreClient';
import { AlertCircle, Eye, EyeOff, Mail, Lock, Compass, ArrowRight, Loader2 } from 'lucide-react';
import ParticleField from '../components/3d/ParticleField';

const PERKS = [
  { emoji: '🌍', text: 'Track unlimited journeys' },
  { emoji: '🤖', text: 'AI-powered itineraries' },
  { emoji: '💰', text: 'Smart budget tracking' },
  { emoji: '📸', text: 'Photo memories gallery' },
];

export default function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [accountMissing, setAccountMissing] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      setError('Please fill in all fields.');
      return;
    }
    setLoading(true);
    setError('');
    setAccountMissing(false);
    try {
      await base44.auth.signInWithEmail(form.email, form.password);
      navigate('/');
    } catch (err) {
      setAccountMissing(err.code === 'ACCOUNT_NOT_FOUND' || err.status === 404);
      setError(err.message || 'Failed to sign in. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden py-8"
      style={{ background: 'linear-gradient(135deg, #020c06 0%, #031a0d 50%, #041f11 100%)' }}
    >
      <ParticleField count={60} className="opacity-50" />
      <div className="absolute top-1/3 right-1/4 w-96 h-96 rounded-full bg-emerald-600/8 blur-[120px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-4xl mx-auto px-4 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
        {/* Left: Perks */}
        <motion.div
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
          className="hidden md:block"
        >
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #059669, #0d9488)', boxShadow: '0 8px 25px rgba(5,150,105,0.4)' }}>
              <Compass className="h-6 w-6 text-white" />
            </div>
            <span className="font-black text-2xl text-white">Travel<span className="text-emerald-400">Track</span></span>
          </div>

          <h2 className="text-4xl font-black text-white leading-tight mb-4">
            Welcome back<br />
            <span className="text-emerald-400">explorer</span>
          </h2>
          <p className="text-slate-400 mb-8 text-sm leading-relaxed">
            Sign in to continue planning and tracking your adventures.
          </p>

          <div className="space-y-4">
            {PERKS.map((perk, i) => (
              <motion.div
                key={perk.text}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.1 }}
                className="flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0"
                  style={{ background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.2)' }}>
                  {perk.emoji}
                </div>
                <span className="text-slate-300 font-medium">{perk.text}</span>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Right: Form */}
        <motion.div
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.1 }}
        >
          <div
            className="rounded-3xl p-8"
            style={{
              background: 'rgba(255,255,255,0.04)',
              backdropFilter: 'blur(24px)',
              border: '1px solid rgba(255,255,255,0.08)',
              boxShadow: '0 25px 80px rgba(0,0,0,0.5)',
            }}
          >
            <h1 className="text-2xl font-black text-white mb-1">Sign in 🔐</h1>
            <p className="text-slate-400 text-sm mb-7">Welcome back to your travel journey.</p>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-5 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-transparent text-sm"
              >
                ⚠️ {error}
                <div className="mt-3 flex items-start gap-3 rounded-lg bg-slate-950/30 p-3 text-slate-100">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
                  <div>
                    <p className="font-semibold text-white">We could not sign you in</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">{error}</p>
                    {accountMissing && (
                      <Link
                        to="/Register"
                        className="mt-3 inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-400"
                      >
                        Create an account <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-slate-300 text-sm font-semibold">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    type="email"
                    value={form.email}
                    onChange={e => set('email', e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="w-full pl-10 pr-4 h-12 rounded-xl text-sm text-white placeholder-slate-600 focus:outline-none transition-all"
                    style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label className="text-slate-300 text-sm font-semibold">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={form.password}
                    onChange={e => set('password', e.target.value)}
                    placeholder="Your password"
                    required
                    className="w-full pl-10 pr-12 h-12 rounded-xl text-sm text-white placeholder-slate-600 focus:outline-none transition-all"
                    style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
                  />
                  <button type="button" onClick={() => setShowPass(s => !s)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-60 mt-2"
                style={{ background: 'linear-gradient(135deg, #059669, #0d9488)', boxShadow: '0 8px 30px rgba(5,150,105,0.4)' }}
              >
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <>Sign In <ArrowRight className="h-4 w-4" /></>}
              </button>
            </form>

            <div className="flex items-center gap-2 my-4">
              <div className="flex-1 h-px bg-slate-700" />
              <span className="text-slate-500 text-xs">OR</span>
              <div className="flex-1 h-px bg-slate-700" />
            </div>

            <Link to="/ForgotPassword" className="block text-center text-slate-400 hover:text-emerald-400 font-semibold text-sm transition-colors mb-6">
              Forgot your password?
            </Link>

            <p className="text-center text-slate-500 text-sm">
              Don't have an account?{' '}
              <Link to="/Register" className="text-emerald-400 hover:text-emerald-300 font-semibold transition-colors">Create one</Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
