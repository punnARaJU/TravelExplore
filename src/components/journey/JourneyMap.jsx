import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import { createPageUrl } from '@/utils';
import { ArrowRight, MapPin, Loader2 } from 'lucide-react';
import { base44 } from '@/api/travelExploreClient';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const statusColors = {
  planned: '#3b82f6',
  in_progress: '#f59e0b',
  completed: '#10b981',
  cancelled: '#94a3b8',
};

const statusBadge = {
  planned: 'bg-blue-100 text-blue-700 border-blue-200',
  in_progress: 'bg-amber-100 text-amber-700 border-amber-200',
  completed: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  cancelled: 'bg-slate-100 text-slate-700 border-slate-200',
};

async function geocode(place) {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(place)}&format=json&limit=1`,
    { headers: { 'Accept-Language': 'en' } }
  );
  const data = await res.json();
  if (data.length === 0) return null;
  return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
}

function FitBounds({ routes }) {
  const map = useMap();
  useEffect(() => {
    const allPoints = routes.flatMap(r => r.points).filter(Boolean);
    if (allPoints.length > 0) {
      map.fitBounds(allPoints, { padding: [40, 40] });
    }
  }, [routes, map]);
  return null;
}

export default function JourneyMap({ journeys }) {
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const geocacheRef = useRef({});

  useEffect(() => {
    if (!journeys.length) { setLoading(false); return; }

    const cachedGeocode = async (place) => {
      if (!place) return null;
      if (geocacheRef.current[place]) return geocacheRef.current[place];
      const coords = await geocode(place);
      if (coords) geocacheRef.current[place] = coords;
      return coords;
    };

    const buildRoutes = async () => {
      setLoading(true);

      // Fetch all stops
      const allStops = await base44.entities.StoppingPoint.list();

      const built = await Promise.all(
        journeys.map(async (journey) => {
          const [start, end] = await Promise.all([
            cachedGeocode(journey.starting_point),
            cachedGeocode(journey.destination),
          ]);

          const journeyStops = allStops
            .filter(s => s.journey_id === journey.id)
            .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

          const stopCoords = await Promise.all(
            journeyStops.map(s => cachedGeocode(s.location_name))
          );

          const points = [start, ...stopCoords, end].filter(Boolean);
          return { journey, points, stops: journeyStops };
        })
      );

      setRoutes(built.filter(r => r.points.length >= 2));
      setLoading(false);
    };

    buildRoutes();
  }, [journeys]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-500 mb-3" />
        <p className="text-slate-500 text-sm">Plotting journeys on map...</p>
      </div>
    );
  }

  if (routes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
        <MapPin className="h-10 w-10 text-slate-300 mb-3" />
        <p className="text-slate-500 text-sm">No mappable journeys found.</p>
        <p className="text-slate-400 text-xs mt-1">Journeys need valid locations to appear on the map.</p>
      </div>
    );
  }

  const center = routes[0].points[0];

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-md" style={{ height: 500 }}>
      <MapContainer key={routes.map(r => r.journey.id).join(',')} center={center} zoom={5} style={{ height: '100%', width: '100%' }} scrollWheelZoom={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds routes={routes} />

        {routes.map(({ journey, points, stops }) => {
          const color = statusColors[journey.status] || '#10b981';
          return (
            <React.Fragment key={journey.id}>
              <Polyline positions={points} color={color} weight={4} opacity={0.8} />

              {/* Start marker */}
              <Marker position={points[0]}>
                <Popup maxWidth={260}>
                  <JourneyPopup journey={journey} label={`Start: ${journey.starting_point}`} />
                </Popup>
              </Marker>

              {/* End marker */}
              <Marker position={points[points.length - 1]}>
                <Popup maxWidth={260}>
                  <JourneyPopup journey={journey} label={`End: ${journey.destination}`} />
                </Popup>
              </Marker>

              {/* Intermediate stops */}
              {stops.map((stop, i) => {
                const pt = points[i + 1]; // offset by 1 (start)
                if (!pt) return null;
                return (
                  <Marker key={stop.id} position={pt}>
                    <Popup maxWidth={260}>
                      <JourneyPopup journey={journey} label={`Stop: ${stop.location_name}`} stopPurpose={stop.purpose} />
                    </Popup>
                  </Marker>
                );
              })}
            </React.Fragment>
          );
        })}
      </MapContainer>
    </div>
  );
}

function JourneyPopup({ journey, label, stopPurpose }) {
  return (
    <div className="min-w-[200px]">
      <p className="text-xs text-slate-500 mb-1">{label}</p>
      <p className="font-semibold text-slate-800 mb-1">{journey.title}</p>
      <div className="flex items-center gap-1 text-xs text-slate-600 mb-2">
        <span>{journey.starting_point}</span>
        <ArrowRight className="h-3 w-3" />
        <span>{journey.destination}</span>
      </div>
      {stopPurpose && <p className="text-xs text-slate-500 mb-2">Purpose: {stopPurpose}</p>}
      <span className={`inline-block text-xs px-2 py-0.5 rounded-full border font-medium mb-2 ${statusBadge[journey.status]}`}>
        {journey.status?.replace('_', ' ')}
      </span>
      <br />
      <a
        href={createPageUrl(`JourneyDetails?id=${journey.id}`)}
        className="text-xs text-emerald-600 font-medium hover:underline"
      >
        View details →
      </a>
    </div>
  );
}