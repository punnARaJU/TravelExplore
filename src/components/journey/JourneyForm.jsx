import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MapPin, Navigation, Calendar, Car, Loader2 } from "lucide-react";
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
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-slate-800 flex items-center gap-2">
            <div className="p-2 rounded-lg bg-emerald-100">
              <Navigation className="h-5 w-5 text-emerald-600" />
            </div>
            {existingJourney ? 'Edit Journey' : 'Plan New Journey'}
          </DialogTitle>
        </DialogHeader>

        <motion.form 
          onSubmit={handleSubmit}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-5 mt-4"
        >
          <div className="space-y-2">
            <Label htmlFor="title" className="text-slate-700 font-medium">
              Journey Title
            </Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              placeholder="e.g., Weekend Trip to Mountains"
              className="h-11 border-slate-200 focus:border-emerald-500"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="starting_point" className="text-slate-700 font-medium flex items-center gap-2">
                <MapPin className="h-4 w-4 text-emerald-600" />
                Starting Point
              </Label>
              <Input
                id="starting_point"
                value={formData.starting_point}
                onChange={(e) => setFormData(prev => ({ ...prev, starting_point: e.target.value }))}
                placeholder="Starting location"
                className="h-11 border-slate-200 focus:border-emerald-500"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="destination" className="text-slate-700 font-medium flex items-center gap-2">
                <MapPin className="h-4 w-4 text-teal-600" />
                Destination
              </Label>
              <Input
                id="destination"
                value={formData.destination}
                onChange={(e) => setFormData(prev => ({ ...prev, destination: e.target.value }))}
                placeholder="Final destination"
                className="h-11 border-slate-200 focus:border-emerald-500"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="starting_date" className="text-slate-700 font-medium flex items-center gap-2">
                <Calendar className="h-4 w-4 text-emerald-600" />
                Start Date
              </Label>
              <Input
                id="starting_date"
                type="datetime-local"
                value={formData.starting_date}
                onChange={(e) => setFormData(prev => ({ ...prev, starting_date: e.target.value }))}
                className="h-11 border-slate-200 focus:border-emerald-500"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="transport_mode" className="text-slate-700 font-medium flex items-center gap-2">
                <Car className="h-4 w-4 text-emerald-600" />
                Transport Mode
              </Label>
              <Select 
                value={formData.transport_mode} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, transport_mode: value }))}
              >
                <SelectTrigger className="h-11 border-slate-200">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="car">Car</SelectItem>
                  <SelectItem value="bus">Bus</SelectItem>
                  <SelectItem value="train">Train</SelectItem>
                  <SelectItem value="flight">Flight</SelectItem>
                  <SelectItem value="bike">Bike</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes" className="text-slate-700 font-medium">
              Notes (Optional)
            </Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Any additional notes about your journey..."
              className="border-slate-200 focus:border-emerald-500 min-h-[80px]"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button 
              type="button" 
              variant="outline" 
              onClick={onClose}
              className="flex-1 h-11"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={saving}
              className="flex-1 h-11 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              {saving ? 'Saving...' : existingJourney ? 'Update' : 'Create Journey'}
            </Button>
          </div>
        </motion.form>
      </DialogContent>
    </Dialog>
  );
}