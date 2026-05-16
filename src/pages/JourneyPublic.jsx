import React from 'react';
import { travelExplore } from "@/api/travelExploreClient";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Calendar, DollarSign, Users, Flag, ArrowRight, Compass } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { formatDateSafe } from "@/lib/dates";
import SingleJourneyMap from "../components/journey/SingleJourneyMap";

const statusColors = {
  planned: "bg-blue-100 text-blue-700",
  in_progress: "bg-amber-100 text-amber-700",
  completed: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-slate-100 text-slate-600",
};

const transportLabels = {
  car: "Car",
  bus: "Bus",
  train: "Train",
  flight: "Flight",
  bike: "Bike",
  other: "Other",
};

function MissingJourneyState({ message }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="text-center space-y-3 px-6">
        <Compass className="h-10 w-10 text-slate-400 mx-auto" />
        <h1 className="text-2xl font-semibold text-slate-900">Journey not found</h1>
        <p className="text-slate-500 text-sm">{message}</p>
        <Link to={createPageUrl("Home")} className="inline-flex pt-2">
          <span className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
            Back to Home
          </span>
        </Link>
      </div>
    </div>
  );
}

export default function JourneyPublic() {
  const urlParams = new URLSearchParams(window.location.search);
  const journeyId = urlParams.get("id");

  const { data: journey, isLoading: loadingJourney } = useQuery({
    queryKey: ["public-journey", journeyId],
    queryFn: () => travelExplore.entities.Journey.filter({ id: journeyId }).then((r) => r[0]),
    enabled: !!journeyId,
  });

  const { data: stops = [] } = useQuery({
    queryKey: ["public-stops", journeyId],
    queryFn: () => travelExplore.entities.StoppingPoint.filter({ journey_id: journeyId }),
    enabled: !!journeyId,
  });

  const { data: travelers = [] } = useQuery({
    queryKey: ["public-travelers", journeyId],
    queryFn: () => travelExplore.entities.Traveler.filter({ journey_id: journeyId }),
    enabled: !!journeyId,
  });

  if (!journeyId) {
    return <MissingJourneyState message="This shared link is missing a journey id." />;
  }

  if (loadingJourney) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-emerald-200 border-t-emerald-500 rounded-full animate-spin mx-auto" />
          <p className="text-slate-500 text-sm">Loading journey...</p>
        </div>
      </div>
    );
  }

  if (!journey) {
    return <MissingJourneyState message="The shared trip may have been removed or the link is incomplete." />;
  }

  const sortedStops = [...stops].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50/30">
      <div className="bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 text-white">
        <div className="max-w-3xl mx-auto px-4 py-8">
          <Link to={createPageUrl("Home")} className="flex items-center gap-2 mb-6 w-fit">
            <div className="p-1.5 rounded-lg bg-white/20 backdrop-blur-sm">
              <Compass className="h-5 w-5" />
            </div>
            <span className="font-bold text-lg">TravelTrack</span>
          </Link>

          <div className="flex flex-wrap items-start gap-4">
            <div className="flex-1">
              <p className="text-emerald-200 text-xs uppercase tracking-widest mb-1">Shared Journey</p>
              <h1 className="text-2xl sm:text-3xl font-bold">{journey.title}</h1>
              {journey.starting_date && (
                <p className="mt-2 text-emerald-100 flex items-center gap-1.5 text-sm">
                  <Calendar className="h-4 w-4" />
                  {formatDateSafe(journey.starting_date, "MMMM d, yyyy")}
                </p>
              )}
            </div>
            <span className={`px-3 py-1 rounded-full text-sm font-semibold capitalize ${statusColors[journey.status]}`}>
              {journey.status?.replace("_", " ")}
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-4">Route</h2>
          <div className="flex flex-wrap items-center gap-2 text-slate-700 font-medium">
            <div className="flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-full text-sm">
              <MapPin className="h-3.5 w-3.5" />
              {journey.starting_point}
            </div>
            {sortedStops.map((stop) => (
              <React.Fragment key={stop.id}>
                <ArrowRight className="h-4 w-4 text-slate-300 shrink-0" />
                <div className="flex items-center gap-1.5 bg-slate-50 text-slate-600 px-3 py-1.5 rounded-full text-sm">
                  <Flag className="h-3 w-3" />
                  {stop.location_name}
                </div>
              </React.Fragment>
            ))}
            <ArrowRight className="h-4 w-4 text-slate-300 shrink-0" />
            <div className="flex items-center gap-1.5 bg-teal-50 text-teal-700 px-3 py-1.5 rounded-full text-sm">
              <MapPin className="h-3.5 w-3.5" />
              {journey.destination}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-4">Map</h2>
          <SingleJourneyMap journey={journey} stops={sortedStops} />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {journey.transport_mode && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center gap-3">
              <span className="text-sm font-semibold text-slate-600 uppercase tracking-wide">
                {transportLabels[journey.transport_mode] || "Other"}
              </span>
              <div>
                <p className="text-xs text-slate-400 uppercase tracking-wide">Transport</p>
                <p className="font-semibold text-slate-700 capitalize">{journey.transport_mode}</p>
              </div>
            </div>
          )}
          {journey.budget > 0 && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center gap-3">
              <DollarSign className="h-6 w-6 text-emerald-500 shrink-0" />
              <div>
                <p className="text-xs text-slate-400 uppercase tracking-wide">Budget</p>
                <p className="font-semibold text-slate-700">{journey.budget?.toLocaleString()} {journey.budget_currency || "USD"}</p>
              </div>
            </div>
          )}
          {travelers.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center gap-3">
              <Users className="h-6 w-6 text-blue-500 shrink-0" />
              <div>
                <p className="text-xs text-slate-400 uppercase tracking-wide">Travelers</p>
                <p className="font-semibold text-slate-700">{travelers.length} {travelers.length === 1 ? "person" : "people"}</p>
              </div>
            </div>
          )}
        </div>

        {sortedStops.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
            <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-4">Itinerary Stops</h2>
            <div className="space-y-3">
              {sortedStops.map((stop, i) => (
                <div key={stop.id} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold shrink-0">{i + 1}</div>
                    {i < sortedStops.length - 1 && <div className="w-0.5 flex-1 bg-slate-100 my-1" />}
                  </div>
                  <div className="pb-2">
                    <p className="font-medium text-slate-800">{stop.location_name}</p>
                    {stop.purpose && <p className="text-xs text-slate-500 mt-0.5">{stop.purpose}</p>}
                    {(stop.arrival_time || stop.departure_time) && (
                      <p className="text-xs text-slate-400 mt-0.5">
                        {stop.arrival_time && `Arrive: ${formatDateSafe(stop.arrival_time, "MMM d, h:mm a")}`}
                        {stop.arrival_time && stop.departure_time && " | "}
                        {stop.departure_time && `Depart: ${formatDateSafe(stop.departure_time, "MMM d, h:mm a")}`}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {journey.notes && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
            <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-2">Notes</h2>
            <p className="text-sm text-slate-600 whitespace-pre-line">{journey.notes}</p>
          </div>
        )}

        <p className="text-center text-xs text-slate-400 py-4">
          Shared via <span className="font-semibold text-emerald-600">TravelTrack</span>
        </p>
      </div>
    </div>
  );
}
