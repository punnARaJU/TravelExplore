import React, { useState } from 'react';
import { base44 } from "@/api/travelExploreClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Package, Plus, Trash2, User, AlertCircle, CheckCircle2, Circle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Progress } from "@/components/ui/progress";

const CATEGORIES = [
  { value: "clothing", label: "👕 Clothing", color: "bg-blue-100 text-blue-700" },
  { value: "toiletries", label: "🧴 Toiletries", color: "bg-purple-100 text-purple-700" },
  { value: "electronics", label: "📱 Electronics", color: "bg-cyan-100 text-cyan-700" },
  { value: "documents", label: "📄 Documents", color: "bg-amber-100 text-amber-700" },
  { value: "medicines", label: "💊 Medicines", color: "bg-red-100 text-red-700" },
  { value: "accessories", label: "👜 Accessories", color: "bg-pink-100 text-pink-700" },
  { value: "food", label: "🍎 Food & Snacks", color: "bg-green-100 text-green-700" },
  { value: "sports", label: "⚽ Sports & Gear", color: "bg-orange-100 text-orange-700" },
  { value: "baby", label: "👶 Baby Items", color: "bg-rose-100 text-rose-700" },
  { value: "other", label: "📦 Other", color: "bg-slate-100 text-slate-700" },
];

const PRIORITIES = [
  { value: "essential", label: "Essential", icon: AlertCircle, color: "text-red-600" },
  { value: "important", label: "Important", icon: Circle, color: "text-amber-600" },
  { value: "optional", label: "Optional", icon: Circle, color: "text-slate-400" },
];

