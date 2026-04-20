import React from 'react';
import { travelExplore } from '@/api/travelExploreClient';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Calendar, ArrowRight, AlertTriangle, Wallet, Clock, CheckCircle } from 'lucide-react';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { createPageUrl } from '@/utils';
import { Link } from 'react-router-dom';

export default function NotificationPanel({ upcoming, budgetWarnings = [], notifications = [], onDismiss, onClose }) {
  const queryClient = useQueryClient();

  const markReadMutation = useMutation({
    mutationFn: (id) => travelExplore.entities.Notification.update(id, { read: true }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] })
  });

  const totalAlerts = upcoming.length + budgetWarnings.length + notifications.filter(n => !n.read).length;

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="absolute right-0 top-12 z-50 w-96 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-700">
          <p className="font-semibold text-slate-800 dark:text-slate-100 text-sm">Notifications {totalAlerts > 0 && `(${totalAlerts})`}</p>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700">
            <X className="h-4 w-4 text-slate-400" />
          </button>
        </div>

        {totalAlerts === 0 ? (
          <div className="px-4 py-8 text-center">
            <CheckCircle className="h-10 w-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm text-slate-400">All caught up! No new notifications.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-700 max-h-96 overflow-y-auto">
            {/* Unread app notifications */}
            {notifications.filter(n => !n.read).map(n => (
              <div key={n.id} className="px-4 py-3 flex gap-3 items-start bg-emerald-50/50 dark:bg-emerald-900/10">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center flex-shrink-0">
                  {n.type === 'departure' && <Calendar className="h-4 w-4 text-emerald-600" />}
                  {n.type === 'stop' && <Clock className="h-4 w-4 text-emerald-600" />}
                  {(n.type === 'budget_warning' || n.type === 'budget_exceeded') && <Wallet className="h-4 w-4 text-amber-600" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{n.title}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{n.message}</p>
                  {n.created_date && (
                    <p className="text-xs text-slate-400 mt-1">{formatDistanceToNow(parseISO(n.created_date), { addSuffix: true })}</p>
                  )}
                </div>
                <button
                  onClick={() => markReadMutation.mutate(n.id)}
                  className="text-xs text-emerald-600 hover:text-emerald-700 font-medium shrink-0"
                >
                  Mark read
                </button>
              </div>
            ))}

            {/* Budget warnings */}
            {budgetWarnings.map(j => {
              const pct = j.budget > 0 ? Math.round((j.totalSpent / j.budget) * 100) : 0;
              const exceeded = pct > 100;
              return (
                <div key={`budget-${j.id}`} className="px-4 py-3 flex gap-3 items-start">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${exceeded ? 'bg-red-100 dark:bg-red-900/40' : 'bg-amber-100 dark:bg-amber-900/40'}`}>
                    <AlertTriangle className={`h-4 w-4 ${exceeded ? 'text-red-600' : 'text-amber-600'}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">{j.title}</p>
                    <p className={`text-xs mt-0.5 font-medium ${exceeded ? 'text-red-600' : 'text-amber-600'}`}>
                      {exceeded ? `Budget exceeded (${pct}%)` : `Budget warning (${pct}%)`}
                    </p>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Link
                      to={createPageUrl(`JourneyDetails?id=${j.id}`)}
                      onClick={onClose}
                      className="text-xs text-emerald-600 font-medium hover:underline whitespace-nowrap"
                    >
                      View
                    </Link>
                    <button
                      onClick={() => onDismiss(`budget-${j.id}`)}
                      className="text-xs text-slate-400 hover:text-slate-600"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Upcoming departures */}
            {upcoming.map(j => (
              <div key={j.id} className="px-4 py-3 flex gap-3 items-start">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center flex-shrink-0">
                  <Calendar className="h-4 w-4 text-emerald-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">{j.title}</p>
                  <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                    <span>{j.starting_point}</span>
                    <ArrowRight className="h-3 w-3" />
                    <span>{j.destination}</span>
                  </p>
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-0.5 font-medium">
                    Departs {formatDistanceToNow(parseISO(j.starting_date), { addSuffix: true })}
                  </p>
                </div>
                <div className="flex flex-col gap-1">
                  <Link
                    to={createPageUrl(`JourneyDetails?id=${j.id}`)}
                    onClick={onClose}
                    className="text-xs text-emerald-600 font-medium hover:underline whitespace-nowrap"
                  >
                    View
                  </Link>
                  <button
                    onClick={() => onDismiss(j.id)}
                    className="text-xs text-slate-400 hover:text-slate-600"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
