import React, { useEffect, useRef, useState } from 'react';
import { travelExplore } from "@/api/travelExploreClient";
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
  const [photoMeta, setPhotoMeta] = useState({ caption: '', linked_stop_id: '', linked_accommodation_id: '', taken_date: '' });

  const { data: user } = useQuery({ queryKey: ['currentUser'], queryFn: () => travelExplore.auth.me() });
  const { data: photos = [] } = useQuery({
    queryKey: ['tripPhotos', journeyId],
    queryFn: () => travelExplore.entities.TripPhoto.filter({ journey_id: journeyId }, '-created_date', 200),
    enabled: !!journeyId
  });

  useEffect(() => {
    if (!journeyId) return;
    const unsubscribe = travelExplore.entities.TripPhoto.subscribe((event) => {
      if (event.data?.journey_id !== journeyId && event.type !== 'delete') return;
      queryClient.setQueryData(['tripPhotos', journeyId], (old = []) => {
        if (event.type === 'create') return [event.data, ...old];
        if (event.type === 'delete') return old.filter((photo) => photo.id !== event.id);
        if (event.type === 'update') return old.map((photo) => photo.id === event.id ? event.data : photo);
        return old;
      });
    });
    return unsubscribe;
  }, [journeyId, queryClient]);

  const addPhotoMutation = useMutation({ mutationFn: (data) => travelExplore.entities.TripPhoto.create({ ...data, journey_id: journeyId }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tripPhotos', journeyId] }) });
  const deletePhotoMutation = useMutation({ mutationFn: (id) => travelExplore.entities.TripPhoto.delete(id), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tripPhotos', journeyId] }) });

  const runAutoTag = async () => {
    if (stops.length === 0) return;
    setAutoTagging(true);
    setAutoTagResult(null);
    try {
      const pos = await new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 8000 }));
      const { latitude: lat, longitude: lng } = pos.coords;
      const geoRes = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`);
      const geoData = await geoRes.json();
      const detectedPlace = geoData.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      const stopNames = stops.map((stop) => stop.location_name).join(', ');
      const result = await travelExplore.integrations.Core.InvokeLLM({
        prompt: `Current location: "${detectedPlace}". Journey stops: ${stopNames}. Reply with JSON containing matched true/false, stop_name, and detected_place.`,
        response_json_schema: { type: 'object', properties: { matched: { type: 'boolean' }, stop_name: { type: 'string' }, detected_place: { type: 'string' } } }
      });
      if (result.matched && result.stop_name) {
        const matchedStop = stops.find((stop) => stop.location_name === result.stop_name);
        if (matchedStop) setPhotoMeta((prev) => ({ ...prev, linked_stop_id: matchedStop.id, linked_accommodation_id: '' }));
      }
      setAutoTagResult(result.detected_place || detectedPlace.split(',')[0]);
    } catch {
      setAutoTagResult('Could not detect location');
    }
    setAutoTagging(false);
  };

  const handleFileChange = (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setPendingFiles(files);
    setPhotoMeta({ caption: '', linked_stop_id: '', linked_accommodation_id: '', taken_date: new Date().toISOString().split('T')[0] });
    setAutoTagResult(null);
    setShowUploadDialog(true);
  };

  const handleUpload = async () => {
    setUploading(true);
    for (const file of pendingFiles) {
      const { file_url } = await travelExplore.integrations.Core.UploadFile({ file });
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
      const stop = stops.find((item) => item.id === photo.linked_stop_id);
      return stop ? { icon: MapPin, label: stop.location_name } : null;
    }
    if (photo.linked_accommodation_id) {
      const accommodation = accommodations.find((item) => item.id === photo.linked_accommodation_id);
      return accommodation ? { icon: Home, label: accommodation.property_name } : null;
    }
    return null;
  };

  const filteredPhotos = filterLink === 'all' ? photos : filterLink === 'stops' ? photos.filter((photo) => photo.linked_stop_id) : filterLink === 'accommodations' ? photos.filter((photo) => photo.linked_accommodation_id) : photos.filter((photo) => !photo.linked_stop_id && !photo.linked_accommodation_id);
  const lightboxIndex = lightboxPhoto ? filteredPhotos.findIndex((photo) => photo.id === lightboxPhoto.id) : -1;
  const uploaders = [...new Set(photos.map((photo) => photo.uploader_name || photo.uploader_email).filter(Boolean))];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="v2-chip mb-3 w-fit"><Camera className="h-3.5 w-3.5" />Shared memory stream</div>
          <h3 className="text-2xl font-semibold text-slate-900 dark:text-white">Photo gallery</h3>
        </div>
        <div className="flex items-center gap-2">
          {photos.length > 0 && (
            <Select value={filterLink} onValueChange={setFilterLink}>
              <SelectTrigger className="h-9 w-40 rounded-2xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All photos</SelectItem>
                <SelectItem value="stops">At stops</SelectItem>
                <SelectItem value="accommodations">At stays</SelectItem>
                <SelectItem value="unlinked">Unlinked</SelectItem>
              </SelectContent>
            </Select>
          )}
          <Button onClick={() => fileInputRef.current?.click()} size="sm" className="rounded-2xl bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200">
            <Upload className="mr-2 h-4 w-4" />
            Upload
          </Button>
          <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFileChange} />
        </div>
      </div>

      {uploaders.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400">Contributors:</span>
          {uploaders.map((name) => (
            <div key={name} className="flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-xs text-slate-600 dark:border-white/10 dark:bg-slate-950/40 dark:text-slate-300">
              <div className="flex h-4 w-4 items-center justify-center rounded-full bg-teal-500 text-[9px] font-bold text-white">{name?.[0]?.toUpperCase()}</div>
              {name}
            </div>
          ))}
        </div>
      )}

      {filteredPhotos.length === 0 ? (
        <div className="rounded-[26px] border border-dashed border-slate-300/70 px-6 py-12 text-center dark:border-slate-700" onClick={() => fileInputRef.current?.click()}>
          <Image className="mx-auto h-12 w-12 text-slate-300 dark:text-slate-600" />
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{photos.length === 0 ? 'No photos yet. Click to upload.' : 'No photos match this filter.'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <AnimatePresence>
            {filteredPhotos.map((photo) => {
              const linked = getLinkedLabel(photo);
              return (
                <motion.div key={photo.id} initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }} className="group relative aspect-square cursor-pointer overflow-hidden rounded-[24px] bg-slate-100 dark:bg-slate-800" onClick={() => setLightboxPhoto(photo)}>
                  <img src={photo.photo_url} alt={photo.caption || 'Trip photo'} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
                  <button className="absolute right-2 top-2 z-10 rounded-full bg-black/50 p-1.5 text-white opacity-0 transition-opacity hover:bg-red-500 group-hover:opacity-100" onClick={(event) => { event.stopPropagation(); deletePhotoMutation.mutate(photo.id); }}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  <div className="absolute bottom-0 left-0 right-0 p-3 opacity-0 transition-opacity group-hover:opacity-100">
                    {photo.caption && <p className="mb-1 truncate text-xs font-medium text-white">{photo.caption}</p>}
                    {linked && <span className="inline-flex items-center gap-1 rounded-full bg-black/40 px-2 py-1 text-[11px] font-medium text-white"><linked.icon className="h-3 w-3" />{linked.label}</span>}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-[24px] border-2 border-dashed border-slate-300/70 hover:border-teal-400 hover:bg-teal-50/30 dark:border-slate-700 dark:hover:bg-teal-500/10" onClick={() => fileInputRef.current?.click()}>
            <Plus className="h-6 w-6 text-slate-400" />
            <span className="mt-1 text-xs text-slate-400">Add more</span>
          </motion.div>
        </div>
      )}

      <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Camera className="h-5 w-5 text-teal-600 dark:text-teal-300" />Upload {pendingFiles.length > 1 ? `${pendingFiles.length} photos` : 'photo'}</DialogTitle></DialogHeader>
          <div className="mt-2 space-y-4">
            <div className="flex flex-wrap gap-2">
              {pendingFiles.map((file, index) => (
                <div key={index} className="h-16 w-16 overflow-hidden rounded-2xl bg-slate-100">
                  <img src={URL.createObjectURL(file)} alt="" className="h-full w-full object-cover" />
                </div>
              ))}
            </div>

            {stops.length > 0 && (
              <div className="flex items-center gap-2 rounded-[20px] border border-emerald-100 bg-emerald-50 p-3 dark:border-emerald-500/20 dark:bg-emerald-500/10">
                <Sparkles className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-200">AI auto-tag location</p>
                  <p className="truncate text-xs text-emerald-600/80 dark:text-emerald-300/80">{autoTagResult || 'Detect your location and match to a stop.'}</p>
                </div>
                <Button size="sm" variant="outline" onClick={runAutoTag} disabled={autoTagging} className="rounded-2xl border-emerald-200 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/20 dark:text-emerald-200 dark:hover:bg-emerald-500/10">
                  {autoTagging ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Auto-tag'}
                </Button>
              </div>
            )}

            {pendingFiles.length === 1 && (
              <div className="space-y-2">
                <Label>Caption</Label>
                <Input value={photoMeta.caption} onChange={(event) => setPhotoMeta((prev) => ({ ...prev, caption: event.target.value }))} className="rounded-2xl" />
              </div>
            )}
            <div className="space-y-2">
              <Label>Date taken</Label>
              <Input type="date" value={photoMeta.taken_date} onChange={(event) => setPhotoMeta((prev) => ({ ...prev, taken_date: event.target.value }))} className="rounded-2xl" />
            </div>
            {stops.length > 0 && (
              <div className="space-y-2">
                <Label>Link to stop</Label>
                <Select value={photoMeta.linked_stop_id || 'none'} onValueChange={(value) => setPhotoMeta((prev) => ({ ...prev, linked_stop_id: value === 'none' ? '' : value, linked_accommodation_id: '' }))}>
                  <SelectTrigger className="rounded-2xl"><SelectValue placeholder="No stop linked" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No stop linked</SelectItem>
                    {stops.map((stop) => <SelectItem key={stop.id} value={stop.id}>{stop.location_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
            {accommodations.length > 0 && (
              <div className="space-y-2">
                <Label>Link to accommodation</Label>
                <Select value={photoMeta.linked_accommodation_id || 'none'} onValueChange={(value) => setPhotoMeta((prev) => ({ ...prev, linked_accommodation_id: value === 'none' ? '' : value, linked_stop_id: '' }))}>
                  <SelectTrigger className="rounded-2xl"><SelectValue placeholder="No accommodation linked" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No accommodation linked</SelectItem>
                    {accommodations.map((accommodation) => <SelectItem key={accommodation.id} value={accommodation.id}>{accommodation.property_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}

            {user && <div className="flex items-center gap-2 rounded-[18px] bg-slate-50 px-3 py-2 text-xs text-slate-500 dark:bg-slate-900/70 dark:text-slate-300"><User className="h-3.5 w-3.5" />Uploading as <span className="font-medium text-slate-700 dark:text-slate-100">{user.full_name || user.email}</span></div>}

            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowUploadDialog(false)} className="flex-1 rounded-2xl" disabled={uploading}>Cancel</Button>
              <Button onClick={handleUpload} className="flex-1 rounded-2xl bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200" disabled={uploading}>
                {uploading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Uploading...</> : 'Upload'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AnimatePresence>
        {lightboxPhoto && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4" onClick={() => setLightboxPhoto(null)}>
            <button className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20" onClick={() => setLightboxPhoto(null)}>
              <X className="h-5 w-5" />
            </button>
            {lightboxIndex > 0 && <button className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2 text-2xl text-white hover:bg-white/20" onClick={(event) => { event.stopPropagation(); setLightboxPhoto(filteredPhotos[lightboxIndex - 1]); }}>‹</button>}
            {lightboxIndex < filteredPhotos.length - 1 && <button className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2 text-2xl text-white hover:bg-white/20" onClick={(event) => { event.stopPropagation(); setLightboxPhoto(filteredPhotos[lightboxIndex + 1]); }}>›</button>}
            <motion.div key={lightboxPhoto.id} initial={{ scale: 0.92 }} animate={{ scale: 1 }} className="w-full max-w-3xl" onClick={(event) => event.stopPropagation()}>
              <img src={lightboxPhoto.photo_url} alt={lightboxPhoto.caption || ''} className="max-h-[75vh] w-full rounded-[28px] object-contain" />
              <div className="mt-3 space-y-1 text-center">
                {lightboxPhoto.caption && <p className="font-medium text-white">{lightboxPhoto.caption}</p>}
                {lightboxPhoto.uploader_name && <p className="text-xs text-slate-400">{lightboxPhoto.uploader_name}</p>}
                {lightboxPhoto.taken_date && <p className="text-sm text-slate-400">{format(parseISO(lightboxPhoto.taken_date), 'MMMM d, yyyy')}</p>}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

