import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/travelExploreClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Wallet, Plus, Trash2, Pencil, TrendingUp, AlertTriangle, CheckCircle } from "lucide-react";
import { format, parseISO } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

const CATEGORIES = [
  { value: "flights", label: "✈️ Flights", color: "bg-blue-100 text-blue-700" },
  { value: "accommodation", label: "🏨 Accommodation", color: "bg-purple-100 text-purple-700" },
  { value: "food", label: "🍽️ Food", color: "bg-orange-100 text-orange-700" },
  { value: "activities", label: "🎯 Activities", color: "bg-green-100 text-green-700" },
  { value: "transport", label: "🚌 Transport", color: "bg-cyan-100 text-cyan-700" },
  { value: "shopping", label: "🛍️ Shopping", color: "bg-pink-100 text-pink-700" },
  { value: "health", label: "💊 Health", color: "bg-red-100 text-red-700" },
  { value: "other", label: "📦 Other", color: "bg-slate-100 text-slate-700" },
];

const CURRENCIES = ["USD", "EUR", "GBP", "INR", "JPY", "AUD", "CAD", "CHF", "SGD", "AED"];

const getCategoryInfo = (value) => CATEGORIES.find(c => c.value === value) || CATEGORIES[CATEGORIES.length - 1];

function formatAmount(amount, currency) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount);
}

