import React from 'react';
import { X, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses', color: '#94a3b8' },
  { value: 'planned', label: 'Planned', color: '#3b82f6' },
  { value: 'in_progress', label: 'In Progress', color: '#f59e0b' },
  { value: 'completed', label: 'Completed', color: '#10b981' },
  { value: 'cancelled', label: 'Cancelled', color: '#94a3b8' },
];

const TRANSPORT_OPTIONS = [
  { value: 'all', label: 'All Modes', emoji: '🌍' },
  { value: 'car', label: 'Car', emoji: '🚗' },
  { value: 'bus', label: 'Bus', emoji: '🚌' },
  { value: 'train', label: 'Train', emoji: '🚆' },
  { value: 'flight', label: 'Flight', emoji: '✈️' },
  { value: 'bike', label: 'Bike', emoji: '🚴' },
  { value: 'other', label: 'Other', emoji: '🧭' },
];

export default function MapFilterPanel({ filters, onChange, onClose, journeys }) {
  const reset = () => onChange({ status: 'all', transport: 'all', search: filters.search });

  const statusCounts = STATUS_OPTIONS.reduce((acc, opt) => {
    if (opt.value === 'all') {
      acc[opt.value] = journeys.length;
    } else {
      acc[opt.value] = journeys.filter(j => j.status === opt.value).length;
    }
    return acc;
  }, {});

  const transportCounts = TRANSPORT_OPTIONS.reduce((acc, opt) => {
    if (opt.value === 'all') {
      acc[opt.value] = journeys.length;
    } else {
      acc[opt.value] = journeys.filter(j => j.transport_mode === opt.value).length;
    }
    return acc;
  }, {});

  return (
    <div className="bg-white/95 dark:bg-slate-800/95 backdrop-blur-md rounded-2xl shadow-xl shadow-black/20 border border-white/20 p-5">
      <div className="flex items-center justify-between mb-5">
        <h3 className="font-semibold text-slate-800 dark:text-white text-sm">Filter Journeys</h3>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={reset}
            className="h-8 text-xs text-slate-500 hover:text-slate-700 gap-1"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </Button>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {/* Status filter */}
        <div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Status</p>
          <div className="flex flex-wrap gap-2">
            {STATUS_OPTIONS.map(opt => (
              <button
                key={opt.value}
                onClick={() => onChange(f => ({ ...f, status: opt.value }))}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  filters.status === opt.value
                    ? 'text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                }`}
                style={filters.status === opt.value ? { backgroundColor: opt.color } : {}}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: filters.status === opt.value ? 'rgba(255,255,255,0.7)' : opt.color }}
                />
                {opt.label}
                <span className={`ml-0.5 opacity-70 text-[10px] ${filters.status === opt.value ? 'text-white' : 'text-slate-400'}`}>
                  {statusCounts[opt.value]}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Transport filter */}
        <div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Transport Mode</p>
          <div className="flex flex-wrap gap-2">
            {TRANSPORT_OPTIONS.map(opt => (
              <button
                key={opt.value}
                onClick={() => onChange(f => ({ ...f, transport: opt.value }))}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  filters.transport === opt.value
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                }`}
              >
                <span>{opt.emoji}</span>
                {opt.label}
                <span className={`ml-0.5 opacity-70 text-[10px] ${filters.transport === opt.value ? 'text-white' : 'text-slate-400'}`}>
                  {transportCounts[opt.value]}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}