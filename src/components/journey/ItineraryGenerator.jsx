import React, { useState } from 'react';
import { travelExplore } from "@/api/travelExploreClient";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Sparkles, Loader2, RefreshCw, Clock, ChevronDown, ChevronUp, Calendar } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const INTERESTS = [
  { id: "culture", label: "🏛️ Culture & History" },
  { id: "food", label: "🍜 Food & Dining" },
  { id: "adventure", label: "🧗 Adventure & Outdoors" },
  { id: "shopping", label: "🛍️ Shopping" },
  { id: "nature", label: "🌿 Nature & Wildlife" },
  { id: "beaches", label: "🏖️ Beaches & Water" },
  { id: "nightlife", label: "🎉 Nightlife" },
  { id: "wellness", label: "🧘 Wellness & Spa" },
  { id: "art", label: "🎨 Art & Museums" },
  { id: "family", label: "👨‍👩‍👧 Family-Friendly" },
];

const TIME_COLORS = {
  morning: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  afternoon: "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300",
  evening: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
};

export default function ItineraryGenerator({ journey }) {
  const [selectedInterests, setSelectedInterests] = useState(["culture", "food"]);
  const [days, setDays] = useState(3);
  const [itinerary, setItinerary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [expandedDay, setExpandedDay] = useState(0);

  const toggleInterest = (id) => {
    setSelectedInterests(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const generate = async () => {
    setLoading(true);
    setItinerary(null);
    setExpandedDay(0);

    const interestLabels = INTERESTS.filter(i => selectedInterests.includes(i.id)).map(i => i.label.split(' ').slice(1).join(' '));

    const result = await travelExplore.integrations.Core.InvokeLLM({
      prompt: `Create a detailed ${days}-day travel itinerary for a trip from ${journey.starting_point} to ${journey.destination}.
      
      Travel interests: ${interestLabels.join(', ')}.
      Transport mode: ${journey.transport_mode || 'not specified'}.
      
      For each day, suggest 3-5 activities spread across morning, afternoon, and evening. Include specific place names, estimated durations, tips, and approximate cost level ($ = budget, $$ = moderate, $$$ = splurge).
      
      Make it practical and specific to ${journey.destination} — use real landmark names, restaurants, and neighborhoods.`,
      response_json_schema: {
        type: "object",
        properties: {
          destination_overview: { type: "string" },
          best_time_tip: { type: "string" },
          days: {
            type: "array",
            items: {
              type: "object",
              properties: {
                day_number: { type: "number" },
                theme: { type: "string" },
                activities: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      time_of_day: { type: "string" },
                      name: { type: "string" },
                      description: { type: "string" },
                      duration: { type: "string" },
                      cost: { type: "string" },
                      tip: { type: "string" }
                    }
                  }
                }
              }
            }
          }
        }
      }
    });

    setItinerary(result);
    setLoading(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-violet-500" />
            AI Itinerary Generator
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Personalized day-by-day plan for {journey.destination}
          </p>
        </div>
      </div>

      {/* Config panel */}
      {!itinerary && !loading && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          {/* Interests */}
          <div>
            <Label className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2 block">Your Travel Interests</Label>
            <div className="flex flex-wrap gap-2">
              {INTERESTS.map(interest => (
                <button
                  key={interest.id}
                  onClick={() => toggleInterest(interest.id)}
                  className={`text-sm px-3 py-1.5 rounded-full border transition-all ${
                    selectedInterests.includes(interest.id)
                      ? 'bg-violet-100 dark:bg-violet-900/40 border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 font-medium'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                  }`}
                >
                  {interest.label}
                </button>
              ))}
            </div>
          </div>

          {/* Days */}
          <div className="flex items-center gap-3">
            <Label className="text-sm font-semibold text-slate-700 dark:text-slate-300 shrink-0">Trip Duration</Label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 5, 7, 10].map(d => (
                <button
                  key={d}
                  onClick={() => setDays(d)}
                  className={`w-10 h-10 rounded-xl text-sm font-semibold border transition-all ${
                    days === d
                      ? 'bg-violet-600 text-white border-violet-600'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-violet-300'
                  }`}
                >
                  {d}
                </button>
              ))}
              <span className="text-sm text-slate-500">days</span>
            </div>
          </div>

          <Button
            onClick={generate}
            disabled={selectedInterests.length === 0}
            className="w-full bg-violet-600 hover:bg-violet-700 text-white"
          >
            <Sparkles className="h-4 w-4 mr-2" />
            Generate {days}-Day Itinerary for {journey.destination}
          </Button>
        </motion.div>
      )}

      {/* Loading */}
      {loading && (
        <div className="space-y-3">
          <div className="flex items-center gap-3 text-violet-600 dark:text-violet-400">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span className="text-sm font-medium">Crafting your personalized itinerary…</span>
          </div>
          {[1, 2, 3].map(i => (
            <div key={i} className="h-20 rounded-xl bg-slate-100 dark:bg-slate-700 animate-pulse" />
          ))}
        </div>
      )}

      {/* Result */}
      <AnimatePresence>
        {itinerary && !loading && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            {/* Overview */}
            {itinerary.destination_overview && (
              <div className="bg-violet-50 dark:bg-violet-900/20 border border-violet-100 dark:border-violet-800 rounded-xl px-4 py-3">
                <p className="text-sm text-violet-800 dark:text-violet-300">{itinerary.destination_overview}</p>
                {itinerary.best_time_tip && (
                  <p className="text-xs text-violet-600 dark:text-violet-400 mt-1.5 font-medium">💡 {itinerary.best_time_tip}</p>
                )}
              </div>
            )}

            {/* Days */}
            <div className="space-y-3">
              {(itinerary.days || []).map((day, idx) => (
                <div key={idx} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden">
                  {/* Day header */}
                  <button
                    onClick={() => setExpandedDay(expandedDay === idx ? -1 : idx)}
                    className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-violet-100 dark:bg-violet-900/40 flex items-center justify-center">
                        <Calendar className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                      </div>
                      <div className="text-left">
                        <p className="font-semibold text-slate-800 dark:text-white text-sm">Day {day.day_number}</p>
                        {day.theme && <p className="text-xs text-slate-500 dark:text-slate-400">{day.theme}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">{day.activities?.length || 0} activities</Badge>
                      {expandedDay === idx ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
                    </div>
                  </button>

                  {/* Activities */}
                  <AnimatePresence>
                    {expandedDay === idx && (
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: 'auto' }}
                        exit={{ height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 pb-5 space-y-3 border-t border-slate-100 dark:border-slate-700 pt-3">
                          {(day.activities || []).map((act, ai) => (
                            <div key={ai} className="flex gap-3">
                              <div className="flex flex-col items-center gap-1 pt-1">
                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${TIME_COLORS[act.time_of_day?.toLowerCase()] || TIME_COLORS.morning}`}>
                                  {act.time_of_day}
                                </span>
                                {ai < day.activities.length - 1 && <div className="w-px flex-1 bg-slate-100 dark:bg-slate-700 min-h-[16px]" />}
                              </div>
                              <div className="flex-1 pb-1">
                                <div className="flex items-start justify-between gap-2">
                                  <p className="font-semibold text-sm text-slate-800 dark:text-white">{act.name}</p>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    {act.cost && <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">{act.cost}</span>}
                                    {act.duration && (
                                      <span className="text-xs text-slate-400 flex items-center gap-0.5">
                                        <Clock className="h-3 w-3" />{act.duration}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{act.description}</p>
                                {act.tip && (
                                  <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">💡 {act.tip}</p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>

            {/* Regenerate */}
            <Button
              variant="outline"
              onClick={() => { setItinerary(null); }}
              className="w-full border-violet-200 dark:border-violet-800 text-violet-600 dark:text-violet-400"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Regenerate with Different Preferences
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
