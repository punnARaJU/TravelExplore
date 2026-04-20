import React, { useState } from 'react';
import { travelExplore } from "@/api/travelExploreClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { LayoutGrid, Plus, Trash2, User, CalendarDays, GripVertical } from "lucide-react";
import { format, parseISO, isPast } from "date-fns";

const COLUMNS = [
  { id: "todo", label: "To do", tone: "bg-slate-100 dark:bg-slate-900/50", header: "text-slate-700 dark:text-slate-200" },
  { id: "in_progress", label: "In progress", tone: "bg-amber-50 dark:bg-amber-500/10", header: "text-amber-800 dark:text-amber-200" },
  { id: "done", label: "Done", tone: "bg-emerald-50 dark:bg-emerald-500/10", header: "text-emerald-800 dark:text-emerald-200" }
];

const PRIORITY_STYLES = {
  high: { label: "High", color: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-200" },
  medium: { label: "Medium", color: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-200" },
  low: { label: "Low", color: "bg-slate-100 text-slate-600 dark:bg-slate-500/15 dark:text-slate-200" }
};

const QUICK_TASKS = [
  "Book flights",
  "Book hotel",
  "Buy travel insurance",
  "Pack luggage",
  "Currency exchange",
  "Arrange cab",
  "Get visa",
  "Download offline maps"
];

export default function KanbanBoard({ journeyId, travelers = [] }) {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editCard, setEditCard] = useState(null);
  const [newCard, setNewCard] = useState({ title: '', description: '', status: 'todo', priority: 'medium', assigned_to_traveler_id: '', due_date: '' });

  const { data: cards = [] } = useQuery({
    queryKey: ['kanbanCards', journeyId],
    queryFn: () => travelExplore.entities.KanbanCard.filter({ journey_id: journeyId }),
    enabled: !!journeyId
  });

  const createMutation = useMutation({
    mutationFn: (data) => travelExplore.entities.KanbanCard.create({ ...data, journey_id: journeyId }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['kanbanCards', journeyId] }); setShowForm(false); resetForm(); }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }) => travelExplore.entities.KanbanCard.update(id, data),
    onMutate: async ({ id, ...data }) => {
      await queryClient.cancelQueries({ queryKey: ['kanbanCards', journeyId] });
      const prev = queryClient.getQueryData(['kanbanCards', journeyId]);
      queryClient.setQueryData(['kanbanCards', journeyId], (old) => (old || []).map((card) => card.id === id ? { ...card, ...data } : card));
      return { prev };
    },
    onError: (_error, _vars, ctx) => queryClient.setQueryData(['kanbanCards', journeyId], ctx?.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['kanbanCards', journeyId] })
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => travelExplore.entities.KanbanCard.delete(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['kanbanCards', journeyId] });
      const prev = queryClient.getQueryData(['kanbanCards', journeyId]);
      queryClient.setQueryData(['kanbanCards', journeyId], (old) => (old || []).filter((card) => card.id !== id));
      return { prev };
    },
    onError: (_error, _vars, ctx) => queryClient.setQueryData(['kanbanCards', journeyId], ctx?.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['kanbanCards', journeyId] })
  });

  const resetForm = () => setNewCard({ title: '', description: '', status: 'todo', priority: 'medium', assigned_to_traveler_id: '', due_date: '' });

  const handleDragEnd = (result) => {
    const { draggableId, destination, source } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;
    updateMutation.mutate({ id: draggableId, status: destination.droppableId });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const traveler = travelers.find((item) => item.id === newCard.assigned_to_traveler_id);
    const data = { ...newCard, assigned_to_name: traveler?.full_name || '' };
    if (editCard) {
      updateMutation.mutate({ id: editCard.id, ...data });
      setEditCard(null);
      setShowForm(false);
      resetForm();
    } else {
      createMutation.mutate(data);
    }
  };

  const openEdit = (card) => {
    setNewCard({ title: card.title, description: card.description || '', status: card.status, priority: card.priority || 'medium', assigned_to_traveler_id: card.assigned_to_traveler_id || '', due_date: card.due_date || '' });
    setEditCard(card);
    setShowForm(true);
  };

  const getColumnCards = (columnId) => cards.filter((card) => card.status === columnId);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="v2-chip mb-3 w-fit"><LayoutGrid className="h-3.5 w-3.5" />Execution board</div>
          <h3 className="text-2xl font-semibold text-slate-900 dark:text-white">Planning board</h3>
        </div>
        <Button onClick={() => { setEditCard(null); resetForm(); setShowForm(true); }} size="sm" className="rounded-2xl bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200">
          <Plus className="mr-2 h-4 w-4" />
          Add task
        </Button>
      </div>

      {cards.length === 0 && (
        <div className="space-y-3">
          <p className="text-sm text-slate-500 dark:text-slate-400">Quick start with common travel tasks:</p>
          <div className="flex flex-wrap gap-2">
            {QUICK_TASKS.map((task) => (
              <button key={task} onClick={() => createMutation.mutate({ journey_id: journeyId, title: task, status: 'todo', priority: 'medium' })} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 dark:border-white/10 dark:bg-slate-950/40 dark:text-slate-300 dark:hover:border-teal-500/30 dark:hover:bg-teal-500/10 dark:hover:text-teal-200">
                {task}
              </button>
            ))}
          </div>
        </div>
      )}

      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {COLUMNS.map((column) => {
            const columnCards = getColumnCards(column.id);
            return (
              <div key={column.id} className={`rounded-[26px] p-3 ${column.tone}`}>
                <div className="mb-3 flex items-center justify-between rounded-[18px] border border-white/40 bg-white/75 px-3 py-2 backdrop-blur dark:border-white/10 dark:bg-slate-950/35">
                  <span className={`text-sm font-semibold ${column.header}`}>{column.label}</span>
                  <Badge variant="outline" className="rounded-full">{columnCards.length}</Badge>
                </div>
                <Droppable droppableId={column.id}>
                  {(provided, snapshot) => (
                    <div ref={provided.innerRef} {...provided.droppableProps} className={`min-h-[120px] space-y-3 rounded-[20px] transition-colors ${snapshot.isDraggingOver ? 'bg-white/45 dark:bg-white/5' : ''}`}>
                      {columnCards.map((card, index) => (
                        <Draggable key={card.id} draggableId={card.id} index={index}>
                          {(dragProvided, dragSnapshot) => (
                            <div ref={dragProvided.innerRef} {...dragProvided.draggableProps} className={`group cursor-pointer rounded-[22px] border border-slate-200/70 bg-white/80 p-4 backdrop-blur transition ${dragSnapshot.isDragging ? 'ring-2 ring-teal-300 shadow-lg' : 'hover:shadow-md'} dark:border-white/10 dark:bg-slate-950/45`} onClick={() => openEdit(card)}>
                              <div className="flex items-start gap-3">
                                <div {...dragProvided.dragHandleProps} className="mt-0.5 cursor-grab text-slate-300 active:cursor-grabbing dark:text-slate-600" onClick={(event) => event.stopPropagation()}>
                                  <GripVertical className="h-4 w-4" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className={`text-sm font-semibold leading-tight text-slate-900 dark:text-white ${card.status === 'done' ? 'line-through opacity-60' : ''}`}>{card.title}</p>
                                  {card.description && <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{card.description}</p>}
                                  <div className="mt-3 flex flex-wrap items-center gap-2">
                                    {card.priority && <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${PRIORITY_STYLES[card.priority]?.color}`}>{PRIORITY_STYLES[card.priority]?.label}</span>}
                                    {card.assigned_to_name && <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400"><User className="h-3 w-3" />{card.assigned_to_name}</span>}
                                    {card.due_date && <span className={`flex items-center gap-1 text-xs ${isPast(parseISO(card.due_date)) && card.status !== 'done' ? 'text-red-500' : 'text-slate-500 dark:text-slate-400'}`}><CalendarDays className="h-3 w-3" />{format(parseISO(card.due_date), 'MMM d')}</span>}
                                  </div>
                                </div>
                                <button className="rounded-full p-1 text-slate-300 opacity-0 transition hover:bg-red-50 hover:text-red-500 group-hover:opacity-100 dark:hover:bg-red-500/10" onClick={(event) => { event.stopPropagation(); deleteMutation.mutate(card.id); }}>
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                      <button onClick={() => { setEditCard(null); resetForm(); setNewCard((prev) => ({ ...prev, status: column.id })); setShowForm(true); }} className="flex w-full items-center gap-2 rounded-[18px] border border-dashed border-slate-300/70 px-3 py-3 text-xs font-medium text-slate-500 transition hover:border-teal-300 hover:bg-white/50 hover:text-teal-700 dark:border-white/10 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-teal-200">
                        <Plus className="h-3.5 w-3.5" />
                        Add card
                      </button>
                    </div>
                  )}
                </Droppable>
              </div>
            );
          })}
        </div>
      </DragDropContext>

      <Dialog open={showForm} onOpenChange={(open) => { setShowForm(open); if (!open) { setEditCard(null); resetForm(); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><LayoutGrid className="h-5 w-5 text-teal-600 dark:text-teal-300" />{editCard ? 'Edit task' : 'New task'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="mt-2 space-y-4">
            <div className="space-y-2">
              <Label>Task title</Label>
              <Input required value={newCard.title} onChange={(event) => setNewCard((prev) => ({ ...prev, title: event.target.value }))} placeholder="Book flights, buy SIM cards, reserve tickets..." className="rounded-2xl" />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea value={newCard.description} onChange={(event) => setNewCard((prev) => ({ ...prev, description: event.target.value }))} rows={3} className="rounded-2xl" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={newCard.status} onValueChange={(value) => setNewCard((prev) => ({ ...prev, status: value }))}>
                  <SelectTrigger className="rounded-2xl"><SelectValue /></SelectTrigger>
                  <SelectContent>{COLUMNS.map((column) => <SelectItem key={column.id} value={column.id}>{column.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select value={newCard.priority} onValueChange={(value) => setNewCard((prev) => ({ ...prev, priority: value }))}>
                  <SelectTrigger className="rounded-2xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {travelers.length > 0 && (
              <div className="space-y-2">
                <Label>Assign traveler</Label>
                <Select value={newCard.assigned_to_traveler_id || 'none'} onValueChange={(value) => setNewCard((prev) => ({ ...prev, assigned_to_traveler_id: value === 'none' ? '' : value }))}>
                  <SelectTrigger className="rounded-2xl"><SelectValue placeholder="Unassigned" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Unassigned</SelectItem>
                    {travelers.map((traveler) => <SelectItem key={traveler.id} value={traveler.id}>{traveler.full_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-2">
              <Label>Due date</Label>
              <Input type="date" value={newCard.due_date} onChange={(event) => setNewCard((prev) => ({ ...prev, due_date: event.target.value }))} className="rounded-2xl" />
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" className="flex-1 rounded-2xl" onClick={() => { setShowForm(false); setEditCard(null); resetForm(); }}>Cancel</Button>
              <Button type="submit" className="flex-1 rounded-2xl bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200">{editCard ? 'Save changes' : 'Add task'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

