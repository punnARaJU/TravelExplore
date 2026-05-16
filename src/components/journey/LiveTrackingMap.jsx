import React, { useState, useEffect, useRef, useCallback } from 'react';
import { base44 } from "@/api/travelExploreClient";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Navigation, Radio, RadioTower, Loader2, MapPin } from "lucide-react";
import 'leaflet/dist/leaflet.css';

// Fix leaflet default icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444'];

function makeIcon(color, isMe) {
  const size = isMe ? 36 : 28;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 36 36">
    <circle cx="18" cy="18" r="16" fill="${color}" stroke="white" stroke-width="3"/>
    ${isMe ? '<circle cx="18" cy="18" r="6" fill="white"/>' : ''}
  </svg>`;
  return L.divIcon({
    html: svg,
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2]
  });
}

function MapViewUpdater({ locations }) {
  const mapRef = useRef(null);
  useEffect(() => {
    if (mapRef.current || locations.length === 0) return;
  }, [locations]);
  return null;
}

export default function LiveTrackingMap({ journeyId }) {
  const [sharing, setSharing] = useState(false);
  const [locating, setLocating] = useState(false);
  const [myRecord, setMyRecord] = useState(null);
  const [mapCenter, setMapCenter] = useState([20, 0]);
  const [mapReady, setMapReady] = useState(false);
  const watchRef = useRef(null);
  const queryClient = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me()
  });

  const { data: locations = [] } = useQuery({
    queryKey: ['liveLocations', journeyId],
    queryFn: () => base44.entities.LiveLocation.filter({ journey_id: journeyId }),
    enabled: !!journeyId,
    refetchInterval: sharing ? 4000 : 10000
  });

  // Real-time subscription
  useEffect(() => {
    if (!journeyId) return;
    const unsub = base44.entities.LiveLocation.subscribe((event) => {
      if (event.data?.journey_id !== journeyId) return;
      queryClient.setQueryData(['liveLocations', journeyId], (old = []) => {
        if (event.type === 'create') return [...old.filter(l => l.user_email !== event.data.user_email), event.data];
        if (event.type === 'update') return old.map(l => l.id === event.id ? event.data : l);
        if (event.type === 'delete') return old.filter(l => l.id !== event.id);
        return old;
      });
    });
    return unsub;
  }, [journeyId, queryClient]);

  // Center map on first location available
  useEffect(() => {
    if (locations.length > 0 && !mapReady) {
      setMapCenter([locations[0].lat, locations[0].lng]);
      setMapReady(true);
    }
  }, [locations, mapReady]);

  const updateMyLocation = useCallback(async (pos) => {
    if (!user) return;
    const { latitude: lat, longitude: lng, accuracy } = pos.coords;
    if (myRecord?.id) {
      const updated = await base44.entities.LiveLocation.update(myRecord.id, { lat, lng, accuracy, sharing: true });
      setMyRecord(updated);
    } else {
      const existing = await base44.entities.LiveLocation.filter({ journey_id: journeyId, user_email: user.email });
      if (existing.length > 0) {
        const updated = await base44.entities.LiveLocation.update(existing[0].id, { lat, lng, accuracy, sharing: true });
        setMyRecord(updated);
      } else {
        const created = await base44.entities.LiveLocation.create({
          journey_id: journeyId,
          user_email: user.email,
          user_name: user.full_name || user.email,
          lat, lng, accuracy, sharing: true
        });
        setMyRecord(created);
      }
    }
    setMapCenter([lat, lng]);
    setMapReady(true);
    setLocating(false);
  }, [user, journeyId, myRecord]);

  const startSharing = () => {
    setLocating(true);
    watchRef.current = navigator.geolocation.watchPosition(
      updateMyLocation,
      () => setLocating(false),
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
    setSharing(true);
  };

  const stopSharing = async () => {
    if (watchRef.current) { navigator.geolocation.clearWatch(watchRef.current); watchRef.current = null; }
    if (myRecord?.id) await base44.entities.LiveLocation.update(myRecord.id, { sharing: false });
    setSharing(false);
  };

  useEffect(() => () => { if (watchRef.current) navigator.geolocation.clearWatch(watchRef.current); }, []);

  const activeLocations = locations.filter(l => l.sharing);
  const myLocation = locations.find(l => l.user_email === user?.email);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white flex items-center gap-2">
            <RadioTower className="h-5 w-5 text-emerald-500" />
            Live Traveler Tracking
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            See where your travel group is in real-time
          </p>
        </div>
        <div className="flex items-center gap-2">
          {activeLocations.length > 0 && (
            <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {activeLocations.length} live
            </Badge>
          )}
          {sharing ? (
            <Button size="sm" variant="outline" onClick={stopSharing} className="border-red-200 text-red-600 hover:bg-red-50">
              <Radio className="h-4 w-4 mr-1.5" />Stop Sharing
            </Button>
          ) : (
            <Button size="sm" onClick={startSharing} disabled={locating} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              {locating ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Navigation className="h-4 w-4 mr-1.5" />}
              {locating ? 'Getting location…' : 'Share My Location'}
            </Button>
          )}
        </div>
      </div>

      {/* Active travelers list */}
      {activeLocations.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {activeLocations.map((loc, i) => (
            <div key={loc.id} className="flex items-center gap-1.5 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-full px-3 py-1 shadow-sm">
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">{loc.user_name || loc.user_email}</span>
              {loc.user_email === user?.email && <span className="text-xs text-emerald-500">(you)</span>}
            </div>
          ))}
        </div>
      )}

      {/* Map */}
      <div className="rounded-2xl overflow-hidden border border-slate-100 dark:border-slate-700 shadow-md" style={{ height: 380 }}>
        {mapReady ? (
          <MapContainer center={mapCenter} zoom={13} style={{ height: '100%', width: '100%' }} zoomControl>
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            />
            {locations.filter(l => l.sharing).map((loc, i) => (
              <React.Fragment key={loc.id}>
                <Marker
                  position={[loc.lat, loc.lng]}
                  icon={makeIcon(COLORS[i % COLORS.length], loc.user_email === user?.email)}
                >
                  <Popup>
                    <div className="text-sm font-semibold">{loc.user_name || loc.user_email}</div>
                    {loc.user_email === user?.email && <div className="text-xs text-emerald-600">📍 Your location</div>}
                    {loc.accuracy && <div className="text-xs text-slate-500">±{Math.round(loc.accuracy)}m accuracy</div>}
                  </Popup>
                </Marker>
                {loc.accuracy && (
                  <Circle center={[loc.lat, loc.lng]} radius={loc.accuracy} pathOptions={{ color: COLORS[i % COLORS.length], fillOpacity: 0.08, weight: 1 }} />
                )}
              </React.Fragment>
            ))}
          </MapContainer>
        ) : (
          <div className="flex flex-col items-center justify-center h-full bg-slate-50 dark:bg-slate-800 gap-3">
            <MapPin className="h-10 w-10 text-slate-200 dark:text-slate-700" />
            <p className="text-sm text-slate-400 dark:text-slate-500 text-center px-6">
              Click <span className="font-semibold text-emerald-600">Share My Location</span> to appear on the map, or wait for other travelers to share theirs.
            </p>
          </div>
        )}
      </div>

      {sharing && (
        <p className="text-xs text-center text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          Your location is being shared live with the group
        </p>
      )}
    </div>
  );
}