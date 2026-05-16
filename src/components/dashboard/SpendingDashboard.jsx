import React, { useMemo } from 'react';
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/travelExploreClient";
import { motion } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie
} from "recharts";
import { TrendingUp, DollarSign, PieChart as PieIcon, BarChart2 } from "lucide-react";

const CATEGORY_COLORS = {
  flights:       '#6366f1',
  accommodation: '#0d9488',
  food:          '#f59e0b',
  activities:    '#10b981',
  transport:     '#3b82f6',
  shopping:      '#ec4899',
  health:        '#ef4444',
  other:         '#6b7280',
};

const CATEGORY_LABELS = {
  flights: 'Flights', accommodation: 'Stays', food: 'Food',
  activities: 'Activities', transport: 'Transport', shopping: 'Shopping',
  health: 'Health', other: 'Other',
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-800 border border-white/10 rounded-xl px-3 py-2 text-xs shadow-xl">
      {label && <p className="text-slate-400 mb-1 font-medium">{label}</p>}
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color ?? p.fill }} className="font-semibold">
          {p.name}: {typeof p.value === 'number' ? p.value.toLocaleString(undefined, { maximumFractionDigits: 0 }) : p.value}
        </p>
      ))}
    </div>
  );
};

export default function SpendingDashboard({ journeys }) {
  const { data: expenses = [] } = useQuery({
    queryKey: ['all-expenses'],
    queryFn: () => base44.entities.Expense.list('-date'),
  });

  const { data: accommodations = [] } = useQuery({
    queryKey: ['all-accommodations'],
    queryFn: () => base44.entities.AccommodationBooking.list(),
  });

  // ── Spent vs Budget per journey ──────────────────────────────────────────
  const budgetData = useMemo(() => {
    return journeys
      .filter(j => j.budget)
      .map(j => {
        const spent = expenses
          .filter(e => e.journey_id === j.id)
          .reduce((s, e) => s + (e.amount || 0), 0)
          + accommodations
            .filter(a => a.journey_id === j.id)
            .reduce((s, a) => s + (a.total_cost || 0), 0);
        return {
          name: j.title?.length > 14 ? j.title.slice(0, 14) + '…' : j.title,
          Budget: j.budget,
          Spent: Math.round(spent),
          currency: j.budget_currency || 'USD',
          over: spent > j.budget,
        };
      })
      .slice(0, 6); // max 6 bars for readability
  }, [journeys, expenses, accommodations]);

  // ── Category breakdown (all journeys) ────────────────────────────────────
  const categoryData = useMemo(() => {
    const totals = {};
    expenses.forEach(e => {
      const cat = e.category || 'other';
      totals[cat] = (totals[cat] || 0) + (e.amount || 0);
    });
    // Add accommodation as a category
    const accomTotal = accommodations.reduce((s, a) => s + (a.total_cost || 0), 0);
    if (accomTotal > 0) totals['accommodation'] = (totals['accommodation'] || 0) + accomTotal;

    return Object.entries(totals)
      .filter(([, v]) => v > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([key, value]) => ({
        name: CATEGORY_LABELS[key] || key,
        value: Math.round(value),
        fill: CATEGORY_COLORS[key] || '#6b7280',
      }));
  }, [expenses, accommodations]);

  // ── Summary stats ─────────────────────────────────────────────────────────
  const totalSpent = useMemo(() =>
    expenses.reduce((s, e) => s + (e.amount || 0), 0)
    + accommodations.reduce((s, a) => s + (a.total_cost || 0), 0),
  [expenses, accommodations]);

  const totalBudget = useMemo(() =>
    journeys.filter(j => j.budget).reduce((s, j) => s + j.budget, 0),
  [journeys]);

  const budgetPct = totalBudget > 0 ? Math.min((totalSpent / totalBudget) * 100, 100) : 0;

  if (journeys.length === 0 || (expenses.length === 0 && accommodations.length === 0)) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
      className="bg-slate-950 pb-2"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #059669, #0d9488)' }}>
            <TrendingUp className="h-4 w-4 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-white">Spending Overview</h2>
            <p className="text-slate-500 text-sm">Across all your journeys</p>
          </div>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
          <StatCard label="Total Spent" value={`$${totalSpent.toLocaleString(undefined, { maximumFractionDigits: 0 })}`} icon={<DollarSign className="h-4 w-4" />} color="#10b981" />
          <StatCard label="Total Budget" value={totalBudget > 0 ? `$${totalBudget.toLocaleString(undefined, { maximumFractionDigits: 0 })}` : '—'} icon={<BarChart2 className="h-4 w-4" />} color="#6366f1" />
          <StatCard
            label="Budget Used"
            value={totalBudget > 0 ? `${budgetPct.toFixed(0)}%` : '—'}
            icon={<PieIcon className="h-4 w-4" />}
            color={budgetPct > 90 ? '#ef4444' : budgetPct > 70 ? '#f59e0b' : '#10b981'}
            className="col-span-2 sm:col-span-1"
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
          {/* Spent vs Budget bar chart */}
          {budgetData.length > 0 && (
            <div className="bg-white/5 border border-white/8 rounded-2xl p-4">
              <p className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                <BarChart2 className="h-4 w-4 text-emerald-400" /> Spent vs Budget
              </p>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={budgetData} barGap={4} barCategoryGap="30%">
                  <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} width={50}
                    tickFormatter={v => v >= 1000 ? `$${(v / 1000).toFixed(1)}k` : `$${v}`} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                  <Bar dataKey="Budget" fill="#334155" radius={[6, 6, 0, 0]} name="Budget" />
                  <Bar dataKey="Spent" radius={[6, 6, 0, 0]} name="Spent">
                    {budgetData.map((entry, i) => (
                      <Cell key={i} fill={entry.over ? '#ef4444' : '#059669'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div className="flex items-center gap-4 mt-2 justify-center">
                <LegendDot color="#334155" label="Budget" />
                <LegendDot color="#059669" label="Spent" />
                <LegendDot color="#ef4444" label="Over budget" />
              </div>
            </div>
          )}

          {/* Category pie chart */}
          {categoryData.length > 0 && (
            <div className="bg-white/5 border border-white/8 rounded-2xl p-4">
              <p className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                <PieIcon className="h-4 w-4 text-emerald-400" /> Expenses by Category
              </p>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {categoryData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} stroke="transparent" />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              {/* Category legend */}
              <div className="flex flex-wrap justify-center gap-x-3 gap-y-1.5 mt-1">
                {categoryData.map((cat) => (
                  <LegendDot key={cat.name} color={cat.fill} label={`${cat.name} ($${cat.value.toLocaleString()})`} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.section>
  );
}

function StatCard({ label, value, icon, color, className = '' }) {
  return (
    <div className={`bg-white/5 border border-white/8 rounded-2xl p-4 flex items-center gap-3 ${className}`}>
      <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${color}22`, color }}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs text-slate-500 font-medium">{label}</p>
        <p className="text-lg font-black text-white truncate">{value}</p>
      </div>
    </div>
  );
}

function LegendDot({ color, label }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: color }} />
      <span className="text-[11px] text-slate-400">{label}</span>
    </div>
  );
}