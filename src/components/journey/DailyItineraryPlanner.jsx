import React, { useState, useMemo } from 'react';
import { base44 } from '@/api/travelExploreClient';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { format, addDays, parseISO } from 'date-fns';
import { CalendarDays, Plus, Trash2, Clock, MapPin, ChevronLeft, ChevronRight, Edit2, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

const CATEGORY_CONFIG = {
  transport:     { emoji: '🚗', color: 'bg-blue-100 text-blue-700 border-blue-200' },
  accommodation: { emoji: '🏨', color: 'bg-purple-100 text-purple-700 border-purple-200' },
  food:          { emoji: '🍽️', color: 'bg-orange-100 text-orange-700 border-orange-200' },
  sightseeing:   { emoji: '📸', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  activity:      { emoji: '🎯', color: 'bg-rose-100 text-rose-700 border-rose-200' },
  shopping:      { emoji: '🛍️', color: 'bg-pink-100 text-pink-700 border-pink-200' },
  rest:          { emoji: '😴', color: 'bg-slate-100 text-slate-600 border-slate-200' },
  other:         { emoji: '📌', color: 'bg-amber-100 text-amber-700 border-amber-200' },
};

const EMPTY_FORM = { title: '', time: '', location: '', notes: '', category: 'sightseeing', duration_minutes: '', cost: '' };

function ActivityForm({ initial = EMPTY_FORM, onSave, onCancel }) {
  const [form, setForm] = useState(initial);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="bg-white dark:bg-slate-800 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-4 space-y-3 shadow-sm"
    >
      {/* Title + Time */}
      <div className="flex gap-2">
        <Input
          placeholder="Activity title *"
          value={form.title}
          onChange={e => set('title', e.target.value)}
          className="flex-1 h-9 text-sm"
        />
        <Input
          type="time"
          value={form.time}
          onChange={e => set('time', e.target.value)}
          className="w-28 h-9 text-sm"
        />
      </div>

      {/* Location */}
      <Input
        placeholder="Location (optional)"
        value={form.location}
        onChange={e => set('location', e.target.value)}
        className="h-9 text-sm"
      />

      {/* Category + Duration + Cost */}
      <div className="flex gap-2 flex-wrap">
        <Select value={form.category} onValueChange={v => set('category', v)}>
          <SelectTrigger className="h-9 text-sm w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(CATEGORY_CONFIG).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v.emoji} {k.charAt(0).toUpperCase() + k.slice(1)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          type="number"
          placeholder="Duration (min)"
          value={form.duration_minutes}
          onChange={e => set('duration_minutes', e.target.value)}
          className="h-9 text-sm w-32"
        />
        <Input
          type="number"
          placeholder="Cost"
          value={form.cost}
          onChange={e => set('cost', e.target.value)}
          className="h-9 text-sm w-24"
        />
      </div>

      {/* Notes */}
      <Textarea
        placeholder="Notes or description…"
        value={form.notes}
        onChange={e => set('notes', e.target.value)}
        className="text-sm resize-none h-16"
      />

      {/* Actions */}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onCancel} className="h-8 gap-1 text-slate-500">
          <X className="h-3.5 w-3.5" /> Cancel
        </Button>
        <Button
          size="sm"
          onClick={() => form.title.trim() && onSave(form)}
          disabled={!form.title.trim()}
          className="h-8 bg-emerald-600 hover:bg-emerald-700 gap-1"
        >
          <Check className="h-3.5 w-3.5" /> Save
        </Button>
      </div>
    </motion.div>
  );
}

