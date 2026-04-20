import React, { useEffect, useRef, useState } from 'react';
import { travelExplore } from "@/api/travelExploreClient";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Wallet, Plus, Trash2, Pencil, AlertTriangle, CheckCircle2, Loader2, ScanLine, ReceiptText } from "lucide-react";
import { format, parseISO } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

const CATEGORIES = [
  { value: "flights", label: "Flights", tone: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-200" },
  { value: "accommodation", label: "Accommodation", tone: "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-200" },
  { value: "food", label: "Food", tone: "bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-200" },
  { value: "activities", label: "Activities", tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200" },
  { value: "transport", label: "Transport", tone: "bg-cyan-100 text-cyan-800 dark:bg-cyan-500/15 dark:text-cyan-200" },
  { value: "shopping", label: "Shopping", tone: "bg-pink-100 text-pink-800 dark:bg-pink-500/15 dark:text-pink-200" },
  { value: "health", label: "Health", tone: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-200" },
  { value: "other", label: "Other", tone: "bg-slate-100 text-slate-700 dark:bg-slate-500/15 dark:text-slate-200" }
];

const CURRENCIES = ["USD", "EUR", "GBP", "INR", "JPY", "AUD", "CAD", "CHF", "SGD", "AED"];
const CATEGORY_BAR_COLORS = { flights: '#38bdf8', accommodation: '#8b5cf6', food: '#fb923c', activities: '#10b981', transport: '#06b6d4', shopping: '#ec4899', health: '#ef4444', other: '#94a3b8' };
const getCategoryInfo = (value) => CATEGORIES.find((category) => category.value === value) || CATEGORIES[CATEGORIES.length - 1];

function formatAmount(amount, currency) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount || 0);
}

export default function BudgetTracker({ journeyId, journey, onUpdateJourney }) {
  const queryClient = useQueryClient();
  const receiptInputRef = useRef(null);
  const [showForm, setShowForm] = useState(false);
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState('');
  const [budgetCurrency, setBudgetCurrency] = useState('USD');
  const [scanning, setScanning] = useState(false);
  const [notifiedAt80, setNotifiedAt80] = useState(false);
  const [notifiedExceeded, setNotifiedExceeded] = useState(false);
  const [newExpense, setNewExpense] = useState({ description: '', amount: '', currency: 'USD', category: 'other', date: '' });

  const { data: user } = useQuery({ queryKey: ['currentUser'], queryFn: () => travelExplore.auth.me() });
  const { data: prefs = [] } = useQuery({ queryKey: ['notifPrefs'], queryFn: () => travelExplore.entities.NotificationPreference.list() });
  const { data: expenses = [] } = useQuery({
    queryKey: ['expenses', journeyId],
    queryFn: () => travelExplore.entities.Expense.filter({ journey_id: journeyId }),
    enabled: !!journeyId
  });

  const addExpenseMutation = useMutation({
    mutationFn: (data) => travelExplore.entities.Expense.create({ ...data, journey_id: journeyId }),
    onMutate: async (data) => {
      await queryClient.cancelQueries({ queryKey: ['expenses', journeyId] });
      const prev = queryClient.getQueryData(['expenses', journeyId]);
      queryClient.setQueryData(['expenses', journeyId], (old) => [...(old || []), { ...data, journey_id: journeyId, id: `temp-${Date.now()}` }]);
      return { prev };
    },
    onError: (_error, _vars, ctx) => queryClient.setQueryData(['expenses', journeyId], ctx?.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['expenses', journeyId] })
  });

  const deleteExpenseMutation = useMutation({
    mutationFn: (id) => travelExplore.entities.Expense.delete(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['expenses', journeyId] });
      const prev = queryClient.getQueryData(['expenses', journeyId]);
      queryClient.setQueryData(['expenses', journeyId], (old) => (old || []).filter((expense) => expense.id !== id));
      return { prev };
    },
    onError: (_error, _vars, ctx) => queryClient.setQueryData(['expenses', journeyId], ctx?.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['expenses', journeyId] })
  });

  const createNotificationMutation = useMutation({ mutationFn: (data) => travelExplore.entities.Notification.create(data) });

  const budget = journey?.budget || 0;
  const budgetCurr = journey?.budget_currency || 'USD';
  const totalSpent = expenses.reduce((sum, expense) => sum + (expense.amount || 0), 0);
  const remaining = budget - totalSpent;
  const pct = budget > 0 ? Math.min((totalSpent / budget) * 100, 100) : 0;
  const overBudget = budget > 0 && totalSpent > budget;

  useEffect(() => {
    if (!user?.email || !budget || budget <= 0) return;
    const pref = prefs.find((item) => item.journey_id === journeyId) || prefs.find((item) => !item.journey_id);
    if (pref?.notify_budget === false) return;
    const spentPct = (totalSpent / budget) * 100;

    if (spentPct >= 100 && !notifiedExceeded) {
      createNotificationMutation.mutate({ user_email: user.email, journey_id: journeyId, type: 'budget_exceeded', title: `Budget Exceeded: ${journey?.title || 'Journey'}`, message: `You've spent ${formatAmount(totalSpent, budgetCurr)} out of ${formatAmount(budget, budgetCurr)}.` });
      setNotifiedExceeded(true);
    } else if (spentPct >= 80 && spentPct < 100 && !notifiedAt80) {
      createNotificationMutation.mutate({ user_email: user.email, journey_id: journeyId, type: 'budget_warning', title: `Budget Warning: ${journey?.title || 'Journey'}`, message: `You've used ${Math.round(spentPct)}% of your budget.` });
      setNotifiedAt80(true);
    }

    if (spentPct < 80) {
      setNotifiedAt80(false);
      setNotifiedExceeded(false);
    } else if (spentPct < 100) {
      setNotifiedExceeded(false);
    }
  }, [totalSpent, budget, user?.email, journeyId, prefs, journey?.title, budgetCurr, notifiedAt80, notifiedExceeded, createNotificationMutation]);

  const byCategory = CATEGORIES.map((category) => ({
    ...category,
    total: expenses.filter((expense) => expense.category === category.value).reduce((sum, expense) => sum + (expense.amount || 0), 0)
  })).filter((category) => category.total > 0);

  const handleAddExpense = async (event) => {
    event.preventDefault();
    await addExpenseMutation.mutateAsync({ ...newExpense, amount: parseFloat(newExpense.amount) });
    setNewExpense({ description: '', amount: '', currency: budgetCurr, category: 'other', date: '' });
    setShowForm(false);
  };

  const handleSaveBudget = () => {
    onUpdateJourney({ budget: parseFloat(budgetInput) || 0, budget_currency: budgetCurrency });
    setEditingBudget(false);
  };

  const handleScanReceipt = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setScanning(true);
    setShowForm(true);
    const { file_url } = await travelExplore.integrations.Core.UploadFile({ file });
    const result = await travelExplore.integrations.Core.InvokeLLM({
      prompt: "Extract merchant, total amount, purchase date, category, and currency from this receipt. Category must be one of flights, accommodation, food, activities, transport, shopping, health, other.",
      file_urls: [file_url],
      response_json_schema: { type: "object", properties: { description: { type: "string" }, amount: { type: "number" }, date: { type: "string" }, category: { type: "string" }, currency: { type: "string" } } }
    });
    setNewExpense((prev) => ({ ...prev, description: result.description || prev.description, amount: result.amount ? String(result.amount) : prev.amount, date: result.date || prev.date, category: CATEGORIES.find((category) => category.value === result.category) ? result.category : 'other', currency: CURRENCIES.includes(result.currency) ? result.currency : budgetCurr }));
    setScanning(false);
    event.target.value = '';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="v2-chip mb-3 w-fit"><Wallet className="h-3.5 w-3.5" />Budget intelligence</div>
          <h3 className="text-2xl font-semibold text-slate-900 dark:text-white">Budget and expense flow</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={receiptInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleScanReceipt} />
          <Button onClick={() => receiptInputRef.current?.click()} size="sm" variant="outline" className="rounded-2xl border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200"><ScanLine className="mr-2 h-4 w-4" />Scan receipt</Button>
          <Button onClick={() => setShowForm(true)} size="sm" className="rounded-2xl bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"><Plus className="mr-2 h-4 w-4" />Add expense</Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-[26px] border border-slate-200/70 bg-white/70 p-5 backdrop-blur dark:border-white/10 dark:bg-slate-950/35">
          {!budget && !editingBudget ? (
            <div className="flex items-center justify-between gap-4">
              <div><div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400 dark:text-slate-500">Budget status</div><p className="mt-2 text-sm text-slate-600 dark:text-slate-300">No budget is set for this journey yet.</p></div>
              <Button variant="outline" size="sm" className="rounded-2xl" onClick={() => { setEditingBudget(true); setBudgetInput(''); setBudgetCurrency(budgetCurr); }}><Pencil className="mr-2 h-4 w-4" />Set budget</Button>
            </div>
          ) : editingBudget ? (
            <div className="grid gap-3 md:grid-cols-[1fr_140px_auto_auto] md:items-end">
              <div className="space-y-2"><Label>Budget amount</Label><Input type="number" min="0" value={budgetInput} onChange={(event) => setBudgetInput(event.target.value)} placeholder="2000" className="rounded-2xl" /></div>
              <div className="space-y-2"><Label>Currency</Label><Select value={budgetCurrency} onValueChange={setBudgetCurrency}><SelectTrigger className="rounded-2xl"><SelectValue /></SelectTrigger><SelectContent>{CURRENCIES.map((currency) => <SelectItem key={currency} value={currency}>{currency}</SelectItem>)}</SelectContent></Select></div>
              <Button size="sm" className="rounded-2xl bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200" onClick={handleSaveBudget}>Save</Button>
              <Button size="sm" variant="outline" className="rounded-2xl" onClick={() => setEditingBudget(false)}>Cancel</Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div><div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400 dark:text-slate-500">Journey budget</div><div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">{formatAmount(budget, budgetCurr)}</div></div>
                <Button variant="ghost" size="icon" className="rounded-2xl" onClick={() => { setEditingBudget(true); setBudgetInput(String(budget)); setBudgetCurrency(budgetCurr); }}><Pencil className="h-4 w-4 text-slate-500" /></Button>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400"><span>0%</span><span className={overBudget ? 'text-red-500' : pct >= 80 ? 'text-amber-500' : 'text-emerald-600'}>{pct.toFixed(0)}% used</span><span>100%</span></div>
                <div className="relative h-4 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"><div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: overBudget ? '#ef4444' : pct >= 80 ? '#f59e0b' : '#10b981' }} /><div className="absolute top-0 h-full w-px bg-amber-400/70" style={{ left: '80%' }} /></div>
                <div className="text-right text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-500">80% alert</div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-[22px] bg-slate-950 p-4 text-white"><div className="text-xs font-semibold uppercase tracking-[0.2em] text-white/55">Spent</div><div className="mt-2 text-xl font-semibold">{formatAmount(totalSpent, budgetCurr)}</div></div>
                <div className={`rounded-[22px] p-4 ${overBudget ? 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-200' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-200'}`}><div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em]">{overBudget ? <AlertTriangle className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}{overBudget ? 'Over budget' : 'Remaining'}</div><div className="mt-2 text-xl font-semibold">{formatAmount(Math.abs(remaining), budgetCurr)}</div></div>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-[26px] border border-slate-200/70 bg-white/70 p-5 backdrop-blur dark:border-white/10 dark:bg-slate-950/35">
          <div className="mb-4 flex items-center gap-2"><ReceiptText className="h-4 w-4 text-teal-600 dark:text-teal-300" /><div className="text-sm font-semibold text-slate-900 dark:text-white">Category distribution</div></div>
          {byCategory.length === 0 ? (
            <div className="rounded-[22px] border border-dashed border-slate-300/70 px-4 py-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">No expenses recorded yet.</div>
          ) : (
            <div className="space-y-3">
              {byCategory.sort((a, b) => b.total - a.total).map((category) => {
                const categoryPct = totalSpent > 0 ? (category.total / totalSpent) * 100 : 0;
                return (
                  <div key={category.value} className="space-y-2">
                    <div className="flex items-center justify-between gap-3"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${category.tone}`}>{category.label}</span><span className="text-sm font-semibold text-slate-900 dark:text-white">{formatAmount(category.total, budgetCurr)}</span></div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"><div className="h-full rounded-full transition-all duration-500" style={{ width: `${categoryPct}%`, background: CATEGORY_BAR_COLORS[category.value] }} /></div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {expenses.length === 0 ? (
        <div className="rounded-[26px] border border-dashed border-slate-300/70 px-6 py-10 text-center dark:border-slate-700"><Wallet className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" /><p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No expenses recorded yet.</p></div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {[...expenses].sort((a, b) => new Date(b.created_date) - new Date(a.created_date)).map((expense) => {
              const category = getCategoryInfo(expense.category);
              return (
                <motion.div key={expense.id} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 20 }} className="rounded-[24px] border border-slate-200/70 bg-white/75 p-4 backdrop-blur dark:border-white/10 dark:bg-slate-950/35">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0"><div className="mb-2 flex flex-wrap items-center gap-2"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${category.tone}`}>{category.label}</span>{expense.date && <span className="text-xs text-slate-400 dark:text-slate-500">{format(parseISO(expense.date), 'MMM d, yyyy')}</span>}</div><div className="text-sm font-semibold text-slate-900 dark:text-white">{expense.description || category.label}</div></div>
                    <div className="flex items-center gap-2"><div className="text-sm font-semibold text-slate-900 dark:text-white">{formatAmount(expense.amount, expense.currency || budgetCurr)}</div><Button variant="ghost" size="icon" className="h-8 w-8 rounded-2xl text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10" onClick={() => deleteExpenseMutation.mutate(expense.id)}><Trash2 className="h-4 w-4" /></Button></div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Wallet className="h-5 w-5 text-teal-600 dark:text-teal-300" />Add expense</DialogTitle></DialogHeader>
          {scanning && <div className="rounded-[20px] border border-emerald-200 bg-emerald-50 px-4 py-3 dark:border-emerald-500/20 dark:bg-emerald-500/10"><div className="flex items-center gap-3"><Loader2 className="h-5 w-5 animate-spin text-emerald-600 dark:text-emerald-300" /><div><p className="text-sm font-semibold text-emerald-700 dark:text-emerald-200">Scanning receipt</p><p className="text-xs text-emerald-600 dark:text-emerald-300">AI is extracting merchant, amount, and date.</p></div></div></div>}
          <form onSubmit={handleAddExpense} className="mt-2 space-y-4">
            <div className="space-y-2"><Label>Category</Label><Select value={newExpense.category} onValueChange={(value) => setNewExpense((prev) => ({ ...prev, category: value }))}><SelectTrigger className="rounded-2xl"><SelectValue /></SelectTrigger><SelectContent>{CATEGORIES.map((category) => <SelectItem key={category.value} value={category.value}>{category.label}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-2"><Label>Description</Label><Input value={newExpense.description} onChange={(event) => setNewExpense((prev) => ({ ...prev, description: event.target.value }))} placeholder="Hotel, meal, transfer, tickets..." className="rounded-2xl" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>Amount</Label><Input type="number" min="0" step="0.01" required value={newExpense.amount} onChange={(event) => setNewExpense((prev) => ({ ...prev, amount: event.target.value }))} placeholder="0.00" className="rounded-2xl" /></div>
              <div className="space-y-2"><Label>Currency</Label><Select value={newExpense.currency} onValueChange={(value) => setNewExpense((prev) => ({ ...prev, currency: value }))}><SelectTrigger className="rounded-2xl"><SelectValue /></SelectTrigger><SelectContent>{CURRENCIES.map((currency) => <SelectItem key={currency} value={currency}>{currency}</SelectItem>)}</SelectContent></Select></div>
            </div>
            <div className="space-y-2"><Label>Date</Label><Input type="date" value={newExpense.date} onChange={(event) => setNewExpense((prev) => ({ ...prev, date: event.target.value }))} className="rounded-2xl" /></div>
            <div className="flex gap-3 pt-1"><Button type="button" variant="outline" className="flex-1 rounded-2xl" onClick={() => setShowForm(false)}>Cancel</Button><Button type="submit" className="flex-1 rounded-2xl bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200">Add expense</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

