import React, { useMemo, useState } from 'react';
import { travelExplore } from "@/api/travelExploreClient";
import { useQuery } from "@tanstack/react-query";
import { Camera, Search, Globe, Image as ImageIcon, MapPinned, Users, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import PhotoPost from "../components/feed/PhotoPost";
import { motion } from "framer-motion";

export default function PhotoFeed() {
  const [search, setSearch] = useState('');

  const { data: currentUser } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => travelExplore.auth.me()
  });

  const { data: photos = [], isLoading: loadingPhotos } = useQuery({
    queryKey: ['allPhotos'],
    queryFn: () => travelExplore.entities.TripPhoto.list('-created_date', 50)
  });

  const { data: journeys = [] } = useQuery({
    queryKey: ['allJourneys'],
    queryFn: () => travelExplore.entities.Journey.list('-created_date', 100)
  });

  const { data: stops = [] } = useQuery({
    queryKey: ['allStops'],
    queryFn: () => travelExplore.entities.StoppingPoint.list('-created_date', 200)
  });

  const { data: accommodations = [] } = useQuery({
    queryKey: ['allAccommodations'],
    queryFn: () => travelExplore.entities.AccommodationBooking.list('-created_date', 200)
  });

  const filteredPhotos = useMemo(() => {
    return photos.filter((photo) => {
      if (!search) return true;

      const journey = journeys.find((item) => item.id === photo.journey_id);
      const query = search.toLowerCase();
      return (
        photo.caption?.toLowerCase().includes(query) ||
        journey?.title?.toLowerCase().includes(query) ||
        journey?.destination?.toLowerCase().includes(query)
      );
    });
  }, [photos, journeys, search]);

  const uniqueJourneys = new Set(photos.map((photo) => photo.journey_id).filter(Boolean)).size;
  const uniqueTravelers = new Set(photos.map((photo) => photo.created_by || photo.uploader_email).filter(Boolean)).size;

  return (
    <div className="space-y-6">
      <section className="v2-panel relative overflow-hidden p-6 sm:p-8">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(251,191,36,0.24),transparent_20%),linear-gradient(135deg,rgba(159,18,57,0.92),rgba(190,24,93,0.88)_42%,rgba(30,41,59,0.96))]" />
        <div className="absolute bottom-[-4rem] left-[15%] h-52 w-52 rounded-full bg-white/10 blur-3xl" />

        <div className="relative z-10 grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div>
            <div className="v2-chip w-fit border-white/15 bg-white/10 text-white">
              <Sparkles className="h-3.5 w-3.5" />
              Editorial media feed
            </div>
            <h1 className="mt-5 text-4xl font-semibold text-white sm:text-5xl">Turn trip photos into a premium shared story stream.</h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-white/78">
              Browse the visual memory of every journey with destination context, linked stops, and traveler attribution.
            </p>

            <div className="mt-6 relative max-w-md">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/60" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by caption, trip, destination..."
                className="h-12 rounded-2xl border-white/20 bg-white/10 pl-11 text-white placeholder:text-white/60 dark:bg-white/10"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-1">
            <div className="rounded-[26px] border border-white/15 bg-white/10 p-5 text-white backdrop-blur-sm">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10">
                <ImageIcon className="h-5 w-5" />
              </div>
              <div className="text-xs font-semibold uppercase tracking-[0.22em] text-white/60">Photos</div>
              <div className="mt-2 text-3xl font-semibold">{photos.length}</div>
            </div>
            <div className="rounded-[26px] border border-white/15 bg-white/10 p-5 text-white backdrop-blur-sm">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10">
                <MapPinned className="h-5 w-5" />
              </div>
              <div className="text-xs font-semibold uppercase tracking-[0.22em] text-white/60">Journeys</div>
              <div className="mt-2 text-3xl font-semibold">{uniqueJourneys}</div>
            </div>
            <div className="rounded-[26px] border border-white/15 bg-slate-950/35 p-5 text-white backdrop-blur-sm">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10">
                <Users className="h-5 w-5" />
              </div>
              <div className="text-xs font-semibold uppercase tracking-[0.22em] text-white/60">Contributors</div>
              <div className="mt-2 text-3xl font-semibold">{uniqueTravelers}</div>
            </div>
          </div>
        </div>
      </section>

      <section className="v2-panel p-5 sm:p-6">
        <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-3xl font-semibold text-slate-900 dark:text-white">Travel stories</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
              Visual moments from your journeys, enriched with trip and place context.
            </p>
          </div>
          {currentUser && <div className="v2-chip"><Camera className="h-3.5 w-3.5" />Signed in as {currentUser.full_name || currentUser.email}</div>}
        </div>

        {loadingPhotos ? (
          <div className="space-y-5">
            {[1, 2, 3].map((item) => (
              <div key={item} className="overflow-hidden rounded-[28px] bg-white/70 shadow-sm dark:bg-slate-900/40">
                <div className="h-14 animate-pulse bg-slate-100 dark:bg-slate-800" />
                <div className="h-80 animate-pulse bg-slate-200 dark:bg-slate-700" />
                <div className="h-20 animate-pulse bg-slate-100 dark:bg-slate-800" />
              </div>
            ))}
          </div>
        ) : filteredPhotos.length === 0 ? (
          <div className="rounded-[28px] border border-dashed border-slate-300/80 bg-white/50 px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-950/20">
            <Globe className="mx-auto h-14 w-14 text-slate-300 dark:text-slate-600" />
            <h3 className="mt-5 text-2xl font-semibold text-slate-900 dark:text-white">
              {photos.length === 0 ? 'No photo stories yet.' : 'No photos match this search.'}
            </h3>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-300">
              {photos.length === 0
                ? 'As travelers upload moments from the road, they will appear here as a polished editorial feed.'
                : 'Try a broader destination, journey title, or caption keyword.'}
            </p>
          </div>
        ) : (
          <motion.div className="space-y-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {filteredPhotos.map((photo) => (
              <div key={photo.id} className="overflow-hidden rounded-[30px] border border-slate-200/70 bg-white/75 p-1 backdrop-blur dark:border-white/10 dark:bg-slate-950/35">
                <PhotoPost
                  photo={photo}
                  journey={journeys.find((journey) => journey.id === photo.journey_id)}
                  stop={stops.find((stop) => stop.id === photo.linked_stop_id)}
                  accommodation={accommodations.find((item) => item.id === photo.linked_accommodation_id)}
                  currentUser={currentUser}
                />
              </div>
            ))}
          </motion.div>
        )}
      </section>
    </div>
  );
}

