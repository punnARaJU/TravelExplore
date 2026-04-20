import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Upload, User, CreditCard, Phone, MapPin, AlertCircle, Loader2 } from "lucide-react";
import { travelExplore } from "@/api/travelExploreClient";
import { motion } from "framer-motion";

export default function ProfileForm({ existingProfile, onSave }) {
  const [formData, setFormData] = useState(existingProfile || {
    full_name: '',
    phone: '',
    id_type: '',
    id_number: '',
    id_proof_url: '',
    address: '',
    emergency_contact: ''
  });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setUploading(true);
    const { file_url } = await travelExplore.integrations.Core.UploadFile({ file });
    setFormData(prev => ({ ...prev, id_proof_url: file_url }));
    setUploading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    await onSave({ ...formData, profile_complete: true });
    setSaving(false);
  };

  return (
    <motion.form 
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label htmlFor="full_name" className="text-slate-700 font-medium flex items-center gap-2">
            <User className="h-4 w-4 text-emerald-600" />
            Full Name
          </Label>
          <Input
            id="full_name"
            value={formData.full_name}
            onChange={(e) => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
            placeholder="Enter your full legal name"
            className="h-12 border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/20"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="phone" className="text-slate-700 font-medium flex items-center gap-2">
            <Phone className="h-4 w-4 text-emerald-600" />
            Phone Number
          </Label>
          <Input
            id="phone"
            value={formData.phone}
            onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
            placeholder="+1 234 567 8900"
            className="h-12 border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/20"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="id_type" className="text-slate-700 font-medium flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-emerald-600" />
            ID Document Type
          </Label>
          <Select 
            value={formData.id_type} 
            onValueChange={(value) => setFormData(prev => ({ ...prev, id_type: value }))}
          >
            <SelectTrigger className="h-12 border-slate-200">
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
          <Label htmlFor="id_number" className="text-slate-700 font-medium">
            ID Number
          </Label>
          <Input
            id="id_number"
            value={formData.id_number}
            onChange={(e) => setFormData(prev => ({ ...prev, id_number: e.target.value }))}
            placeholder="Enter your ID number"
            className="h-12 border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/20"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="emergency_contact" className="text-slate-700 font-medium flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-emerald-600" />
            Emergency Contact
          </Label>
          <Input
            id="emergency_contact"
            value={formData.emergency_contact}
            onChange={(e) => setFormData(prev => ({ ...prev, emergency_contact: e.target.value }))}
            placeholder="Emergency contact number"
            className="h-12 border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/20"
          />
        </div>

        <div className="space-y-2">
          <Label className="text-slate-700 font-medium flex items-center gap-2">
            <Upload className="h-4 w-4 text-emerald-600" />
            Upload ID Proof
          </Label>
          <div className="relative">
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={handleFileUpload}
              className="hidden"
              id="id_upload"
            />
            <label
              htmlFor="id_upload"
              className="flex items-center justify-center h-12 px-4 border-2 border-dashed border-slate-200 rounded-lg cursor-pointer hover:border-emerald-400 hover:bg-emerald-50/50 transition-all"
            >
              {uploading ? (
                <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
              ) : formData.id_proof_url ? (
                <span className="text-emerald-600 font-medium">✓ Document uploaded</span>
              ) : (
                <span className="text-slate-500">Click to upload document</span>
              )}
            </label>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="address" className="text-slate-700 font-medium flex items-center gap-2">
          <MapPin className="h-4 w-4 text-emerald-600" />
          Home Address
        </Label>
        <Textarea
          id="address"
          value={formData.address}
          onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
          placeholder="Enter your full address"
          className="border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/20 min-h-[100px]"
        />
      </div>

      <Button 
        type="submit" 
        disabled={saving}
        className="w-full h-12 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-medium shadow-lg shadow-emerald-500/25"
      >
        {saving ? (
          <Loader2 className="h-5 w-5 animate-spin mr-2" />
        ) : null}
        {saving ? 'Saving...' : 'Save Profile'}
      </Button>
    </motion.form>
  );
}
