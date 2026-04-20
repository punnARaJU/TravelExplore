import React, { useMemo, useState } from 'react';
import { travelExplore } from "@/api/travelExploreClient";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  ArrowLeft,
  MapPin,
  CalendarDays,
  Car,
  Bus,
  Train,
  Plane,
  Bike,
  MoreHorizontal,
  PenSquare,
  Route,
  Wallet,
  Users,
  Box,
  Hotel,
  MessageSquareText,
  Download,
  Sparkles,
  Compass,
  CheckCircle2
} from "lucide-react";
import { format } from "date-fns";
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
import CollaborationHub from "../components/journey/CollaborationHub";

const transportIcons = {
  car: Car,
  bus: Bus,
  train: Train,
  flight: Plane,
  bike: Bike,
  other: MoreHorizontal
};

const statusStyles = {
  planned: "bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-500/15 dark:border-sky-500/20 dark:text-sky-200",
  in_progress: "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:border-amber-500/20 dark:text-amber-200",
  completed: "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:border-emerald-500/20 dark:text-emerald-200",
  cancelled: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-500/15 dark:border-slate-500/20 dark:text-slate-200"
};

function SectionCard({ title, icon: Icon, subtitle, children, accent = "text-teal-600 dark:text-teal-300" }) {
  return (
    <Card className="v2-panel overflow-hidden border-0">
      <CardHeader className="border-b border-slate-200/70 pb-5 dark:border-white/10">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950 text-white dark:bg-white dark:text-slate-950">
            <Icon className={`h-5 w-5 ${accent}`} />
          </div>
          <div>
            <CardTitle className="text-2xl font-semibold text-slate-900 dark:text-white">{title}</CardTitle>
            {subtitle && <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{subtitle}</p>}
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-5 sm:p-6">{children}</CardContent>
    </Card>
  );
}

