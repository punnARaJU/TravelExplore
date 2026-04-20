import React, { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  MapPin,
  CalendarDays,
  ArrowRight,
  Car,
  Bus,
  Train,
  Plane,
  Bike,
  MoreHorizontal,
  Pencil,
  Trash2,
  Wallet,
  NotebookPen
} from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "@/components/ui/alert-dialog";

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

export default function JourneyCard({ journey, index, onEdit, onDelete }) {
  const TransportIcon = transportIcons[journey.transport_mode] || Car;
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.06, 0.3), duration: 0.35 }}
    >
      <Card className="v2-panel group overflow-hidden border-0">
        <CardContent className="relative p-0">
          <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-br from-teal-500 via-cyan-500 to-amber-300 opacity-90" />
          <div className="absolute right-4 top-4 h-24 w-24 rounded-full bg-white/15 blur-2xl" />

          <div className="relative p-6">
            <div className="mb-10 flex items-start justify-between gap-4">
              <Link to={createPageUrl(`JourneyDetails?id=${journey.id}`)} className="min-w-0 flex-1">
                <div className="flex items-center gap-3">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[20px] bg-slate-950/15 text-white backdrop-blur-sm">
                    <TransportIcon className="h-6 w-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <Badge className={`border font-medium ${statusStyles[journey.status] || statusStyles.planned}`}>
                        {journey.status?.replace('_', ' ') || 'planned'}
                      </Badge>
                      {journey.transport_mode && (
                        <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-white/90">
                          {journey.transport_mode}
                        </span>
                      )}
                    </div>
                    <h3 className="truncate text-2xl font-semibold text-white">{journey.title}</h3>
                    <p className="mt-1 truncate text-sm text-white/80">
                      {journey.starting_date ? format(new Date(journey.starting_date), 'EEE, MMM d yyyy') : 'Date not scheduled yet'}
                    </p>
                  </div>
                </div>
              </Link>

              <div className="z-10 flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-2xl bg-white/15 text-white hover:bg-white/25"
                  onClick={(e) => {
                    e.preventDefault();
                    onEdit(journey);
                  }}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 rounded-2xl bg-white/15 text-white hover:bg-red-500/80"
                  onClick={(e) => {
                    e.preventDefault();
                    setShowDeleteDialog(true);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <Link to={createPageUrl(`JourneyDetails?id=${journey.id}`)} className="block space-y-4">
              <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                <div className="rounded-[22px] bg-white/75 p-4 backdrop-blur">
                  <div className="mb-1 text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Origin</div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <MapPin className="h-4 w-4 text-teal-600" />
                    <span className="truncate">{journey.starting_point}</span>
                  </div>
                </div>

                <div className="flex items-center justify-center text-slate-500">
                  <ArrowRight className="h-5 w-5" />
                </div>

                <div className="rounded-[22px] bg-slate-950 p-4 text-white">
                  <div className="mb-1 text-xs font-semibold uppercase tracking-[0.24em] text-white/60">Destination</div>
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <MapPin className="h-4 w-4 text-amber-300" />
                    <span className="truncate">{journey.destination}</span>
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-[20px] border border-slate-200/70 bg-white/70 p-4 backdrop-blur dark:border-white/10 dark:bg-slate-950/35">
                  <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                    <CalendarDays className="h-3.5 w-3.5" />
                    Schedule
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {journey.starting_date ? format(new Date(journey.starting_date), 'MMM d, yyyy') : 'Set departure'}
                  </p>
                </div>

                <div className="rounded-[20px] border border-slate-200/70 bg-white/70 p-4 backdrop-blur dark:border-white/10 dark:bg-slate-950/35">
                  <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                    <Wallet className="h-3.5 w-3.5" />
                    Budget
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {journey.budget ? `${journey.budget_currency || 'USD'} ${journey.budget}` : 'Budget not set'}
                  </p>
                </div>

                <div className="rounded-[20px] border border-slate-200/70 bg-white/70 p-4 backdrop-blur dark:border-white/10 dark:bg-slate-950/35">
                  <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                    <NotebookPen className="h-3.5 w-3.5" />
                    Notes
                  </div>
                  <p className="line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
                    {journey.notes || 'No trip brief yet. Add context, goals, and special instructions.'}
                  </p>
                </div>
              </div>
            </Link>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Journey?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete "<strong>{journey.title}</strong>" and cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-500 hover:bg-red-600"
              onClick={() => {
                onDelete(journey.id);
                setShowDeleteDialog(false);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
}
