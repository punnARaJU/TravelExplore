import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap, ZoomControl } from 'react-leaflet';
import { createPageUrl } from '@/utils';
import { format } from 'date-fns';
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

const STATUS_COLORS = {
  planned: '#3b82f6',
  in_progress: '#f59e0b',
  completed: '#10b981',
  cancelled: '#94a3b8',
};

const STATUS_BADGE = {
  planned: { bg: '#dbeafe', text: '#1d4ed8', label: 'Planned' },
  in_progress: { bg: '#fef3c7', text: '#b45309', label: 'In Progress' },
  completed: { bg: '#d1fae5', text: '#065f46', label: 'Completed' },
  cancelled: { bg: '#f1f5f9', text: '#475569', label: 'Cancelled' },
};

const TRANSPORT_EMOJIS = {
  car: '🚗', bus: '🚌', train: '🚆', flight: '✈️', bike: '🚴', other: '🧭'
};

function createCustomIcon(color, emoji) {
  const svg = `
    <svg width="36" height="44" viewBox="0 0 36 44" xmlns="http://www.w3.org/2000/svg">
      <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="rgba(0,0,0,0.3)"/>
      </filter>
      <path d="M18 2C10.268 2 4 8.268 4 16c0 10.5 14 26 14 26S32 26.5 32 16C32 8.268 25.732 2 18 2z"
        fill="${color}" filter="url(#shadow)"/>
      <circle cx="18" cy="16" r="10" fill="white" opacity="0.95"/>
      <text x="18" y="21" text-anchor="middle" font-size="13" font-family="sans-serif">${emoji}</text>
    </svg>
  `;
  return L.divIcon({
    html: svg,
    className: '',
    iconSize: [36, 44],
    iconAnchor: [18, 44],
    popupAnchor: [0, -44],
  });
}

function createStopIcon(color) {
  const svg = `
    <svg width="20" height="20" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
      <circle cx="10" cy="10" r="8" fill="${color}" opacity="0.85" stroke="white" stroke-width="2.5"/>
      <circle cx="10" cy="10" r="3" fill="white"/>
    </svg>
  `;
  return L.divIcon({
    html: svg,
    className: '',
    iconSize: [20, 20],
    iconAnchor: [10, 10],
    popupAnchor: [0, -14],
  });
}