function ActivityCard({ activity, onDelete, onEdit }) {
  const cfg = CATEGORY_CONFIG[activity.category] || CATEGORY_CONFIG.other;

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 10 }}
      className="flex gap-3 group"
    >
      {/* Time column */}
      <div className="w-12 shrink-0 text-right pt-1">
        {activity.time && (
          <span className="text-xs font-mono text-slate-400 dark:text-slate-500">{activity.time}</span>
        )}
      </div>

      {/* Dot + line */}
      <div className="flex flex-col items-center">
        <div className="w-7 h-7 rounded-full bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 flex items-center justify-center text-sm shrink-0 shadow-sm">
          {cfg.emoji}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 pb-3">
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700 px-3 py-2.5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-semibold text-sm text-slate-800 dark:text-white">{activity.title}</p>
                <Badge className={`text-[10px] px-1.5 py-0 border ${cfg.color}`}>
                  {activity.category}
                </Badge>
              </div>
              {activity.location && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                  <MapPin className="h-3 w-3" />{activity.location}
                </p>
              )}
              {activity.notes && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{activity.notes}</p>
              )}
              <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                {activity.duration_minutes && (
                  <span className="text-xs text-slate-400 flex items-center gap-0.5">
                    <Clock className="h-3 w-3" />
                    {activity.duration_minutes >= 60
                      ? `${Math.floor(activity.duration_minutes / 60)}h${activity.duration_minutes % 60 ? ` ${activity.duration_minutes % 60}m` : ''}`
                      : `${activity.duration_minutes}m`}
                  </span>
                )}
                {activity.cost != null && activity.cost !== '' && (
                  <span className="text-xs text-slate-400">💰 {activity.cost}</span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
              <button onClick={() => onEdit(activity)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-emerald-600 transition-colors">
                <Edit2 className="h-3.5 w-3.5" />
              </button>
              <button onClick={() => onDelete(activity.id)} className="p-1 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-slate-400 hover:text-red-500 transition-colors">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function DailyItineraryPlanner({ journey, journeyId }) {
  const queryClient = useQueryClient();
  const [selectedDay, setSelectedDay] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editingActivity, setEditingActivity] = useState(null);

  // Calculate total trip days from starting_date and stops, default to 5
  const totalDays = useMemo(() => {
    if (!journey?.starting_date) return 5;
    // default 5 days unless a journey end can be inferred
    return 5;
  }, [journey]);

  const days = Array.from({ length: totalDays }, (_, i) => {
    const dayNum = i + 1;
    const date = journey?.starting_date
      ? addDays(parseISO(journey.starting_date), i)
      : null;
    return { dayNum, date };
  });

  const { data: activities = [] } = useQuery({
    queryKey: ['daily_activities', journeyId],
    queryFn: () => base44.entities.DailyActivity.filter({ journey_id: journeyId }),
    enabled: !!journeyId,
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.DailyActivity.create({ ...data, journey_id: journeyId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['daily_activities', journeyId] }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.DailyActivity.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['daily_activities', journeyId] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.DailyActivity.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['daily_activities', journeyId] }),
  });

  const dayActivities = activities
    .filter(a => a.day_number === selectedDay)
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''));

  const handleSave = (form) => {
    const data = {
      day_number: selectedDay,
      title: form.title,
      time: form.time || null,
      location: form.location || null,
      notes: form.notes || null,
      category: form.category,
      duration_minutes: form.duration_minutes ? Number(form.duration_minutes) : null,
      cost: form.cost !== '' ? Number(form.cost) : null,
    };
    if (editingActivity) {
      updateMutation.mutate({ id: editingActivity.id, data });
      setEditingActivity(null);
    } else {
      createMutation.mutate(data);
    }
    setShowForm(false);
  };

  const handleEdit = (activity) => {
    setEditingActivity(activity);
    setShowForm(true);
  };

  const selectedDayInfo = days[selectedDay - 1];

  const activityCountByDay = days.map(d => ({
    dayNum: d.dayNum,
    count: activities.filter(a => a.day_number === d.dayNum).length,
  }));

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-5 w-5 text-emerald-600" />
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white">Day-by-Day Itinerary</h3>
        </div>
        <Button
          size="sm"
          onClick={() => { setEditingActivity(null); setShowForm(s => !s); }}
          className="h-8 bg-emerald-600 hover:bg-emerald-700 gap-1 text-xs"
        >
          <Plus className="h-3.5 w-3.5" /> Add Activity
        </Button>
      </div>

      {/* Day selector */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setSelectedDay(d => Math.max(1, d - 1))}
          disabled={selectedDay === 1}
          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-700 disabled:opacity-30 transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="flex gap-1.5 overflow-x-auto pb-1 flex-1">
          {days.map(({ dayNum, date }) => {
            const count = activityCountByDay.find(d => d.dayNum === dayNum)?.count || 0;
            return (
              <button
                key={dayNum}
                onClick={() => setSelectedDay(dayNum)}
                className={`shrink-0 flex flex-col items-center px-3 py-2 rounded-xl border text-xs font-medium transition-all ${
                  selectedDay === dayNum
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-emerald-300'
                }`}
              >
                <span className="font-bold text-sm">Day {dayNum}</span>
                {date && <span className="opacity-70 mt-0.5">{format(date, 'MMM d')}</span>}
                {count > 0 && (
                  <span className={`mt-1 w-4 h-4 rounded-full text-[10px] flex items-center justify-center font-bold ${
                    selectedDay === dayNum ? 'bg-white/30 text-white' : 'bg-emerald-100 text-emerald-700'
                  }`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          onClick={() => setSelectedDay(d => Math.min(totalDays, d + 1))}
          disabled={selectedDay === totalDays}
          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-700 disabled:opacity-30 transition-colors"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Day header */}
      <div className="flex items-center gap-3 px-1">
        <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center shrink-0">
          <CalendarDays className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div>
          <p className="font-semibold text-slate-800 dark:text-white text-sm">
            Day {selectedDay}
            {selectedDayInfo?.date && (
              <span className="text-slate-500 dark:text-slate-400 font-normal ml-2">
                — {format(selectedDayInfo.date, 'EEEE, MMMM d, yyyy')}
              </span>
            )}
          </p>
          <p className="text-xs text-slate-500">{dayActivities.length} activit{dayActivities.length !== 1 ? 'ies' : 'y'}</p>
        </div>
      </div>

      {/* Add / Edit form */}
      <AnimatePresence>
        {showForm && (
          <ActivityForm
            key={editingActivity?.id || 'new'}
            initial={editingActivity
              ? {
                  title: editingActivity.title || '',
                  time: editingActivity.time || '',
                  location: editingActivity.location || '',
                  notes: editingActivity.notes || '',
                  category: editingActivity.category || 'sightseeing',
                  duration_minutes: editingActivity.duration_minutes ?? '',
                  cost: editingActivity.cost ?? '',
                }
              : EMPTY_FORM
            }
            onSave={handleSave}
            onCancel={() => { setShowForm(false); setEditingActivity(null); }}
          />
        )}
      </AnimatePresence>

      {/* Activities timeline */}
      {dayActivities.length === 0 && !showForm ? (
        <div className="text-center py-10 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl">
          <p className="text-2xl mb-2">📅</p>
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">No activities planned for Day {selectedDay}</p>
          <p className="text-xs text-slate-400 mt-1">Click "Add Activity" to start building your itinerary</p>
        </div>
      ) : (
        <div className="space-y-0 pl-2">
          <AnimatePresence>
            {dayActivities.map(activity => (
              <ActivityCard
                key={activity.id}
                activity={activity}
                onDelete={(id) => deleteMutation.mutate(id)}
                onEdit={handleEdit}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}