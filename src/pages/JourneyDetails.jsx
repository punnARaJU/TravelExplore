import React, { useState } from 'react';
import { base44 } from "@/api/travelExploreClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  ArrowLeft, MapPin, Calendar, Car, Bus, Train, Plane, Bike, 
  MoreHorizontal, Edit, Navigation
} from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import StopsList from "../components/journey/StopsList";
import TravelersList from "../components/journey/TravelersList";
import TouristSuggestions from "../components/journey/TouristSuggestions";
import JourneyForm from "../components/journey/JourneyForm";
import ShareJourney from "../components/journey/ShareJourney";
import JourneyTimeline from "../components/journey/JourneyTimeline";
import SingleJourneyMap from "../components/journey/SingleJourneyMap";
import BudgetTracker from "../components/journey/BudgetTracker";
import CabBookings from "../components/journey/CabBookings";
import AccommodationBookings from "../components/journey/AccommodationBookings";
import PackingList from "../components/journey/PackingList";
import PhotoGallery from "../components/journey/PhotoGallery";
import KanbanBoard from "../components/journey/KanbanBoard";
import PreTripChecklist from "../components/journey/PreTripChecklist";
import WeatherForecast from "../components/journey/WeatherForecast";
import ItineraryGenerator from "../components/journey/ItineraryGenerator";
import DownloadJourney from "../components/journey/DownloadJourney";
import JourneyChat from "../components/journey/JourneyChat";
import LiveTrackingMap from "../components/journey/LiveTrackingMap";
import DailyItineraryPlanner from "../components/journey/DailyItineraryPlanner";

const transportIcons = {
  car: Car,
  bus: Bus,
  train: Train,
  flight: Plane,
  bike: Bike,
  other: MoreHorizontal
};

const statusColors = {
  planned: "bg-blue-100 text-blue-700 border-blue-200",
  in_progress: "bg-amber-100 text-amber-700 border-amber-200",
  completed: "bg-emerald-100 text-emerald-700 border-emerald-200",
  cancelled: "bg-slate-100 text-slate-700 border-slate-200"
};

