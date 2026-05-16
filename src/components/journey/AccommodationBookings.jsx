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
import { Home, Plus, Trash2, MapPin, Calendar, Users, DollarSign, Star, Phone } from "lucide-react";
import { format, parseISO, differenceInDays } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

const ACCOMMODATION_TYPES = [
  { value: "hostel", label: "Hostel", icon: "🏠", color: "bg-green-100 text-green-700", budget: "budget" },
  { value: "budget_hotel", label: "Budget Hotel", icon: "🏨", color: "bg-blue-100 text-blue-700", budget: "budget" },
  { value: "guest_house", label: "Guest House", icon: "🏡", color: "bg-teal-100 text-teal-700", budget: "budget" },
  { value: "standard_hotel", label: "Standard Hotel", icon: "🏢", color: "bg-purple-100 text-purple-700", budget: "standard" },
  { value: "apartment", label: "Apartment", icon: "🏘️", color: "bg-amber-100 text-amber-700", budget: "standard" },
  { value: "luxury_hotel", label: "Luxury Hotel", icon: "✨", color: "bg-pink-100 text-pink-700", budget: "premium" },
  { value: "resort", label: "Resort", icon: "🏖️", color: "bg-orange-100 text-orange-700", budget: "premium" },
];

const ROOM_TYPES = [
  { value: "dormitory", label: "Dormitory (Shared)" },
  { value: "single", label: "Single Room" },
  { value: "double", label: "Double Room" },
  { value: "twin", label: "Twin Room" },
  { value: "suite", label: "Suite" },
];

const STATUS_COLORS = {
  pending: "bg-yellow-100 text-yellow-700",
  confirmed: "bg-blue-100 text-blue-700",
  checked_in: "bg-green-100 text-green-700",
  checked_out: "bg-slate-100 text-slate-700",
  cancelled: "bg-red-100 text-red-700"
};

const CURRENCIES = ["USD", "EUR", "GBP", "INR", "JPY", "AUD", "CAD", "CHF", "SGD", "AED"];

function formatCurrency(amount, currency) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
}

