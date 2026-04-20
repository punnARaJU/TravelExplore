import React, { useState } from 'react';
import { travelExplore } from "@/api/travelExploreClient";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Sparkles, Loader2, RefreshCw, Plus, CheckCheck, Wand2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const PRIORITY_STYLES = {
  high: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  medium: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  low: "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300",
};

const CATEGORY_COLORS = {
  "Documents & Visa": "text-purple-600 dark:text-purple-400",
  "Health & Safety": "text-red-600 dark:text-red-400",
  "Packing": "text-blue-600 dark:text-blue-400",
  "Bookings": "text-emerald-600 dark:text-emerald-400",
  "Finance": "text-amber-600 dark:text-amber-400",
  "Transport": "text-teal-600 dark:text-teal-400",
  "General": "text-slate-600 dark:text-slate-400",
};

export default function PreTripChecklist({ journey, journeyId }) {
  const queryClient = useQueryClient();
  const [suggestions, setSuggestions] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const generateSuggestions = async () => {
    setLoading(true);
    setSuggestions([]);
    setSelected(new Set());
    setAdded(false);

    const result = await travelExplore.integrations.Core.InvokeLLM({
      prompt: `Generate a smart pre-trip checklist for a traveler going from "${journey.starting_point}" to "${journey.destination}" using ${journey.transport_mode || 'transport'}.
      
      Consider: destination country/region, typical climate, transport mode requirements, and common traveler needs.
      
      Return 10-14 specific, actionable task suggestions. Make some tasks reference the actual destination name (e.g. "Check visa requirements for ${journey.destination}").
      
      Each task should have:
      - title: short task name (mention destination when relevant)
      - category: one of [Documents & Visa, Health & Safety, Packing, Bookings, Finance, Transport, General]
      - priority: high / medium / low
      - reason: one sentence why this is important for this specific trip`,
      response_json_schema: {
        type: "object",
        properties: {
          tasks: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                category: { type: "string" },
                priority: { type: "string" },
                reason: { type: "string" }
              }
            }
          }
        }
      }
    });

    setSuggestions(result.tasks || []);
    // Select high priority by default
    const highPriority = new Set((result.tasks || []).filter(t => t.priority === 'high').map((_, i) => i));
    setSelected(highPriority);
    setLoading(false);
  };

  const toggleSelect = (i) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });
  };

  const selectAll = () => setSelected(new Set(suggestions.map((_, i) => i)));
  const clearAll = () => setSelected(new Set());

  const addToKanban = async () => {
    setAdding(true);
    const toAdd = suggestions.filter((_, i) => selected.has(i));
    await Promise.all(toAdd.map(task =>
      travelExplore.entities.KanbanCard.create({
        journey_id: journeyId,
        title: task.title,
        description: task.reason,
        status: 'todo',
        priority: task.priority,
      })
    ));
    queryClient.invalidateQueries({ queryKey: ['kanbanCards', journeyId] });
    setAdding(false);
    setAdded(true);
    setSuggestions([]);
    setSelected(new Set());
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-500" />
            AI Pre-trip Checklist
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Smart task suggestions for {journey.destination}
          </p>
        </div>
        <Button
          onClick={generateSuggestions}
          disabled={loading}
          className="bg-purple-600 hover:bg-purple-700 text-white"
          size="sm"
        >
          {loading ? (
            <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> Generating...</>
          ) : suggestions.length > 0 ? (
            <><RefreshCw className="h-4 w-4 mr-1.5" /> Regenerate</>
          ) : (
            <><Wand2 className="h-4 w-4 mr-1.5" /> Generate Checklist</>
          )}
        </Button>
      </div>

      {/* Added confirmation */}
      <AnimatePresence>
        {added && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 rounded-xl px-4 py-3 flex items-center gap-2 text-emerald-700 dark:text-emerald-400 text-sm font-medium"
          >
            <CheckCheck className="h-5 w-5" />
            Tasks added to your Kanban board! Scroll down to see them.
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loading skeleton */}
      {loading && (
        <div className="space-y-2">
          {[1,2,3,4,5].map(i => (
            <div key={i} className="h-14 rounded-xl bg-slate-100 dark:bg-slate-700 animate-pulse" />
          ))}
        </div>
      )}

      {/* Suggestions */}
      <AnimatePresence>
        {suggestions.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
            {/* Select all / clear */}
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                <span className="font-semibold text-slate-800 dark:text-white">{selected.size}</span> of {suggestions.length} selected
              </p>
              <div className="flex gap-2">
                <button onClick={selectAll} className="text-xs text-purple-600 dark:text-purple-400 hover:underline">Select all</button>
                <span className="text-slate-300">|</span>
                <button onClick={clearAll} className="text-xs text-slate-500 hover:underline">Clear</button>
              </div>
            </div>

            {/* Group by category */}
            {Array.from(new Set(suggestions.map(t => t.category))).map(category => (
              <div key={category} className="space-y-2">
                <p className={`text-xs font-semibold uppercase tracking-wide ${CATEGORY_COLORS[category] || 'text-slate-500'}`}>
                  {category}
                </p>
                {suggestions.map((task, i) => task.category !== category ? null : (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                      selected.has(i)
                        ? 'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-700'
                        : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700 hover:border-slate-200'
                    }`}
                    onClick={() => toggleSelect(i)}
                  >
                    <Checkbox
                      checked={selected.has(i)}
                      onCheckedChange={() => toggleSelect(i)}
                      className="mt-0.5 shrink-0"
                      onClick={e => e.stopPropagation()}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-800 dark:text-white leading-snug">{task.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">{task.reason}</p>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.medium}`}>
                      {task.priority}
                    </span>
                  </motion.div>
                ))}
              </div>
            ))}

            {/* Add to Kanban */}
            <Button
              onClick={addToKanban}
              disabled={selected.size === 0 || adding}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white mt-2"
            >
              {adding ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Adding to Kanban...</>
              ) : (
                <><Plus className="h-4 w-4 mr-2" /> Add {selected.size} task{selected.size !== 1 ? 's' : ''} to Kanban Board</>
              )}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Empty state */}
      {!loading && suggestions.length === 0 && !added && (
        <div className="text-center py-8 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
          <Sparkles className="h-10 w-10 text-purple-200 dark:text-purple-900 mx-auto mb-3" />
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
            Click <span className="font-semibold text-purple-600">Generate Checklist</span> to get AI-powered task suggestions tailored to your trip to <span className="font-semibold">{journey.destination}</span>.
          </p>
        </div>
      )}
    </div>
  );
}
