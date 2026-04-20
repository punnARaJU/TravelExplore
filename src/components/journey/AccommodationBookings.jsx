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
import { Home, Plus, Trash2, MapPin, CalendarDays, Users, DollarSign, Star, Phone } from "lucide-react";
import { format, parseISO, differenceInDays } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

const ACCOMMODATION_TYPES = [
  { value: "hostel", label: "Hostel", band: "budget", tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200" },
  { value: "budget_hotel", label: "Budget hotel", band: "budget", tone: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-200" },
  { value: "guest_house", label: "Guest house", band: "budget", tone: "bg-teal-100 text-teal-800 dark:bg-teal-500/15 dark:text-teal-200" },
  { value: "standard_hotel", label: "Standard hotel", band: "standard", tone: "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-200" },
  { value: "apartment", label: "Apartment", band: "standard", tone: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200" },
  { value: "luxury_hotel", label: "Luxury hotel", band: "premium", tone: "bg-pink-100 text-pink-800 dark:bg-pink-500/15 dark:text-pink-200" },
  { value: "resort", label: "Resort", band: "premium", tone: "bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-200" }
];

const ROOM_TYPES = [
  { value: "dormitory", label: "Dormitory" },
  { value: "single", label: "Single room" },
  { value: "double", label: "Double room" },
  { value: "twin", label: "Twin room" },
  { value: "suite", label: "Suite" }
];

const STATUS_COLORS = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200",
  confirmed: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-200",
  checked_in: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200",
  checked_out: "bg-slate-100 text-slate-800 dark:bg-slate-500/15 dark:text-slate-200",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-200"
};

const CURRENCIES = ["USD", "EUR", "GBP", "INR", "JPY", "AUD", "CAD", "CHF", "SGD", "AED"];

function formatCurrency(amount, currency) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount || 0);
}

