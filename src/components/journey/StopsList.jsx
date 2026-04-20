import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MapPin, Clock3, Plus, Trash2, Loader2, Route } from "lucide-react";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

export default function StopsList({ stops, onAddStop, onDeleteStop }) {
  const [showForm, setShowForm] = useState(false);
  const [newStop, setNewStop] = useState({ location_name: '', arrival_time: '', departure_time: '', purpose: '' });
  const [saving, setSaving] = useState(false);

  const handleAddStop = async (event) => {
    event.preventDefault();
    setSaving(true);
    await onAddStop({ ...newStop, order: stops.length + 1 });
    setNewStop({ location_name: '', arrival_time: '', departure_time: '', purpose: '' });
    setSaving(false);
    setShowForm(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="v2-chip mb-3 w-fit">
            <Route className="h-3.5 w-3.5" />
            Route waypoints
          </div>
          <h3 className="text-2xl font-semibold text-slate-900 dark:text-white">Stopping points</h3>
        </div>
        <Button onClick={() => setShowForm(true)} size="sm" className="rounded-2xl bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200">
          <Plus className="mr-2 h-4 w-4" />
          Add stop
        </Button>
      </div>

      {stops.length === 0 ? (
        <div className="rounded-[26px] border border-dashed border-slate-300/70 px-6 py-10 text-center dark:border-slate-700">
          <MapPin className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No stopping points added yet.</p>
        </div>
      ) : (
        <div className="relative pl-8">
          <div className="absolute left-[14px] top-4 bottom-4 w-px bg-gradient-to-b from-teal-500 via-cyan-500 to-amber-400" />
          <AnimatePresence>
            {stops.sort((a, b) => a.order - b.order).map((stop, index) => (
              <motion.div key={stop.id} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} transition={{ delay: index * 0.06 }} className="relative mb-4">
                <div className="absolute -left-8 top-5 flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-teal-500 to-cyan-500 text-xs font-bold text-white shadow-lg shadow-teal-500/20">
                  {index + 1}
                </div>
                <div className="rounded-[26px] border border-slate-200/70 bg-white/75 p-5 backdrop-blur dark:border-white/10 dark:bg-slate-950/35">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h4 className="text-lg font-semibold text-slate-900 dark:text-white">{stop.location_name}</h4>
                      {stop.purpose && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{stop.purpose}</p>}
                      <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
                        {stop.arrival_time && <span className="flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" />Arrive {format(new Date(stop.arrival_time), 'MMM d, h:mm a')}</span>}
                        {stop.departure_time && <span className="flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" />Depart {format(new Date(stop.departure_time), 'MMM d, h:mm a')}</span>}
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => onDeleteStop(stop.id)} className="h-8 w-8 rounded-2xl text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-teal-600 dark:text-teal-300" />
              Add stopping point
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddStop} className="mt-4 space-y-4">
            <div className="space-y-2">
              <Label>Location name</Label>
              <Input value={newStop.location_name} onChange={(event) => setNewStop((prev) => ({ ...prev, location_name: event.target.value }))} placeholder="Rest area, hotel, landmark..." required className="rounded-2xl" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Arrival time</Label>
                <Input type="datetime-local" value={newStop.arrival_time} onChange={(event) => setNewStop((prev) => ({ ...prev, arrival_time: event.target.value }))} className="rounded-2xl" />
              </div>
              <div className="space-y-2">
                <Label>Departure time</Label>
                <Input type="datetime-local" value={newStop.departure_time} onChange={(event) => setNewStop((prev) => ({ ...prev, departure_time: event.target.value }))} className="rounded-2xl" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Purpose</Label>
              <Input value={newStop.purpose} onChange={(event) => setNewStop((prev) => ({ ...prev, purpose: event.target.value }))} placeholder="Lunch break, sightseeing, overnight stay..." className="rounded-2xl" />
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} className="flex-1 rounded-2xl">Cancel</Button>
              <Button type="submit" disabled={saving} className="flex-1 rounded-2xl bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200">
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Add stop
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
