import React, { useState, useEffect, useRef } from 'react';
import { travelExplore } from "@/api/travelExploreClient";
import { useQuery } from "@tanstack/react-query";
import { Search, X, MapPin, ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

const statusColors = {
  planned: "bg-blue-100 text-blue-700",
  in_progress: "bg-amber-100 text-amber-700",
  completed: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-slate-100 text-slate-600"
};

export default function SearchOverlay({ open, onClose }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  const { data: journeys = [] } = useQuery({
    queryKey: ['journeys'],
    queryFn: () => travelExplore.entities.Journey.list('-created_date')
  });

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [open]);

  // Close on Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  const results = query.trim().length < 1 ? [] : journeys.filter(j => {
    const q = query.toLowerCase();
    return j.title?.toLowerCase().includes(q) ||
           j.starting_point?.toLowerCase().includes(q) ||
           j.destination?.toLowerCase().includes(q);
  });

  const recent = query.trim().length < 1 ? journeys.slice(0, 5) : [];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: -24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -16, opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="bg-white dark:bg-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            style={{ paddingTop: 'env(safe-area-inset-top)' }}
          >
            {/* Search bar */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <Search className="h-5 w-5 text-slate-400 flex-shrink-0" />
              <Input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search journeys, destinations..."
                className="flex-1 border-0 shadow-none focus-visible:ring-0 text-base bg-transparent dark:text-white placeholder:text-slate-400"
              />
              <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 select-none">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Results */}
            <div className="max-h-[70vh] overflow-y-auto">
              {query.trim() && results.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-sm">No journeys match "{query}"</div>
              ) : (
                <>
                  {(query.trim() ? results : recent).length > 0 && (
                    <p className="px-4 pt-3 pb-1 text-xs font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                      {query.trim() ? `${results.length} result${results.length !== 1 ? 's' : ''}` : 'Recent journeys'}
                    </p>
                  )}
                  {(query.trim() ? results : recent).map((journey) => (
                    <Link
                      key={journey.id}
                      to={createPageUrl(`JourneyDetails?id=${journey.id}`)}
                      onClick={onClose}
                      className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800 active:bg-slate-100 transition-colors"
                    >
                      <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-900/40 flex items-center justify-center flex-shrink-0">
                        <MapPin className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">{journey.title}</p>
                        <p className="text-xs text-slate-400 truncate">
                          {journey.starting_point} <ArrowRight className="inline h-3 w-3" /> {journey.destination}
                        </p>
                      </div>
                      <Badge className={`${statusColors[journey.status]} text-xs border-0 flex-shrink-0`}>
                        {journey.status?.replace('_', ' ')}
                      </Badge>
                    </Link>
                  ))}
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
