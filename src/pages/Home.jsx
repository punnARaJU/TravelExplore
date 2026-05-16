import React, { useState, useRef, useCallback } from 'react';
import { base44 } from "@/api/travelExploreClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Map, List, RefreshCw } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import JourneyCard3D from "../components/journey/JourneyCard3D";
import JourneyForm from "../components/journey/JourneyForm";
import JourneyMap from "../components/journey/JourneyMap";
import HeroSection from "../components/hero/HeroSection";
import FeatureShowcase from "../components/hero/FeatureShowcase";
import SpendingDashboard from "../components/dashboard/SpendingDashboard";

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
    queryFn: () => base44.entities.Journey.list('-created_date')
  });

  const handleTouchStart = useCallback((e) => {
    touchStartY.current = e.touches[0].clientY;
    touchStartX.current = e.touches[0].clientX;
    pullLocked.current = false;
  }, []);

  const handleTouchMove = useCallback((e) => {
    const dy = e.touches[0].clientY - touchStartY.current;
    const dx = Math.abs(e.touches[0].clientX - touchStartX.current);
    const scrollTop = e.currentTarget.scrollTop;
    if (dx > Math.abs(dy) || scrollTop > 0) pullLocked.current = true;
    if (pullLocked.current || dy <= 0) { setPullActive(false); return; }
    setPullActive(dy > 40);
  }, []);

  const handleTouchEnd = useCallback(async () => {
    if (!pullLocked.current && pullActive) {
      setPullRefreshing(true);
      setPullActive(false);
      await refetch();
      setPullRefreshing(false);
    } else {
      setPullActive(false);
    }
    pullLocked.current = false;
  }, [pullActive, refetch]);

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Journey.create(data),
    onMutate: async (data) => {
      await queryClient.cancelQueries({ queryKey: ['journeys'] });
      const prev = queryClient.getQueryData(['journeys']);
      queryClient.setQueryData(['journeys'], old => [{ ...data, id: `temp-${Date.now()}`, created_date: new Date().toISOString(), status: data.status || 'planned' }, ...(old || [])]);
      return { prev };
    },
    onError: (_e, _v, ctx) => queryClient.setQueryData(['journeys'], ctx.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['journeys'] })
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Journey.update(id, data),
    onMutate: async ({ id, data }) => {
      await queryClient.cancelQueries({ queryKey: ['journeys'] });
      const prev = queryClient.getQueryData(['journeys']);
      queryClient.setQueryData(['journeys'], old => (old || []).map(j => j.id === id ? { ...j, ...data } : j));
      return { prev };
    },
    onError: (_e, _v, ctx) => queryClient.setQueryData(['journeys'], ctx.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['journeys'] })
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Journey.delete(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['journeys'] });
      const prev = queryClient.getQueryData(['journeys']);
      queryClient.setQueryData(['journeys'], old => (old || []).filter(j => j.id !== id));
      return { prev };
    },
    onError: (_e, _v, ctx) => queryClient.setQueryData(['journeys'], ctx.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['journeys'] })
  });

  const handleSave = (data) => {
    if (editingJourney) updateMutation.mutate({ id: editingJourney.id, data });
    else createMutation.mutate(data);
    setEditingJourney(null);
  };

  const handleEdit = (journey) => { setEditingJourney(journey); setShowForm(true); };

  const filteredJourneys = journeys.filter(journey => {
    const matchesSearch = journey.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      journey.starting_point?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      journey.destination?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTab = activeTab === 'all' || journey.status === activeTab;
    return matchesSearch && matchesTab;
  });

  return (
    <div
      className="min-h-screen bg-slate-950"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Pull to refresh */}
      <AnimatePresence>
        {(pullActive || pullRefreshing) && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-40 bg-slate-800 rounded-full px-4 py-2 shadow-lg flex items-center gap-2 text-sm font-medium text-emerald-400 border border-emerald-500/20"
          >
            <RefreshCw className={`h-4 w-4 ${pullRefreshing ? 'animate-spin' : ''}`} />
            {pullRefreshing ? 'Refreshing...' : 'Release to refresh'}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero */}
      <HeroSection onCreateJourney={() => setShowForm(true)} />

      {/* Feature Showcase (only when no journeys yet) */}
      {journeys.length === 0 && !isLoading && <FeatureShowcase />}

      {/* Spending Dashboard */}
      {journeys.length > 0 && <SpendingDashboard journeys={journeys} />}

      {/* Journeys Section */}
      <section className="bg-slate-950 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between mb-8"
          >
            <div>
              <h2 className="text-3xl font-black text-white">My Journeys</h2>
              <p className="text-slate-500 mt-1">{journeys.length} {journeys.length === 1 ? 'journey' : 'journeys'} tracked</p>
            </div>
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-2xl font-semibold text-white text-sm transition-all hover:scale-105 active:scale-95 shadow-lg"
              style={{ background: 'linear-gradient(135deg, #059669, #0d9488)', boxShadow: '0 8px 25px rgba(5,150,105,0.35)' }}
            >
              <Plus className="h-4 w-4" />
              New Journey
            </button>
          </motion.div>

          {/* Search + Filters */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex flex-col sm:flex-row gap-3 mb-8"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
              <input
                placeholder="Search journeys..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 h-11 rounded-2xl bg-white/5 border border-white/10 text-slate-200 placeholder-slate-600 text-sm focus:outline-none focus:border-emerald-500/50 focus:bg-white/8 transition-all"
              />
            </div>

            <div className="flex items-center gap-2">
              {/* Tab pills */}
              <div className="flex items-center gap-1 bg-white/5 border border-white/10 rounded-2xl p-1">
                {['all', 'planned', 'in_progress', 'completed'].map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 ${
                      activeTab === tab
                        ? 'text-white shadow-sm'
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                    style={activeTab === tab ? { background: 'linear-gradient(135deg, #059669, #0d9488)' } : {}}
                  >
                    {tab === 'all' ? 'All' : tab === 'in_progress' ? 'Active' : tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </button>
                ))}
              </div>

              {/* Map toggle */}
              <button
                onClick={() => setMapView(v => !v)}
                className={`h-11 px-4 rounded-2xl border text-sm font-semibold flex items-center gap-2 transition-all ${
                  mapView
                    ? 'text-white border-emerald-500/50 bg-emerald-500/15'
                    : 'text-slate-400 border-white/10 bg-white/5 hover:text-white'
                }`}
              >
                {mapView ? <List className="h-4 w-4" /> : <Map className="h-4 w-4" />}
                <span className="hidden sm:inline">{mapView ? 'List' : 'Map'}</span>
              </button>
            </div>
          </motion.div>

          {/* Map View */}
          {mapView && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
              <JourneyMap journeys={filteredJourneys} />
            </motion.div>
          )}

          {/* Grid */}
          {!mapView && (
            isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-72 bg-white/5 rounded-3xl animate-pulse border border-white/5" />
                ))}
              </div>
            ) : filteredJourneys.length === 0 ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-24">
                <div
                  className="w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6 text-3xl"
                  style={{ background: 'linear-gradient(135deg, #059669, #0d9488)', boxShadow: '0 12px 40px rgba(5,150,105,0.3)' }}
                >
                  🗺️
                </div>
                <h3 className="text-2xl font-black text-white mb-2">No journeys yet</h3>
                <p className="text-slate-500 mb-8">Your adventure begins with a single step.</p>
                <button
                  onClick={() => setShowForm(true)}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl font-bold text-white transition-all hover:scale-105"
                  style={{ background: 'linear-gradient(135deg, #059669, #0d9488)', boxShadow: '0 12px 35px rgba(5,150,105,0.35)' }}
                >
                  <Plus className="h-5 w-5" /> Create First Journey
                </button>
              </motion.div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredJourneys.map((journey, index) => (
                  <JourneyCard3D
                    key={journey.id}
                    journey={journey}
                    index={index}
                    onEdit={handleEdit}
                    onDelete={(id) => deleteMutation.mutate(id)}
                  />
                ))}
              </div>
            )
          )}
        </div>
      </section>

      {/* Footer accent */}
      <div className="h-px bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent mx-8" />
      <div className="py-8 text-center text-slate-700 text-sm font-medium">
        TravelTrack © 2026 · Plan. Explore. Remember.
      </div>

      <JourneyForm
        open={showForm}
        onClose={() => { setShowForm(false); setEditingJourney(null); }}
        onSave={handleSave}
        existingJourney={editingJourney}
      />
    </div>
  );
}