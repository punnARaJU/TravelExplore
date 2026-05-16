import React, { useState } from 'react';
import { base44 } from "@/api/travelExploreClient";
import { useQuery } from "@tanstack/react-query";
import { Camera, Search, Globe } from "lucide-react";
import { Input } from "@/components/ui/input";
import PhotoPost from "../components/feed/PhotoPost";
import { motion } from "framer-motion";

export default function PhotoFeed() {
  const [search, setSearch] = useState('');

  const { data: currentUser } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me()
  });

  const { data: photos = [], isLoading: loadingPhotos } = useQuery({
    queryKey: ['allPhotos'],
    queryFn: () => base44.entities.TripPhoto.list('-created_date', 50)
  });

  const { data: journeys = [] } = useQuery({
    queryKey: ['allJourneys'],
    queryFn: () => base44.entities.Journey.list('-created_date', 100)
  });

  const { data: stops = [] } = useQuery({
    queryKey: ['allStops'],
    queryFn: () => base44.entities.StoppingPoint.list('-created_date', 200)
  });

  const { data: accommodations = [] } = useQuery({
    queryKey: ['allAccommodations'],
    queryFn: () => base44.entities.AccommodationBooking.list('-created_date', 200)
  });

  // Filter photos that have captions matching search
  const filteredPhotos = photos.filter(photo => {
    if (!search) return true;
    const journey = journeys.find(j => j.id === photo.journey_id);
    return (
      photo.caption?.toLowerCase().includes(search.toLowerCase()) ||
      journey?.title?.toLowerCase().includes(search.toLowerCase()) ||
      journey?.destination?.toLowerCase().includes(search.toLowerCase())
    );
  });

  const totalLikes = 0; // placeholder for summary

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      {/* Hero Header */}
      <div className="bg-gradient-to-br from-rose-500 via-pink-500 to-purple-600 text-white">
        <div className="max-w-2xl mx-auto px-4 py-10 text-center">
          <div className="flex items-center justify-center gap-3 mb-3">
            <div className="p-3 rounded-2xl bg-white/20 backdrop-blur">
              <Camera className="h-7 w-7" />
            </div>
          </div>
          <h1 className="text-3xl font-bold mb-1">Travel Feed</h1>
          <p className="text-pink-100 text-sm">Explore photos from every journey</p>

          <div className="mt-5 relative max-w-sm mx-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/60" />
            <Input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search journeys, destinations..."
              className="pl-9 bg-white/20 border-white/30 text-white placeholder:text-white/60 focus:bg-white/30"
            />
          </div>

          <div className="flex items-center justify-center gap-6 mt-5 text-sm">
            <div className="text-center">
              <p className="text-xl font-bold">{photos.length}</p>
              <p className="text-pink-100 text-xs">Photos</p>
            </div>
            <div className="text-center">
              <p className="text-xl font-bold">{new Set(photos.map(p => p.journey_id)).size}</p>
              <p className="text-pink-100 text-xs">Journeys</p>
            </div>
            <div className="text-center">
              <p className="text-xl font-bold">{new Set(photos.map(p => p.created_by)).size}</p>
              <p className="text-pink-100 text-xs">Travelers</p>
            </div>
          </div>
        </div>
      </div>

      {/* Feed */}
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-5">
        {loadingPhotos ? (
          <div className="space-y-4">
            {[1,2,3].map(i => (
              <div key={i} className="bg-white rounded-2xl shadow-md overflow-hidden animate-pulse">
                <div className="h-12 bg-slate-100" />
                <div className="h-72 bg-slate-200" />
                <div className="h-16 bg-slate-100" />
              </div>
            ))}
          </div>
        ) : filteredPhotos.length === 0 ? (
          <div className="text-center py-16">
            <Globe className="h-14 w-14 text-slate-200 mx-auto mb-3" />
            <p className="text-slate-400 font-medium">
              {photos.length === 0
                ? 'No trip photos yet. Upload some from your journey!'
                : 'No photos match your search.'}
            </p>
          </div>
        ) : (
          <motion.div className="space-y-5">
            {filteredPhotos.map(photo => (
              <PhotoPost
                key={photo.id}
                photo={photo}
                journey={journeys.find(j => j.id === photo.journey_id)}
                stop={stops.find(s => s.id === photo.linked_stop_id)}
                accommodation={accommodations.find(a => a.id === photo.linked_accommodation_id)}
                currentUser={currentUser}
              />
            ))}
          </motion.div>
        )}
      </div>
    </div>
  );
}