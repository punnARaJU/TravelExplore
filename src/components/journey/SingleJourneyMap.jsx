import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import { MapPin, Loader2 } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { format, parseISO } from 'date-fns';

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

async function geocode(place) {
  if (!place) return null;
  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(place)}&format=json&limit=1`,
    { headers: { 'Accept-Language': 'en' } }
  );
  const data = await res.json();
  if (!data.length) return null;
  return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
}

function FitBounds({ points }) {
  const map = useMap();
  useEffect(() => {
    if (points.length > 0) map.fitBounds(points, { padding: [40, 40] });
  }, [points, map]);
  return null;
}

export default function SingleJourneyMap({ journey, stops = [] }) {
  const [routeData, setRouteData] = useState(null);
  const [loading, setLoading] = useState(true);
  const geocacheRef = useRef({});

  const cachedGeocode = async (place) => {
    if (!place) return null;
    if (geocacheRef.current[place]) return geocacheRef.current[place];
    const coords = await geocode(place);
    if (coords) geocacheRef.current[place] = coords;
    return coords;
  };

  useEffect(() => {
    if (!journey) return;
    const build = async () => {
      setLoading(true);
      const sortedStops = [...stops].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

      const [start, end, ...stopCoords] = await Promise.all([
        cachedGeocode(journey.starting_point),
        cachedGeocode(journey.destination),
        ...sortedStops.map(s => cachedGeocode(s.location_name)),
      ]);

      const points = [start, ...stopCoords, end].filter(Boolean);
      const stopPoints = stopCoords.map((coords, i) => ({ coords, stop: sortedStops[i] })).filter(s => s.coords);
      setRouteData({ start, end, points, stopPoints });
      setLoading(false);
    };
    build();
  }, [journey?.id, stops.length]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-72 bg-slate-50 rounded-2xl border border-slate-200">
        <Loader2 className="h-7 w-7 animate-spin text-emerald-500 mb-2" />
        <p className="text-slate-500 text-sm">Loading map...</p>
      </div>
    );
  }

  if (!routeData || routeData.points.length < 2) {
    return (
      <div className="flex flex-col items-center justify-center h-72 bg-slate-50 rounded-2xl border border-slate-200">
        <MapPin className="h-9 w-9 text-slate-300 mb-2" />
        <p className="text-slate-500 text-sm">Could not resolve locations on map.</p>
        <p className="text-slate-400 text-xs mt-1">Check that location names are valid.</p>
      </div>
    );
  }

  const color = statusColors[journey.status] || '#10b981';

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-md" style={{ height: 380 }}>
      <MapContainer
        key={journey.id}
        center={routeData.points[0]}
        zoom={6}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds points={routeData.points} />
        <Polyline positions={routeData.points} color={color} weight={4} opacity={0.85} />

        {/* Start */}
        {routeData.start && (
          <Marker position={routeData.start}>
            <Popup>
              <div className="min-w-[160px]">
                <p className="text-xs text-slate-500">Departure</p>
                <p className="font-semibold text-slate-800">{journey.starting_point}</p>
                {journey.starting_date && (
                  <p className="text-xs text-slate-500 mt-1">
                    {format(parseISO(journey.starting_date), 'MMM d, h:mm a')}
                  </p>
                )}
              </div>
            </Popup>
          </Marker>
        )}

        {/* Stops */}
        {routeData.stopPoints.map(({ coords, stop }) => (
          <Marker key={stop.id} position={coords}>
            <Popup>
              <div className="min-w-[160px]">
                <p className="text-xs text-slate-500">Stop</p>
                <p className="font-semibold text-slate-800">{stop.location_name}</p>
                {stop.purpose && <p className="text-xs text-slate-500 mt-0.5">{stop.purpose}</p>}
                {stop.arrival_time && (
                  <p className="text-xs text-slate-400 mt-1">
                    Arrive: {format(parseISO(stop.arrival_time), 'MMM d, h:mm a')}
                  </p>
                )}
                {stop.departure_time && (
                  <p className="text-xs text-slate-400">
                    Depart: {format(parseISO(stop.departure_time), 'MMM d, h:mm a')}
                  </p>
                )}
              </div>
            </Popup>
          </Marker>
        ))}

        {/* End */}
        {routeData.end && (
          <Marker position={routeData.end}>
            <Popup>
              <div className="min-w-[160px]">
                <p className="text-xs text-slate-500">Destination</p>
                <p className="font-semibold text-slate-800">{journey.destination}</p>
              </div>
            </Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
}