export default function BudgetTracker({ journeyId, journey, onUpdateJourney }) {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState('');
  const [budgetCurrency, setBudgetCurrency] = useState('USD');
  const [newExpense, setNewExpense] = useState({ description: '', amount: '', currency: 'USD', category: 'other', date: '' });
  const [notifiedAt80, setNotifiedAt80] = useState(false);
  const [notifiedExceeded, setNotifiedExceeded] = useState(false);

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me()
  });

  const { data: prefs = [] } = useQuery({
    queryKey: ['notifPrefs'],
    queryFn: () => base44.entities.NotificationPreference.list()
  });

  const { data: expenses = [] } = useQuery({
    queryKey: ['expenses', journeyId],
    queryFn: () => base44.entities.Expense.filter({ journey_id: journeyId }),
    enabled: !!journeyId
  });

  const addExpenseMutation = useMutation({
    mutationFn: (data) => base44.entities.Expense.create({ ...data, journey_id: journeyId }),
    onMutate: async (data) => {
      await queryClient.cancelQueries({ queryKey: ['expenses', journeyId] });
      const prev = queryClient.getQueryData(['expenses', journeyId]);
      queryClient.setQueryData(['expenses', journeyId], old => [...(old || []), { ...data, journey_id: journeyId, id: `temp-${Date.now()}` }]);
      return { prev };
    },
    onError: (_e, _v, ctx) => queryClient.setQueryData(['expenses', journeyId], ctx.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['expenses', journeyId] })
  });

  const deleteExpenseMutation = useMutation({
    mutationFn: (id) => base44.entities.Expense.delete(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['expenses', journeyId] });
      const prev = queryClient.getQueryData(['expenses', journeyId]);
      queryClient.setQueryData(['expenses', journeyId], old => (old || []).filter(e => e.id !== id));
      return { prev };
    },
    onError: (_e, _v, ctx) => queryClient.setQueryData(['expenses', journeyId], ctx.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['expenses', journeyId] })
  });

  const budget = journey?.budget || 0;
  const budgetCurr = journey?.budget_currency || 'USD';
  const totalSpent = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  const remaining = budget - totalSpent;
  const pct = budget > 0 ? Math.min((totalSpent / budget) * 100, 100) : 0;
  const overBudget = budget > 0 && totalSpent > budget;

  const createNotificationMutation = useMutation({
    mutationFn: (data) => base44.entities.Notification.create(data)
  });

  // Check and send budget notifications
  useEffect(() => {
    if (!user?.email || !budget || budget <= 0) return;
    const pref = prefs.find(p => p.journey_id === journeyId) || prefs.find(p => !p.journey_id);
    if (pref?.notify_budget === false) return;

    const spentPct = (totalSpent / budget) * 100;

    if (spentPct >= 100 && !notifiedExceeded) {
      createNotificationMutation.mutate({
        user_email: user.email,
        journey_id: journeyId,
        type: 'budget_exceeded',
        title: `Budget Exceeded: ${journey?.title || 'Journey'}`,
        message: `You've spent ${formatAmount(totalSpent, budgetCurr)} out of ${formatAmount(budget, budgetCurr)} budget.`
      });
      setNotifiedExceeded(true);
    } else if (spentPct >= 80 && spentPct < 100 && !notifiedAt80) {
      createNotificationMutation.mutate({
        user_email: user.email,
        journey_id: journeyId,
        type: 'budget_warning',
        title: `Budget Warning: ${journey?.title || 'Journey'}`,
        message: `You've used ${Math.round(spentPct)}% of your budget (${formatAmount(totalSpent, budgetCurr)} of ${formatAmount(budget, budgetCurr)}).`
      });
      setNotifiedAt80(true);
    }

    // Reset flags if spending drops below thresholds
    if (spentPct < 80) {
      setNotifiedAt80(false);
      setNotifiedExceeded(false);
    } else if (spentPct < 100) {
      setNotifiedExceeded(false);
    }
  }, [totalSpent, budget, user?.email, journeyId, prefs, journey?.title, budgetCurr, notifiedAt80, notifiedExceeded]);

  // Group by category
  const byCategory = CATEGORIES.map(cat => ({
    ...cat,
    total: expenses.filter(e => e.category === cat.value).reduce((s, e) => s + (e.amount || 0), 0)
  })).filter(c => c.total > 0);

  const handleAddExpense = async (e) => {
    e.preventDefault();
    await addExpenseMutation.mutateAsync({ ...newExpense, amount: parseFloat(newExpense.amount) });
    setNewExpense({ description: '', amount: '', currency: budgetCurr, category: 'other', date: '' });
    setShowForm(false);
  };

  const handleSaveBudget = () => {
    onUpdateJourney({ budget: parseFloat(budgetInput) || 0, budget_currency: budgetCurrency });
    setEditingBudget(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
          <Wallet className="h-5 w-5 text-emerald-600" />
          Budget & Expenses
        </h3>
        <Button onClick={() => setShowForm(true)} size="sm" className="bg-emerald-600 hover:bg-emerald-700">
          <Plus className="h-4 w-4 mr-1" />
          Add Expense
        </Button>
      </div>

      {/* Budget Summary */}
      <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 space-y-3">
        {!budget && !editingBudget ? (
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">No budget set yet.</p>
            <Button variant="outline" size="sm" onClick={() => { setEditingBudget(true); setBudgetInput(''); setBudgetCurrency(budgetCurr); }}>
              <Pencil className="h-3.5 w-3.5 mr-1" />
              Set Budget
            </Button>
          </div>
        ) : editingBudget ? (
          <div className="flex items-end gap-2">
            <div className="flex-1 space-y-1">
              <Label className="text-xs">Budget Amount</Label>
              <Input type="number" min="0" value={budgetInput} onChange={e => setBudgetInput(e.target.value)} placeholder="e.g. 2000" />
            </div>
            <div className="w-28 space-y-1">
              <Label className="text-xs">Currency</Label>
              <Select value={budgetCurrency} onValueChange={setBudgetCurrency}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{CURRENCIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <Button size="sm" onClick={handleSaveBudget} className="bg-emerald-600 hover:bg-emerald-700">Save</Button>
            <Button size="sm" variant="outline" onClick={() => setEditingBudget(false)}>Cancel</Button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-wide">Total Budget</p>
                <p className="text-2xl font-bold text-slate-800">{formatAmount(budget, budgetCurr)}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => { setEditingBudget(true); setBudgetInput(budget); setBudgetCurrency(budgetCurr); }}>
                <Pencil className="h-4 w-4 text-slate-400" />
              </Button>
            </div>

            <Progress value={pct} className={`h-3 ${overBudget ? '[&>div]:bg-red-500' : '[&>div]:bg-emerald-500'}`} />

            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Spent: <span className="font-semibold text-slate-800">{formatAmount(totalSpent, budgetCurr)}</span></span>
              <span className={`flex items-center gap-1 font-semibold ${overBudget ? 'text-red-600' : 'text-emerald-600'}`}>
                {overBudget
                  ? <><AlertTriangle className="h-4 w-4" /> Over by {formatAmount(Math.abs(remaining), budgetCurr)}</>
                  : <><CheckCircle className="h-4 w-4" /> {formatAmount(remaining, budgetCurr)} left</>
                }
              </span>
            </div>

            {/* Category breakdown */}
            {byCategory.length > 0 && (
              <div className="pt-2 border-t border-slate-200 space-y-1.5">
                {byCategory.map(cat => (
                  <div key={cat.value} className="flex items-center justify-between text-xs">
                    <span className={`px-2 py-0.5 rounded-full font-medium ${cat.color}`}>{cat.label}</span>
                    <span className="font-medium text-slate-700">{formatAmount(cat.total, budgetCurr)}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Expenses List */}
      {expenses.length === 0 ? (
        <div className="text-center py-6 text-slate-400 text-sm border-2 border-dashed border-slate-200 rounded-xl">
          <TrendingUp className="h-8 w-8 mx-auto mb-2 text-slate-300" />
          No expenses recorded yet
        </div>
      ) : (
        <div className="space-y-2">
          <AnimatePresence>
            {[...expenses].sort((a, b) => new Date(b.created_date) - new Date(a.created_date)).map(expense => {
              const cat = getCategoryInfo(expense.category);
              return (
                <motion.div
                  key={expense.id}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-100 bg-white hover:shadow-sm transition-shadow"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${cat.color}`}>{cat.label}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">{expense.description || cat.label}</p>
                      {expense.date && <p className="text-xs text-slate-400">{format(parseISO(expense.date), 'MMM d, yyyy')}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-semibold text-slate-800">{formatAmount(expense.amount, expense.currency || budgetCurr)}</span>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-300 hover:text-red-500 hover:bg-red-50" onClick={() => deleteExpenseMutation.mutate(expense.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Add Expense Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-emerald-600" />
              Add Expense
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddExpense} className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={newExpense.category} onValueChange={v => setNewExpense(p => ({ ...p, category: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Description (optional)</Label>
              <Input value={newExpense.description} onChange={e => setNewExpense(p => ({ ...p, description: e.target.value }))} placeholder="e.g. Hotel Marriott" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Amount</Label>
                <Input type="number" min="0" step="0.01" required value={newExpense.amount} onChange={e => setNewExpense(p => ({ ...p, amount: e.target.value }))} placeholder="0.00" />
              </div>
              <div className="space-y-2">
                <Label>Currency</Label>
                <Select value={newExpense.currency} onValueChange={v => setNewExpense(p => ({ ...p, currency: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{CURRENCIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Date (optional)</Label>
              <Input type="date" value={newExpense.date} onChange={e => setNewExpense(p => ({ ...p, date: e.target.value }))} />
            </div>
            <div className="flex gap-3 pt-1">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} className="flex-1">Cancel</Button>
              <Button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700">Add Expense</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}