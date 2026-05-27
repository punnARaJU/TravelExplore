import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { base44 } from '@/api/travelExploreClient';
import { ArrowLeft, CheckCircle2, Compass, Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import ParticleField from '../components/3d/ParticleField';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const email = useMemo(() => params.get('email') || '', [params]);
  const token = useMemo(() => params.get('token') || '', [params]);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email || !token) {
      setError('This reset link is missing required information.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await base44.auth.resetPassword({ email, token, password });
      setDone(true);
    } catch (err) {
      setError(err.message || 'Failed to reset password. Please request a new link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #020c06 0%, #031a0d 50%, #041f11 100%)' }}
    >
      <ParticleField count={50} className="opacity-40" />
      <div className="absolute top-1/3 left-1/3 w-96 h-96 rounded-full bg-emerald-600/8 blur-[120px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 w-full max-w-md mx-auto px-4"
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
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #059669, #0d9488)' }}>
              <Compass className="h-5 w-5 text-white" />
            </div>
            <span className="font-black text-xl text-white">Travel<span className="text-emerald-400">Track</span></span>
          </div>

          {done ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-4"
            >
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5"
                style={{ background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.3)' }}>
                <CheckCircle2 className="h-8 w-8 text-emerald-400" />
              </div>
              <h1 className="text-xl font-black text-white mb-2">Password updated</h1>
              <p className="text-slate-400 text-sm mb-6">You can now sign in with your new password.</p>
              <Link to="/Login" className="inline-flex h-11 px-5 rounded-xl font-bold text-white items-center justify-center"
                style={{ background: 'linear-gradient(135deg, #059669, #0d9488)' }}>
                Back to Sign In
              </Link>
            </motion.div>
          ) : (
            <>
              <h1 className="text-2xl font-black text-white mb-1">Reset password</h1>
              <p className="text-slate-400 text-sm mb-7">Create a new password for {email || 'your account'}.</p>

              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-5 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm"
                >
                  {error}
                </motion.div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <PasswordInput
                  label="New Password"
                  value={password}
                  onChange={setPassword}
                  showPass={showPass}
                  onToggleShow={() => setShowPass((value) => !value)}
                />
                <PasswordInput
                  label="Confirm Password"
                  value={confirm}
                  onChange={setConfirm}
                  showPass={showPass}
                  onToggleShow={() => setShowPass((value) => !value)}
                />

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-60"
                  style={{ background: 'linear-gradient(135deg, #059669, #0d9488)', boxShadow: '0 8px 30px rgba(5,150,105,0.4)' }}
                >
                  {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Reset Password'}
                </button>
              </form>
            </>
          )}

          <div className="mt-6 pt-5 border-t border-white/5 text-center">
            <Link to="/Login" className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-300 text-sm font-medium transition-colors">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function PasswordInput({ label, value, onChange, showPass, onToggleShow }) {
  return (
    <div className="space-y-1.5">
      <label className="text-slate-300 text-sm font-semibold">{label}</label>
      <div className="relative">
        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
        <input
          type={showPass ? 'text' : 'password'}
          value={value}
          onChange={e => onChange(e.target.value)}
          required
          className="w-full pl-10 pr-11 h-12 rounded-xl text-sm text-white placeholder-slate-600 focus:outline-none transition-all"
          style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
        />
        <button
          type="button"
          onClick={onToggleShow}
          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
          aria-label={showPass ? 'Hide password' : 'Show password'}
        >
          {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}
