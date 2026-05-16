import React from 'react';
import { MapPin, CheckCircle2, Clock, Navigation } from 'lucide-react';

const StatItem = ({ icon: Icon, label, value, color }) => (
  <div className="flex-1 flex flex-col items-center py-3 px-2">
    <div className="flex items-center gap-1.5 mb-0.5">
      <Icon className={`h-3.5 w-3.5 ${color}`} />
      <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wide hidden sm:inline">{label}</span>
    </div>
    <span className="text-lg font-bold text-white leading-none">{value}</span>
    <span className="text-[10px] text-slate-500 sm:hidden mt-0.5">{label}</span>
  </div>
);

export default function MapStatsBar({ journeys, filtered }) {
  const completed = filtered.filter(j => j.status === 'completed').length;
  const inProgress = filtered.filter(j => j.status === 'in_progress').length;
  const planned = filtered.filter(j => j.status === 'planned').length;

  return (
    <div className="mx-4 mb-4 rounded-2xl bg-slate-900/80 backdrop-blur-md border border-white/10 shadow-xl">
      <div className="flex items-center divide-x divide-white/10">
        <StatItem icon={MapPin} label="Shown" value={filtered.length} color="text-emerald-400" />
        <StatItem icon={CheckCircle2} label="Completed" value={completed} color="text-emerald-400" />
        <StatItem icon={Navigation} label="In Progress" value={inProgress} color="text-amber-400" />
        <StatItem icon={Clock} label="Planned" value={planned} color="text-blue-400" />
      </div>
    </div>
  );
}