export default function JourneyDetails() {
  const urlParams = new URLSearchParams(window.location.search);
  const journeyId = urlParams.get('id');
  const [showEditForm, setShowEditForm] = useState(false);
  const queryClient = useQueryClient();

  const { data: journey, isLoading } = useQuery({
    queryKey: ['journey', journeyId],
    queryFn: () => travelExplore.entities.Journey.filter({ id: journeyId }).then((res) => res[0]),
    enabled: !!journeyId
  });

  const { data: stops = [] } = useQuery({
    queryKey: ['stops', journeyId],
    queryFn: () => travelExplore.entities.StoppingPoint.filter({ journey_id: journeyId }),
    enabled: !!journeyId
  });

  const { data: travelers = [] } = useQuery({
    queryKey: ['travelers', journeyId],
    queryFn: () => travelExplore.entities.Traveler.filter({ journey_id: journeyId }),
    enabled: !!journeyId
  });

  const { data: accommodations = [] } = useQuery({
    queryKey: ['accommodationBookings', journeyId],
    queryFn: () => travelExplore.entities.AccommodationBooking.filter({ journey_id: journeyId }),
    enabled: !!journeyId
  });

  const { data: expenses = [] } = useQuery({
    queryKey: ['expenses', journeyId],
    queryFn: () => travelExplore.entities.Expense.filter({ journey_id: journeyId }),
    enabled: !!journeyId
  });

  const { data: packingItems = [] } = useQuery({
    queryKey: ['packingItems', journeyId],
    queryFn: () => travelExplore.entities.PackingItem.filter({ journey_id: journeyId }),
    enabled: !!journeyId
  });

  const updateJourneyMutation = useMutation({
    mutationFn: (data) => travelExplore.entities.Journey.update(journeyId, data),
    onMutate: async (data) => {
      await queryClient.cancelQueries({ queryKey: ['journey', journeyId] });
      const prev = queryClient.getQueryData(['journey', journeyId]);
      queryClient.setQueryData(['journey', journeyId], (old) => ({ ...old, ...data }));
      return { prev };
    },
    onError: (_error, _vars, ctx) => queryClient.setQueryData(['journey', journeyId], ctx?.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['journey', journeyId] })
  });

  const addStopMutation = useMutation({
    mutationFn: (data) => travelExplore.entities.StoppingPoint.create({ ...data, journey_id: journeyId }),
    onMutate: async (data) => {
      await queryClient.cancelQueries({ queryKey: ['stops', journeyId] });
      const prev = queryClient.getQueryData(['stops', journeyId]);
      const optimistic = { ...data, journey_id: journeyId, id: `temp-${Date.now()}` };
      queryClient.setQueryData(['stops', journeyId], (old) => [...(old || []), optimistic]);
      return { prev };
    },
    onError: (_error, _vars, ctx) => queryClient.setQueryData(['stops', journeyId], ctx?.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['stops', journeyId] })
  });

  const deleteStopMutation = useMutation({
    mutationFn: (id) => travelExplore.entities.StoppingPoint.delete(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['stops', journeyId] });
      const prev = queryClient.getQueryData(['stops', journeyId]);
      queryClient.setQueryData(['stops', journeyId], (old) => (old || []).filter((stop) => stop.id !== id));
      return { prev };
    },
    onError: (_error, _vars, ctx) => queryClient.setQueryData(['stops', journeyId], ctx?.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['stops', journeyId] })
  });

  const addTravelerMutation = useMutation({
    mutationFn: (data) => travelExplore.entities.Traveler.create({ ...data, journey_id: journeyId }),
    onMutate: async (data) => {
      await queryClient.cancelQueries({ queryKey: ['travelers', journeyId] });
      const prev = queryClient.getQueryData(['travelers', journeyId]);
      const optimistic = { ...data, journey_id: journeyId, id: `temp-${Date.now()}` };
      queryClient.setQueryData(['travelers', journeyId], (old) => [...(old || []), optimistic]);
      return { prev };
    },
    onError: (_error, _vars, ctx) => queryClient.setQueryData(['travelers', journeyId], ctx?.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['travelers', journeyId] })
  });

  const deleteTravelerMutation = useMutation({
    mutationFn: (id) => travelExplore.entities.Traveler.delete(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['travelers', journeyId] });
      const prev = queryClient.getQueryData(['travelers', journeyId]);
      queryClient.setQueryData(['travelers', journeyId], (old) => (old || []).filter((traveler) => traveler.id !== id));
      return { prev };
    },
    onError: (_error, _vars, ctx) => queryClient.setQueryData(['travelers', journeyId], ctx?.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['travelers', journeyId] })
  });

  const metrics = useMemo(() => {
    const totalBudgetSpent = expenses.reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
    const packedCount = packingItems.filter((item) => item.is_packed).length;
    const checklistCompletion = packingItems.length ? Math.round((packedCount / packingItems.length) * 100) : 0;
    return {
      stopCount: stops.length,
      travelerCount: travelers.length,
      accommodationCount: accommodations.length,
      totalBudgetSpent,
      checklistCompletion
    };
  }, [stops, travelers, accommodations, expenses, packingItems]);

  if (isLoading) {
    return (
      <div className="v2-panel flex min-h-[60vh] items-center justify-center">
        <div className="text-sm font-medium text-slate-500 dark:text-slate-400">Loading journey workspace...</div>
      </div>
    );
  }

  if (!journey) {
    return (
      <div className="v2-panel flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
        <Compass className="h-10 w-10 text-slate-400" />
        <h2 className="mt-4 text-3xl font-semibold text-slate-900 dark:text-white">Journey not found</h2>
        <p className="mt-3 max-w-md text-sm leading-6 text-slate-600 dark:text-slate-300">
          The trip may have been deleted or the link is incomplete. Return to the command center to pick another itinerary.
        </p>
        <Link to={createPageUrl('Home')} className="mt-6">
          <Button className="h-11 rounded-2xl bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200">
            Back to Home
          </Button>
        </Link>
      </div>
    );
  }

  const TransportIcon = transportIcons[journey.transport_mode] || Car;

  return (
    <div className="space-y-6">
      <section className="v2-panel relative overflow-hidden p-6 sm:p-8">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(251,191,36,0.22),transparent_25%),linear-gradient(135deg,rgba(15,23,42,0.98),rgba(8,47,73,0.94)_46%,rgba(13,148,136,0.88))]" />
        <div className="absolute bottom-[-5rem] left-[12%] h-44 w-44 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute right-10 top-10 h-32 w-32 rounded-full border border-white/10 bg-white/5" />

        <div className="relative z-10">
          <Link
            to={createPageUrl('Home')}
            className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/15"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to command center
          </Link>

          <div className="mt-6 grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
            <div>
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <Badge className={`border font-medium ${statusStyles[journey.status] || statusStyles.planned}`}>
                  {journey.status?.replace('_', ' ') || 'planned'}
                </Badge>
                {journey.transport_mode && (
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-white/75">
                    {journey.transport_mode}
                  </span>
                )}
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-white/75">
                  Journey workspace
                </span>
              </div>

              <div className="flex items-start gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[24px] bg-white/10 text-white backdrop-blur">
                  <TransportIcon className="h-7 w-7" />
                </div>
                <div>
                  <h1 className="text-4xl font-semibold text-white sm:text-5xl">{journey.title}</h1>
                  <p className="mt-3 max-w-2xl text-base leading-7 text-white/78">
                    Premium control surface for routing, coordination, budgeting, documents, collaboration, and departure readiness.
                  </p>
                </div>
              </div>

              <div className="mt-8 grid gap-4 md:grid-cols-2">
                <div className="rounded-[26px] border border-white/15 bg-white/10 p-5 text-white backdrop-blur-sm">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-[0.24em] text-white/60">Route</div>
                  <div className="flex items-center gap-3 text-sm font-semibold">
                    <MapPin className="h-4 w-4 text-teal-200" />
                    <span>{journey.starting_point}</span>
                    <Route className="h-4 w-4 text-white/50" />
                    <span>{journey.destination}</span>
                  </div>
                </div>

                <div className="rounded-[26px] border border-white/15 bg-slate-950/30 p-5 text-white backdrop-blur-sm">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-[0.24em] text-white/60">Departure window</div>
                  <div className="flex items-center gap-3 text-sm font-semibold">
                    <CalendarDays className="h-4 w-4 text-amber-300" />
                    <span>{journey.starting_date ? format(new Date(journey.starting_date), 'MMM d, yyyy') : 'No date scheduled'}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
              <div className="rounded-[28px] border border-white/15 bg-white/10 p-5 text-white backdrop-blur-sm">
                <div className="text-xs font-semibold uppercase tracking-[0.24em] text-white/60">Budget overview</div>
                <div className="mt-3 text-3xl font-semibold">
                  {journey.budget ? `${journey.budget_currency || 'USD'} ${journey.budget}` : 'Budget pending'}
                </div>
                <p className="mt-2 text-sm text-white/70">Spent so far: {metrics.totalBudgetSpent} {journey.budget_currency || 'USD'}</p>
              </div>

              <div className="rounded-[28px] border border-white/15 bg-slate-950/35 p-5 text-white backdrop-blur-sm">
                <div className="text-xs font-semibold uppercase tracking-[0.24em] text-white/60">Readiness</div>
                <div className="mt-3 flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-300" />
                  <div className="text-3xl font-semibold">{metrics.checklistCompletion}%</div>
                </div>
                <p className="mt-2 text-sm text-white/70">Packing completion based on tracked checklist items.</p>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <ShareJourney journey={journey} stops={stops} />
            <Button
              onClick={() => setShowEditForm(true)}
              className="h-11 rounded-2xl bg-white px-5 text-slate-950 hover:bg-amber-50"
            >
              <PenSquare className="mr-2 h-4 w-4" />
              Edit journey
            </Button>
            <Select value={journey.status} onValueChange={(value) => updateJourneyMutation.mutate({ status: value })}>
              <SelectTrigger className="h-11 w-[180px] rounded-2xl border-white/15 bg-white/10 text-white backdrop-blur data-[placeholder]:text-white/75">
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
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-5">
        <div className="v2-metric xl:col-span-1">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-500/10 text-teal-700 dark:text-teal-300">
            <Route className="h-5 w-5" />
          </div>
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400 dark:text-slate-500">Stops</div>
          <div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">{metrics.stopCount}</div>
        </div>
        <div className="v2-metric xl:col-span-1">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-700 dark:text-sky-300">
            <Users className="h-5 w-5" />
          </div>
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400 dark:text-slate-500">Travelers</div>
          <div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">{metrics.travelerCount}</div>
        </div>
        <div className="v2-metric xl:col-span-1">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-700 dark:text-amber-300">
            <Hotel className="h-5 w-5" />
          </div>
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400 dark:text-slate-500">Stay bookings</div>
          <div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">{metrics.accommodationCount}</div>
        </div>
        <div className="v2-metric xl:col-span-1">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-700 dark:text-rose-300">
            <Wallet className="h-5 w-5" />
          </div>
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400 dark:text-slate-500">Expenses</div>
          <div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">{expenses.length}</div>
        </div>
        <div className="v2-metric xl:col-span-1">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-950">
            <Box className="h-5 w-5" />
          </div>
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400 dark:text-slate-500">Packing items</div>
          <div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">{packingItems.length}</div>
        </div>
      </section>

      <div className="grid gap-6 2xl:grid-cols-[0.82fr_1.18fr]">
        <div className="space-y-6">
          <SectionCard
            title="Executive Summary"
            icon={Sparkles}
            subtitle="High-level context, route framing, and trip notes for fast decision-making."
            accent="text-amber-500 dark:text-amber-300"
          >
            <div className="space-y-4">
              <div className="rounded-[24px] bg-slate-950 p-5 text-white">
                <div className="mb-2 text-xs font-semibold uppercase tracking-[0.24em] text-white/55">Trip brief</div>
                <p className="text-sm leading-7 text-white/80">
                  {journey.notes || 'No journey notes yet. Add travel goals, logistics context, reminders, or premium service details.'}
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-[22px] border border-slate-200/70 bg-white/70 p-4 dark:border-white/10 dark:bg-slate-950/35">
                  <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400 dark:text-slate-500">Origin</div>
                  <div className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">{journey.starting_point}</div>
                </div>
                <div className="rounded-[22px] border border-slate-200/70 bg-white/70 p-4 dark:border-white/10 dark:bg-slate-950/35">
                  <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400 dark:text-slate-500">Destination</div>
                  <div className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">{journey.destination}</div>
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Route Intelligence"
            icon={MapPin}
            subtitle="Visualize the main path and stop sequencing in one place."
          >
            <div className="space-y-6">
              <SingleJourneyMap journey={journey} stops={stops} />
              <div className="rounded-[24px] border border-slate-200/70 bg-white/70 p-4 dark:border-white/10 dark:bg-slate-950/35">
                <JourneyTimeline journey={journey} stops={stops} />
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Travelers"
            icon={Users}
            subtitle="Keep the passenger manifest, identities, and collaborators organized."
            accent="text-sky-600 dark:text-sky-300"
          >
            <TravelersList
              travelers={travelers}
              onAddTraveler={(data) => addTravelerMutation.mutate(data)}
              onDeleteTraveler={(id) => deleteTravelerMutation.mutate(id)}
            />
          </SectionCard>

          <SectionCard
            title="Stops"
            icon={Route}
            subtitle="Add, reorder, or trim stopping points as the itinerary evolves."
          >
            <StopsList
              stops={stops}
              onAddStop={(data) => addStopMutation.mutate(data)}
              onDeleteStop={(id) => deleteStopMutation.mutate(id)}
            />
          </SectionCard>

          <SectionCard
            title="Forecast and Readiness"
            icon={CalendarDays}
            subtitle="Environmental and pre-departure checks to reduce last-minute surprises."
            accent="text-amber-500 dark:text-amber-300"
          >
            <div className="space-y-6">
              <WeatherForecast destination={journey.destination} />
              <div className="rounded-[24px] border border-slate-200/70 bg-white/70 p-4 dark:border-white/10 dark:bg-slate-950/35">
                <PreTripChecklist journey={journey} journeyId={journeyId} />
              </div>
            </div>
          </SectionCard>
        </div>

        <div className="space-y-6">
          <SectionCard
            title="Operations Board"
            icon={CheckCircle2}
            subtitle="Coordinate tasks, dependencies, and live execution across the trip."
            accent="text-emerald-600 dark:text-emerald-300"
          >
            <KanbanBoard journeyId={journeyId} travelers={travelers} />
          </SectionCard>

          <SectionCard
            title="Packing and Logistics"
            icon={Box}
            subtitle="Everything the team needs to carry, assign, and complete before departure."
          >
            <PackingList journeyId={journeyId} travelers={travelers} />
          </SectionCard>

          <SectionCard
            title="Transport and Stay"
            icon={Hotel}
            subtitle="Manage the full ground logistics stack in one workspace."
            accent="text-rose-500 dark:text-rose-300"
          >
            <div className="space-y-6">
              <div className="rounded-[24px] border border-slate-200/70 bg-white/70 p-4 dark:border-white/10 dark:bg-slate-950/35">
                <CabBookings journeyId={journeyId} journey={journey} />
              </div>
              <div className="rounded-[24px] border border-slate-200/70 bg-white/70 p-4 dark:border-white/10 dark:bg-slate-950/35">
                <AccommodationBookings journeyId={journeyId} journey={journey} />
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Finance and Gallery"
            icon={Wallet}
            subtitle="Track expenses, budget health, and the visual record of the trip."
            accent="text-amber-500 dark:text-amber-300"
          >
            <div className="space-y-6">
              <BudgetTracker
                journeyId={journeyId}
                journey={journey}
                onUpdateJourney={(data) => updateJourneyMutation.mutate(data)}
              />
              <div className="rounded-[24px] border border-slate-200/70 bg-white/70 p-4 dark:border-white/10 dark:bg-slate-950/35">
                <PhotoGallery journeyId={journeyId} stops={stops} accommodations={accommodations} />
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="AI and Discovery"
            icon={Sparkles}
            subtitle="Generate itinerary ideas and surface destination opportunities."
            accent="text-teal-600 dark:text-teal-300"
          >
            <div className="space-y-6">
              <ItineraryGenerator journey={journey} />
              <div className="rounded-[24px] border border-slate-200/70 bg-white/70 p-4 dark:border-white/10 dark:bg-slate-950/35">
                <TouristSuggestions destination={journey.destination} startingPoint={journey.starting_point} />
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Live Coordination"
            icon={MessageSquareText}
            subtitle="Shared awareness across live location, collaboration comments, and trip chat."
            accent="text-sky-600 dark:text-sky-300"
          >
            <div className="space-y-6">
              <LiveTrackingMap journeyId={journeyId} />
              <div className="rounded-[24px] border border-slate-200/70 bg-white/70 p-4 dark:border-white/10 dark:bg-slate-950/35">
                <CollaborationHub journeyId={journeyId} stops={stops} expenses={expenses} packingItems={packingItems} />
              </div>
              <div className="rounded-[24px] border border-slate-200/70 bg-white/70 p-4 dark:border-white/10 dark:bg-slate-950/35">
                <JourneyChat journeyId={journeyId} />
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Export and Offline Pack"
            icon={Download}
            subtitle="Prepare a portable version of the itinerary for low-connectivity travel."
            accent="text-amber-500 dark:text-amber-300"
          >
            <DownloadJourney journey={journey} stops={stops} accommodations={accommodations} />
          </SectionCard>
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

