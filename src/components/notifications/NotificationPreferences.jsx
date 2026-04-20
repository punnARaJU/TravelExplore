import React from 'react';
import { travelExplore } from '@/api/travelExploreClient';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Bell, Clock } from 'lucide-react';

const TIME_OPTIONS = [
  { value: 30, label: '30 minutes before' },
  { value: 60, label: '1 hour before' },
  { value: 120, label: '2 hours before' },
  { value: 360, label: '6 hours before' },
  { value: 1440, label: '1 day before' },
  { value: 2880, label: '2 days before' },
];

export default function NotificationPreferences() {
  const queryClient = useQueryClient();

  const { data: prefs = [] } = useQuery({
    queryKey: ['notifPrefs'],
    queryFn: () => travelExplore.entities.NotificationPreference.list()
  });

  const { data: journeys = [] } = useQuery({
    queryKey: ['journeys'],
    queryFn: () => travelExplore.entities.Journey.list('-created_date')
  });

  // Global default pref (no journey_id)
  const globalPref = prefs.find(p => !p.journey_id);

  const saveMutation = useMutation({
    mutationFn: ({ id, data }) =>
      id ? travelExplore.entities.NotificationPreference.update(id, data)
         : travelExplore.entities.NotificationPreference.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifPrefs'] })
  });

  const updateGlobal = (field, value) => {
    if (globalPref) {
      saveMutation.mutate({ id: globalPref.id, data: { [field]: value } });
    } else {
      saveMutation.mutate({ id: null, data: { [field]: value, enabled: true, notify_departure: true, notify_stops: false, notify_budget: true, notify_before_minutes: 1440 } });
    }
  };

  const getPrefForJourney = (journeyId) => prefs.find(p => p.journey_id === journeyId);

  const updateJourneyPref = (journeyId, field, value) => {
    const existing = getPrefForJourney(journeyId);
    if (existing) {
      saveMutation.mutate({ id: existing.id, data: { [field]: value } });
    } else {
      saveMutation.mutate({ id: null, data: { journey_id: journeyId, [field]: value, enabled: true, notify_departure: true, notify_stops: false, notify_budget: true, notify_before_minutes: 1440 } });
    }
  };

  const activeJourneys = journeys.filter(j => j.status !== 'cancelled' && j.status !== 'completed');

  return (
    <div className="space-y-6">
      {/* Global Defaults */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700 flex items-center gap-2">
          <Bell className="h-4 w-4 text-emerald-600" />
          <p className="font-medium text-sm text-slate-800 dark:text-slate-100">Default Notification Settings</p>
        </div>
        <div className="px-4 py-3 flex items-center justify-between border-b border-slate-100 dark:border-slate-700">
          <div>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">Enable Reminders</p>
            <p className="text-xs text-slate-400">Get notified before departures</p>
          </div>
          <Switch
            checked={globalPref?.enabled ?? true}
            onCheckedChange={(v) => updateGlobal('enabled', v)}
          />
        </div>
        <div className="px-4 py-3 flex items-center justify-between border-b border-slate-100 dark:border-slate-700">
          <div>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">Notify for Stops</p>
            <p className="text-xs text-slate-400">Also notify before each stop</p>
          </div>
          <Switch
            checked={globalPref?.notify_stops ?? false}
            onCheckedChange={(v) => updateGlobal('notify_stops', v)}
          />
        </div>
        <div className="px-4 py-3 flex items-center justify-between border-b border-slate-100 dark:border-slate-700">
          <div>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">Budget Alerts</p>
            <p className="text-xs text-slate-400">Alert when spending reaches 80% or exceeds budget</p>
          </div>
          <Switch
            checked={globalPref?.notify_budget ?? true}
            onCheckedChange={(v) => updateGlobal('notify_budget', v)}
          />
        </div>
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-slate-400" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">Reminder Time</p>
          </div>
          <Select
            value={String(globalPref?.notify_before_minutes ?? 1440)}
            onValueChange={(v) => updateGlobal('notify_before_minutes', Number(v))}
          >
            <SelectTrigger className="w-44 h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TIME_OPTIONS.map(o => (
                <SelectItem key={o.value} value={String(o.value)}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Per-journey overrides */}
      {activeJourneys.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-2 px-1">Per Journey Overrides</p>
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden divide-y divide-slate-100 dark:divide-slate-700">
            {activeJourneys.map(j => {
              const pref = getPrefForJourney(j.id);
              return (
                <div key={j.id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">{j.title}</p>
                    <p className="text-xs text-slate-400 truncate">{j.starting_point} → {j.destination}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Select
                      value={String(pref?.notify_before_minutes ?? 'default')}
                      onValueChange={(v) => v !== 'default' && updateJourneyPref(j.id, 'notify_before_minutes', Number(v))}
                    >
                      <SelectTrigger className="w-32 h-7 text-xs">
                        <SelectValue placeholder="Default" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="default">Default</SelectItem>
                        {TIME_OPTIONS.map(o => (
                          <SelectItem key={o.value} value={String(o.value)}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Switch
                      checked={pref?.enabled ?? true}
                      onCheckedChange={(v) => updateJourneyPref(j.id, 'enabled', v)}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