export default function PackingList({ journeyId, travelers }) {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterTraveler, setFilterTraveler] = useState('all');
  const [filterPacked, setFilterPacked] = useState('all');
  const [newItem, setNewItem] = useState({
    item_name: '',
    category: 'other',
    quantity: 1,
    assigned_to_traveler_id: '',
    priority: 'important',
    notes: ''
  });

  const { data: items = [] } = useQuery({
    queryKey: ['packingItems', journeyId],
    queryFn: () => base44.entities.PackingItem.filter({ journey_id: journeyId }),
    enabled: !!journeyId
  });

  const addItemMutation = useMutation({
    mutationFn: (data) => base44.entities.PackingItem.create({ ...data, journey_id: journeyId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['packingItems', journeyId] });
      setShowForm(false);
      setNewItem({
        item_name: '',
        category: 'other',
        quantity: 1,
        assigned_to_traveler_id: '',
        priority: 'important',
        notes: ''
      });
    }
  });

  const togglePackedMutation = useMutation({
    mutationFn: ({ id, is_packed }) => base44.entities.PackingItem.update(id, { is_packed }),
    onMutate: async ({ id, is_packed }) => {
      await queryClient.cancelQueries({ queryKey: ['packingItems', journeyId] });
      const prev = queryClient.getQueryData(['packingItems', journeyId]);
      queryClient.setQueryData(['packingItems', journeyId], old =>
        (old || []).map(item => item.id === id ? { ...item, is_packed } : item)
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => queryClient.setQueryData(['packingItems', journeyId], ctx.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['packingItems', journeyId] })
  });

  const deleteItemMutation = useMutation({
    mutationFn: (id) => base44.entities.PackingItem.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['packingItems', journeyId] })
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    addItemMutation.mutate({
      ...newItem,
      quantity: parseInt(newItem.quantity) || 1
    });
  };

  const getCategoryInfo = (cat) => CATEGORIES.find(c => c.value === cat) || CATEGORIES[CATEGORIES.length - 1];
  const getPriorityInfo = (pri) => PRIORITIES.find(p => p.value === pri) || PRIORITIES[1];

  // Filter items
  let filteredItems = items;
  if (filterCategory !== 'all') {
    filteredItems = filteredItems.filter(item => item.category === filterCategory);
  }
  if (filterTraveler !== 'all') {
    filteredItems = filteredItems.filter(item => item.assigned_to_traveler_id === filterTraveler);
  }
  if (filterPacked === 'packed') {
    filteredItems = filteredItems.filter(item => item.is_packed);
  } else if (filterPacked === 'unpacked') {
    filteredItems = filteredItems.filter(item => !item.is_packed);
  }

  // Group by category
  const groupedItems = CATEGORIES.map(cat => ({
    ...cat,
    items: filteredItems.filter(item => item.category === cat.value)
  })).filter(group => group.items.length > 0);

  // Progress stats
  const totalItems = items.length;
  const packedItems = items.filter(i => i.is_packed).length;
  const progressPct = totalItems > 0 ? Math.round((packedItems / totalItems) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
            <Package className="h-5 w-5 text-emerald-600" />
            Packing List
          </h3>
          {totalItems > 0 && (
            <p className="text-xs text-slate-500 mt-0.5">
              {packedItems} of {totalItems} items packed ({progressPct}%)
            </p>
          )}
        </div>
        <Button onClick={() => setShowForm(true)} size="sm" className="bg-emerald-600 hover:bg-emerald-700">
          <Plus className="h-4 w-4 mr-1" />
          Add Item
        </Button>
      </div>

      {/* Progress Bar */}
      {totalItems > 0 && (
        <div className="bg-slate-50 rounded-lg p-3 space-y-2">
          <Progress value={progressPct} className="h-2 [&>div]:bg-emerald-500" />
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              {packedItems} packed
            </span>
            <span className="flex items-center gap-1">
              <Circle className="h-3.5 w-3.5 text-slate-400" />
              {totalItems - packedItems} remaining
            </span>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <Select value={filterCategory} onValueChange={setFilterCategory}>
          <SelectTrigger className="w-36 h-8 text-xs">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {CATEGORIES.map(cat => (
              <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {travelers.length > 0 && (
          <Select value={filterTraveler} onValueChange={setFilterTraveler}>
            <SelectTrigger className="w-36 h-8 text-xs">
              <SelectValue placeholder="Traveler" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Travelers</SelectItem>
              <SelectItem value={null}>Unassigned</SelectItem>
              {travelers.map(t => (
                <SelectItem key={t.id} value={t.id}>{t.full_name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <Tabs value={filterPacked} onValueChange={setFilterPacked} className="h-8">
          <TabsList className="h-8">
            <TabsTrigger value="all" className="text-xs h-7">All</TabsTrigger>
            <TabsTrigger value="unpacked" className="text-xs h-7">To Pack</TabsTrigger>
            <TabsTrigger value="packed" className="text-xs h-7">Packed</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Items List */}
      {filteredItems.length === 0 ? (
        <div className="text-center py-8 border-2 border-dashed border-slate-200 rounded-xl">
          <Package className="h-10 w-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm text-slate-400">
            {items.length === 0 ? 'No packing items yet' : 'No items match the filters'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedItems.map(group => (
            <div key={group.value} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className={`px-3 py-2 font-medium text-sm flex items-center justify-between ${group.color} bg-opacity-50`}>
                <span>{group.label}</span>
                <Badge variant="outline" className="text-xs">
                  {group.items.filter(i => i.is_packed).length}/{group.items.length}
                </Badge>
              </div>
              <div className="divide-y divide-slate-100">
                <AnimatePresence>
                  {group.items.map(item => {
                    const priorityInfo = getPriorityInfo(item.priority);
                    const PriorityIcon = priorityInfo.icon;
                    const assignedTraveler = travelers.find(t => t.id === item.assigned_to_traveler_id);
                    return (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className={`flex items-center gap-3 px-3 py-2.5 hover:bg-slate-50 transition-colors ${item.is_packed ? 'opacity-60' : ''}`}
                      >
                        <Checkbox
                          checked={item.is_packed}
                          onCheckedChange={(checked) => togglePackedMutation.mutate({ id: item.id, is_packed: checked })}
                          className="shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`text-sm font-medium ${item.is_packed ? 'line-through text-slate-500' : 'text-slate-800'}`}>
                              {item.item_name}
                            </span>
                            {item.quantity > 1 && (
                              <Badge variant="outline" className="text-xs">×{item.quantity}</Badge>
                            )}
                            <PriorityIcon className={`h-3.5 w-3.5 ${priorityInfo.color}`} />
                            {assignedTraveler && (
                              <span className="text-xs text-slate-500 flex items-center gap-1">
                                <User className="h-3 w-3" />
                                {assignedTraveler.full_name}
                              </span>
                            )}
                          </div>
                          {item.notes && (
                            <p className="text-xs text-slate-500 mt-0.5">{item.notes}</p>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-slate-400 hover:text-red-500 hover:bg-red-50 shrink-0"
                          onClick={() => deleteItemMutation.mutate(item.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Item Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Package className="h-5 w-5 text-emerald-600" />
              Add Packing Item
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label>Item Name</Label>
              <Input
                required
                value={newItem.item_name}
                onChange={e => setNewItem(p => ({ ...p, item_name: e.target.value }))}
                placeholder="e.g. Sunscreen, Passport"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={newItem.category} onValueChange={v => setNewItem(p => ({ ...p, category: v }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(cat => (
                      <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Quantity</Label>
                <Input
                  type="number"
                  min="1"
                  value={newItem.quantity}
                  onChange={e => setNewItem(p => ({ ...p, quantity: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Priority</Label>
              <Select value={newItem.priority} onValueChange={v => setNewItem(p => ({ ...p, priority: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map(pri => (
                    <SelectItem key={pri.value} value={pri.value}>{pri.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {travelers.length > 0 && (
              <div className="space-y-2">
                <Label>Assign to Traveler (optional)</Label>
                <Select value={newItem.assigned_to_traveler_id} onValueChange={v => setNewItem(p => ({ ...p, assigned_to_traveler_id: v }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Unassigned" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={null}>Unassigned</SelectItem>
                    {travelers.map(t => (
                      <SelectItem key={t.id} value={t.id}>{t.full_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-2">
              <Label>Notes (optional)</Label>
              <Textarea
                value={newItem.notes}
                onChange={e => setNewItem(p => ({ ...p, notes: e.target.value }))}
                placeholder="Size, color, special instructions..."
                rows={2}
              />
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} className="flex-1">
                Cancel
              </Button>
              <Button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700">
                Add Item
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}