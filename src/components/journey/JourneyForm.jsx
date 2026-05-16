import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Navigation, Calendar, Car, Loader2 } from "lucide-react";
import { motion } from "framer-motion";

export default function JourneyForm({ open, onClose, onSave, existingJourney }) {
  const [formData, setFormData] = useState(existingJourney || {
    title: '',
    starting_point: '',
    destination: '',
    starting_date: '',
    transport_mode: 'car',
    notes: '',
    status: 'planned'
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    await onSave(formData);
    setSaving(false);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg border-white/10 bg-slate-900 text-white">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-white flex items-center gap-3">
            <div
              className="p-2 rounded-xl"
              style={{ background: 'linear-gradient(135deg, #059669, #0d9488)', boxShadow: '0 4px 20px rgba(5,150,105,0.4)' }}
            >
              <Navigation className="h-5 w-5 text-white" />
            </div>
            {existingJourney ? 'Edit Journey' : '✈️ Plan New Journey'}
          </DialogTitle>
        </DialogHeader>

        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-4 mt-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="title" className="text-slate-300 font-semibold text-sm">Journey Title</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              placeholder="e.g., Weekend Trip to Mountains"
              className="h-11 bg-white/5 border-white/10 text-white placeholder-slate-600 focus:border-emerald-500/50"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="starting_point" className="text-slate-300 font-semibold text-sm flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" /> From
              </Label>
              <Input
                id="starting_point"
                value={formData.starting_point}
                onChange={(e) => setFormData(prev => ({ ...prev, starting_point: e.target.value }))}
                placeholder="Starting location"
                className="h-11 bg-white/5 border-white/10 text-white placeholder-slate-600 focus:border-emerald-500/50"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="destination" className="text-slate-300 font-semibold text-sm flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-400 inline-block" /> To
              </Label>
              <Input
                id="destination"
                value={formData.destination}
                onChange={(e) => setFormData(prev => ({ ...prev, destination: e.target.value }))}
                placeholder="Final destination"
                className="h-11 bg-white/5 border-white/10 text-white placeholder-slate-600 focus:border-emerald-500/50"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="starting_date" className="text-slate-300 font-semibold text-sm flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-emerald-400" /> Start Date
              </Label>
              <Input
                id="starting_date"
                type="datetime-local"
                value={formData.starting_date}
                onChange={(e) => setFormData(prev => ({ ...prev, starting_date: e.target.value }))}
                className="h-11 bg-white/5 border-white/10 text-white focus:border-emerald-500/50"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="transport_mode" className="text-slate-300 font-semibold text-sm flex items-center gap-1.5">
                <Car className="h-3.5 w-3.5 text-emerald-400" /> Transport
              </Label>
              <Select
                value={formData.transport_mode}
                onValueChange={(value) => setFormData(prev => ({ ...prev, transport_mode: value }))}
              >
                <SelectTrigger className="h-11 bg-white/5 border-white/10 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-white/10 text-white">
                  <SelectItem value="car">🚗 Car</SelectItem>
                  <SelectItem value="bus">🚌 Bus</SelectItem>
                  <SelectItem value="train">🚂 Train</SelectItem>
                  <SelectItem value="flight">✈️ Flight</SelectItem>
                  <SelectItem value="bike">🚲 Bike</SelectItem>
                  <SelectItem value="other">🚶 Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="notes" className="text-slate-300 font-semibold text-sm">Notes (Optional)</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Any additional notes about your journey..."
              className="bg-white/5 border-white/10 text-white placeholder-slate-600 focus:border-emerald-500/50 min-h-[70px]"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1 h-11 border-white/10 text-slate-300 hover:bg-white/5">
              Cancel
            </Button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 h-11 rounded-lg font-semibold text-white flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg, #059669, #0d9488)' }}
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {saving ? 'Saving...' : existingJourney ? 'Update Journey' : '🚀 Create Journey'}
            </button>
          </div>
        </motion.form>
      </DialogContent>
    </Dialog>
  );
}