import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Car, Bus, Train, Plane, Bike, MoreHorizontal, Calendar, Trash2, Edit, ArrowRight } from 'lucide-react';
import { format } from 'date-fns';
import FloatingCard3D from '../3d/FloatingCard3D';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

const TRANSPORT_ICONS = { car: Car, bus: Bus, train: Train, flight: Plane, bike: Bike, other: MoreHorizontal };

const STATUS_CONFIG = {
  planned:     { label: 'Planned',     dot: 'bg-blue-400',    pill: 'bg-blue-500/15 text-blue-300 border-blue-500/30' },
  in_progress: { label: 'In Progress', dot: 'bg-amber-400 animate-pulse', pill: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  completed:   { label: 'Completed',   dot: 'bg-emerald-400', pill: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  cancelled:   { label: 'Cancelled',   dot: 'bg-slate-500',   pill: 'bg-slate-500/15 text-slate-400 border-slate-500/30' },
};

const BG_IMAGES = [
  'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=600&q=80',
  'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=600&q=80',
  'https://images.unsplash.com/photo-1530789253388-582c481c54b0?w=600&q=80',
  'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=600&q=80',
  'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=600&q=80',
  'https://images.unsplash.com/photo-1519677100203-a0e668c92439?w=600&q=80',
];

export default function JourneyCard3D({ journey, index, onEdit, onDelete }) {
  const TransIcon = TRANSPORT_ICONS[journey.transport_mode] || MoreHorizontal;
  const status = STATUS_CONFIG[journey.status] || STATUS_CONFIG.planned;
  const bgImage = BG_IMAGES[index % BG_IMAGES.length];

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08 }}
    >
      <FloatingCard3D intensity={6} className="group h-full rounded-3xl overflow-hidden">
        <div className="relative bg-slate-900 border border-white/10 rounded-3xl overflow-hidden h-full hover:border-emerald-500/40 transition-all duration-300">
          {/* Background image */}
          <div className="h-44 relative overflow-hidden">
            <img
              src={bgImage}
              alt=""
              className="w-full h-full object-cover opacity-60 group-hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/50 to-transparent" />

            {/* Status badge */}
            <div className="absolute top-3 right-3">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold backdrop-blur-sm ${status.pill}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                {status.label}
              </span>
            </div>

            {/* Transport icon */}
            <div className="absolute bottom-3 right-3 w-9 h-9 rounded-xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center">
              <TransIcon className="h-4 w-4 text-white" />
            </div>
          </div>

          {/* Content */}
          <div className="p-5">
            <h3 className="text-lg font-bold text-white mb-3 line-clamp-1 group-hover:text-emerald-300 transition-colors">
              {journey.title}
            </h3>

            {/* Route */}
            <div className="flex items-center gap-2 mb-3">
              <div className="flex items-center gap-1.5 text-sm text-slate-300 min-w-0">
                <div className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                <span className="truncate">{journey.starting_point}</span>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-slate-600 shrink-0" />
              <div className="flex items-center gap-1.5 text-sm text-slate-300 min-w-0">
                <div className="w-2 h-2 rounded-full bg-rose-400 shrink-0" />
                <span className="truncate">{journey.destination}</span>
              </div>
            </div>

            {/* Date */}
            {journey.starting_date && (
              <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-4">
                <Calendar className="h-3.5 w-3.5" />
                {format(new Date(journey.starting_date), 'MMM d, yyyy')}
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center gap-2">
              <Link
                to={`${createPageUrl('JourneyDetails')}?id=${journey.id}`}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold text-white transition-all hover:scale-[1.02] active:scale-95"
                style={{ background: 'linear-gradient(135deg, #059669, #0d9488)' }}
              >
                View Details <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <button
                onClick={() => onEdit(journey)}
                className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-white hover:bg-white/10 transition-all"
              >
                <Edit className="h-4 w-4" />
              </button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Journey</AlertDialogTitle>
                    <AlertDialogDescription>This will permanently delete "{journey.title}". This action cannot be undone.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => onDelete(journey.id)} className="bg-red-600 hover:bg-red-700">Delete</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </div>
      </FloatingCard3D>
    </motion.div>
  );
}