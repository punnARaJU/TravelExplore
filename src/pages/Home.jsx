import React, { useMemo, useRef, useState } from 'react';
import { travelExplore } from "@/api/travelExploreClient";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Plus,
  Search,
  Map,
  List,
  PlaneTakeoff,
  Sparkles,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  MapPinned,
  Clock3,
  RefreshCw,
  ArrowRight
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import JourneyCard from "../components/journey/JourneyCard";
import JourneyForm from "../components/journey/JourneyForm";
import JourneyMap from "../components/journey/JourneyMap";

function formatCurrency(amount, currency = 'USD') {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

export default function Home() {
  const [showForm, setShowForm] = useState(false);
  const [editingJourney, setEditingJourney] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [mapView, setMapView] = useState(false);
  const [pullRefreshing, setPullRefreshing] = useState(false);
  const [pullActive, setPullActive] = useState(false);

  const touchStartY = useRef(0);
  const touchStartX = useRef(0);
  const pullLocked = useRef(false);
  const queryClient = useQueryClient();

  const { data: journeys = [], isLoading, refetch } = useQuery({
    queryKey: ['journeys'],
    queryFn: () => travelExplore.entities.Journey.list('-created_date')
  });

  const createMutation = useMutation({
    mutationFn: (data) => travelExplore.entities.Journey.create(data),
    onMutate: async (data) => {
      await queryClient.cancelQueries({ queryKey: ['journeys'] });
      const prev = queryClient.getQueryData(['journeys']);
      const optimistic = {
        ...data,
        id: `temp-${Date.now()}`,
        created_date: new Date().toISOString(),
        status: data.status || 'planned'
      };
      queryClient.setQueryData(['journeys'], (old) => [optimistic, ...(old || [])]);
      return { prev };
    },
    onError: (_error, _vars, ctx) => queryClient.setQueryData(['journeys'], ctx?.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['journeys'] })
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => travelExplore.entities.Journey.update(id, data),
    onMutate: async ({ id, data }) => {
      await queryClient.cancelQueries({ queryKey: ['journeys'] });
      const prev = queryClient.getQueryData(['journeys']);
      queryClient.setQueryData(['journeys'], (old) =>
        (old || []).map((journey) => (journey.id === id ? { ...journey, ...data } : journey))
      );
      return { prev };
    },
    onError: (_error, _vars, ctx) => queryClient.setQueryData(['journeys'], ctx?.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['journeys'] })
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => travelExplore.entities.Journey.delete(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['journeys'] });
      const prev = queryClient.getQueryData(['journeys']);
      queryClient.setQueryData(['journeys'], (old) => (old || []).filter((journey) => journey.id !== id));
      return { prev };
    },
    onError: (_error, _vars, ctx) => queryClient.setQueryData(['journeys'], ctx?.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['journeys'] })
  });

  const handleTouchStart = (event) => {
    touchStartY.current = event.touches[0].clientY;
    touchStartX.current = event.touches[0].clientX;
    pullLocked.current = false;
  };

  const handleTouchMove = (event) => {
    const dy = event.touches[0].clientY - touchStartY.current;
    const dx = Math.abs(event.touches[0].clientX - touchStartX.current);
    const scrollTop = event.currentTarget.scrollTop;

    if (dx > Math.abs(dy) || scrollTop > 0) {
      pullLocked.current = true;
    }

    if (pullLocked.current || dy <= 0) {
      setPullActive(false);
      return;
    }

    setPullActive(dy > 40);
  };

  const handleTouchEnd = async () => {
    if (!pullLocked.current && pullActive) {
      setPullRefreshing(true);
      setPullActive(false);
      await refetch();
      setPullRefreshing(false);
    } else {
      setPullActive(false);
    }

    pullLocked.current = false;
  };

  const handleSave = (data) => {
    if (editingJourney) {
      updateMutation.mutate({ id: editingJourney.id, data });
    } else {
      createMutation.mutate(data);
    }

    setEditingJourney(null);
  };

  const filteredJourneys = useMemo(() => {
    return journeys.filter((journey) => {
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        journey.title?.toLowerCase().includes(query) ||
        journey.starting_point?.toLowerCase().includes(query) ||
        journey.destination?.toLowerCase().includes(query);
      const matchesTab = activeTab === 'all' || journey.status === activeTab;
      return matchesSearch && matchesTab;
    });
  }, [journeys, searchQuery, activeTab]);

  const metrics = useMemo(() => {
    const activeJourneys = journeys.filter((journey) => journey.status === 'in_progress').length;
    const plannedJourneys = journeys.filter((journey) => journey.status === 'planned').length;
    const totalBudget = journeys.reduce((sum, journey) => sum + (Number(journey.budget) || 0), 0);
    const nextJourney = [...journeys]
      .filter((journey) => journey.starting_date)
      .sort((a, b) => new Date(a.starting_date) - new Date(b.starting_date))[0];

    return {
      totalJourneys: journeys.length,
      activeJourneys,
      plannedJourneys,
      totalBudget,
      nextJourney
    };
  }, [journeys]);

  return (
    <div
      className="space-y-6"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <AnimatePresence>
        {(pullActive || pullRefreshing) && (
          <motion.div
            initial={{ opacity: 0, y: -18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -18 }}
            className="fixed left-1/2 top-28 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white shadow-xl dark:bg-white dark:text-slate-950"
          >
            <RefreshCw className={`h-4 w-4 ${pullRefreshing ? 'animate-spin' : ''}`} />
            {pullRefreshing ? 'Refreshing command center' : 'Release to sync'}
          </motion.div>
        )}
      </AnimatePresence>

      <section className="v2-panel relative overflow-hidden p-6 sm:p-8">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(251,191,36,0.28),transparent_25%),linear-gradient(135deg,rgba(15,118,110,0.95),rgba(14,116,144,0.92)_46%,rgba(15,23,42,0.96))]" />
        <div className="absolute bottom-[-8rem] right-[-5rem] h-72 w-72 rounded-full border border-white/10 bg-white/5" />
        <div className="absolute right-12 top-10 hidden h-24 w-24 rounded-full bg-white/10 blur-3xl md:block" />

        <div className="relative z-10 grid gap-6 xl:grid-cols-[1.35fr_0.8fr]">
          <div>
            <div className="v2-chip w-fit border-white/20 bg-white/10 text-white">
              <Sparkles className="h-3.5 w-3.5" />
              Premium operations workspace
            </div>
            <h1 className="mt-5 max-w-3xl text-4xl font-semibold leading-tight text-white sm:text-5xl">
              Travel planning rebuilt as a calm, executive-grade command center.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-white/78 sm:text-lg">
              Launch a new trip, watch schedules and budgets together, and move from overview to detail without losing context.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button
                onClick={() => setShowForm(true)}
                size="lg"
                className="h-12 rounded-2xl bg-white px-6 text-slate-950 hover:bg-amber-50"
              >
                <Plus className="mr-2 h-4 w-4" />
                Create Journey
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="h-12 rounded-2xl border-white/20 bg-white/10 px-6 text-white hover:bg-white/15"
                onClick={() => setMapView((value) => !value)}
              >
                {mapView ? <List className="mr-2 h-4 w-4" /> : <Map className="mr-2 h-4 w-4" />}
                {mapView ? 'Switch to cards' : 'Explore on map'}
              </Button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
            <div className="rounded-[28px] border border-white/15 bg-white/10 p-5 text-white backdrop-blur-sm">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-[0.24em] text-white/60">Fleet summary</div>
                  <div className="mt-2 text-4xl font-semibold">{metrics.totalJourneys}</div>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
                  <PlaneTakeoff className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-4 text-sm text-white/70">
                {metrics.activeJourneys} active right now and {metrics.plannedJourneys} queued to launch.
              </p>
            </div>

            <div className="rounded-[28px] border border-white/15 bg-slate-950/35 p-5 text-white backdrop-blur-sm">
              <div className="text-xs font-semibold uppercase tracking-[0.24em] text-white/60">Upcoming spotlight</div>
              <div className="mt-3 text-lg font-semibold">
                {metrics.nextJourney?.title || 'No departure booked'}
              </div>
              <p className="mt-2 text-sm text-white/70">
                {metrics.nextJourney?.starting_date
                  ? new Date(metrics.nextJourney.starting_date).toLocaleDateString()
                  : 'Add a departure date to surface the next trip here.'}
              </p>
              <div className="mt-5 flex items-center gap-2 text-sm font-medium text-amber-200">
                <Clock3 className="h-4 w-4" />
                Ready for departure planning
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="v2-grid md:grid-cols-2 xl:grid-cols-4">
        <div className="v2-metric">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-500/10 text-teal-700 dark:text-teal-300">
            <BriefcaseBusiness className="h-5 w-5" />
          </div>
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400 dark:text-slate-500">Trips tracked</div>
          <div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">{metrics.totalJourneys}</div>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Centralized across planning, active travel, and completed archives.</p>
        </div>

        <div className="v2-metric">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-700 dark:text-amber-300">
            <ChartNoAxesCombined className="h-5 w-5" />
          </div>
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400 dark:text-slate-500">Budget envelope</div>
          <div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">
            {formatCurrency(metrics.totalBudget || 0, journeys[0]?.budget_currency || 'USD')}
          </div>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Visible at portfolio level before you drill into each itinerary.</p>
        </div>

        <div className="v2-metric">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-700 dark:text-sky-300">
            <MapPinned className="h-5 w-5" />
          </div>
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400 dark:text-slate-500">Active routes</div>
          <div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">{metrics.activeJourneys}</div>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Trips currently in progress and ready for live tracking or collaboration.</p>
        </div>

        <div className="v2-metric">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-950">
            <ArrowRight className="h-5 w-5" />
          </div>
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400 dark:text-slate-500">Next step</div>
          <div className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
            {journeys.length ? 'Refine journey workspace' : 'Create your first itinerary'}
          </div>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Turn each trip into a polished workspace with stops, budget, docs, photos, and team coordination.</p>
        </div>
      </section>

      <section className="v2-panel p-5 sm:p-6">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <div className="v2-chip w-fit">
              <Search className="h-3.5 w-3.5" />
              Journey inventory
            </div>
            <h2 className="mt-3 text-3xl font-semibold text-slate-900 dark:text-white">Browse every itinerary with the right level of detail.</h2>
          </div>

          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative min-w-0 md:w-80">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Search title, origin, destination..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="h-12 rounded-2xl border-white/60 bg-white/75 pl-11 shadow-none dark:border-white/10 dark:bg-slate-950/40"
              />
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="h-12 rounded-2xl border border-white/60 bg-white/75 p-1 dark:border-white/10 dark:bg-slate-950/40">
                <TabsTrigger value="all" className="rounded-xl data-[state=active]:bg-slate-950 data-[state=active]:text-white dark:data-[state=active]:bg-white dark:data-[state=active]:text-slate-950">All</TabsTrigger>
                <TabsTrigger value="planned" className="rounded-xl data-[state=active]:bg-slate-950 data-[state=active]:text-white dark:data-[state=active]:bg-white dark:data-[state=active]:text-slate-950">Planned</TabsTrigger>
                <TabsTrigger value="in_progress" className="rounded-xl data-[state=active]:bg-slate-950 data-[state=active]:text-white dark:data-[state=active]:bg-white dark:data-[state=active]:text-slate-950">Active</TabsTrigger>
                <TabsTrigger value="completed" className="rounded-xl data-[state=active]:bg-slate-950 data-[state=active]:text-white dark:data-[state=active]:bg-white dark:data-[state=active]:text-slate-950">Done</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>

        <div className="mt-6">
          {mapView ? (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <JourneyMap journeys={filteredJourneys} />
            </motion.div>
          ) : isLoading ? (
            <div className="grid gap-5 lg:grid-cols-2">
              {[1, 2, 3, 4].map((item) => (
                <div key={item} className="h-80 animate-pulse rounded-[28px] bg-white/70 dark:bg-slate-900/40" />
              ))}
            </div>
          ) : filteredJourneys.length === 0 ? (
            <div className="rounded-[28px] border border-dashed border-slate-300/80 bg-white/45 px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-950/25">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-950 text-white dark:bg-white dark:text-slate-950">
                <Map className="h-7 w-7" />
              </div>
              <h3 className="mt-5 text-2xl font-semibold text-slate-900 dark:text-white">No journeys match this view.</h3>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-300">
                Adjust the filters, switch tabs, or launch a new itinerary to start building your travel portfolio.
              </p>
              <Button
                onClick={() => setShowForm(true)}
                className="mt-6 h-12 rounded-2xl bg-slate-950 px-6 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
              >
                <Plus className="mr-2 h-4 w-4" />
                Create Journey
              </Button>
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              {filteredJourneys.map((journey, index) => (
                <JourneyCard
                  key={journey.id}
                  journey={journey}
                  index={index}
                  onEdit={(selectedJourney) => {
                    setEditingJourney(selectedJourney);
                    setShowForm(true);
                  }}
                  onDelete={(id) => deleteMutation.mutate(id)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <JourneyForm
        open={showForm}
        onClose={() => {
          setShowForm(false);
          setEditingJourney(null);
        }}
        onSave={handleSave}
        existingJourney={editingJourney}
      />
    </div>
  );
}

