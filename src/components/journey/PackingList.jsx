import React, { useMemo, useState } from 'react';
import { travelExplore } from "@/api/travelExploreClient";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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

const CATEGORIES = [
  { value: "clothing", label: "Clothing", tone: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-200" },
  { value: "toiletries", label: "Toiletries", tone: "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-200" },
  { value: "electronics", label: "Electronics", tone: "bg-cyan-100 text-cyan-800 dark:bg-cyan-500/15 dark:text-cyan-200" },
  { value: "documents", label: "Documents", tone: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200" },
  { value: "medicines", label: "Medicines", tone: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-200" },
  { value: "accessories", label: "Accessories", tone: "bg-pink-100 text-pink-800 dark:bg-pink-500/15 dark:text-pink-200" },
  { value: "food", label: "Food and snacks", tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200" },
  { value: "sports", label: "Sports and gear", tone: "bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-200" },
  { value: "baby", label: "Baby items", tone: "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-200" },
  { value: "other", label: "Other", tone: "bg-slate-100 text-slate-700 dark:bg-slate-500/15 dark:text-slate-200" }
];

const PRIORITIES = [
  { value: "essential", label: "Essential", icon: AlertCircle, color: "text-red-500" },
  { value: "important", label: "Important", icon: Circle, color: "text-amber-500" },
  { value: "optional", label: "Optional", icon: Circle, color: "text-slate-400" }
];

export default function PackingList({ journeyId, travelers }) {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterTraveler, setFilterTraveler] = useState('all');
  const [filterPacked, setFilterPacked] = useState('all');
  const [newItem, setNewItem] = useState({ item_name: '', category: 'other', quantity: 1, assigned_to_traveler_id: '', priority: 'important', notes: '' });

  const { data: items = [] } = useQuery({
    queryKey: ['packingItems', journeyId],
    queryFn: () => travelExplore.entities.PackingItem.filter({ journey_id: journeyId }),
    enabled: !!journeyId
  });

  const addItemMutation = useMutation({
    mutationFn: (data) => travelExplore.entities.PackingItem.create({ ...data, journey_id: journeyId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['packingItems', journeyId] });
      setShowForm(false);
      setNewItem({ item_name: '', category: 'other', quantity: 1, assigned_to_traveler_id: '', priority: 'important', notes: '' });
    }
  });

  const togglePackedMutation = useMutation({
    mutationFn: ({ id, is_packed }) => travelExplore.entities.PackingItem.update(id, { is_packed }),
    onMutate: async ({ id, is_packed }) => {
      await queryClient.cancelQueries({ queryKey: ['packingItems', journeyId] });
      const prev = queryClient.getQueryData(['packingItems', journeyId]);
      queryClient.setQueryData(['packingItems', journeyId], (old) => (old || []).map((item) => item.id === id ? { ...item, is_packed } : item));
      return { prev };
    },
    onError: (_error, _vars, ctx) => queryClient.setQueryData(['packingItems', journeyId], ctx?.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['packingItems', journeyId] })
  });

  const deleteItemMutation = useMutation({
    mutationFn: (id) => travelExplore.entities.PackingItem.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['packingItems', journeyId] })
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    addItemMutation.mutate({ ...newItem, quantity: parseInt(newItem.quantity, 10) || 1 });
  };

  const filteredItems = useMemo(() => {
    let next = items;
    if (filterCategory !== 'all') next = next.filter((item) => item.category === filterCategory);
    if (filterTraveler !== 'all') next = next.filter((item) => (item.assigned_to_traveler_id || 'unassigned') === filterTraveler);
    if (filterPacked === 'packed') next = next.filter((item) => item.is_packed);
    if (filterPacked === 'unpacked') next = next.filter((item) => !item.is_packed);
    return next;
  }, [items, filterCategory, filterTraveler, filterPacked]);

  const groupedItems = CATEGORIES.map((category) => ({ ...category, items: filteredItems.filter((item) => item.category === category.value) })).filter((group) => group.items.length > 0);
  const totalItems = items.length;
  const packedItems = items.filter((item) => item.is_packed).length;
  const progressPct = totalItems > 0 ? Math.round((packedItems / totalItems) * 100) : 0;
  const getPriorityInfo = (value) => PRIORITIES.find((priority) => priority.value === value) || PRIORITIES[1];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><div className="v2-chip mb-3 w-fit"><Package className="h-3.5 w-3.5" />Departure readiness</div><h3 className="text-2xl font-semibold text-slate-900 dark:text-white">Packing plan</h3></div>
        <Button onClick={() => setShowForm(true)} size="sm" className="rounded-2xl bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"><Plus className="mr-2 h-4 w-4" />Add item</Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_0.8fr]">
        <div className="rounded-[26px] border border-slate-200/70 bg-white/70 p-5 backdrop-blur dark:border-white/10 dark:bg-slate-950/35">
          <div className="mb-4 flex items-center justify-between gap-4"><div><div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400 dark:text-slate-500">Progress</div><div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">{progressPct}%</div></div><div className="rounded-[22px] bg-slate-950 px-4 py-3 text-sm font-semibold text-white dark:bg-white dark:text-slate-950">{packedItems} / {totalItems || 0} packed</div></div>
          <div className="h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"><div className="h-full rounded-full bg-emerald-500 transition-all duration-700" style={{ width: `${progressPct}%` }} /></div>
          <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400"><span className="flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />Packed</span><span>{Math.max(totalItems - packedItems, 0)} remaining</span></div>
        </div>

        <div className="rounded-[26px] border border-slate-200/70 bg-white/70 p-5 backdrop-blur dark:border-white/10 dark:bg-slate-950/35">
          <div className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">Filters</div>
          <div className="space-y-3">
            <Select value={filterCategory} onValueChange={setFilterCategory}><SelectTrigger className="rounded-2xl"><SelectValue placeholder="Category" /></SelectTrigger><SelectContent><SelectItem value="all">All categories</SelectItem>{CATEGORIES.map((category) => <SelectItem key={category.value} value={category.value}>{category.label}</SelectItem>)}</SelectContent></Select>
            {travelers.length > 0 && <Select value={filterTraveler} onValueChange={setFilterTraveler}><SelectTrigger className="rounded-2xl"><SelectValue placeholder="Traveler" /></SelectTrigger><SelectContent><SelectItem value="all">All travelers</SelectItem><SelectItem value="unassigned">Unassigned</SelectItem>{travelers.map((traveler) => <SelectItem key={traveler.id} value={traveler.id}>{traveler.full_name}</SelectItem>)}</SelectContent></Select>}
            <Tabs value={filterPacked} onValueChange={setFilterPacked}><TabsList className="grid h-11 grid-cols-3 rounded-2xl"><TabsTrigger value="all" className="rounded-xl">All</TabsTrigger><TabsTrigger value="unpacked" className="rounded-xl">To pack</TabsTrigger><TabsTrigger value="packed" className="rounded-xl">Packed</TabsTrigger></TabsList></Tabs>
          </div>
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="rounded-[26px] border border-dashed border-slate-300/70 px-6 py-10 text-center dark:border-slate-700"><Package className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" /><p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{items.length === 0 ? 'No packing items yet.' : 'No items match the current filters.'}</p></div>
      ) : (
        <div className="space-y-4">
          {groupedItems.map((group) => (
            <div key={group.value} className="rounded-[26px] border border-slate-200/70 bg-white/75 backdrop-blur dark:border-white/10 dark:bg-slate-950/35">
              <div className="flex items-center justify-between gap-3 border-b border-slate-200/70 px-5 py-4 dark:border-white/10"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${group.tone}`}>{group.label}</span><Badge variant="outline" className="rounded-full">{group.items.filter((item) => item.is_packed).length}/{group.items.length}</Badge></div>
              <div className="divide-y divide-slate-200/70 dark:divide-white/10">
                <AnimatePresence>
                  {group.items.map((item) => {
                    const priority = getPriorityInfo(item.priority);
                    const PriorityIcon = priority.icon;
                    const traveler = travelers.find((entry) => entry.id === item.assigned_to_traveler_id);
                    return (
                      <motion.div key={item.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={`flex items-start gap-4 px-5 py-4 ${item.is_packed ? 'opacity-65' : ''}`}>
                        <Checkbox checked={item.is_packed} onCheckedChange={(checked) => togglePackedMutation.mutate({ id: item.id, is_packed: checked })} className="mt-1" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`text-sm font-semibold ${item.is_packed ? 'line-through text-slate-500 dark:text-slate-400' : 'text-slate-900 dark:text-white'}`}>{item.item_name}</span>
                            {item.quantity > 1 && <Badge variant="outline" className="rounded-full">x{item.quantity}</Badge>}
                            <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400"><PriorityIcon className={`h-3.5 w-3.5 ${priority.color}`} />{priority.label}</span>
                            {traveler && <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400"><User className="h-3 w-3" />{traveler.full_name}</span>}
                          </div>
                          {item.notes && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{item.notes}</p>}
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-2xl text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10" onClick={() => deleteItemMutation.mutate(item.id)}><Trash2 className="h-4 w-4" /></Button>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Package className="h-5 w-5 text-teal-600 dark:text-teal-300" />Add packing item</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="mt-2 space-y-4">
            <div className="space-y-2"><Label>Item name</Label><Input required value={newItem.item_name} onChange={(event) => setNewItem((prev) => ({ ...prev, item_name: event.target.value }))} placeholder="Passport, charger, shoes..." className="rounded-2xl" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>Category</Label><Select value={newItem.category} onValueChange={(value) => setNewItem((prev) => ({ ...prev, category: value }))}><SelectTrigger className="rounded-2xl"><SelectValue /></SelectTrigger><SelectContent>{CATEGORIES.map((category) => <SelectItem key={category.value} value={category.value}>{category.label}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-2"><Label>Quantity</Label><Input type="number" min="1" value={newItem.quantity} onChange={(event) => setNewItem((prev) => ({ ...prev, quantity: event.target.value }))} className="rounded-2xl" /></div>
            </div>
            <div className="space-y-2"><Label>Priority</Label><Select value={newItem.priority} onValueChange={(value) => setNewItem((prev) => ({ ...prev, priority: value }))}><SelectTrigger className="rounded-2xl"><SelectValue /></SelectTrigger><SelectContent>{PRIORITIES.map((priority) => <SelectItem key={priority.value} value={priority.value}>{priority.label}</SelectItem>)}</SelectContent></Select></div>
            {travelers.length > 0 && <div className="space-y-2"><Label>Assign traveler</Label><Select value={newItem.assigned_to_traveler_id || 'unassigned'} onValueChange={(value) => setNewItem((prev) => ({ ...prev, assigned_to_traveler_id: value === 'unassigned' ? '' : value }))}><SelectTrigger className="rounded-2xl"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="unassigned">Unassigned</SelectItem>{travelers.map((traveler) => <SelectItem key={traveler.id} value={traveler.id}>{traveler.full_name}</SelectItem>)}</SelectContent></Select></div>}
            <div className="space-y-2"><Label>Notes</Label><Textarea value={newItem.notes} onChange={(event) => setNewItem((prev) => ({ ...prev, notes: event.target.value }))} rows={3} placeholder="Sizes, reminders, or special instructions..." className="rounded-2xl" /></div>
            <div className="flex gap-3"><Button type="button" variant="outline" className="flex-1 rounded-2xl" onClick={() => setShowForm(false)}>Cancel</Button><Button type="submit" className="flex-1 rounded-2xl bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200">Add item</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

