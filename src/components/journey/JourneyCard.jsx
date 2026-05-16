import React, { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, Calendar, ArrowRight, Car, Bus, Train, Plane, Bike, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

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

export default function JourneyCard({ journey, index, onEdit, onDelete }) {
  const TransportIcon = transportIcons[journey.transport_mode] || Car;
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
    >
      <Card className="group overflow-hidden border-0 shadow-md hover:shadow-xl transition-all duration-300 bg-white">
        <CardContent className="p-6">
          <div className="flex items-start justify-between mb-4">
            <Link to={createPageUrl(`JourneyDetails?id=${journey.id}`)} className="flex items-center gap-3 flex-1 min-w-0">
              <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/30 shrink-0">
                <TransportIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-semibold text-slate-800 group-hover:text-emerald-600 transition-colors truncate">
                  {journey.title}
                </h3>
                <div className="flex items-center gap-1 text-sm text-slate-500 mt-1">
                  <Calendar className="h-3.5 w-3.5 shrink-0" />
                  {journey.starting_date ? format(new Date(journey.starting_date), 'MMM d, yyyy') : 'No date set'}
                </div>
              </div>
            </Link>
            <div className="flex items-center gap-1 ml-2 shrink-0">
              <Badge className={`${statusColors[journey.status]} border font-medium`}>
                {journey.status?.replace('_', ' ')}
              </Badge>
              <Button
                variant="ghost" size="icon"
                className="h-8 w-8 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50"
                onClick={(e) => { e.preventDefault(); onEdit(journey); }}
              >
                <Pencil className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost" size="icon"
                className="h-8 w-8 text-slate-400 hover:text-red-500 hover:bg-red-50"
                onClick={(e) => { e.preventDefault(); setShowDeleteDialog(true); }}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <Link to={createPageUrl(`JourneyDetails?id=${journey.id}`)}>
            <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl">
              <div className="flex-1">
                <div className="flex items-center gap-2 text-slate-600">
                  <MapPin className="h-4 w-4 text-emerald-600" />
                  <span className="text-sm font-medium truncate">{journey.starting_point}</span>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-8 h-[2px] bg-gradient-to-r from-emerald-400 to-teal-400 rounded-full" />
                <ArrowRight className="h-4 w-4 text-emerald-600" />
                <div className="w-8 h-[2px] bg-gradient-to-r from-teal-400 to-emerald-400 rounded-full" />
              </div>
              <div className="flex-1 text-right">
                <div className="flex items-center justify-end gap-2 text-slate-600">
                  <span className="text-sm font-medium truncate">{journey.destination}</span>
                  <MapPin className="h-4 w-4 text-teal-600" />
                </div>
              </div>
            </div>
            {journey.notes && (
              <p className="mt-4 text-sm text-slate-500 line-clamp-2">{journey.notes}</p>
            )}
          </Link>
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
              onClick={() => { onDelete(journey.id); setShowDeleteDialog(false); }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
}