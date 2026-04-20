import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Users, UserPlus, Trash2, Loader2, Upload, CreditCard, Phone, User, Star, Eye, ShieldCheck } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { travelExplore } from "@/api/travelExploreClient";

export default function TravelersList({ travelers, onAddTraveler, onDeleteTraveler }) {
  const [showForm, setShowForm] = useState(false);
  const [newTraveler, setNewTraveler] = useState({
    full_name: '',
    age: '',
    gender: '',
    phone: '',
    id_type: '',
    id_number: '',
    id_proof_url: '',
    emergency_contact: '',
    is_primary: false
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [viewingId, setViewingId] = useState(null);

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const { file_url } = await travelExplore.integrations.Core.UploadFile({ file });
    setNewTraveler((prev) => ({ ...prev, id_proof_url: file_url }));
    setUploading(false);
  };

  const handleAddTraveler = async (event) => {
    event.preventDefault();
    setSaving(true);
    await onAddTraveler({
      ...newTraveler,
      age: newTraveler.age ? parseInt(newTraveler.age, 10) : null,
      is_primary: travelers.length === 0
    });
    setNewTraveler({ full_name: '', age: '', gender: '', phone: '', id_type: '', id_number: '', id_proof_url: '', emergency_contact: '', is_primary: false });
    setSaving(false);
    setShowForm(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="v2-chip mb-3 w-fit">
            <Users className="h-3.5 w-3.5" />
            Identity roster
          </div>
          <h3 className="text-2xl font-semibold text-slate-900 dark:text-white">Traveler manifest</h3>
        </div>
        <Button onClick={() => setShowForm(true)} size="sm" className="rounded-2xl bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200">
          <UserPlus className="mr-2 h-4 w-4" />
          Add traveler
        </Button>
      </div>

      {travelers.length === 0 ? (
        <div className="rounded-[26px] border border-dashed border-slate-300/70 px-6 py-10 text-center dark:border-slate-700">
          <Users className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No travelers added yet.</p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <AnimatePresence>
            {travelers.map((traveler, index) => (
              <motion.div key={traveler.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ delay: index * 0.05 }} className="rounded-[26px] border border-slate-200/70 bg-white/75 p-5 backdrop-blur dark:border-white/10 dark:bg-slate-950/35">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-[20px] bg-gradient-to-br from-teal-500 to-cyan-500 text-sm font-bold text-white">
                      {traveler.full_name?.[0]?.toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <h4 className="text-lg font-semibold text-slate-900 dark:text-white">{traveler.full_name}</h4>
                        {traveler.is_primary && (
                          <Badge className="rounded-full border-0 bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200">
                            <Star className="mr-1 h-3 w-3" />
                            Primary
                          </Badge>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-3 text-sm text-slate-600 dark:text-slate-300">
                        {traveler.age && <span>{traveler.age} years</span>}
                        {traveler.gender && <span className="capitalize">{traveler.gender}</span>}
                        {traveler.phone && <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5 text-slate-400" />{traveler.phone}</span>}
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className="rounded-full">
                          <CreditCard className="mr-1 h-3 w-3" />
                          {traveler.id_type?.replace('_', ' ')} · {traveler.id_number}
                        </Badge>
                        {traveler.id_proof_url && (
                          <Button variant="ghost" size="sm" onClick={() => setViewingId(traveler.id_proof_url)} className="h-7 rounded-full px-3 text-xs text-teal-600 hover:bg-teal-50 hover:text-teal-700 dark:hover:bg-teal-500/10">
                            <Eye className="mr-1 h-3.5 w-3.5" />
                            View ID
                          </Button>
                        )}
                      </div>
                      {traveler.emergency_contact && (
                        <div className="mt-3 rounded-[18px] bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-900/70 dark:text-slate-300">
                          Emergency contact: {traveler.emergency_contact}
                        </div>
                      )}
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => onDeleteTraveler(traveler.id)} className="h-8 w-8 rounded-2xl text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-teal-600 dark:text-teal-300" />
              Add traveler
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddTraveler} className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-2">
                <Label className="flex items-center gap-2"><User className="h-4 w-4 text-teal-600 dark:text-teal-300" />Full name</Label>
                <Input value={newTraveler.full_name} onChange={(event) => setNewTraveler((prev) => ({ ...prev, full_name: event.target.value }))} placeholder="Enter legal full name" required className="rounded-2xl" />
              </div>
              <div className="space-y-2">
                <Label>Age</Label>
                <Input type="number" value={newTraveler.age} onChange={(event) => setNewTraveler((prev) => ({ ...prev, age: event.target.value }))} className="rounded-2xl" />
              </div>
              <div className="space-y-2">
                <Label>Gender</Label>
                <Select value={newTraveler.gender} onValueChange={(value) => setNewTraveler((prev) => ({ ...prev, gender: value }))}>
                  <SelectTrigger className="rounded-2xl"><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input value={newTraveler.phone} onChange={(event) => setNewTraveler((prev) => ({ ...prev, phone: event.target.value }))} className="rounded-2xl" />
              </div>
              <div className="space-y-2">
                <Label>Emergency contact</Label>
                <Input value={newTraveler.emergency_contact} onChange={(event) => setNewTraveler((prev) => ({ ...prev, emergency_contact: event.target.value }))} className="rounded-2xl" />
              </div>
              <div className="space-y-2">
                <Label>ID type</Label>
                <Select value={newTraveler.id_type} onValueChange={(value) => setNewTraveler((prev) => ({ ...prev, id_type: value }))}>
                  <SelectTrigger className="rounded-2xl"><SelectValue placeholder="Select ID" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="passport">Passport</SelectItem>
                    <SelectItem value="drivers_license">Driver's License</SelectItem>
                    <SelectItem value="national_id">National ID</SelectItem>
                    <SelectItem value="aadhar">Aadhar Card</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>ID number</Label>
                <Input value={newTraveler.id_number} onChange={(event) => setNewTraveler((prev) => ({ ...prev, id_number: event.target.value }))} required className="rounded-2xl" />
              </div>
              <div className="col-span-2 space-y-2">
                <Label className="flex items-center gap-2"><Upload className="h-4 w-4 text-teal-600 dark:text-teal-300" />Upload ID proof</Label>
                <div className="relative">
                  <input type="file" accept="image/*,.pdf" onChange={handleFileUpload} className="hidden" id="traveler_id_upload" />
                  <label htmlFor="traveler_id_upload" className="flex h-12 cursor-pointer items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 px-4 transition-all hover:border-teal-400 hover:bg-teal-50/50 dark:border-white/10 dark:hover:bg-teal-500/10">
                    {uploading ? <Loader2 className="h-5 w-5 animate-spin text-teal-600 dark:text-teal-300" /> : newTraveler.id_proof_url ? <span className="font-medium text-teal-600 dark:text-teal-300">ID document uploaded</span> : <span className="text-slate-500 dark:text-slate-400">Click to upload ID document</span>}
                  </label>
                </div>
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} className="flex-1 rounded-2xl">Cancel</Button>
              <Button type="submit" disabled={saving} className="flex-1 rounded-2xl bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200">
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Add traveler
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewingId} onOpenChange={() => setViewingId(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader><DialogTitle>ID proof document</DialogTitle></DialogHeader>
          {viewingId && <img src={viewingId} alt="ID Proof" className="w-full rounded-2xl" />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

