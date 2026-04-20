import React, { useEffect, useMemo, useState } from 'react';
import { travelExplore } from "@/api/travelExploreClient";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, ThumbsUp, ThumbsDown, Minus, MessageSquare, Lightbulb, CheckCircle, XCircle, Plus, Send, Trash2, MapPin } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { formatDistanceToNow } from "date-fns";

const VOTE_ICONS = {
  yes: { icon: ThumbsUp, color: "text-emerald-600", tone: "bg-emerald-50 border-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-500/20" },
  no: { icon: ThumbsDown, color: "text-red-500", tone: "bg-red-50 border-red-200 dark:bg-red-500/10 dark:border-red-500/20" },
  maybe: { icon: Minus, color: "text-amber-500", tone: "bg-amber-50 border-amber-200 dark:bg-amber-500/10 dark:border-amber-500/20" }
};

export default function CollaborationHub({ journeyId, stops = [], expenses = [], packingItems = [] }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [showVoteForm, setShowVoteForm] = useState(false);
  const [showProposalForm, setShowProposalForm] = useState(false);
  const [showCommentForm, setShowCommentForm] = useState(false);
  const [commentTarget, setCommentTarget] = useState(null);
  const [newVote, setNewVote] = useState({ stop_name: '', vote: 'yes', comment: '' });
  const [newProposal, setNewProposal] = useState({ title: '', description: '' });
  const [newComment, setNewComment] = useState('');

  useEffect(() => {
    travelExplore.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: votes = [] } = useQuery({ queryKey: ['stopVotes', journeyId], queryFn: () => travelExplore.entities.StopVote.filter({ journey_id: journeyId }), enabled: !!journeyId });
  const { data: proposals = [] } = useQuery({ queryKey: ['itineraryProposals', journeyId], queryFn: () => travelExplore.entities.ItineraryProposal.filter({ journey_id: journeyId }), enabled: !!journeyId });
  const { data: comments = [] } = useQuery({ queryKey: ['itemComments', journeyId], queryFn: () => travelExplore.entities.ItemComment.filter({ journey_id: journeyId }), enabled: !!journeyId });

  useEffect(() => {
    if (!journeyId) return;
    const unsubscribeVotes = travelExplore.entities.StopVote.subscribe(() => queryClient.invalidateQueries({ queryKey: ['stopVotes', journeyId] }));
    const unsubscribeProposals = travelExplore.entities.ItineraryProposal.subscribe(() => queryClient.invalidateQueries({ queryKey: ['itineraryProposals', journeyId] }));
    const unsubscribeComments = travelExplore.entities.ItemComment.subscribe(() => queryClient.invalidateQueries({ queryKey: ['itemComments', journeyId] }));
    return () => { unsubscribeVotes(); unsubscribeProposals(); unsubscribeComments(); };
  }, [journeyId, queryClient]);

  const addVoteMutation = useMutation({
    mutationFn: (data) => travelExplore.entities.StopVote.create({ ...data, journey_id: journeyId, user_email: user?.email, user_name: user?.full_name || user?.email }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['stopVotes', journeyId] }); setShowVoteForm(false); setNewVote({ stop_name: '', vote: 'yes', comment: '' }); }
  });
  const deleteVoteMutation = useMutation({ mutationFn: (id) => travelExplore.entities.StopVote.delete(id), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['stopVotes', journeyId] }) });
  const addProposalMutation = useMutation({
    mutationFn: (data) => travelExplore.entities.ItineraryProposal.create({ ...data, journey_id: journeyId, proposed_by_email: user?.email, proposed_by_name: user?.full_name || user?.email }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['itineraryProposals', journeyId] }); setShowProposalForm(false); setNewProposal({ title: '', description: '' }); }
  });
  const voteProposalMutation = useMutation({
    mutationFn: ({ proposal, type }) => {
      const voterEmails = proposal.voter_emails ? proposal.voter_emails.split(',').filter(Boolean) : [];
      if (voterEmails.includes(user?.email)) return Promise.resolve();
      voterEmails.push(user?.email);
      return travelExplore.entities.ItineraryProposal.update(proposal.id, {
        votes_for: type === 'for' ? (proposal.votes_for || 0) + 1 : (proposal.votes_for || 0),
        votes_against: type === 'against' ? (proposal.votes_against || 0) + 1 : (proposal.votes_against || 0),
        voter_emails: voterEmails.join(',')
      });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['itineraryProposals', journeyId] })
  });
  const updateProposalStatusMutation = useMutation({ mutationFn: ({ id, status }) => travelExplore.entities.ItineraryProposal.update(id, { status }), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['itineraryProposals', journeyId] }) });
  const deleteProposalMutation = useMutation({ mutationFn: (id) => travelExplore.entities.ItineraryProposal.delete(id), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['itineraryProposals', journeyId] }) });
  const addCommentMutation = useMutation({
    mutationFn: (data) => travelExplore.entities.ItemComment.create({ ...data, journey_id: journeyId, user_email: user?.email, user_name: user?.full_name || user?.email }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['itemComments', journeyId] }); setShowCommentForm(false); setCommentTarget(null); setNewComment(''); }
  });
  const deleteCommentMutation = useMutation({ mutationFn: (id) => travelExplore.entities.ItemComment.delete(id), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['itemComments', journeyId] }) });

  const votesByStop = useMemo(() => votes.reduce((acc, vote) => { if (!acc[vote.stop_name]) acc[vote.stop_name] = []; acc[vote.stop_name].push(vote); return acc; }, {}), [votes]);
  const commentsByItem = useMemo(() => comments.reduce((acc, comment) => { const key = `${comment.item_type}:${comment.item_id}`; if (!acc[key]) acc[key] = []; acc[key].push(comment); return acc; }, {}), [comments]);
  const allItems = [...stops.map((stop) => ({ id: stop.id, name: stop.location_name, type: 'stop' })), ...packingItems.map((item) => ({ id: item.id, name: item.item_name, type: 'packing' })), ...expenses.map((expense) => ({ id: expense.id, name: expense.description || expense.category, type: 'expense' }))];

  const openCommentForm = (item) => {
    setCommentTarget({ item_type: item.type, item_id: item.id, item_name: item.name });
    setNewComment('');
    setShowCommentForm(true);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3"><div className="v2-chip"><Users className="h-3.5 w-3.5" />Shared decision layer</div><Badge className="rounded-full border-0 bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200">Real-time</Badge></div>

      <Tabs defaultValue="votes">
        <TabsList className="grid h-12 w-full grid-cols-3 rounded-2xl"><TabsTrigger value="votes" className="rounded-xl">Stop votes</TabsTrigger><TabsTrigger value="proposals" className="rounded-xl">Proposals</TabsTrigger><TabsTrigger value="comments" className="rounded-xl">Comments</TabsTrigger></TabsList>

        <TabsContent value="votes" className="mt-5 space-y-4">
          <Button onClick={() => setShowVoteForm(true)} size="sm" className="rounded-2xl bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"><Plus className="mr-2 h-4 w-4" />Vote on stop</Button>
          {Object.keys(votesByStop).length === 0 ? (
            <div className="rounded-[26px] border border-dashed border-slate-300/70 px-6 py-10 text-center dark:border-slate-700"><MapPin className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" /><p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No stop votes yet.</p></div>
          ) : (
            <AnimatePresence>
              {Object.entries(votesByStop).map(([stopName, stopVotes]) => (
                <motion.div key={stopName} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-[26px] border border-slate-200/70 bg-white/75 backdrop-blur dark:border-white/10 dark:bg-slate-950/35">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 px-5 py-4 dark:border-white/10"><div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white"><MapPin className="h-4 w-4 text-teal-600 dark:text-teal-300" />{stopName}</div><div className="flex gap-2 text-xs font-semibold"><span className="text-emerald-600">{stopVotes.filter((vote) => vote.vote === 'yes').length} yes</span><span className="text-amber-500">{stopVotes.filter((vote) => vote.vote === 'maybe').length} maybe</span><span className="text-red-500">{stopVotes.filter((vote) => vote.vote === 'no').length} no</span></div></div>
                  <div className="divide-y divide-slate-200/70 dark:divide-white/10">
                    {stopVotes.map((vote) => {
                      const voteInfo = VOTE_ICONS[vote.vote];
                      const VoteIcon = voteInfo.icon;
                      return (
                        <div key={vote.id} className="flex items-start gap-4 px-5 py-4">
                          <div className={`rounded-2xl border p-2 ${voteInfo.tone}`}><VoteIcon className={`h-4 w-4 ${voteInfo.color}`} /></div>
                          <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="text-sm font-semibold text-slate-900 dark:text-white">{vote.user_name || vote.user_email}</span><span className="text-xs text-slate-400 dark:text-slate-500">{vote.created_date ? formatDistanceToNow(new Date(vote.created_date), { addSuffix: true }) : ''}</span></div>{vote.comment && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{vote.comment}</p>}</div>
                          {vote.user_email === user?.email && <button onClick={() => deleteVoteMutation.mutate(vote.id)} className="text-slate-300 hover:text-red-400"><Trash2 className="h-4 w-4" /></button>}
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </TabsContent>

        <TabsContent value="proposals" className="mt-5 space-y-4">
          <Button onClick={() => setShowProposalForm(true)} size="sm" className="rounded-2xl bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"><Plus className="mr-2 h-4 w-4" />New proposal</Button>
          {proposals.length === 0 ? (
            <div className="rounded-[26px] border border-dashed border-slate-300/70 px-6 py-10 text-center dark:border-slate-700"><Lightbulb className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" /><p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No proposals yet.</p></div>
          ) : (
            <AnimatePresence>
              {proposals.map((proposal) => {
                const voterEmails = proposal.voter_emails ? proposal.voter_emails.split(',').filter(Boolean) : [];
                const hasVoted = voterEmails.includes(user?.email);
                const isAuthor = proposal.proposed_by_email === user?.email;
                return (
                  <motion.div key={proposal.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-[26px] border border-slate-200/70 bg-white/75 p-5 backdrop-blur dark:border-white/10 dark:bg-slate-950/35">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1"><div className="mb-2 flex flex-wrap items-center gap-2"><span className="text-lg font-semibold text-slate-900 dark:text-white">{proposal.title}</span><Badge className={`rounded-full border-0 ${proposal.status === 'approved' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200' : proposal.status === 'rejected' ? 'bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-200' : 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-200'}`}>{proposal.status}</Badge></div><div className="text-xs text-slate-500 dark:text-slate-400">by {proposal.proposed_by_name || proposal.proposed_by_email} · {proposal.created_date ? formatDistanceToNow(new Date(proposal.created_date), { addSuffix: true }) : ''}</div>{proposal.description && <div className="mt-3 rounded-[20px] bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:bg-slate-900/70 dark:text-slate-300">{proposal.description}</div>}</div>
                      {isAuthor && <div className="flex items-center gap-2">{proposal.status === 'open' && <><button onClick={() => updateProposalStatusMutation.mutate({ id: proposal.id, status: 'approved' })} className="text-emerald-500 hover:text-emerald-700"><CheckCircle className="h-4 w-4" /></button><button onClick={() => updateProposalStatusMutation.mutate({ id: proposal.id, status: 'rejected' })} className="text-red-500 hover:text-red-700"><XCircle className="h-4 w-4" /></button></>}<button onClick={() => deleteProposalMutation.mutate(proposal.id)} className="text-slate-300 hover:text-red-400"><Trash2 className="h-4 w-4" /></button></div>}
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-3"><button disabled={hasVoted || proposal.status !== 'open'} onClick={() => voteProposalMutation.mutate({ proposal, type: 'for' })} className="flex items-center gap-2 rounded-2xl border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-emerald-500/20 dark:text-emerald-200 dark:hover:bg-emerald-500/10"><ThumbsUp className="h-3.5 w-3.5" />{proposal.votes_for || 0}</button><button disabled={hasVoted || proposal.status !== 'open'} onClick={() => voteProposalMutation.mutate({ proposal, type: 'against' })} className="flex items-center gap-2 rounded-2xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-500/20 dark:text-red-200 dark:hover:bg-red-500/10"><ThumbsDown className="h-3.5 w-3.5" />{proposal.votes_against || 0}</button>{hasVoted && <span className="text-xs text-slate-400 dark:text-slate-500">You already voted</span>}</div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </TabsContent>

        <TabsContent value="comments" className="mt-5 space-y-4">
          <div className="rounded-[24px] border border-slate-200/70 bg-white/70 p-4 backdrop-blur dark:border-white/10 dark:bg-slate-950/35"><div className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">Comment on a trip item</div><div className="flex flex-wrap gap-2">{allItems.slice(0, 12).map((item) => <button key={`${item.type}:${item.id}`} onClick={() => openCommentForm(item)} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 dark:border-white/10 dark:bg-slate-950/50 dark:text-slate-300 dark:hover:border-teal-500/30 dark:hover:bg-teal-500/10 dark:hover:text-teal-200">{item.name}</button>)}</div></div>
          {comments.length === 0 ? (
            <div className="rounded-[26px] border border-dashed border-slate-300/70 px-6 py-10 text-center dark:border-slate-700"><MessageSquare className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" /><p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No comments yet.</p></div>
          ) : (
            <div className="space-y-3">
              {Object.entries(commentsByItem).map(([key, itemComments]) => {
                const first = itemComments[0];
                return (
                  <motion.div key={key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-[26px] border border-slate-200/70 bg-white/75 backdrop-blur dark:border-white/10 dark:bg-slate-950/35">
                    <div className="flex items-center justify-between gap-3 border-b border-slate-200/70 px-5 py-4 dark:border-white/10"><span className="text-sm font-semibold text-slate-900 dark:text-white">{first.item_name || first.item_type}</span><Badge variant="outline" className="rounded-full">{itemComments.length}</Badge></div>
                    <div className="divide-y divide-slate-200/70 dark:divide-white/10">
                      {itemComments.map((comment) => (
                        <div key={comment.id} className="flex items-start gap-4 px-5 py-4">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-teal-500 to-cyan-500 text-xs font-bold text-white">{(comment.user_name || comment.user_email)?.[0]?.toUpperCase() || '?'}</div>
                          <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="text-sm font-semibold text-slate-900 dark:text-white">{comment.user_name || comment.user_email}</span><span className="text-xs text-slate-400 dark:text-slate-500">{comment.created_date ? formatDistanceToNow(new Date(comment.created_date), { addSuffix: true }) : ''}</span></div><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{comment.text}</p></div>
                          {comment.user_email === user?.email && <button onClick={() => deleteCommentMutation.mutate(comment.id)} className="text-slate-300 hover:text-red-400"><Trash2 className="h-4 w-4" /></button>}
                        </div>
                      ))}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={showVoteForm} onOpenChange={setShowVoteForm}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><MapPin className="h-5 w-5 text-teal-600 dark:text-teal-300" />Vote on stop</DialogTitle></DialogHeader>
          <div className="mt-2 space-y-4">
            <div className="space-y-2"><Label>Stop name</Label>{stops.length > 0 && <Select value={newVote.stop_name} onValueChange={(value) => setNewVote((prev) => ({ ...prev, stop_name: value }))}><SelectTrigger className="rounded-2xl"><SelectValue placeholder="Choose a stop" /></SelectTrigger><SelectContent>{stops.map((stop) => <SelectItem key={stop.id} value={stop.location_name}>{stop.location_name}</SelectItem>)}</SelectContent></Select>}<Input value={newVote.stop_name} onChange={(event) => setNewVote((prev) => ({ ...prev, stop_name: event.target.value }))} placeholder="Or type a new stop..." className="rounded-2xl" /></div>
            <div className="space-y-2"><Label>Your vote</Label><div className="grid grid-cols-3 gap-2">{['yes', 'no', 'maybe'].map((value) => { const info = VOTE_ICONS[value]; const Icon = info.icon; return <button key={value} onClick={() => setNewVote((prev) => ({ ...prev, vote: value }))} className={`flex flex-col items-center gap-1 rounded-2xl border-2 py-3 text-xs font-semibold capitalize transition ${newVote.vote === value ? `${info.tone} border-current ${info.color}` : 'border-slate-200 text-slate-400 hover:border-slate-300 dark:border-white/10 dark:text-slate-400'}`}><Icon className="h-4 w-4" />{value}</button>; })}</div></div>
            <div className="space-y-2"><Label>Comment</Label><Input value={newVote.comment} onChange={(event) => setNewVote((prev) => ({ ...prev, comment: event.target.value }))} className="rounded-2xl" /></div>
            <div className="flex gap-3"><Button variant="outline" className="flex-1 rounded-2xl" onClick={() => setShowVoteForm(false)}>Cancel</Button><Button disabled={!newVote.stop_name} className="flex-1 rounded-2xl bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200" onClick={() => addVoteMutation.mutate(newVote)}>Submit</Button></div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showProposalForm} onOpenChange={setShowProposalForm}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Lightbulb className="h-5 w-5 text-teal-600 dark:text-teal-300" />New proposal</DialogTitle></DialogHeader>
          <div className="mt-2 space-y-4">
            <div className="space-y-2"><Label>Title</Label><Input value={newProposal.title} onChange={(event) => setNewProposal((prev) => ({ ...prev, title: event.target.value }))} className="rounded-2xl" placeholder="Add beach day, swap hotel, change route..." /></div>
            <div className="space-y-2"><Label>Details</Label><Textarea value={newProposal.description} onChange={(event) => setNewProposal((prev) => ({ ...prev, description: event.target.value }))} rows={3} className="rounded-2xl" /></div>
            <div className="flex gap-3"><Button variant="outline" className="flex-1 rounded-2xl" onClick={() => setShowProposalForm(false)}>Cancel</Button><Button disabled={!newProposal.title} className="flex-1 rounded-2xl bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200" onClick={() => addProposalMutation.mutate(newProposal)}>Submit</Button></div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showCommentForm} onOpenChange={setShowCommentForm}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><MessageSquare className="h-5 w-5 text-teal-600 dark:text-teal-300" />Comment on {commentTarget?.item_name}</DialogTitle></DialogHeader>
          <div className="mt-2 space-y-4">
            <Textarea value={newComment} onChange={(event) => setNewComment(event.target.value)} rows={3} className="rounded-2xl" placeholder="Add your note..." />
            <div className="flex gap-3"><Button variant="outline" className="flex-1 rounded-2xl" onClick={() => setShowCommentForm(false)}>Cancel</Button><Button disabled={!newComment.trim()} className="flex-1 rounded-2xl bg-slate-950 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200" onClick={() => addCommentMutation.mutate({ ...commentTarget, text: newComment })}><Send className="mr-2 h-4 w-4" />Post</Button></div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