export default function AccommodationBookings({ journeyId, journey }) {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [filterBudget, setFilterBudget] = useState('all');
  const [newBooking, setNewBooking] = useState({
    property_name: '',
    location: '',
    check_in: '',
    check_out: '',
    accommodation_type: 'budget_hotel',
    room_type: 'double',
    guests: 1,
    price_per_night: '',
    total_cost: '',
    currency: journey?.budget_currency || 'USD',
    booking_reference: '',
    amenities: '',
    contact_phone: '',
    notes: ''
  });

  const { data: bookings = [] } = useQuery({
    queryKey: ['accommodationBookings', journeyId],
    queryFn: () => base44.entities.AccommodationBooking.filter({ journey_id: journeyId }),
    enabled: !!journeyId
  });

  const addBookingMutation = useMutation({
    mutationFn: (data) => base44.entities.AccommodationBooking.create({ ...data, journey_id: journeyId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accommodationBookings', journeyId] });
      setShowForm(false);
      resetForm();
    }
  });

  const deleteBookingMutation = useMutation({
    mutationFn: (id) => base44.entities.AccommodationBooking.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['accommodationBookings', journeyId] })
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }) => base44.entities.AccommodationBooking.update(id, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['accommodationBookings', journeyId] })
  });

  const resetForm = () => {
    setNewBooking({
      property_name: '',
      location: '',
      check_in: '',
      check_out: '',
      accommodation_type: 'budget_hotel',
      room_type: 'double',
      guests: 1,
      price_per_night: '',
      total_cost: '',
      currency: journey?.budget_currency || 'USD',
      booking_reference: '',
      amenities: '',
      contact_phone: '',
      notes: ''
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    let totalCost = newBooking.total_cost;
    if (!totalCost && newBooking.price_per_night && newBooking.check_in && newBooking.check_out) {
      const nights = differenceInDays(new Date(newBooking.check_out), new Date(newBooking.check_in));
      totalCost = parseFloat(newBooking.price_per_night) * Math.max(nights, 1);
    }
    addBookingMutation.mutate({
      ...newBooking,
      price_per_night: newBooking.price_per_night ? parseFloat(newBooking.price_per_night) : undefined,
      total_cost: totalCost ? parseFloat(totalCost) : undefined
    });
  };

  const getAccommodationInfo = (type) => ACCOMMODATION_TYPES.find(a => a.value === type) || ACCOMMODATION_TYPES[1];

  const filteredBookings = filterBudget === 'all' ? bookings : bookings.filter(b => {
    const info = getAccommodationInfo(b.accommodation_type);
    return info.budget === filterBudget;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
          <Home className="h-5 w-5 text-emerald-600" />
          Accommodation Bookings
        </h3>
        <div className="flex items-center gap-2">
          <Select value={filterBudget} onValueChange={setFilterBudget}>
            <SelectTrigger className="w-32 h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="budget">Budget 💰</SelectItem>
              <SelectItem value="standard">Standard</SelectItem>
              <SelectItem value="premium">Premium</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={() => setShowForm(true)} size="sm" className="bg-emerald-600 hover:bg-emerald-700">
            <Plus className="h-4 w-4 mr-1" />
            Book Stay
          </Button>
        </div>
      </div>

      {filteredBookings.length === 0 ? (
        <div className="text-center py-8 border-2 border-dashed border-slate-200 rounded-xl">
          <Home className="h-10 w-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm text-slate-400">No accommodation bookings yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {filteredBookings.map(booking => {
              const accInfo = getAccommodationInfo(booking.accommodation_type);
              const nights = booking.check_in && booking.check_out
                ? differenceInDays(parseISO(booking.check_out), parseISO(booking.check_in))
                : 0;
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
                      <div className="text-2xl">{accInfo.icon}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <h4 className="font-semibold text-slate-800">{booking.property_name}</h4>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${accInfo.color}`}>
                            {accInfo.label}
                          </span>
                          <Badge className={`text-xs ${STATUS_COLORS[booking.status]}`}>
                            {booking.status.replace('_', ' ')}
                          </Badge>
                        </div>
                        <div className="space-y-1 text-sm">
                          <p className="flex items-center gap-2 text-slate-700">
                            <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                            {booking.location}
                          </p>
                          <p className="flex items-center gap-2 text-slate-600">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            {format(parseISO(booking.check_in), 'MMM d')} - {format(parseISO(booking.check_out), 'MMM d, yyyy')}
                            <span className="text-slate-400">• {nights} night{nights !== 1 ? 's' : ''}</span>
                          </p>
                          <p className="flex items-center gap-2 text-slate-600">
                            <Users className="h-3.5 w-3.5 text-slate-400" />
                            {booking.guests} guest{booking.guests > 1 ? 's' : ''} • {booking.room_type}
                            {booking.total_cost && (
                              <>
                                <span className="mx-1">•</span>
                                <DollarSign className="h-3.5 w-3.5 text-slate-400" />
                                <span className="font-semibold text-emerald-600">
                                  {formatCurrency(booking.total_cost, booking.currency)}
                                </span>
                                {booking.price_per_night && (
                                  <span className="text-slate-400 text-xs">
                                    ({formatCurrency(booking.price_per_night, booking.currency)}/night)
                                  </span>
                                )}
                              </>
                            )}
                          </p>
                          {booking.amenities && (
                            <p className="text-xs text-slate-500 flex items-start gap-1">
                              <Star className="h-3 w-3 text-amber-500 mt-0.5" />
                              {booking.amenities}
                            </p>
                          )}
                          {booking.contact_phone && (
                            <p className="text-xs text-slate-500 flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {booking.contact_phone}
                            </p>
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
                      {booking.status === 'confirmed' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs text-green-600 hover:text-green-700 hover:bg-green-50"
                          onClick={() => updateStatusMutation.mutate({ id: booking.id, status: 'checked_in' })}
                        >
                          Check In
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
              <Home className="h-5 w-5 text-emerald-600" />
              Book Accommodation
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label>Property Name</Label>
              <Input
                required
                value={newBooking.property_name}
                onChange={e => setNewBooking(p => ({ ...p, property_name: e.target.value }))}
                placeholder="e.g. Sunrise Hotel"
              />
            </div>
            <div className="space-y-2">
              <Label>Location/Address</Label>
              <Input
                required
                value={newBooking.location}
                onChange={e => setNewBooking(p => ({ ...p, location: e.target.value }))}
                placeholder="e.g. Downtown, Paris"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Accommodation Type</Label>
                <Select value={newBooking.accommodation_type} onValueChange={v => setNewBooking(p => ({ ...p, accommodation_type: v }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ACCOMMODATION_TYPES.map(type => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.icon} {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Room Type</Label>
                <Select value={newBooking.room_type} onValueChange={v => setNewBooking(p => ({ ...p, room_type: v }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROOM_TYPES.map(type => (
                      <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Check-in Date</Label>
                <Input
                  type="date"
                  required
                  value={newBooking.check_in}
                  onChange={e => setNewBooking(p => ({ ...p, check_in: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Check-out Date</Label>
                <Input
                  type="date"
                  required
                  value={newBooking.check_out}
                  onChange={e => setNewBooking(p => ({ ...p, check_out: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label>Guests</Label>
                <Input
                  type="number"
                  min="1"
                  required
                  value={newBooking.guests}
                  onChange={e => setNewBooking(p => ({ ...p, guests: parseInt(e.target.value) }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Price/Night</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={newBooking.price_per_night}
                  onChange={e => setNewBooking(p => ({ ...p, price_per_night: e.target.value }))}
                  placeholder="Optional"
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
              <Label>Booking Reference (optional)</Label>
              <Input
                value={newBooking.booking_reference}
                onChange={e => setNewBooking(p => ({ ...p, booking_reference: e.target.value }))}
                placeholder="Confirmation number"
              />
            </div>
            <div className="space-y-2">
              <Label>Amenities (optional)</Label>
              <Input
                value={newBooking.amenities}
                onChange={e => setNewBooking(p => ({ ...p, amenities: e.target.value }))}
                placeholder="WiFi, Breakfast, Pool..."
              />
            </div>
            <div className="space-y-2">
              <Label>Contact Phone (optional)</Label>
              <Input
                value={newBooking.contact_phone}
                onChange={e => setNewBooking(p => ({ ...p, contact_phone: e.target.value }))}
                placeholder="Property phone number"
              />
            </div>
            <div className="space-y-2">
              <Label>Notes (optional)</Label>
              <Textarea
                value={newBooking.notes}
                onChange={e => setNewBooking(p => ({ ...p, notes: e.target.value }))}
                placeholder="Special requests..."
                rows={2}
              />
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} className="flex-1">
                Cancel
              </Button>
              <Button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700">
                Book Accommodation
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}