import React, { useEffect, useRef, useState } from 'react';
import { travelExplore } from "@/api/travelExploreClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, Send, Bell, Info } from "lucide-react";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

const TYPE_STYLES = {
  message: null,
  update: "bg-sky-50 border border-sky-100 dark:bg-sky-500/10 dark:border-sky-500/20",
  alert: "bg-amber-50 border border-amber-100 dark:bg-amber-500/10 dark:border-amber-500/20"
};

const TYPE_ICONS = {
  update: <Info className="h-3 w-3 text-sky-500" />,
  alert: <Bell className="h-3 w-3 text-amber-500" />
};

function MessageBubble({ msg, isOwn }) {
  const isSpecial = msg.type !== 'message';
  if (isSpecial) {
    return (
      <div className={`mx-2 flex items-start gap-2 rounded-2xl px-3 py-2 ${TYPE_STYLES[msg.type]}`}>
        {TYPE_ICONS[msg.type]}
        <div className="min-w-0 flex-1">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{msg.user_name || msg.user_email}</span>
          <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">{msg.text}</span>
        </div>
        <span className="shrink-0 text-xs text-slate-400">{format(new Date(msg.created_date), 'h:mm a')}</span>
      </div>
    );
  }

  return (
    <div className={`flex items-end gap-2 ${isOwn ? 'flex-row-reverse' : ''}`}>
      <div className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white ${isOwn ? 'bg-teal-500' : 'bg-slate-400 dark:bg-slate-600'}`}>
        {(msg.user_name || msg.user_email)?.[0]?.toUpperCase()}
      </div>
      <div className={`flex max-w-[78%] flex-col gap-1 ${isOwn ? 'items-end' : 'items-start'}`}>
        {!isOwn && <span className="ml-1 text-xs text-slate-500 dark:text-slate-400">{msg.user_name || msg.user_email}</span>}
        <div className={`rounded-[20px] px-4 py-3 text-sm leading-snug ${isOwn ? 'rounded-br-sm bg-slate-950 text-white dark:bg-white dark:text-slate-950' : 'rounded-bl-sm border border-slate-200/70 bg-white text-slate-800 shadow-sm dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-100'}`}>
          {msg.text}
        </div>
        <span className="mx-1 text-xs text-slate-400">{format(new Date(msg.created_date), 'h:mm a')}</span>
      </div>
    </div>
  );
}

export default function JourneyChat({ journeyId }) {
  const [text, setText] = useState('');
  const [msgType, setMsgType] = useState('message');
  const bottomRef = useRef(null);
  const queryClient = useQueryClient();

  const { data: user } = useQuery({ queryKey: ['currentUser'], queryFn: () => travelExplore.auth.me() });
  const { data: messages = [] } = useQuery({
    queryKey: ['journeyMessages', journeyId],
    queryFn: () => travelExplore.entities.JourneyMessage.filter({ journey_id: journeyId }, 'created_date', 100),
    enabled: !!journeyId,
    refetchInterval: 5000
  });

  useEffect(() => {
    if (!journeyId) return;
    const unsubscribe = travelExplore.entities.JourneyMessage.subscribe((event) => {
      if (event.data?.journey_id !== journeyId) return;
      queryClient.setQueryData(['journeyMessages', journeyId], (old = []) => {
        if (event.type === 'create') return [...old, event.data];
        if (event.type === 'delete') return old.filter((message) => message.id !== event.id);
        return old;
      });
    });
    return unsubscribe;
  }, [journeyId, queryClient]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const sendMutation = useMutation({
    mutationFn: () => travelExplore.entities.JourneyMessage.create({
      journey_id: journeyId,
      user_email: user.email,
      user_name: user.full_name || user.email,
      text: text.trim(),
      type: msgType
    }),
    onSuccess: () => {
      setText('');
      setMsgType('message');
    }
  });

  const handleSend = () => {
    if (!text.trim() || !user) return;
    sendMutation.mutate();
  };

  return (
    <div className="flex h-[520px] flex-col">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <div className="v2-chip mb-3 w-fit">
            <MessageCircle className="h-3.5 w-3.5" />
            Live conversation
          </div>
          <h3 className="text-2xl font-semibold text-slate-900 dark:text-white">Journey chat</h3>
        </div>
        <Badge variant="outline" className="rounded-full">{messages.length} messages</Badge>
      </div>

      <div className="v2-panel-soft flex min-h-0 flex-1 flex-col overflow-hidden p-3">
        <div className="flex-1 space-y-3 overflow-y-auto py-2 pr-1">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-10 text-center">
              <MessageCircle className="mb-3 h-10 w-10 text-slate-300 dark:text-slate-600" />
              <p className="text-sm text-slate-500 dark:text-slate-400">No messages yet.</p>
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {messages.map((msg) => (
                <motion.div key={msg.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
                  <MessageBubble msg={msg} isOwn={msg.user_email === user?.email} />
                </motion.div>
              ))}
            </AnimatePresence>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="mt-3 space-y-3">
          <div className="flex gap-2">
            {[
              { value: 'message', label: 'Chat' },
              { value: 'update', label: 'Update' },
              { value: 'alert', label: 'Alert' }
            ].map((type) => (
              <button key={type.value} onClick={() => setMsgType(type.value)} className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${msgType === type.value ? 'border-slate-950 bg-slate-950 text-white dark:border-white dark:bg-white dark:text-slate-950' : 'border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-slate-950/40 dark:text-slate-300'}`}>
                {type.label}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  handleSend();
                }
              }}
              placeholder={msgType === 'update' ? 'Share a plan update...' : msgType === 'alert' ? 'Send an alert to the group...' : 'Type a message...'}
              className="rounded-2xl border-slate-200 bg-white dark:border-white/10 dark:bg-slate-950/40"
              disabled={sendMutation.isPending}
            />
            <Button onClick={handleSend} disabled={!text.trim() || sendMutation.isPending || !user} className="rounded-2xl bg-slate-950 px-4 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