export default function AccommodationBookings({ journeyId, journey }) {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [filterBand, setFilterBand] = useState('all');
  const [newBooking, setNewBooking] = useState({ property_name: '', location: '', check_in: '', check_out: '', accommodation_type: 'budget_hotel', room_type: 'double', guests: 1, price_per_night: '', total_cost: '', currency: journey?.budget_currency || 'USD', booking_reference: '', amenities: '', contact_phone: '', notes: '' });

  const { data: bookings = [] } = useQuery({
    queryKey: ['accommodationBookings', journeyId],
    queryFn: () => travelExplore.entities.AccommodationBooking.filter({ journey_id: journeyId }),
    enabled: !!journeyId
  });

  const addBookingMutation = useMutation({
    mutationFn: (data) => travelExplore.entities.AccommodationBooking.create({ ...data, journey_id: journeyId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accommodationBookings', journeyId] });
      setShowForm(false);
      setNewBooking({ property_name: '', location: '', check_in: '', check_out: '', accommodation_type: 'budget_hotel', room_type: 'double', guests: 1, price_per_night: '', total_cost: '', currency: journey?.budget_currency || 'USD', booking_reference: '', amenities: '', contact_phone: '', notes: '' });
    }
  });

  const deleteBookingMutation = useMutation({
    mutationFn: (id) => travelExplore.entities.AccommodationBooking.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['accommodationBookings', journeyId] })
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }) => travelExplore.entities.AccommodationBooking.update(id, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['accommodationBookings', journeyId] })
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    let totalCost = newBooking.total_cost;
    if (!totalCost && newBooking.price_per_night && newBooking.check_in && newBooking.check_out) {
      const nights = differenceInDays(new Date(newBooking.check_out), new Date(newBooking.check_in));
      totalCost = parseFloat(newBooking.price_per_night) * Math.max(nights, 1);
    }
    addBookingMutation.mutate({ ...newBooking, price_per_night: newBooking.price_per_night ? parseFloat(newBooking.price_per_night) : undefined, total_cost: totalCost ? parseFloat(totalCost) : undefined });
  };

  const filteredBookings = useMemo(() => {
    if (filterBand === 'all') return bookings;
    return bookings.filter((booking) => {
      const info = ACCOMMODATION_TYPES.find((item) => item.value === booking.accommodation_type) || ACCOMMODATION_TYPES[1];
      return info.band === filterBand;
    });
  }, [bookings, filterBand]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><div className="v2-chip mb-3 w-fit"><Home className="h-3.5 w-3.5" />Stay planning</div><h3 className="text-2xl font-semibold text-slate-900 dark:text-white">Accommodation portfolio</h3></div>
        <div className="flex flex-wrap gap-2"><Select value={filterBand} onValueChange={setFilterBand}><SelectTrigger className="h-9 w-36 rounded-2xl"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All types</SelectItem><SelectItem value="budget">Budget</SelectItem><SelectItem value="standard">Standard</SelectItem><SelectItem value="premium">Premium</SelectItem></SelectContent></Select><Button onClick={() => setShowForm(true)} size="sm" className="rounded-2xl bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"><Plus className="mr-2 h-4 w-4" />Book stay</Button></div>
      </div>

      {filteredBookings.length === 0 ? (
        <div className="rounded-[26px] border border-dashed border-slate-300/70 px-6 py-10 text-center dark:border-slate-700"><Home className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" /><p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No accommodation bookings yet.</p></div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {filteredBookings.map((booking) => {
              const info = ACCOMMODATION_TYPES.find((item) => item.value === booking.accommodation_type) || ACCOMMODATION_TYPES[1];
              const nights = booking.check_in && booking.check_out ? differenceInDays(parseISO(booking.check_out), parseISO(booking.check_in)) : 0;
              return (
                <motion.div key={booking.id} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 20 }} className="rounded-[26px] border border-slate-200/70 bg-white/75 p-5 backdrop-blur dark:border-white/10 dark:bg-slate-950/35">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="mb-3 flex flex-wrap items-center gap-2"><h4 className="text-lg font-semibold text-slate-900 dark:text-white">{booking.property_name}</h4><span className={`rounded-full px-3 py-1 text-xs font-semibold ${info.tone}`}>{info.label}</span><Badge className={`rounded-full border-0 ${STATUS_COLORS[booking.status] || STATUS_COLORS.pending}`}>{booking.status?.replace('_', ' ')}</Badge></div>
                      <div className="grid gap-2 text-sm text-slate-600 dark:text-slate-300">
                        <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-teal-600 dark:text-teal-300" />{booking.location}</div>
                        <div className="flex flex-wrap items-center gap-4"><span className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-slate-400" />{format(parseISO(booking.check_in), 'MMM d')} to {format(parseISO(booking.check_out), 'MMM d, yyyy')}</span><span>{nights} night{nights !== 1 ? 's' : ''}</span></div>
                        <div className="flex flex-wrap items-center gap-4"><span className="flex items-center gap-2"><Users className="h-4 w-4 text-slate-400" />{booking.guests} guest{booking.guests > 1 ? 's' : ''} · {booking.room_type}</span>{booking.total_cost && <span className="flex items-center gap-2 font-semibold text-emerald-600 dark:text-emerald-300"><DollarSign className="h-4 w-4" />{formatCurrency(booking.total_cost, booking.currency)}</span>}</div>
                        {booking.amenities && <div className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400"><Star className="mt-0.5 h-3.5 w-3.5 text-amber-500" />{booking.amenities}</div>}
                        {booking.contact_phone && <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400"><Phone className="h-3.5 w-3.5" />{booking.contact_phone}</div>}
                        {booking.booking_reference && <div className="text-xs text-slate-500 dark:text-slate-400">Reference: {booking.booking_reference}</div>}
                      </div>
                      {booking.notes && <div className="mt-3 rounded-[20px] bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:bg-slate-900/70 dark:text-slate-300">{booking.notes}</div>}
                    </div>
                    <div className="flex items-center gap-2">{booking.status === 'pending' && <Button variant="outline" size="sm" className="rounded-2xl" onClick={() => updateStatusMutation.mutate({ id: booking.id, status: 'confirmed' })}>Confirm</Button>}{booking.status === 'confirmed' && <Button variant="outline" size="sm" className="rounded-2xl" onClick={() => updateStatusMutation.mutate({ id: booking.id, status: 'checked_in' })}>Check in</Button>}<Button variant="ghost" size="icon" className="h-8 w-8 rounded-2xl text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10" onClick={() => deleteBookingMutation.mutate(booking.id)}><Trash2 className="h-4 w-4" /></Button></div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Home className="h-5 w-5 text-teal-600 dark:text-teal-300" />Book accommodation</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="mt-2 space-y-4">
            <div className="space-y-2"><Label>Property name</Label><Input required value={newBooking.property_name} onChange={(event) => setNewBooking((prev) => ({ ...prev, property_name: event.target.value }))} className="rounded-2xl" /></div>
            <div className="space-y-2"><Label>Location</Label><Input required value={newBooking.location} onChange={(event) => setNewBooking((prev) => ({ ...prev, location: event.target.value }))} className="rounded-2xl" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>Type</Label><Select value={newBooking.accommodation_type} onValueChange={(value) => setNewBooking((prev) => ({ ...prev, accommodation_type: value }))}><SelectTrigger className="rounded-2xl"><SelectValue /></SelectTrigger><SelectContent>{ACCOMMODATION_TYPES.map((type) => <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-2"><Label>Room</Label><Select value={newBooking.room_type} onValueChange={(value) => setNewBooking((prev) => ({ ...prev, room_type: value }))}><SelectTrigger className="rounded-2xl"><SelectValue /></SelectTrigger><SelectContent>{ROOM_TYPES.map((type) => <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>)}</SelectContent></Select></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>Check in</Label><Input type="date" required value={newBooking.check_in} onChange={(event) => setNewBooking((prev) => ({ ...prev, check_in: event.target.value }))} className="rounded-2xl" /></div>
              <div className="space-y-2"><Label>Check out</Label><Input type="date" required value={newBooking.check_out} onChange={(event) => setNewBooking((prev) => ({ ...prev, check_out: event.target.value }))} className="rounded-2xl" /></div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2"><Label>Guests</Label><Input type="number" min="1" required value={newBooking.guests} onChange={(event) => setNewBooking((prev) => ({ ...prev, guests: parseInt(event.target.value, 10) }))} className="rounded-2xl" /></div>
              <div className="space-y-2"><Label>Price/night</Label><Input type="number" min="0" step="0.01" value={newBooking.price_per_night} onChange={(event) => setNewBooking((prev) => ({ ...prev, price_per_night: event.target.value }))} className="rounded-2xl" /></div>
              <div className="space-y-2"><Label>Currency</Label><Select value={newBooking.currency} onValueChange={(value) => setNewBooking((prev) => ({ ...prev, currency: value }))}><SelectTrigger className="rounded-2xl"><SelectValue /></SelectTrigger><SelectContent>{CURRENCIES.map((currency) => <SelectItem key={currency} value={currency}>{currency}</SelectItem>)}</SelectContent></Select></div>
            </div>
            <div className="space-y-2"><Label>Booking reference</Label><Input value={newBooking.booking_reference} onChange={(event) => setNewBooking((prev) => ({ ...prev, booking_reference: event.target.value }))} className="rounded-2xl" /></div>
            <div className="space-y-2"><Label>Amenities</Label><Input value={newBooking.amenities} onChange={(event) => setNewBooking((prev) => ({ ...prev, amenities: event.target.value }))} className="rounded-2xl" /></div>
            <div className="space-y-2"><Label>Contact phone</Label><Input value={newBooking.contact_phone} onChange={(event) => setNewBooking((prev) => ({ ...prev, contact_phone: event.target.value }))} className="rounded-2xl" /></div>
            <div className="space-y-2"><Label>Notes</Label><Textarea value={newBooking.notes} onChange={(event) => setNewBooking((prev) => ({ ...prev, notes: event.target.value }))} rows={3} className="rounded-2xl" /></div>
            <div className="flex gap-3"><Button type="button" variant="outline" className="flex-1 rounded-2xl" onClick={() => setShowForm(false)}>Cancel</Button><Button type="submit" className="flex-1 rounded-2xl bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200">Book stay</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

