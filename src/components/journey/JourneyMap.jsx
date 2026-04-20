import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, useMap } from 'react-leaflet';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, MapPin, Loader2, X, Calendar, DollarSign, FileText, Navigation } from 'lucide-react';
import { travelExplore } from '@/api/travelExploreClient';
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

const statusBadgeClass = {
  planned: 'bg-blue-100 text-blue-700 border-blue-200',
  in_progress: 'bg-amber-100 text-amber-700 border-amber-200',
  completed: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
};

const transportIcons = {
  car: '🚗', bus: '🚌', train: '🚆', flight: '✈️', bike: '🚲', other: '🧳',
};

function createColoredIcon(color) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 42" width="28" height="38">
    <filter id="shadow" x="-30%" y="-10%" width="160%" height="140%">
      <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="rgba(0,0,0,0.3)"/>
    </filter>
    <path d="M16 2C9.4 2 4 7.4 4 14c0 9 12 26 12 26s12-17 12-26c0-6.6-5.4-12-12-12z" fill="${color}" filter="url(#shadow)"/>
    <circle cx="16" cy="14" r="5" fill="white" opacity="0.9"/>
  </svg>`;
  return L.divIcon({
    html: svg,
    className: '',
    iconSize: [28, 38],
    iconAnchor: [14, 38],
    popupAnchor: [0, -38],
  });
}

function createStopIcon(color) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="16" height="16">
    <circle cx="10" cy="10" r="8" fill="${color}" stroke="white" stroke-width="2.5"/>
  </svg>`;
  return L.divIcon({ html: svg, className: '', iconSize: [16, 16], iconAnchor: [8, 8] });
}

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
    if (allPoints.length > 0) map.fitBounds(allPoints, { padding: [60, 60] });
  }, [routes, map]);
  return null;
}

