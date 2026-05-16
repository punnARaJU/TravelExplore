import React from 'react';
import { format, differenceInMinutes, parseISO } from 'date-fns';
import { Clock, MapPin, Flag, Navigation, Timer } from 'lucide-react';

function formatDuration(minutes) {
  if (!minutes || minutes <= 0) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function parseTime(val) {
  if (!val) return null;
  try { return parseISO(val); } catch { return null; }
}

export default function JourneyTimeline({ journey, stops }) {
  const sortedStops = [...stops].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  // Build timeline events
  const events = [];

  // Departure
  const departureTime = parseTime(journey.starting_date);
  events.push({
    type: 'start',
    label: journey.starting_point,
    time: departureTime,
    icon: Navigation,
    color: 'bg-emerald-500',
    ring: 'ring-emerald-100',
    textColor: 'text-emerald-700',
  });

  // Stops
  sortedStops.forEach((stop) => {
    const arrive = parseTime(stop.arrival_time);
    const depart = parseTime(stop.departure_time);
    const duration = arrive && depart ? differenceInMinutes(depart, arrive) : null;

    // Travel leg before this stop
    const prevEvent = events[events.length - 1];
    const prevDepart = prevEvent?.departTime ?? prevEvent?.time;
    const legMinutes = arrive && prevDepart ? differenceInMinutes(arrive, prevDepart) : null;

    events.push({
      type: 'stop',
      label: stop.location_name,
      purpose: stop.purpose,
      time: arrive,
      departTime: depart,
      duration,
      legMinutes,
      icon: MapPin,
      color: 'bg-teal-500',
      ring: 'ring-teal-100',
      textColor: 'text-teal-700',
    });
  });

  // Destination
  const lastDepart = events[events.length - 1]?.departTime ?? events[events.length - 1]?.time;
  events.push({
    type: 'end',
    label: journey.destination,
    time: null,
    legMinutes: null,
    icon: Flag,
    color: 'bg-rose-500',
    ring: 'ring-rose-100',
    textColor: 'text-rose-700',
  });

  const hasAnyTime = events.some(e => e.time);

  return (
    <div className="space-y-0">
      <div className="flex items-center gap-2 mb-5">
        <Clock className="h-5 w-5 text-emerald-600" />
        <h3 className="text-lg font-semibold text-slate-800">Journey Timeline</h3>
      </div>

      {!hasAnyTime && (
        <p className="text-sm text-slate-400 mb-4 italic">
          Add dates to your journey and stops to see timing details.
        </p>
      )}

      <div className="relative">
        {events.map((event, index) => {
          const Icon = event.icon;
          const isLast = index === events.length - 1;

          return (
            <div key={index} className="flex gap-4">
              {/* Left column: icon + line */}
              <div className="flex flex-col items-center">
                <div className={`w-8 h-8 rounded-full ${event.color} ring-4 ${event.ring} flex items-center justify-center shrink-0 z-10`}>
                  <Icon className="h-4 w-4 text-white" />
                </div>
                {!isLast && (
                  <div className="w-0.5 bg-gradient-to-b from-slate-300 to-slate-200 flex-1 my-1" style={{ minHeight: 32 }} />
                )}
              </div>

              {/* Right column: content */}
              <div className={`pb-6 flex-1 ${isLast ? 'pb-0' : ''}`}>
                <div className="flex flex-wrap items-start justify-between gap-1">
                  <div>
                    <p className="font-semibold text-slate-800 leading-tight">{event.label}</p>
                    {event.purpose && (
                      <p className="text-xs text-slate-500 mt-0.5">{event.purpose}</p>
                    )}
                  </div>
                  {event.time && (
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full bg-slate-100 ${event.textColor} whitespace-nowrap`}>
                      {format(event.time, 'MMM d, h:mm a')}
                    </span>
                  )}
                </div>

                {/* Stop duration badge */}
                {event.duration != null && (
                  <div className="mt-1.5 flex items-center gap-1 text-xs text-amber-600 bg-amber-50 rounded-full px-2.5 py-0.5 w-fit border border-amber-100">
                    <Timer className="h-3 w-3" />
                    Stop duration: {formatDuration(event.duration)}
                  </div>
                )}

                {/* Departure time for stops */}
                {event.departTime && (
                  <div className="mt-1 text-xs text-slate-400">
                    Departs: {format(event.departTime, 'h:mm a')}
                  </div>
                )}

                {/* Travel leg duration between this event and next */}
                {!isLast && event.legMinutes != null && index > 0 && (
                  <div className="mt-2 flex items-center gap-1 text-xs text-slate-400">
                    <Clock className="h-3 w-3" />
                    Travel: {formatDuration(event.legMinutes)}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}