export default function JourneyDetails() {
  const urlParams = new URLSearchParams(window.location.search);
  const journeyId = urlParams.get('id');
  
  const [showEditForm, setShowEditForm] = useState(false);
  const queryClient = useQueryClient();

  const { data: journey, isLoading } = useQuery({
    queryKey: ['journey', journeyId],
    queryFn: () => base44.entities.Journey.filter({ id: journeyId }).then(res => res[0]),
    enabled: !!journeyId
  });

  const { data: stops = [] } = useQuery({
    queryKey: ['stops', journeyId],
    queryFn: () => base44.entities.StoppingPoint.filter({ journey_id: journeyId }),
    enabled: !!journeyId
  });

  const { data: travelers = [] } = useQuery({
    queryKey: ['travelers', journeyId],
    queryFn: () => base44.entities.Traveler.filter({ journey_id: journeyId }),
    enabled: !!journeyId
  });

  const { data: accommodations = [] } = useQuery({
    queryKey: ['accommodationBookings', journeyId],
    queryFn: () => base44.entities.AccommodationBooking.filter({ journey_id: journeyId }),
    enabled: !!journeyId
  });

  const updateJourneyMutation = useMutation({
    mutationFn: (data) => base44.entities.Journey.update(journeyId, data),
    onMutate: async (data) => {
      await queryClient.cancelQueries({ queryKey: ['journey', journeyId] });
      const prev = queryClient.getQueryData(['journey', journeyId]);
      queryClient.setQueryData(['journey', journeyId], old => ({ ...old, ...data }));
      return { prev };
    },
    onError: (_e, _v, ctx) => queryClient.setQueryData(['journey', journeyId], ctx.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['journey', journeyId] })
  });

  const addStopMutation = useMutation({
    mutationFn: (data) => base44.entities.StoppingPoint.create({ ...data, journey_id: journeyId }),
    onMutate: async (data) => {
      await queryClient.cancelQueries({ queryKey: ['stops', journeyId] });
      const prev = queryClient.getQueryData(['stops', journeyId]);
      const optimistic = { ...data, journey_id: journeyId, id: `temp-${Date.now()}` };
      queryClient.setQueryData(['stops', journeyId], old => [...(old || []), optimistic]);
      return { prev };
    },
    onError: (_e, _v, ctx) => queryClient.setQueryData(['stops', journeyId], ctx.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['stops', journeyId] })
  });

  const deleteStopMutation = useMutation({
    mutationFn: (id) => base44.entities.StoppingPoint.delete(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['stops', journeyId] });
      const prev = queryClient.getQueryData(['stops', journeyId]);
      queryClient.setQueryData(['stops', journeyId], old => (old || []).filter(s => s.id !== id));
      return { prev };
    },
    onError: (_e, _v, ctx) => queryClient.setQueryData(['stops', journeyId], ctx.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['stops', journeyId] })
  });

  const addTravelerMutation = useMutation({
    mutationFn: (data) => base44.entities.Traveler.create({ ...data, journey_id: journeyId }),
    onMutate: async (data) => {
      await queryClient.cancelQueries({ queryKey: ['travelers', journeyId] });
      const prev = queryClient.getQueryData(['travelers', journeyId]);
      const optimistic = { ...data, journey_id: journeyId, id: `temp-${Date.now()}` };
      queryClient.setQueryData(['travelers', journeyId], old => [...(old || []), optimistic]);
      return { prev };
    },
    onError: (_e, _v, ctx) => queryClient.setQueryData(['travelers', journeyId], ctx.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['travelers', journeyId] })
  });

  const deleteTravelerMutation = useMutation({
    mutationFn: (id) => base44.entities.Traveler.delete(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['travelers', journeyId] });
      const prev = queryClient.getQueryData(['travelers', journeyId]);
      queryClient.setQueryData(['travelers', journeyId], old => (old || []).filter(t => t.id !== id));
      return { prev };
    },
    onError: (_e, _v, ctx) => queryClient.setQueryData(['travelers', journeyId], ctx.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['travelers', journeyId] })
  });

  if (isLoading || !journey) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse text-slate-400">Loading journey...</div>
      </div>
    );
  }

  const TransportIcon = transportIcons[journey.transport_mode] || Car;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50/30">
      {/* Header */}
      <div
        className="text-white relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #020c06 0%, #031a0d 40%, #041f11 100%)' }}
      >
        <div className="absolute inset-0 opacity-30"
          style={{
            backgroundImage: 'radial-gradient(circle at 70% 50%, rgba(52,211,153,0.15) 0%, transparent 60%)',
          }}
        />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
          <Link
            to={createPageUrl('Home')}
            className="inline-flex items-center gap-2 text-emerald-300 mb-4 transition-all bg-white/5 hover:bg-white/10 border border-white/10 px-4 py-2 rounded-xl font-medium backdrop-blur-sm active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" />
            Back
          </Link>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col sm:flex-row sm:items-center gap-4"
          >
            <div className="p-4 rounded-2xl bg-white/20 backdrop-blur-sm">
              <TransportIcon className="h-8 w-8" />
            </div>
            <div className="flex-1">
              <h1 className="text-2xl sm:text-3xl font-bold">{journey.title}</h1>
              <div className="flex items-center gap-4 mt-2 text-emerald-100">
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {journey.starting_date ? format(new Date(journey.starting_date), 'MMM d, yyyy') : 'No date'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge className={`${statusColors[journey.status]} border font-medium`}>
                {journey.status?.replace('_', ' ')}
              </Badge>
              <div className="flex items-center gap-2">
                <ShareJourney journey={journey} stops={stops} />
                <Button 
                  variant="secondary"
                  size="icon"
                  onClick={() => setShowEditForm(true)}
                  className="bg-white/20 hover:bg-white/30 text-white border-0"
                >
                  <Edit className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 bg-slate-950 min-h-screen">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Journey Info */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-1"
          >
            <Card className="border-0 shadow-lg sticky top-8">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-slate-800">
                  <Navigation className="h-5 w-5 text-emerald-600" />
                  Route Overview
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-3 h-3 rounded-full bg-emerald-500 mt-1.5 ring-4 ring-emerald-100" />
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wide">Starting Point</p>
                      <p className="font-medium text-slate-800">{journey.starting_point}</p>
                    </div>
                  </div>
                  
                  <div className="ml-1.5 border-l-2 border-dashed border-slate-200 h-8" />
                  
                  <div className="flex items-start gap-3">
                    <div className="w-3 h-3 rounded-full bg-teal-500 mt-1.5 ring-4 ring-teal-100" />
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wide">Destination</p>
                      <p className="font-medium text-slate-800">{journey.destination}</p>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100">
                  <p className="text-xs text-slate-500 uppercase tracking-wide mb-2">Update Status</p>
                  <Select 
                    value={journey.status}
                    onValueChange={(value) => updateJourneyMutation.mutate({ status: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="planned">Planned</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {journey.notes && (
                  <div className="pt-4 border-t border-slate-100">
                    <p className="text-xs text-slate-500 uppercase tracking-wide mb-2">Notes</p>
                    <p className="text-sm text-slate-600">{journey.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Stops & Travelers */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-2 space-y-6"
          >
            {/* Map Card */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-slate-800">
                  <MapPin className="h-5 w-5 text-emerald-600" />
                  Route Map
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 pt-0">
                <SingleJourneyMap journey={journey} stops={stops} />
              </CardContent>
            </Card>

            {/* Timeline Card */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <JourneyTimeline journey={journey} stops={stops} />
              </CardContent>
            </Card>

            {/* Travelers Card */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <TravelersList 
                  travelers={travelers}
                  onAddTraveler={(data) => addTravelerMutation.mutate(data)}
                  onDeleteTraveler={(id) => deleteTravelerMutation.mutate(id)}
                />
              </CardContent>
            </Card>

            {/* Stops Card */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <StopsList 
                  stops={stops}
                  onAddStop={(data) => addStopMutation.mutate(data)}
                  onDeleteStop={(id) => deleteStopMutation.mutate(id)}
                />
              </CardContent>
            </Card>

            {/* Weather Forecast Card */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <WeatherForecast destination={journey.destination} />
              </CardContent>
            </Card>

            {/* Pre-trip Checklist Card */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <PreTripChecklist journey={journey} journeyId={journeyId} />
              </CardContent>
            </Card>

            {/* Kanban Board Card */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <KanbanBoard journeyId={journeyId} travelers={travelers} />
              </CardContent>
            </Card>

            {/* Packing List Card */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <PackingList 
                  journeyId={journeyId}
                  travelers={travelers}
                />
              </CardContent>
            </Card>

            {/* Cab Bookings Card */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <CabBookings
                  journeyId={journeyId}
                  journey={journey}
                />
              </CardContent>
            </Card>

            {/* Accommodation Bookings Card */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <AccommodationBookings
                  journeyId={journeyId}
                  journey={journey}
                />
              </CardContent>
            </Card>

            {/* Budget Tracker Card */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <BudgetTracker
                  journeyId={journeyId}
                  journey={journey}
                  onUpdateJourney={(data) => updateJourneyMutation.mutate(data)}
                />
              </CardContent>
            </Card>

            {/* Photo Gallery Card */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <PhotoGallery
                  journeyId={journeyId}
                  stops={stops}
                  accommodations={accommodations}
                />
              </CardContent>
            </Card>

            {/* Day-by-Day Itinerary Planner */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <DailyItineraryPlanner journey={journey} journeyId={journeyId} />
              </CardContent>
            </Card>

            {/* Itinerary Generator Card */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <ItineraryGenerator journey={journey} />
              </CardContent>
            </Card>

            {/* Tourist Suggestions Card */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <TouristSuggestions 
                  destination={journey.destination}
                  startingPoint={journey.starting_point}
                />
              </CardContent>
            </Card>

            {/* Live Tracking Card */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <LiveTrackingMap journeyId={journeyId} />
              </CardContent>
            </Card>

            {/* Group Chat Card */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-6">
                <JourneyChat journeyId={journeyId} />
              </CardContent>
            </Card>

            {/* Offline Download Card */}
            <Card className="border-0 shadow-lg border-l-4 border-l-emerald-500">
              <CardContent className="p-6">
                <DownloadJourney
                  journey={journey}
                  stops={stops}
                  accommodations={accommodations}
                />
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>

      <JourneyForm 
        open={showEditForm}
        onClose={() => setShowEditForm(false)}
        onSave={(data) => updateJourneyMutation.mutate(data)}
        existingJourney={journey}
      />
    </div>
  );
}