export default function JourneyMap({ journeys }) {
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPin, setSelectedPin] = useState(null); // { journey, label, stopPurpose, stopName }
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
      const allStops = await travelExplore.entities.StoppingPoint.list();
      const built = await Promise.all(
        journeys.map(async (journey) => {
          const [start, end] = await Promise.all([
            cachedGeocode(journey.starting_point),
            cachedGeocode(journey.destination),
          ]);
          const journeyStops = allStops
            .filter(s => s.journey_id === journey.id)
            .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
          const stopCoords = await Promise.all(journeyStops.map(s => cachedGeocode(s.location_name)));
          const points = [start, ...stopCoords, end].filter(Boolean);
          return { journey, points, stops: journeyStops, startCoord: start, endCoord: end, stopCoords };
        })
      );
      setRoutes(built.filter(r => r.points.length >= 2));
      setLoading(false);
    };

    buildRoutes();
  }, [journeys]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-slate-50 rounded-2xl border border-slate-200">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-500 mb-3" />
        <p className="text-slate-500 text-sm">Plotting journeys on map...</p>
      </div>
    );
  }

  if (routes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-slate-50 rounded-2xl border border-slate-200">
        <MapPin className="h-10 w-10 text-slate-300 mb-3" />
        <p className="text-slate-500 text-sm">No mappable journeys found.</p>
        <p className="text-slate-400 text-xs mt-1">Journeys need valid locations to appear on the map.</p>
      </div>
    );
  }

  const center = routes[0].points[0];

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-lg" style={{ height: 520 }}>
      <MapContainer
        key={routes.map(r => r.journey.id).join(',')}
        center={center}
        zoom={5}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={false}
        zoomControl={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        />
        <FitBounds routes={routes} />

        {routes.map(({ journey, points, stops, startCoord, endCoord, stopCoords }) => {
          const color = statusColors[journey.status] || '#10b981';
          const mainIcon = createColoredIcon(color);
          const stopIcon = createStopIcon(color);
          return (
            <React.Fragment key={journey.id}>
              <Polyline positions={points} color={color} weight={3} opacity={0.7} dashArray="6 4" />

              {startCoord && (
                <Marker
                  position={startCoord}
                  icon={mainIcon}
                  eventHandlers={{ click: () => setSelectedPin({ journey, label: 'Starting Point', locationName: journey.starting_point }) }}
                />
              )}

              {endCoord && (
                <Marker
                  position={endCoord}
                  icon={mainIcon}
                  eventHandlers={{ click: () => setSelectedPin({ journey, label: 'Destination', locationName: journey.destination }) }}
                />
              )}

              {stops.map((stop, i) => {
                const pt = stopCoords[i];
                if (!pt) return null;
                return (
                  <Marker
                    key={stop.id}
                    position={pt}
                    icon={stopIcon}
                    eventHandlers={{ click: () => setSelectedPin({ journey, label: 'Stop', locationName: stop.location_name, stopPurpose: stop.purpose }) }}
                  />
                );
              })}
            </React.Fragment>
          );
        })}
      </MapContainer>

      {/* Summary Card Overlay */}
      <AnimatePresence>
        {selectedPin && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="absolute top-4 right-4 z-[1000] w-72"
            style={{ pointerEvents: 'auto' }}
          >
            <TripSummaryCard pin={selectedPin} onClose={() => setSelectedPin(null)} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Legend */}
      <div className="absolute bottom-4 left-4 z-[1000] bg-white/90 backdrop-blur-sm rounded-xl px-3 py-2 shadow-md border border-slate-100">
        <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Status</p>
        <div className="flex flex-col gap-1">
          {Object.entries(statusColors).map(([status, color]) => (
            <div key={status} className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
              <span className="text-xs text-slate-600 capitalize">{status.replace('_', ' ')}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TripSummaryCard({ pin, onClose }) {
  const { journey, label, locationName, stopPurpose } = pin;
  const color = statusColors[journey.status] || '#10b981';

  return (
    <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
      {/* Header stripe */}
      <div className="h-1.5 w-full" style={{ backgroundColor: color }} />

      <div className="p-4">
        {/* Close + label */}
        <div className="flex items-start justify-between mb-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 mb-0.5">{label}</p>
            <div className="flex items-center gap-1 text-sm text-slate-600 font-medium">
              <MapPin className="h-3.5 w-3.5 shrink-0" style={{ color }} />
              <span>{locationName}</span>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Journey title */}
        <h3 className="font-bold text-slate-800 text-base mb-2 leading-tight">{journey.title}</h3>

        {/* Route */}
        <div className="flex items-center gap-1.5 text-xs text-slate-500 bg-slate-50 rounded-lg px-2.5 py-1.5 mb-3">
          <span className="font-medium text-slate-700 truncate max-w-[80px]">{journey.starting_point}</span>
          <ArrowRight className="h-3 w-3 shrink-0 text-slate-400" />
          <span className="font-medium text-slate-700 truncate max-w-[80px]">{journey.destination}</span>
        </div>

        {/* Details grid */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          {journey.transport_mode && (
            <DetailChip icon={<span className="text-sm">{transportIcons[journey.transport_mode] || '🧳'}</span>} label={journey.transport_mode} />
          )}
          {journey.starting_date && (
            <DetailChip icon={<Calendar className="h-3.5 w-3.5 text-slate-400" />} label={new Date(journey.starting_date).toLocaleDateString('en', { month: 'short', day: 'numeric', year: '2-digit' })} />
          )}
          {journey.budget && (
            <DetailChip icon={<DollarSign className="h-3.5 w-3.5 text-slate-400" />} label={`${journey.budget.toLocaleString()} ${journey.budget_currency || 'USD'}`} />
          )}
          {stopPurpose && (
            <DetailChip icon={<Navigation className="h-3.5 w-3.5 text-slate-400" />} label={stopPurpose} />
          )}
        </div>

        {/* Notes */}
        {journey.notes && (
          <div className="flex items-start gap-1.5 text-xs text-slate-500 bg-slate-50 rounded-lg px-2.5 py-2 mb-3">
            <FileText className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
            <p className="line-clamp-2">{journey.notes}</p>
          </div>
        )}

        {/* Status badge */}
        <span className={`inline-flex items-center text-xs px-2.5 py-1 rounded-full border font-semibold ${statusBadgeClass[journey.status]}`}>
          {journey.status?.replace('_', ' ')}
        </span>
      </div>
    </div>
  );
}

function DetailChip({ icon, label }) {
  return (
    <div className="flex items-center gap-1.5 bg-slate-50 rounded-lg px-2 py-1.5 text-xs text-slate-600 capitalize">
      {icon}
      <span className="truncate">{label}</span>
    </div>
  );
}

