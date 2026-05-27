import React, { useState, useRef, useEffect } from 'react';
import { base44 } from "@/api/travelExploreClient";
import { uploadFile, invokeLLM } from "@/api/integrations";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Camera, Plus, Trash2, MapPin, Home, X, Upload, Loader2, Image, Sparkles, User } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format, parseISO } from "date-fns";

export default function PhotoGallery({ journeyId, stops = [], accommodations = [] }) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [filterLink, setFilterLink] = useState('all');
  const [pendingFiles, setPendingFiles] = useState([]);
  const [autoTagging, setAutoTagging] = useState(false);
  const [autoTagResult, setAutoTagResult] = useState(null);
  const [photoMeta, setPhotoMeta] = useState({
    caption: '', linked_stop_id: '', linked_accommodation_id: '', taken_date: ''
  });

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me()
  });

  const { data: photos = [] } = useQuery({
    queryKey: ['tripPhotos', journeyId],
    queryFn: () => base44.entities.TripPhoto.filter({ journey_id: journeyId }, '-created_date', 200),
    enabled: !!journeyId
  });

  // Real-time subscription
  useEffect(() => {
    if (!journeyId) return;
    const unsub = base44.entities.TripPhoto.subscribe((event) => {
      if (event.data?.journey_id !== journeyId && event.type !== 'delete') return;
      queryClient.setQueryData(['tripPhotos', journeyId], (old = []) => {
        if (event.type === 'create') return [event.data, ...old];
        if (event.type === 'delete') return old.filter(p => p.id !== event.id);
        if (event.type === 'update') return old.map(p => p.id === event.id ? event.data : p);
        return old;
      });
    });
    return unsub;
  }, [journeyId, queryClient]);

  const addPhotoMutation = useMutation({
    mutationFn: (data) => base44.entities.TripPhoto.create({ ...data, journey_id: journeyId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tripPhotos', journeyId] })
  });

  const deletePhotoMutation = useMutation({
    mutationFn: (id) => base44.entities.TripPhoto.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tripPhotos', journeyId] })
  });

  // Auto-tag via geolocation + reverse geocode + AI stop matching
  const runAutoTag = async () => {
    if (stops.length === 0) return;
    setAutoTagging(true);
    setAutoTagResult(null);
    try {
      const pos = await new Promise((res, rej) =>
        navigator.geolocation.getCurrentPosition(res, rej, { timeout: 8000 })
      );
      const { latitude: lat, longitude: lng } = pos.coords;

      // Reverse geocode
      const geoRes = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`);
      const geoData = await geoRes.json();
      const detectedPlace = geoData.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;

      // AI match to stops
      const stopNames = stops.map(s => s.location_name).join(', ');
      const result = await invokeLLM({
        prompt: `The user is currently at: "${detectedPlace}". 
Journey stops are: ${stopNames}.
Does the user's location match any of these stops closely? 
Reply with JSON: { "matched": true/false, "stop_name": "exact stop name or null", "detected_place": "short human-readable place name" }`,
        response_json_schema: {
          type: 'object',
          properties: {
            matched: { type: 'boolean' },
            stop_name: { type: 'string' },
            detected_place: { type: 'string' }
          }
        }
      });

      if (result.matched && result.stop_name) {
        const matchedStop = stops.find(s => s.location_name === result.stop_name);
        if (matchedStop) {
          setPhotoMeta(p => ({ ...p, linked_stop_id: matchedStop.id, linked_accommodation_id: '' }));
        }
      }
      setAutoTagResult(result.detected_place || detectedPlace.split(',')[0]);
    } catch (e) {
      setAutoTagResult('Could not detect location');
    }
    setAutoTagging(false);
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      setPendingFiles(files);
      setPhotoMeta({ caption: '', linked_stop_id: '', linked_accommodation_id: '', taken_date: new Date().toISOString().split('T')[0] });
      setAutoTagResult(null);
      setShowUploadDialog(true);
    }
  };

  const handleUpload = async () => {
    setUploading(true);
    for (const file of pendingFiles) {
      const { file_url } = await uploadFile(file);
      await addPhotoMutation.mutateAsync({
        photo_url: file_url,
        caption: pendingFiles.length === 1 ? photoMeta.caption : '',
        linked_stop_id: photoMeta.linked_stop_id || undefined,
        linked_accommodation_id: photoMeta.linked_accommodation_id || undefined,
        taken_date: photoMeta.taken_date || undefined,
        uploader_email: user?.email,
        uploader_name: user?.full_name || user?.email,
        auto_tagged_location: autoTagResult || undefined
      });
    }
    setUploading(false);
    setShowUploadDialog(false);
    setPendingFiles([]);
    setPhotoMeta({ caption: '', linked_stop_id: '', linked_accommodation_id: '', taken_date: '' });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const getLinkedLabel = (photo) => {
    if (photo.linked_stop_id) {
      const stop = stops.find(s => s.id === photo.linked_stop_id);
      return stop ? { icon: MapPin, label: stop.location_name, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30 dark:text-emerald-400' } : null;
    }
    if (photo.linked_accommodation_id) {
      const acc = accommodations.find(a => a.id === photo.linked_accommodation_id);
      return acc ? { icon: Home, label: acc.property_name, color: 'text-blue-600 bg-blue-50 dark:bg-blue-900/30 dark:text-blue-400' } : null;
    }
    return null;
  };

  const filteredPhotos = filterLink === 'all' ? photos
    : filterLink === 'stops' ? photos.filter(p => p.linked_stop_id)
    : filterLink === 'accommodations' ? photos.filter(p => p.linked_accommodation_id)
    : photos.filter(p => !p.linked_stop_id && !p.linked_accommodation_id);

  const lightboxIndex = lightboxPhoto ? filteredPhotos.findIndex(p => p.id === lightboxPhoto.id) : -1;

  // Group by uploader for stats
  const uploaders = [...new Set(photos.map(p => p.uploader_name || p.uploader_email).filter(Boolean))];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white flex items-center gap-2">
            <Camera className="h-5 w-5 text-emerald-600" />
            Shared Photo Gallery
          </h3>
          {photos.length > 0 && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {photos.length} photo{photos.length !== 1 ? 's' : ''} · {uploaders.length} contributor{uploaders.length !== 1 ? 's' : ''}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {photos.length > 0 && (
            <Select value={filterLink} onValueChange={setFilterLink}>
              <SelectTrigger className="w-36 h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Photos</SelectItem>
                <SelectItem value="stops">At Stops</SelectItem>
                <SelectItem value="accommodations">At Stays</SelectItem>
                <SelectItem value="unlinked">Unlinked</SelectItem>
              </SelectContent>
            </Select>
          )}
          <Button onClick={() => fileInputRef.current?.click()} size="sm" className="bg-emerald-600 hover:bg-emerald-700">
            <Upload className="h-4 w-4 mr-1" />Upload
          </Button>
          <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFileChange} />
        </div>
      </div>

      {/* Contributor avatars */}
      {uploaders.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-slate-500 dark:text-slate-400">Contributors:</span>
          {uploaders.map((name, i) => (
            <div key={i} className="flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-full px-2 py-0.5 text-xs text-slate-600 dark:text-slate-300 shadow-sm">
              <div className="w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center text-white font-bold text-[9px]">
                {name?.[0]?.toUpperCase()}
              </div>
              {name}
            </div>
          ))}
        </div>
      )}

      {/* Gallery Grid */}
      {filteredPhotos.length === 0 ? (
        <div
          className="text-center py-12 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer hover:border-emerald-300 hover:bg-emerald-50/30 transition-colors"
          onClick={() => fileInputRef.current?.click()}
        >
          <Image className="h-12 w-12 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
          <p className="text-sm text-slate-400 dark:text-slate-500">
            {photos.length === 0 ? 'No photos yet — click to upload' : 'No photos match the filter'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          <AnimatePresence>
            {filteredPhotos.map((photo) => {
              const linked = getLinkedLabel(photo);
              return (
                <motion.div
                  key={photo.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="group relative rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 aspect-square cursor-pointer"
                  onClick={() => setLightboxPhoto(photo)}
                >
                  <img src={photo.photo_url} alt={photo.caption || 'Trip photo'} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                  <button
                    className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 z-10"
                    onClick={(e) => { e.stopPropagation(); deletePhotoMutation.mutate(photo.id); }}
                  ><Trash2 className="h-3.5 w-3.5" /></button>
                  {/* Uploader avatar */}
                  {photo.uploader_name && (
                    <div className="absolute top-1.5 left-1.5 w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center text-white font-bold text-xs shadow opacity-0 group-hover:opacity-100 transition-opacity z-10" title={photo.uploader_name}>
                      {photo.uploader_name[0]?.toUpperCase()}
                    </div>
                  )}
                  <div className="absolute bottom-0 left-0 right-0 p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    {photo.caption && <p className="text-white text-xs font-medium truncate mb-1">{photo.caption}</p>}
                    {linked && (
                      <span className="inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded-full bg-black/40 text-white font-medium">
                        <linked.icon className="h-3 w-3" />{linked.label}
                      </span>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700 aspect-square flex flex-col items-center justify-center cursor-pointer hover:border-emerald-400 hover:bg-emerald-50/30 transition-colors"
            onClick={() => fileInputRef.current?.click()}
          >
            <Plus className="h-6 w-6 text-slate-400" />
            <span className="text-xs text-slate-400 mt-1">Add more</span>
          </motion.div>
        </div>
      )}

      {/* Upload Dialog */}
      <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Camera className="h-5 w-5 text-emerald-600" />
              Upload {pendingFiles.length > 1 ? `${pendingFiles.length} Photos` : 'Photo'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            {/* Preview thumbnails */}
            <div className="flex gap-2 flex-wrap">
              {pendingFiles.map((file, i) => (
                <div key={i} className="w-16 h-16 rounded-lg overflow-hidden bg-slate-100">
                  <img src={URL.createObjectURL(file)} alt="" className="w-full h-full object-cover" />
                </div>
              ))}
            </div>

            {/* Auto-tag button */}
            {stops.length > 0 && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800">
                <Sparkles className="h-4 w-4 text-emerald-600 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">AI Auto-Tag Location</p>
                  {autoTagResult
                    ? <p className="text-xs text-emerald-600 dark:text-emerald-400 truncate">📍 Detected: {autoTagResult}</p>
                    : <p className="text-xs text-emerald-600/70 dark:text-emerald-400/70">Detect your location & match to a stop</p>
                  }
                </div>
                <Button size="sm" variant="outline" onClick={runAutoTag} disabled={autoTagging} className="border-emerald-200 text-emerald-700 hover:bg-emerald-100 shrink-0">
                  {autoTagging ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Auto-Tag'}
                </Button>
              </div>
            )}

            {pendingFiles.length === 1 && (
              <div className="space-y-2">
                <Label>Caption (optional)</Label>
                <Input value={photoMeta.caption} onChange={e => setPhotoMeta(p => ({ ...p, caption: e.target.value }))} placeholder="Describe this photo..." />
              </div>
            )}

            <div className="space-y-2">
              <Label>Date Taken</Label>
              <Input type="date" value={photoMeta.taken_date} onChange={e => setPhotoMeta(p => ({ ...p, taken_date: e.target.value }))} />
            </div>

            {stops.length > 0 && (
              <div className="space-y-2">
                <Label>Link to Stop</Label>
                <Select value={photoMeta.linked_stop_id} onValueChange={v => setPhotoMeta(p => ({ ...p, linked_stop_id: v, linked_accommodation_id: '' }))}>
                  <SelectTrigger><SelectValue placeholder="No stop linked" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={null}>No stop linked</SelectItem>
                    {stops.map(s => (
                      <SelectItem key={s.id} value={s.id}>
                        <span className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 text-emerald-600" />{s.location_name}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {accommodations.length > 0 && (
              <div className="space-y-2">
                <Label>Link to Accommodation</Label>
                <Select value={photoMeta.linked_accommodation_id} onValueChange={v => setPhotoMeta(p => ({ ...p, linked_accommodation_id: v, linked_stop_id: '' }))}>
                  <SelectTrigger><SelectValue placeholder="No accommodation linked" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={null}>No accommodation linked</SelectItem>
                    {accommodations.map(a => (
                      <SelectItem key={a.id} value={a.id}>
                        <span className="flex items-center gap-2"><Home className="h-3.5 w-3.5 text-blue-600" />{a.property_name}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {user && (
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 rounded-lg px-3 py-2">
                <User className="h-3.5 w-3.5" />
                Uploading as <span className="font-medium text-slate-700 dark:text-slate-200">{user.full_name || user.email}</span>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowUploadDialog(false)} className="flex-1" disabled={uploading}>Cancel</Button>
              <Button onClick={handleUpload} className="flex-1 bg-emerald-600 hover:bg-emerald-700" disabled={uploading}>
                {uploading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Uploading...</> : 'Upload'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxPhoto && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
            onClick={() => setLightboxPhoto(null)}
          >
            <button className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors" onClick={() => setLightboxPhoto(null)}>
              <X className="h-5 w-5" />
            </button>
            {lightboxIndex > 0 && (
              <button className="absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/10 text-white hover:bg-white/20 text-2xl" onClick={(e) => { e.stopPropagation(); setLightboxPhoto(filteredPhotos[lightboxIndex - 1]); }}>‹</button>
            )}
            {lightboxIndex < filteredPhotos.length - 1 && (
              <button className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/10 text-white hover:bg-white/20 text-2xl" onClick={(e) => { e.stopPropagation(); setLightboxPhoto(filteredPhotos[lightboxIndex + 1]); }}>›</button>
            )}
            <motion.div key={lightboxPhoto.id} initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="max-w-3xl w-full" onClick={e => e.stopPropagation()}>
              <img src={lightboxPhoto.photo_url} alt={lightboxPhoto.caption || ''} className="w-full max-h-[75vh] object-contain rounded-xl" />
              <div className="mt-3 text-center space-y-1">
                {lightboxPhoto.caption && <p className="text-white font-medium">{lightboxPhoto.caption}</p>}
                {lightboxPhoto.uploader_name && (
                  <p className="text-slate-400 text-xs flex items-center justify-center gap-1">
                    <User className="h-3 w-3" /> {lightboxPhoto.uploader_name}
                  </p>
                )}
                {lightboxPhoto.taken_date && (
                  <p className="text-slate-400 text-sm">{format(parseISO(lightboxPhoto.taken_date), 'MMMM d, yyyy')}</p>
                )}
                {getLinkedLabel(lightboxPhoto) && (() => {
                  const linked = getLinkedLabel(lightboxPhoto);
                  return (
                    <span className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-white/10 text-white font-medium">
                      <linked.icon className="h-3 w-3" />{linked.label}
                    </span>
                  );
                })()}
              </div>
              <p className="text-center text-slate-500 text-xs mt-2">{lightboxIndex + 1} / {filteredPhotos.length}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}