import React, { useState } from 'react';
import { base44 } from "@/api/travelExploreClient";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, SlidersHorizontal, X, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import InteractiveDestinationMap from "../components/map/InteractiveDestinationMap";
import MapFilterPanel from "../components/map/MapFilterPanel";
import MapStatsBar from "../components/map/MapStatsBar";

export default function MapExplorer() {
  const [filters, setFilters] = useState({
    status: 'all',
    transport: 'all',
    search: ''
  });
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedJourney, setSelectedJourney] = useState(null);

  const { data: journeys = [], isLoading } = useQuery({
    queryKey: ['journeys'],
    queryFn: () => base44.entities.Journey.list('-created_date')
  });

  const filteredJourneys = journeys.filter(j => {
    const matchesStatus = filters.status === 'all' || j.status === filters.status;
    const matchesTransport = filters.transport === 'all' || j.transport_mode === filters.transport;
    const matchesSearch = !filters.search ||
      j.title?.toLowerCase().includes(filters.search.toLowerCase()) ||
      j.destination?.toLowerCase().includes(filters.search.toLowerCase()) ||
      j.starting_point?.toLowerCase().includes(filters.search.toLowerCase());
    return matchesStatus && matchesTransport && matchesSearch;
  });

  const activeFilterCount = [
    filters.status !== 'all',
    filters.transport !== 'all',
    !!filters.search
  ].filter(Boolean).length;

  return (
    <div className="relative h-[calc(100dvh-4rem)] overflow-hidden bg-slate-900">
      {/* Full-screen map */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center h-full bg-gradient-to-br from-slate-800 to-slate-900">
          <Loader2 className="h-10 w-10 animate-spin text-emerald-400 mb-4" />
          <p className="text-slate-300 font-medium">Loading your travel map…</p>
        </div>
      ) : (
        <InteractiveDestinationMap
          journeys={filteredJourneys}
          selectedJourney={selectedJourney}
          onSelectJourney={setSelectedJourney}
        />
      )}

      {/* Top overlay bar */}
      <div className="absolute top-0 left-0 right-0 z-[1000] pointer-events-none">
        <div className="max-w-5xl mx-auto px-4 pt-4 flex items-center gap-3 pointer-events-auto">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search destinations…"
              value={filters.search}
              onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
              className="pl-9 h-11 bg-white/95 dark:bg-slate-800/95 backdrop-blur-md border-0 shadow-lg shadow-black/20 rounded-xl text-sm"
            />
            {filters.search && (
              <button
                onClick={() => setFilters(f => ({ ...f, search: '' }))}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Filter toggle */}
          <Button
            onClick={() => setFilterOpen(o => !o)}
            className={`h-11 px-4 rounded-xl shadow-lg shadow-black/20 font-medium gap-2 transition-all ${
              filterOpen || activeFilterCount > 0
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-white/95 dark:bg-slate-800/95 text-slate-700 dark:text-slate-200 hover:bg-white border-0'
            }`}
            variant="ghost"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden sm:inline">Filters</span>
            {activeFilterCount > 0 && (
              <span className="ml-1 bg-white/30 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">
                {activeFilterCount}
              </span>
            )}
          </Button>
        </div>

        {/* Filter panel */}
        <AnimatePresence>
          {filterOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.97 }}
              transition={{ duration: 0.2 }}
              className="max-w-5xl mx-auto px-4 mt-2 pointer-events-auto"
            >
              <MapFilterPanel
                filters={filters}
                onChange={setFilters}
                onClose={() => setFilterOpen(false)}
                journeys={journeys}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Stats bar at bottom */}
      <div className="absolute bottom-0 left-0 right-0 z-[1000] pointer-events-none">
        <div className="pointer-events-auto">
          <MapStatsBar journeys={journeys} filtered={filteredJourneys} />
        </div>
      </div>
    </div>
  );
}