import React, { useMemo, useState } from 'react';
import { travelExplore } from "@/api/travelExploreClient";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Car, Plus, Trash2, MapPin, CalendarDays, Users, DollarSign, Route } from "lucide-react";
import { format, parseISO } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

const CAB_TYPES = [
  { value: "shared", label: "Shared ride", color: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200", basePrice: 5 },
  { value: "economy", label: "Economy", color: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-200", basePrice: 10 },
  { value: "standard", label: "Standard", color: "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-200", basePrice: 15 },
  { value: "premium", label: "Premium", color: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200", basePrice: 25 },
  { value: "suv", label: "SUV", color: "bg-slate-100 text-slate-800 dark:bg-slate-500/15 dark:text-slate-200", basePrice: 30 }
];

const STATUS_COLORS = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200",
  confirmed: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-200",
  completed: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-200"
};

const CURRENCIES = ["USD", "EUR", "GBP", "INR", "JPY", "AUD", "CAD", "CHF", "SGD", "AED"];

function formatCurrency(amount, currency) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount || 0);
}

export default function CabBookings({ journeyId, journey }) {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [newBooking, setNewBooking] = useState({ pickup_location: '', dropoff_location: '', pickup_date: '', cab_type: 'economy', passengers: 1, estimated_cost: '', currency: journey?.budget_currency || 'USD', provider: '', booking_reference: '', notes: '' });

  const { data: bookings = [] } = useQuery({
    queryKey: ['cabBookings', journeyId],
    queryFn: () => travelExplore.entities.CabBooking.filter({ journey_id: journeyId }),
    enabled: !!journeyId
  });

  const addBookingMutation = useMutation({
    mutationFn: (data) => travelExplore.entities.CabBooking.create({ ...data, journey_id: journeyId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cabBookings', journeyId] });
      setShowForm(false);
      setNewBooking({ pickup_location: '', dropoff_location: '', pickup_date: '', cab_type: 'economy', passengers: 1, estimated_cost: '', currency: journey?.budget_currency || 'USD', provider: '', booking_reference: '', notes: '' });
    }
  });

  const deleteBookingMutation = useMutation({
    mutationFn: (id) => travelExplore.entities.CabBooking.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cabBookings', journeyId] })
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }) => travelExplore.entities.CabBooking.update(id, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cabBookings', journeyId] })
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    const cabType = CAB_TYPES.find((cab) => cab.value === newBooking.cab_type);
    const estimatedCost = newBooking.estimated_cost || cabType.basePrice * newBooking.passengers;
    addBookingMutation.mutate({ ...newBooking, estimated_cost: parseFloat(estimatedCost) });
  };

  const confirmedCount = useMemo(() => bookings.filter((booking) => booking.status === 'confirmed').length, [bookings]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><div className="v2-chip mb-3 w-fit"><Car className="h-3.5 w-3.5" />Ground transport</div><h3 className="text-2xl font-semibold text-slate-900 dark:text-white">Cab operations</h3></div>
        <Button onClick={() => setShowForm(true)} size="sm" className="rounded-2xl bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"><Plus className="mr-2 h-4 w-4" />Book cab</Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-[24px] border border-slate-200/70 bg-white/70 p-4 backdrop-blur dark:border-white/10 dark:bg-slate-950/35"><div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">Bookings</div><div className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">{bookings.length}</div></div>
        <div className="rounded-[24px] border border-slate-200/70 bg-white/70 p-4 backdrop-blur dark:border-white/10 dark:bg-slate-950/35"><div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">Confirmed</div><div className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">{confirmedCount}</div></div>
        <div className="rounded-[24px] border border-slate-200/70 bg-white/70 p-4 backdrop-blur dark:border-white/10 dark:bg-slate-950/35"><div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">Budget lens</div><div className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">Use ride types to balance comfort and spend.</div></div>
      </div>

      {bookings.length === 0 ? (
        <div className="rounded-[26px] border border-dashed border-slate-300/70 px-6 py-10 text-center dark:border-slate-700"><Car className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" /><p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No cab bookings yet.</p></div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {bookings.map((booking) => {
              const cabInfo = CAB_TYPES.find((cab) => cab.value === booking.cab_type) || CAB_TYPES[1];
              return (
                <motion.div key={booking.id} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 20 }} className="rounded-[26px] border border-slate-200/70 bg-white/75 p-5 backdrop-blur dark:border-white/10 dark:bg-slate-950/35">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="mb-3 flex flex-wrap items-center gap-2"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${cabInfo.color}`}>{cabInfo.label}</span><Badge className={`rounded-full border-0 ${STATUS_COLORS[booking.status] || STATUS_COLORS.pending}`}>{booking.status}</Badge></div>
                      <div className="grid gap-2 text-sm text-slate-600 dark:text-slate-300">
                        <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white"><MapPin className="h-4 w-4 text-teal-600 dark:text-teal-300" />{booking.pickup_location}<Route className="h-4 w-4 text-slate-400" />{booking.dropoff_location}</div>
                        <div className="flex flex-wrap items-center gap-4"><span className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-slate-400" />{format(parseISO(booking.pickup_date), 'MMM d, yyyy · h:mm a')}</span><span className="flex items-center gap-2"><Users className="h-4 w-4 text-slate-400" />{booking.passengers} passenger{booking.passengers > 1 ? 's' : ''}</span><span className="flex items-center gap-2 font-semibold text-emerald-600 dark:text-emerald-300"><DollarSign className="h-4 w-4" />{formatCurrency(booking.estimated_cost, booking.currency)}</span></div>
                        {booking.provider && <div className="text-xs text-slate-500 dark:text-slate-400">Provider: {booking.provider}</div>}
                        {booking.booking_reference && <div className="text-xs text-slate-500 dark:text-slate-400">Reference: {booking.booking_reference}</div>}
                      </div>
                      {booking.notes && <div className="mt-3 rounded-[20px] bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:bg-slate-900/70 dark:text-slate-300">{booking.notes}</div>}
                    </div>
                    <div className="flex items-center gap-2">{booking.status === 'pending' && <Button variant="outline" size="sm" className="rounded-2xl" onClick={() => updateStatusMutation.mutate({ id: booking.id, status: 'confirmed' })}>Confirm</Button>}<Button variant="ghost" size="icon" className="h-8 w-8 rounded-2xl text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10" onClick={() => deleteBookingMutation.mutate(booking.id)}><Trash2 className="h-4 w-4" /></Button></div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Car className="h-5 w-5 text-teal-600 dark:text-teal-300" />Book a cab</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="mt-2 space-y-4">
            <div className="space-y-2"><Label>Cab type</Label><Select value={newBooking.cab_type} onValueChange={(value) => setNewBooking((prev) => ({ ...prev, cab_type: value }))}><SelectTrigger className="rounded-2xl"><SelectValue /></SelectTrigger><SelectContent>{CAB_TYPES.map((type) => <SelectItem key={type.value} value={type.value}>{type.label} from {formatCurrency(type.basePrice, newBooking.currency)}</SelectItem>)}</SelectContent></Select></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>Pickup</Label><Input required value={newBooking.pickup_location} onChange={(event) => setNewBooking((prev) => ({ ...prev, pickup_location: event.target.value }))} className="rounded-2xl" /></div>
              <div className="space-y-2"><Label>Drop-off</Label><Input required value={newBooking.dropoff_location} onChange={(event) => setNewBooking((prev) => ({ ...prev, dropoff_location: event.target.value }))} className="rounded-2xl" /></div>
            </div>
            <div className="space-y-2"><Label>Pickup time</Label><Input type="datetime-local" required value={newBooking.pickup_date} onChange={(event) => setNewBooking((prev) => ({ ...prev, pickup_date: event.target.value }))} className="rounded-2xl" /></div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2"><Label>Passengers</Label><Input type="number" min="1" max="8" required value={newBooking.passengers} onChange={(event) => setNewBooking((prev) => ({ ...prev, passengers: parseInt(event.target.value, 10) }))} className="rounded-2xl" /></div>
              <div className="space-y-2"><Label>Est. cost</Label><Input type="number" min="0" step="0.01" value={newBooking.estimated_cost} onChange={(event) => setNewBooking((prev) => ({ ...prev, estimated_cost: event.target.value }))} placeholder="Auto" className="rounded-2xl" /></div>
              <div className="space-y-2"><Label>Currency</Label><Select value={newBooking.currency} onValueChange={(value) => setNewBooking((prev) => ({ ...prev, currency: value }))}><SelectTrigger className="rounded-2xl"><SelectValue /></SelectTrigger><SelectContent>{CURRENCIES.map((currency) => <SelectItem key={currency} value={currency}>{currency}</SelectItem>)}</SelectContent></Select></div>
            </div>
            <div className="space-y-2"><Label>Provider</Label><Input value={newBooking.provider} onChange={(event) => setNewBooking((prev) => ({ ...prev, provider: event.target.value }))} className="rounded-2xl" placeholder="Uber, local partner, hotel desk..." /></div>
            <div className="space-y-2"><Label>Booking reference</Label><Input value={newBooking.booking_reference} onChange={(event) => setNewBooking((prev) => ({ ...prev, booking_reference: event.target.value }))} className="rounded-2xl" /></div>
            <div className="space-y-2"><Label>Notes</Label><Textarea value={newBooking.notes} onChange={(event) => setNewBooking((prev) => ({ ...prev, notes: event.target.value }))} rows={3} className="rounded-2xl" /></div>
            <div className="flex gap-3"><Button type="button" variant="outline" className="flex-1 rounded-2xl" onClick={() => setShowForm(false)}>Cancel</Button><Button type="submit" className="flex-1 rounded-2xl bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200">Book cab</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

