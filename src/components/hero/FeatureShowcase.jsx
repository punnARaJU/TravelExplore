import React from 'react';
import { motion } from 'framer-motion';
import FloatingCard3D from '../3d/FloatingCard3D';

const FEATURES = [
  {
    emoji: '🌍',
    title: 'Interactive Map',
    desc: 'Visualize your entire journey on a live 3D map with route overlays and stop markers.',
    gradient: 'from-emerald-500 to-teal-600',
    glow: 'emerald',
  },
  {
    emoji: '📅',
    title: 'Day-by-Day Planner',
    desc: 'Plan every hour of your trip with activities, times, locations, and personal notes.',
    gradient: 'from-violet-500 to-purple-700',
    glow: 'violet',
  },
  {
    emoji: '💰',
    title: 'Budget Tracker',
    desc: 'Track expenses per category in real-time with visual breakdowns and alerts.',
    gradient: 'from-amber-500 to-orange-600',
    glow: 'amber',
  },
  {
    emoji: '🤖',
    title: 'AI Itinerary',
    desc: 'Let AI generate a personalized day-by-day itinerary based on your preferences.',
    gradient: 'from-sky-500 to-blue-600',
    glow: 'sky',
  },
  {
    emoji: '📸',
    title: 'Photo Gallery',
    desc: 'Upload and organize trip photos linked to specific stops and accommodations.',
    gradient: 'from-rose-500 to-pink-600',
    glow: 'rose',
  },
  {
    emoji: '👥',
    title: 'Group Travel',
    desc: 'Add fellow travelers, assign packing items, and chat with your group in real-time.',
    gradient: 'from-cyan-500 to-teal-600',
    glow: 'cyan',
  },
];

export default function FeatureShowcase() {
  return (
    <section className="py-24 bg-gradient-to-b from-slate-900 to-slate-950 relative overflow-hidden">
      {/* Background grid */}
      <div className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm font-medium mb-4">
            Everything You Need
          </span>
          <h2 className="text-4xl sm:text-5xl font-black text-white mb-4">
            Travel Smarter, <span className="text-emerald-400">Not Harder</span>
          </h2>
          <p className="text-slate-400 text-lg max-w-xl mx-auto">
            Every feature crafted for the modern explorer
          </p>
        </motion.div>

        {/* Feature grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((feat, i) => (
            <motion.div
              key={feat.title}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
            >
              <FloatingCard3D
                className="group h-full bg-white/5 border border-white/10 rounded-3xl p-6 hover:border-white/25 transition-all duration-300 cursor-default"
                intensity={8}
              >
                {/* Icon */}
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${feat.gradient} flex items-center justify-center text-2xl mb-5 shadow-lg group-hover:scale-110 transition-transform duration-300`}
                  style={{ boxShadow: `0 8px 30px rgba(52,211,153,0.2)` }}
                >
                  {feat.emoji}
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{feat.title}</h3>
                <p className="text-slate-400 text-sm leading-relaxed">{feat.desc}</p>

                {/* Bottom gradient line */}
                <div className={`mt-5 h-0.5 rounded-full bg-gradient-to-r ${feat.gradient} opacity-0 group-hover:opacity-60 transition-opacity`} />
              </FloatingCard3D>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}