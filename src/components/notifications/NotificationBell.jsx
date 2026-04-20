import React, { useState } from 'react';
import { Bell } from 'lucide-react';
import { travelExplore } from '@/api/travelExploreClient';
import { useQuery } from '@tanstack/react-query';
import { isWithinInterval, addMinutes, parseISO } from 'date-fns';
import NotificationPanel from './NotificationPanel';

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try { return JSON.parse(localStorage.getItem('dismissedNotifs') || '[]'); } catch { return []; }
  });

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => travelExplore.auth.me()
  });

  const { data: journeys = [] } = useQuery({
    queryKey: ['journeys'],
    queryFn: () => travelExplore.entities.Journey.list('-created_date'),
    refetchInterval: 60000
  });

  const { data: prefs = [] } = useQuery({
    queryKey: ['notifPrefs'],
    queryFn: () => travelExplore.entities.NotificationPreference.list()
  });

  const { data: allExpenses = [] } = useQuery({
    queryKey: ['allExpenses'],
    queryFn: () => travelExplore.entities.Expense.list(),
    refetchInterval: 60000
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', user?.email],
    queryFn: () => travelExplore.entities.Notification.filter({ user_email: user?.email }),
    enabled: !!user?.email,
    refetchInterval: 60000
  });

  // Journey departure/stop notifications
  const upcoming = journeys.filter(j => {
    if (!j.starting_date || j.status === 'completed' || j.status === 'cancelled') return false;
    const pref = prefs.find(p => p.journey_id === j.id) || prefs.find(p => !p.journey_id);
    if (pref?.enabled === false) return false;
    const minutes = pref?.notify_before_minutes ?? 1440;
    const departure = parseISO(j.starting_date);
    const now = new Date();
    return isWithinInterval(now, { start: addMinutes(departure, -minutes), end: departure });
  }).filter(j => !dismissed.includes(j.id));

  // Budget warnings
  const budgetWarnings = journeys.filter(j => {
    if (!j.budget || j.budget <= 0 || j.status === 'completed' || j.status === 'cancelled') return false;
    const pref = prefs.find(p => p.journey_id === j.id) || prefs.find(p => !p.journey_id);
    if (pref?.notify_budget === false) return false;
    const journeyExpenses = allExpenses.filter(e => e.journey_id === j.id);
    const totalSpent = journeyExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    const pct = (totalSpent / j.budget) * 100;
    return pct >= 80;
  }).filter(j => !dismissed.includes(`budget-${j.id}`));

  const unreadNotifs = notifications.filter(n => !n.read);

  const dismiss = (id) => {
    const next = [...dismissed, id];
    setDismissed(next);
    localStorage.setItem('dismissedNotifs', JSON.stringify(next));
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="relative p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
      >
        <Bell className="h-5 w-5" />
        {(upcoming.length > 0 || budgetWarnings.length > 0 || unreadNotifs.length > 0) && (
          <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-slate-900" />
        )}
      </button>

      {open && (
        <NotificationPanel
          upcoming={upcoming}
          budgetWarnings={budgetWarnings}
          notifications={notifications}
          onDismiss={dismiss}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}
