import React, { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Users, UserPlus, Trash2, Loader2, Upload, CreditCard, Phone, User, Star, Eye } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { base44 } from "@/api/travelExploreClient";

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

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setNewTraveler(prev => ({ ...prev, id_proof_url: file_url }));
    setUploading(false);
  };

  const handleAddTraveler = async (e) => {
    e.preventDefault();
    setSaving(true);
    await onAddTraveler({
      ...newTraveler,
      age: newTraveler.age ? parseInt(newTraveler.age) : null,
      is_primary: travelers.length === 0
    });
    setNewTraveler({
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
    setSaving(false);
    setShowForm(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
          <Users className="h-5 w-5 text-emerald-600" />
          Travelers ({travelers.length})
        </h3>
        <Button 
          onClick={() => setShowForm(true)}
          size="sm"
          className="bg-emerald-600 hover:bg-emerald-700"
        >
          <UserPlus className="h-4 w-4 mr-1" />
          Add Traveler
        </Button>
      </div>

      {travelers.length === 0 ? (
        <Card className="border-dashed border-2 border-slate-200">
          <CardContent className="py-8 text-center">
            <Users className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500">No travelers added yet</p>
            <p className="text-sm text-slate-400 mt-1">Add travelers with their ID proof for this journey</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          <AnimatePresence>
            {travelers.map((traveler, index) => (
              <motion.div
                key={traveler.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className="border-0 shadow-md hover:shadow-lg transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white font-semibold">
                          {traveler.full_name?.[0]?.toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium text-slate-800">{traveler.full_name}</h4>
                            {traveler.is_primary && (
                              <Badge className="bg-amber-100 text-amber-700 border-amber-200 text-xs">
                                <Star className="h-3 w-3 mr-1" />
                                Primary
                              </Badge>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-3 mt-1 text-sm text-slate-500">
                            {traveler.age && <span>{traveler.age} years</span>}
                            {traveler.gender && <span className="capitalize">{traveler.gender}</span>}
                            {traveler.phone && (
                              <span className="flex items-center gap-1">
                                <Phone className="h-3 w-3" />
                                {traveler.phone}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge variant="outline" className="text-xs">
                              <CreditCard className="h-3 w-3 mr-1" />
                              {traveler.id_type?.replace('_', ' ')} • {traveler.id_number}
                            </Badge>
                            {traveler.id_proof_url && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setViewingId(traveler.id_proof_url)}
                                className="h-6 px-2 text-xs text-emerald-600 hover:text-emerald-700"
                              >
                                <Eye className="h-3 w-3 mr-1" />
                                View ID
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onDeleteTraveler(traveler.id)}
                        className="text-slate-400 hover:text-red-500 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Add Traveler Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-emerald-600" />
              Add Traveler
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleAddTraveler} className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 space-y-2">
                <Label className="flex items-center gap-2">
                  <User className="h-4 w-4 text-emerald-600" />
                  Full Name *
                </Label>
                <Input
                  value={newTraveler.full_name}
                  onChange={(e) => setNewTraveler(prev => ({ ...prev, full_name: e.target.value }))}
                  placeholder="Enter full legal name"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Age</Label>
                <Input
                  type="number"
                  value={newTraveler.age}
                  onChange={(e) => setNewTraveler(prev => ({ ...prev, age: e.target.value }))}
                  placeholder="Age"
                />
              </div>

              <div className="space-y-2">
                <Label>Gender</Label>
                <Select 
                  value={newTraveler.gender} 
                  onValueChange={(value) => setNewTraveler(prev => ({ ...prev, gender: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-emerald-600" />
                  Phone
                </Label>
                <Input
                  value={newTraveler.phone}
                  onChange={(e) => setNewTraveler(prev => ({ ...prev, phone: e.target.value }))}
                  placeholder="Contact number"
                />
              </div>

              <div className="space-y-2">
                <Label>Emergency Contact</Label>
                <Input
                  value={newTraveler.emergency_contact}
                  onChange={(e) => setNewTraveler(prev => ({ ...prev, emergency_contact: e.target.value }))}
                  placeholder="Emergency number"
                />
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-emerald-600" />
                  ID Type *
                </Label>
                <Select 
                  value={newTraveler.id_type} 
                  onValueChange={(value) => setNewTraveler(prev => ({ ...prev, id_type: value }))}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select ID type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="passport">Passport</SelectItem>
                    <SelectItem value="drivers_license">Driver's License</SelectItem>
                    <SelectItem value="national_id">National ID</SelectItem>
                    <SelectItem value="aadhar">Aadhar Card</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>ID Number *</Label>
                <Input
                  value={newTraveler.id_number}
                  onChange={(e) => setNewTraveler(prev => ({ ...prev, id_number: e.target.value }))}
                  placeholder="Enter ID number"
                  required
                />
              </div>

              <div className="col-span-2 space-y-2">
                <Label className="flex items-center gap-2">
                  <Upload className="h-4 w-4 text-emerald-600" />
                  Upload ID Proof
                </Label>
                <div className="relative">
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="traveler_id_upload"
                  />
                  <label
                    htmlFor="traveler_id_upload"
                    className="flex items-center justify-center h-12 px-4 border-2 border-dashed border-slate-200 rounded-lg cursor-pointer hover:border-emerald-400 hover:bg-emerald-50/50 transition-all"
                  >
                    {uploading ? (
                      <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
                    ) : newTraveler.id_proof_url ? (
                      <span className="text-emerald-600 font-medium">✓ ID Document uploaded</span>
                    ) : (
                      <span className="text-slate-500">Click to upload ID document</span>
                    )}
                  </label>
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} className="flex-1">
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="flex-1 bg-emerald-600 hover:bg-emerald-700">
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Add Traveler
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* View ID Proof Dialog */}
      <Dialog open={!!viewingId} onOpenChange={() => setViewingId(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>ID Proof Document</DialogTitle>
          </DialogHeader>
          {viewingId && (
            <img src={viewingId} alt="ID Proof" className="w-full rounded-lg" />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}