import React, { useState } from 'react';
import { base44 } from "@/api/travelExploreClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Car, Plus, Trash2, MapPin, Calendar, Users, DollarSign } from "lucide-react";
import { format, parseISO } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

const CAB_TYPES = [
  { value: "shared", label: "Shared Ride", icon: "🚗", color: "bg-green-100 text-green-700", basePrice: 5 },
  { value: "economy", label: "Economy", icon: "🚕", color: "bg-blue-100 text-blue-700", basePrice: 10 },
  { value: "standard", label: "Standard", icon: "🚖", color: "bg-purple-100 text-purple-700", basePrice: 15 },
  { value: "premium", label: "Premium", icon: "🚙", color: "bg-amber-100 text-amber-700", basePrice: 25 },
  { value: "suv", label: "SUV/Large", icon: "🚐", color: "bg-slate-100 text-slate-700", basePrice: 30 },
];

const STATUS_COLORS = {
  pending: "bg-yellow-100 text-yellow-700",
  confirmed: "bg-blue-100 text-blue-700",
  completed: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700"
};

const CURRENCIES = ["USD", "EUR", "GBP", "INR", "JPY", "AUD", "CAD", "CHF", "SGD", "AED"];

function formatCurrency(amount, currency) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
}

export default function CabBookings({ journeyId, journey }) {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [newBooking, setNewBooking] = useState({
    pickup_location: '',
    dropoff_location: '',
    pickup_date: '',
    cab_type: 'economy',
    passengers: 1,
    estimated_cost: '',
    currency: journey?.budget_currency || 'USD',
    provider: '',
    booking_reference: '',
    notes: ''
  });

  const { data: bookings = [] } = useQuery({
    queryKey: ['cabBookings', journeyId],
    queryFn: () => base44.entities.CabBooking.filter({ journey_id: journeyId }),
    enabled: !!journeyId
  });

  const addBookingMutation = useMutation({
    mutationFn: (data) => base44.entities.CabBooking.create({ ...data, journey_id: journeyId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cabBookings', journeyId] });
      setShowForm(false);
      setNewBooking({
        pickup_location: '',
        dropoff_location: '',
        pickup_date: '',
        cab_type: 'economy',
        passengers: 1,
        estimated_cost: '',
        currency: journey?.budget_currency || 'USD',
        provider: '',
        booking_reference: '',
        notes: ''
      });
    }
  });

  const deleteBookingMutation = useMutation({
    mutationFn: (id) => base44.entities.CabBooking.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cabBookings', journeyId] })
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }) => base44.entities.CabBooking.update(id, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cabBookings', journeyId] })
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const cabType = CAB_TYPES.find(c => c.value === newBooking.cab_type);
    const estimatedCost = newBooking.estimated_cost || cabType.basePrice * newBooking.passengers;
    addBookingMutation.mutate({ ...newBooking, estimated_cost: parseFloat(estimatedCost) });
  };

  const getCabTypeInfo = (type) => CAB_TYPES.find(c => c.value === type) || CAB_TYPES[1];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
          <Car className="h-5 w-5 text-emerald-600" />
          Cab Bookings
        </h3>
        <Button onClick={() => setShowForm(true)} size="sm" className="bg-emerald-600 hover:bg-emerald-700">
          <Plus className="h-4 w-4 mr-1" />
          Book Cab
        </Button>
      </div>

      {bookings.length === 0 ? (
        <div className="text-center py-8 border-2 border-dashed border-slate-200 rounded-xl">
          <Car className="h-10 w-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm text-slate-400">No cab bookings yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {bookings.map(booking => {
              const cabInfo = getCabTypeInfo(booking.cab_type);
              return (
                <motion.div
                  key={booking.id}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1">
                      <div className="text-2xl">{cabInfo.icon}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${cabInfo.color}`}>
                            {cabInfo.label}
                          </span>
                          <Badge className={`text-xs ${STATUS_COLORS[booking.status]}`}>
                            {booking.status}
                          </Badge>
                        </div>
                        <div className="space-y-1 text-sm">
                          <p className="flex items-center gap-2 text-slate-700">
                            <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                            <span className="font-medium">{booking.pickup_location}</span>
                            <span className="text-slate-400">→</span>
                            <span className="font-medium">{booking.dropoff_location}</span>
                          </p>
                          <p className="flex items-center gap-2 text-slate-600">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            {format(parseISO(booking.pickup_date), 'MMM d, yyyy • h:mm a')}
                          </p>
                          <p className="flex items-center gap-2 text-slate-600">
                            <Users className="h-3.5 w-3.5 text-slate-400" />
                            {booking.passengers} passenger{booking.passengers > 1 ? 's' : ''}
                            {booking.estimated_cost && (
                              <>
                                <span className="mx-1">•</span>
                                <DollarSign className="h-3.5 w-3.5 text-slate-400" />
                                <span className="font-semibold text-emerald-600">
                                  {formatCurrency(booking.estimated_cost, booking.currency)}
                                </span>
                              </>
                            )}
                          </p>
                          {booking.provider && (
                            <p className="text-xs text-slate-500">Provider: {booking.provider}</p>
                          )}
                          {booking.booking_reference && (
                            <p className="text-xs text-slate-500">Ref: {booking.booking_reference}</p>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {booking.status === 'pending' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                          onClick={() => updateStatusMutation.mutate({ id: booking.id, status: 'confirmed' })}
                        >
                          Confirm
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-slate-400 hover:text-red-500 hover:bg-red-50"
                        onClick={() => deleteBookingMutation.mutate(booking.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                  {booking.notes && (
                    <p className="text-xs text-slate-500 bg-slate-50 rounded p-2">{booking.notes}</p>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Car className="h-5 w-5 text-emerald-600" />
              Book a Cab
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label>Cab Type</Label>
              <Select value={newBooking.cab_type} onValueChange={v => setNewBooking(p => ({ ...p, cab_type: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CAB_TYPES.map(type => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.icon} {type.label} (from {formatCurrency(type.basePrice, newBooking.currency)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Pickup Location</Label>
                <Input
                  required
                  value={newBooking.pickup_location}
                  onChange={e => setNewBooking(p => ({ ...p, pickup_location: e.target.value }))}
                  placeholder="e.g. Airport"
                />
              </div>
              <div className="space-y-2">
                <Label>Drop-off Location</Label>
                <Input
                  required
                  value={newBooking.dropoff_location}
                  onChange={e => setNewBooking(p => ({ ...p, dropoff_location: e.target.value }))}
                  placeholder="e.g. Hotel"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Pickup Date & Time</Label>
              <Input
                type="datetime-local"
                required
                value={newBooking.pickup_date}
                onChange={e => setNewBooking(p => ({ ...p, pickup_date: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label>Passengers</Label>
                <Input
                  type="number"
                  min="1"
                  max="8"
                  required
                  value={newBooking.passengers}
                  onChange={e => setNewBooking(p => ({ ...p, passengers: parseInt(e.target.value) }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Estimated Cost</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={newBooking.estimated_cost}
                  onChange={e => setNewBooking(p => ({ ...p, estimated_cost: e.target.value }))}
                  placeholder="Auto"
                />
              </div>
              <div className="space-y-2">
                <Label>Currency</Label>
                <Select value={newBooking.currency} onValueChange={v => setNewBooking(p => ({ ...p, currency: v }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Provider (optional)</Label>
              <Input
                value={newBooking.provider}
                onChange={e => setNewBooking(p => ({ ...p, provider: e.target.value }))}
                placeholder="e.g. Uber, Lyft"
              />
            </div>
            <div className="space-y-2">
              <Label>Booking Reference (optional)</Label>
              <Input
                value={newBooking.booking_reference}
                onChange={e => setNewBooking(p => ({ ...p, booking_reference: e.target.value }))}
                placeholder="Confirmation number"
              />
            </div>
            <div className="space-y-2">
              <Label>Notes (optional)</Label>
              <Textarea
                value={newBooking.notes}
                onChange={e => setNewBooking(p => ({ ...p, notes: e.target.value }))}
                placeholder="Special requests, instructions..."
                rows={2}
              />
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} className="flex-1">
                Cancel
              </Button>
              <Button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700">
                Book Cab
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}