async function geocode(place, cache) {
  if (!place) return null;
  if (cache[place]) return cache[place];
  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(place)}&format=json&limit=1`,
    { headers: { 'Accept-Language': 'en' } }
  );
  const data = await res.json();
  if (!data.length) return null;
  const coords = [parseFloat(data[0].lat), parseFloat(data[0].lon)];
  cache[place] = coords;
  return coords;
}

function FitBounds({ routes }) {
  const map = useMap();
  useEffect(() => {
    const allPoints = routes.flatMap(r => r.points).filter(Boolean);
    if (allPoints.length > 0) {
      map.fitBounds(allPoints, { padding: [60, 60] });
    }
  }, [routes, map]);
  return null;
}

function JourneyPopup({ journey, label, isStop, stopPurpose }) {
  const badge = STATUS_BADGE[journey.status] || STATUS_BADGE.planned;
  const emoji = TRANSPORT_EMOJIS[journey.transport_mode] || '🧭';

  return (
    <div style={{ minWidth: 220, fontFamily: 'inherit' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 10 }}>
        <span style={{ fontSize: 22, lineHeight: 1 }}>{emoji}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontWeight: 700, fontSize: 14, color: '#0f172a', margin: 0, lineHeight: 1.3 }}>
            {journey.title}
          </p>
          <p style={{ fontSize: 11, color: '#64748b', margin: '2px 0 0', fontWeight: 500 }}>{label}</p>
        </div>
      </div>

      {/* Route line */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 6,
        background: '#f8fafc', borderRadius: 8, padding: '7px 10px',
        marginBottom: 10, fontSize: 12
      }}>
        <span style={{ color: '#475569', fontWeight: 500, maxWidth: 80, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {journey.starting_point}
        </span>
        <span style={{ color: '#10b981', fontSize: 14, flexShrink: 0 }}>→</span>
        <span style={{ color: '#475569', fontWeight: 500, maxWidth: 80, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {journey.destination}
        </span>
      </div>

      {/* Meta */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <span style={{
          display: 'inline-block', padding: '2px 8px', borderRadius: 20,
          background: badge.bg, color: badge.text,
          fontSize: 11, fontWeight: 600
        }}>
          {badge.label}
        </span>
        {journey.starting_date && (
          <span style={{ fontSize: 11, color: '#94a3b8' }}>
            {format(new Date(journey.starting_date), 'MMM d, yyyy')}
          </span>
        )}
      </div>

      {stopPurpose && (
        <p style={{ fontSize: 11, color: '#64748b', marginBottom: 8 }}>
          Stop purpose: <strong>{stopPurpose}</strong>
        </p>
      )}

      {journey.notes && !isStop && (
        <p style={{ fontSize: 11, color: '#94a3b8', marginBottom: 10, lineHeight: 1.5 }}>
          {journey.notes.length > 80 ? journey.notes.slice(0, 80) + '…' : journey.notes}
        </p>
      )}

      <a
        href={createPageUrl(`JourneyDetails?id=${journey.id}`)}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          color: '#059669', fontWeight: 600, fontSize: 12,
          textDecoration: 'none', padding: '5px 10px',
          background: '#d1fae5', borderRadius: 8,
          transition: 'background 0.15s'
        }}
      >
        View journey details →
      </a>
    </div>
  );
}

export default function InteractiveDestinationMap({ journeys, selectedJourney, onSelectJourney }) {
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const geocacheRef = useRef({});
  const prevJourneysRef = useRef([]);

  useEffect(() => {
    if (!journeys.length) {
      setRoutes([]);
      setLoading(false);
      return;
    }

    const buildRoutes = async () => {
      setLoading(true);
      const allStops = await base44.entities.StoppingPoint.list();
      const cache = geocacheRef.current;

      const built = await Promise.all(
        journeys.map(async (journey) => {
          const [start, end] = await Promise.all([
            geocode(journey.starting_point, cache),
            geocode(journey.destination, cache),
          ]);

          const journeyStops = allStops
            .filter(s => s.journey_id === journey.id)
            .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

          const stopCoords = await Promise.all(
            journeyStops.map(s => geocode(s.location_name, cache))
          );

          const points = [start, ...stopCoords, end].filter(Boolean);
          return { journey, points, stops: journeyStops, stopCoords };
        })
      );

      setRoutes(built.filter(r => r.points.length >= 1));
      setLoading(false);
    };

    buildRoutes();
  }, [journeys]);

  if (loading) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900">
        <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mb-4">
          <div className="w-8 h-8 border-3 border-emerald-400 border-t-transparent rounded-full animate-spin" style={{ borderWidth: 3 }} />
        </div>
        <p className="text-slate-300 font-medium text-sm">Plotting destinations on map…</p>
        <p className="text-slate-500 text-xs mt-1">Geocoding {journeys.length} journey{journeys.length !== 1 ? 's' : ''}</p>
      </div>
    );
  }

  if (routes.length === 0) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900">
        <div className="w-20 h-20 rounded-full bg-slate-700/50 flex items-center justify-center mb-4">
          <span className="text-4xl">🗺️</span>
        </div>
        <p className="text-slate-300 font-semibold">No destinations to show</p>
        <p className="text-slate-500 text-sm mt-1">Try adjusting your filters</p>
      </div>
    );
  }

  const center = routes[0].points[0];

  return (
    <MapContainer
      key={routes.map(r => r.journey.id).join(',')}
      center={center}
      zoom={4}
      style={{ height: '100%', width: '100%' }}
      scrollWheelZoom={true}
      zoomControl={false}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ZoomControl position="bottomright" />
      <FitBounds routes={routes} />

      {routes.map(({ journey, points, stops, stopCoords }) => {
        const color = STATUS_COLORS[journey.status] || '#10b981';
        const emoji = TRANSPORT_EMOJIS[journey.transport_mode] || '🧭';
        const isSelected = selectedJourney?.id === journey.id;

        return (
          <React.Fragment key={journey.id}>
            {/* Route polyline */}
            {points.length >= 2 && (
              <Polyline
                positions={points}
                color={color}
                weight={isSelected ? 6 : 3}
                opacity={isSelected ? 1 : 0.65}
                dashArray={journey.status === 'planned' ? '8 6' : null}
              />
            )}

            {/* Origin marker */}
            {points[0] && (
              <Marker
                position={points[0]}
                icon={createCustomIcon(color, emoji)}
                eventHandlers={{ click: () => onSelectJourney(journey) }}
              >
                <Popup maxWidth={280} className="journey-popup">
                  <JourneyPopup
                    journey={journey}
                    label={`From: ${journey.starting_point}`}
                  />
                </Popup>
              </Marker>
            )}

            {/* Destination marker */}
            {points.length >= 2 && (
              <Marker
                position={points[points.length - 1]}
                icon={createCustomIcon(color, '📍')}
                eventHandlers={{ click: () => onSelectJourney(journey) }}
              >
                <Popup maxWidth={280}>
                  <JourneyPopup
                    journey={journey}
                    label={`To: ${journey.destination}`}
                  />
                </Popup>
              </Marker>
            )}

            {/* Intermediate stop markers */}
            {stops.map((stop, i) => {
              const pt = stopCoords[i];
              if (!pt) return null;
              return (
                <Marker
                  key={stop.id}
                  position={pt}
                  icon={createStopIcon(color)}
                >
                  <Popup maxWidth={280}>
                    <JourneyPopup
                      journey={journey}
                      label={`Stop: ${stop.location_name}`}
                      isStop
                      stopPurpose={stop.purpose}
                    />
                  </Popup>
                </Marker>
              );
            })}
          </React.Fragment>
        );
      })}
    </MapContainer>
  );
}