import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, ArrowRight, Star, Users, Map } from 'lucide-react';
import Globe3D from '../3d/Globe3D';
import ParticleField from '../3d/ParticleField';

const FEATURE_PILLS = [
  { icon: '✈️', label: 'Smart Itineraries' },
  { icon: '🗺️', label: 'Live Map Tracking' },
  { icon: '📸', label: 'Photo Journals' },
  { icon: '💰', label: 'Budget Manager' },
  { icon: '🤖', label: 'AI Planner' },
];

const STATS = [
  { icon: Map, value: '10K+', label: 'Journeys' },
  { icon: Users, value: '5K+', label: 'Travelers' },
  { icon: Star, value: '4.9', label: 'Rating' },
];

export default function HeroSection({ onCreateJourney }) {
  const [globeSize, setGlobeSize] = useState(280);

  return (
    <section className="relative overflow-hidden min-h-[92vh] flex items-center">
      {/* Deep space background */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#030d07] via-[#041a10] to-[#071f15]" />
      <ParticleField count={80} className="opacity-70" />

      {/* Radial glow accent */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full bg-emerald-600/10 blur-[120px] pointer-events-none" />
      <div className="absolute top-1/3 right-1/4 w-64 h-64 rounded-full bg-teal-500/8 blur-[80px] pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Left: Text */}
          <div>
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="inline-flex items-center gap-2 mb-6 px-4 py-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 backdrop-blur-sm"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-emerald-300 text-sm font-medium tracking-wide">World's Smartest Travel Tracker</span>
            </motion.div>

            {/* Heading */}
            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-5xl sm:text-6xl lg:text-7xl font-black leading-[1.05] mb-6"
            >
              <span className="text-white">Plan.</span>
              {' '}
              <span
                style={{
                  background: 'linear-gradient(135deg, #34d399 0%, #10b981 40%, #0ea5e9 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                }}
              >
                Explore.
              </span>
              <br />
              <span className="text-white">Remember.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-lg text-slate-400 mb-8 max-w-lg leading-relaxed"
            >
              The ultimate travel companion. Create stunning itineraries, track every stop,
              manage budgets, and relive memories — all in one beautifully designed app.
            </motion.p>

            {/* Feature pills */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="flex flex-wrap gap-2 mb-10"
            >
              {FEATURE_PILLS.map((pill, i) => (
                <motion.span
                  key={pill.label}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.4 + i * 0.07 }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-slate-300 text-xs font-medium backdrop-blur-sm hover:border-emerald-500/40 hover:text-emerald-300 transition-colors"
                >
                  <span>{pill.icon}</span>{pill.label}
                </motion.span>
              ))}
            </motion.div>

            {/* CTA */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.55 }}
              className="flex flex-wrap gap-4 items-center"
            >
              <button
                onClick={onCreateJourney}
                className="group relative flex items-center gap-2 px-8 py-4 rounded-2xl font-bold text-white text-base overflow-hidden shadow-2xl shadow-emerald-900/50 transition-all hover:scale-105 active:scale-95"
                style={{ background: 'linear-gradient(135deg, #059669, #0d9488)' }}
              >
                <span className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  style={{ background: 'linear-gradient(135deg, #10b981, #0f766e)' }} />
                <Plus className="h-5 w-5 relative z-10" />
                <span className="relative z-10">Start Your Journey</span>
                <ArrowRight className="h-5 w-5 relative z-10 group-hover:translate-x-1 transition-transform" />
              </button>
              <span className="text-slate-500 text-sm">Free forever • No credit card needed</span>
            </motion.div>

            {/* Stats */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="flex gap-8 mt-12"
            >
              {STATS.map((stat, i) => (
                <div key={stat.label} className="text-center">
                  <p className="text-2xl font-black text-white">{stat.value}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{stat.label}</p>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Right: 3D Globe */}
          <motion.div
            initial={{ opacity: 0, scale: 0.7, rotateY: -30 }}
            animate={{ opacity: 1, scale: 1, rotateY: 0 }}
            transition={{ delay: 0.2, duration: 1, type: 'spring', stiffness: 80 }}
            className="flex justify-center items-center relative"
          >
            {/* Outer glow ring */}
            <div className="absolute w-[360px] h-[360px] rounded-full border border-emerald-500/20 animate-spin" style={{ animationDuration: '20s' }} />
            <div className="absolute w-[420px] h-[420px] rounded-full border border-emerald-500/10 animate-spin" style={{ animationDuration: '35s', animationDirection: 'reverse' }} />

            {/* Globe container with 3D glow box */}
            <div
              className="relative rounded-full"
              style={{
                boxShadow: '0 0 80px 30px rgba(16,185,129,0.18), 0 0 200px 60px rgba(5,150,105,0.10)',
              }}
            >
              <Globe3D size={300} />
            </div>

            {/* Floating info cards around globe */}
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
              className="absolute -top-4 -right-8 bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl px-4 py-3 text-white text-xs shadow-xl"
            >
              <p className="font-bold text-emerald-300">📍 Paris, France</p>
              <p className="text-slate-400 mt-0.5">Day 3 of 7</p>
            </motion.div>

            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut', delay: 1 }}
              className="absolute -bottom-4 -left-8 bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl px-4 py-3 text-white text-xs shadow-xl"
            >
              <p className="font-bold text-amber-300">✈️ Tokyo → NYC</p>
              <p className="text-slate-400 mt-0.5">Planned • 14h flight</p>
            </motion.div>

            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ repeat: Infinity, duration: 3.5, ease: 'easeInOut', delay: 0.5 }}
              className="absolute top-1/2 -right-16 bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl px-3 py-2 text-xs shadow-xl"
            >
              <p className="text-emerald-300 font-bold">💰 $2,450</p>
              <p className="text-slate-400">Budget left</p>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Bottom wave */}
      <div className="absolute bottom-0 left-0 right-0">
        <svg viewBox="0 0 1440 80" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
          <path d="M0 80L1440 80L1440 40C1200 80 960 0 720 40C480 80 240 20 0 40L0 80Z" fill="rgba(15,23,42,0.5)" />
        </svg>
      </div>
    </section>
  );
}