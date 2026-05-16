import React, { useState } from 'react';
import { base44 } from "@/api/travelExploreClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { LayoutGrid, Plus, Trash2, User, Calendar, GripVertical } from "lucide-react";
import { format, parseISO, isPast } from "date-fns";

const COLUMNS = [
  { id: "todo", label: "To Do", color: "bg-slate-100 dark:bg-slate-800", headerColor: "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200", dot: "bg-slate-400" },
  { id: "in_progress", label: "In Progress", color: "bg-amber-50 dark:bg-amber-900/20", headerColor: "bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300", dot: "bg-amber-400" },
  { id: "done", label: "Done", color: "bg-emerald-50 dark:bg-emerald-900/20", headerColor: "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300", dot: "bg-emerald-500" },
];

const PRIORITY_STYLES = {
  high: { label: "High", color: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300" },
  medium: { label: "Medium", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300" },
  low: { label: "Low", color: "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300" },
};

const QUICK_TASKS = [
  "Book flights ✈️", "Book hotel 🏨", "Buy travel insurance 🛡️",
  "Pack luggage 🧳", "Currency exchange 💱", "Buy souvenirs 🎁",
  "Arrange cab 🚕", "Get visa 📋", "Download offline maps 🗺️"
];

export default function KanbanBoard({ journeyId, travelers = [] }) {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editCard, setEditCard] = useState(null);
  const [newCard, setNewCard] = useState({ title: '', description: '', status: 'todo', priority: 'medium', assigned_to_traveler_id: '', due_date: '' });

  const { data: cards = [] } = useQuery({
    queryKey: ['kanbanCards', journeyId],
    queryFn: () => base44.entities.KanbanCard.filter({ journey_id: journeyId }),
    enabled: !!journeyId
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.KanbanCard.create({ ...data, journey_id: journeyId }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['kanbanCards', journeyId] }); setShowForm(false); resetForm(); }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }) => base44.entities.KanbanCard.update(id, data),
    onMutate: async ({ id, ...data }) => {
      await queryClient.cancelQueries({ queryKey: ['kanbanCards', journeyId] });
      const prev = queryClient.getQueryData(['kanbanCards', journeyId]);
      queryClient.setQueryData(['kanbanCards', journeyId], old => (old || []).map(c => c.id === id ? { ...c, ...data } : c));
      return { prev };
    },
    onError: (_e, _v, ctx) => queryClient.setQueryData(['kanbanCards', journeyId], ctx.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['kanbanCards', journeyId] })
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.KanbanCard.delete(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['kanbanCards', journeyId] });
      const prev = queryClient.getQueryData(['kanbanCards', journeyId]);
      queryClient.setQueryData(['kanbanCards', journeyId], old => (old || []).filter(c => c.id !== id));
      return { prev };
    },
    onError: (_e, _v, ctx) => queryClient.setQueryData(['kanbanCards', journeyId], ctx.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['kanbanCards', journeyId] })
  });

  const resetForm = () => setNewCard({ title: '', description: '', status: 'todo', priority: 'medium', assigned_to_traveler_id: '', due_date: '' });

  const handleDragEnd = (result) => {
    const { draggableId, destination, source } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;
    updateMutation.mutate({ id: draggableId, status: destination.droppableId });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const traveler = travelers.find(t => t.id === newCard.assigned_to_traveler_id);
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
    setNewCard({
      title: card.title, description: card.description || '', status: card.status,
      priority: card.priority || 'medium', assigned_to_traveler_id: card.assigned_to_traveler_id || '', due_date: card.due_date || ''
    });
    setEditCard(card);
    setShowForm(true);
  };

  const getColumnCards = (colId) => cards.filter(c => c.status === colId);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white flex items-center gap-2">
            <LayoutGrid className="h-5 w-5 text-emerald-600" />
            Planning Board
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {cards.filter(c => c.status === 'done').length}/{cards.length} tasks done
          </p>
        </div>
        <Button onClick={() => { setEditCard(null); resetForm(); setShowForm(true); }} size="sm" className="bg-emerald-600 hover:bg-emerald-700">
          <Plus className="h-4 w-4 mr-1" />
          Add Task
        </Button>
      </div>

      {/* Quick Add Chips */}
      {cards.length === 0 && (
        <div className="space-y-2">
          <p className="text-xs text-slate-500 dark:text-slate-400">Quick add common tasks:</p>
          <div className="flex flex-wrap gap-2">
            {QUICK_TASKS.map(task => (
              <button
                key={task}
                onClick={() => createMutation.mutate({ journey_id: journeyId, title: task, status: 'todo', priority: 'medium' })}
                className="text-xs px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors"
              >
                {task}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Kanban Board */}
      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {COLUMNS.map(col => {
            const colCards = getColumnCards(col.id);
            return (
              <div key={col.id} className={`rounded-xl ${col.color} p-3 min-h-[200px]`}>
                {/* Column Header */}
                <div className={`flex items-center justify-between px-3 py-2 rounded-lg mb-3 ${col.headerColor}`}>
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${col.dot}`} />
                    <span className="text-sm font-semibold">{col.label}</span>
                  </div>
                  <Badge variant="outline" className="text-xs h-5 px-1.5">
                    {colCards.length}
                  </Badge>
                </div>

                <Droppable droppableId={col.id}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`space-y-2 min-h-[80px] rounded-lg transition-colors ${snapshot.isDraggingOver ? 'bg-white/50 dark:bg-white/5' : ''}`}
                    >
                      {colCards.map((card, index) => (
                        <Draggable key={card.id} draggableId={card.id} index={index}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              className={`bg-white dark:bg-slate-800 rounded-xl p-3 shadow-sm border border-slate-100 dark:border-slate-700 cursor-pointer group transition-shadow ${snapshot.isDragging ? 'shadow-lg ring-2 ring-emerald-300' : 'hover:shadow-md'}`}
                              onClick={() => openEdit(card)}
                            >
                              <div className="flex items-start gap-2">
                                <div {...provided.dragHandleProps} className="mt-0.5 text-slate-300 dark:text-slate-600 hover:text-slate-500 cursor-grab active:cursor-grabbing" onClick={e => e.stopPropagation()}>
                                  <GripVertical className="h-4 w-4" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className={`text-sm font-medium text-slate-800 dark:text-white leading-tight ${card.status === 'done' ? 'line-through opacity-60' : ''}`}>
                                    {card.title}
                                  </p>
                                  {card.description && (
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{card.description}</p>
                                  )}
                                  <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                                    {card.priority && (
                                      <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${PRIORITY_STYLES[card.priority]?.color}`}>
                                        {PRIORITY_STYLES[card.priority]?.label}
                                      </span>
                                    )}
                                    {card.assigned_to_name && (
                                      <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                        <User className="h-3 w-3" />
                                        {card.assigned_to_name}
                                      </span>
                                    )}
                                    {card.due_date && (
                                      <span className={`text-xs flex items-center gap-1 ${isPast(parseISO(card.due_date)) && card.status !== 'done' ? 'text-red-500' : 'text-slate-500 dark:text-slate-400'}`}>
                                        <Calendar className="h-3 w-3" />
                                        {format(parseISO(card.due_date), 'MMM d')}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <button
                                  className="opacity-0 group-hover:opacity-100 p-1 rounded text-slate-300 dark:text-slate-600 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all shrink-0"
                                  onClick={e => { e.stopPropagation(); deleteMutation.mutate(card.id); }}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}

                      {/* Add button per column */}
                      <button
                        onClick={() => { setEditCard(null); resetForm(); setNewCard(p => ({ ...p, status: col.id })); setShowForm(true); }}
                        className="w-full flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 py-2 px-2 rounded-lg hover:bg-white/50 dark:hover:bg-white/5 transition-colors"
                      >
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

      {/* Add/Edit Dialog */}
      <Dialog open={showForm} onOpenChange={(open) => { setShowForm(open); if (!open) { setEditCard(null); resetForm(); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <LayoutGrid className="h-5 w-5 text-emerald-600" />
              {editCard ? 'Edit Task' : 'New Task'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label>Task Title</Label>
              <Input
                required
                value={newCard.title}
                onChange={e => setNewCard(p => ({ ...p, title: e.target.value }))}
                placeholder="e.g. Book flights, Buy souvenirs"
              />
            </div>
            <div className="space-y-2">
              <Label>Description (optional)</Label>
              <Textarea
                value={newCard.description}
                onChange={e => setNewCard(p => ({ ...p, description: e.target.value }))}
                placeholder="Details about this task..."
                rows={2}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={newCard.status} onValueChange={v => setNewCard(p => ({ ...p, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {COLUMNS.map(col => <SelectItem key={col.id} value={col.id}>{col.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select value={newCard.priority} onValueChange={v => setNewCard(p => ({ ...p, priority: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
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
                <Label>Assign to Traveler (optional)</Label>
                <Select value={newCard.assigned_to_traveler_id} onValueChange={v => setNewCard(p => ({ ...p, assigned_to_traveler_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={null}>Unassigned</SelectItem>
                    {travelers.map(t => <SelectItem key={t.id} value={t.id}>{t.full_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-2">
              <Label>Due Date (optional)</Label>
              <Input type="date" value={newCard.due_date} onChange={e => setNewCard(p => ({ ...p, due_date: e.target.value }))} />
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" className="flex-1" onClick={() => { setShowForm(false); setEditCard(null); resetForm(); }}>Cancel</Button>
              <Button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700">{editCard ? 'Save Changes' : 'Add Task'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}