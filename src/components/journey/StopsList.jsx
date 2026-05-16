import React, { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MapPin, Clock, Plus, Trash2, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

export default function StopsList({ stops, onAddStop, onDeleteStop }) {
  const [showForm, setShowForm] = useState(false);
  const [newStop, setNewStop] = useState({
    location_name: '',
    arrival_time: '',
    departure_time: '',
    purpose: ''
  });
  const [saving, setSaving] = useState(false);

  const handleAddStop = async (e) => {
    e.preventDefault();
    setSaving(true);
    await onAddStop({ ...newStop, order: stops.length + 1 });
    setNewStop({ location_name: '', arrival_time: '', departure_time: '', purpose: '' });
    setSaving(false);
    setShowForm(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
          <MapPin className="h-5 w-5 text-emerald-600" />
          Stopping Points
        </h3>
        <Button 
          onClick={() => setShowForm(true)}
          size="sm"
          className="bg-emerald-600 hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4 mr-1" />
          Add Stop
        </Button>
      </div>

      {stops.length === 0 ? (
        <Card className="border-dashed border-2 border-slate-200">
          <CardContent className="py-8 text-center">
            <MapPin className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500">No stopping points added yet</p>
            <p className="text-sm text-slate-400 mt-1">Click "Add Stop" to add waypoints to your journey</p>
          </CardContent>
        </Card>
      ) : (
        <div className="relative pl-6">
          <div className="absolute left-[11px] top-3 bottom-3 w-0.5 bg-gradient-to-b from-emerald-400 via-teal-400 to-emerald-400" />
          
          <AnimatePresence>
            {stops.sort((a, b) => a.order - b.order).map((stop, index) => (
              <motion.div
                key={stop.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ delay: index * 0.1 }}
                className="relative mb-4"
              >
                <div className="absolute -left-6 top-4 w-4 h-4 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 border-4 border-white shadow-md" />
                
                <Card className="ml-2 border-0 shadow-md hover:shadow-lg transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-medium text-slate-800">{stop.location_name}</h4>
                        {stop.purpose && (
                          <p className="text-sm text-slate-500 mt-1">{stop.purpose}</p>
                        )}
                        <div className="flex items-center gap-4 mt-2 text-xs text-slate-400">
                          {stop.arrival_time && (
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              Arrive: {format(new Date(stop.arrival_time), 'MMM d, h:mm a')}
                            </span>
                          )}
                          {stop.departure_time && (
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              Depart: {format(new Date(stop.departure_time), 'MMM d, h:mm a')}
                            </span>
                          )}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onDeleteStop(stop.id)}
                        className="text-slate-400 hover:text-red-500 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-emerald-600" />
              Add Stopping Point
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleAddStop} className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Location Name</Label>
              <Input
                value={newStop.location_name}
                onChange={(e) => setNewStop(prev => ({ ...prev, location_name: e.target.value }))}
                placeholder="e.g., Rest Area, Hotel"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Arrival Time</Label>
                <Input
                  type="datetime-local"
                  value={newStop.arrival_time}
                  onChange={(e) => setNewStop(prev => ({ ...prev, arrival_time: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Departure Time</Label>
                <Input
                  type="datetime-local"
                  value={newStop.departure_time}
                  onChange={(e) => setNewStop(prev => ({ ...prev, departure_time: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Purpose (Optional)</Label>
              <Input
                value={newStop.purpose}
                onChange={(e) => setNewStop(prev => ({ ...prev, purpose: e.target.value }))}
                placeholder="e.g., Lunch break, Sightseeing"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} className="flex-1">
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="flex-1 bg-emerald-600 hover:bg-emerald-700">
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Add Stop
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}