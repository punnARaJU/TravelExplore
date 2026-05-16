import React, { useState, useEffect, useRef } from 'react';
import { base44 } from "@/api/travelExploreClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, Send, Bell, Info } from "lucide-react";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

const TYPE_STYLES = {
  message: null,
  update: "bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800",
  alert: "bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800"
};

const TYPE_ICONS = {
  update: <Info className="h-3 w-3 text-blue-500" />,
  alert: <Bell className="h-3 w-3 text-amber-500" />
};

function MessageBubble({ msg, isOwn }) {
  const isSpecial = msg.type !== 'message';
  if (isSpecial) {
    return (
      <div className={`flex items-start gap-2 px-3 py-2 rounded-xl mx-2 ${TYPE_STYLES[msg.type]}`}>
        {TYPE_ICONS[msg.type]}
        <div className="flex-1 min-w-0">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{msg.user_name || msg.user_email}</span>
          <span className="text-xs text-slate-500 dark:text-slate-400 ml-2">{msg.text}</span>
        </div>
        <span className="text-xs text-slate-400 shrink-0">{format(new Date(msg.created_date), 'h:mm a')}</span>
      </div>
    );
  }

  return (
    <div className={`flex gap-2 ${isOwn ? 'flex-row-reverse' : ''} items-end`}>
      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 ${isOwn ? 'bg-emerald-500' : 'bg-slate-400 dark:bg-slate-600'}`}>
        {(msg.user_name || msg.user_email)?.[0]?.toUpperCase()}
      </div>
      <div className={`max-w-[72%] ${isOwn ? 'items-end' : 'items-start'} flex flex-col gap-0.5`}>
        {!isOwn && <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">{msg.user_name || msg.user_email}</span>}
        <div className={`px-3 py-2 rounded-2xl text-sm leading-snug ${
          isOwn
            ? 'bg-emerald-600 text-white rounded-br-sm'
            : 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-100 dark:border-slate-600 rounded-bl-sm shadow-sm'
        }`}>
          {msg.text}
        </div>
        <span className="text-xs text-slate-400 mx-1">{format(new Date(msg.created_date), 'h:mm a')}</span>
      </div>
    </div>
  );
}

export default function JourneyChat({ journeyId }) {
  const [text, setText] = useState('');
  const [msgType, setMsgType] = useState('message');
  const bottomRef = useRef(null);
  const queryClient = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me()
  });

  const { data: messages = [] } = useQuery({
    queryKey: ['journeyMessages', journeyId],
    queryFn: () => base44.entities.JourneyMessage.filter({ journey_id: journeyId }, 'created_date', 100),
    enabled: !!journeyId,
    refetchInterval: 5000
  });

  // Real-time subscription
  useEffect(() => {
    if (!journeyId) return;
    const unsub = base44.entities.JourneyMessage.subscribe((event) => {
      if (event.data?.journey_id !== journeyId) return;
      queryClient.setQueryData(['journeyMessages', journeyId], (old = []) => {
        if (event.type === 'create') return [...old, event.data];
        if (event.type === 'delete') return old.filter(m => m.id !== event.id);
        return old;
      });
    });
    return unsub;
  }, [journeyId, queryClient]);

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const sendMutation = useMutation({
    mutationFn: () => base44.entities.JourneyMessage.create({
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

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  return (
    <div className="flex flex-col h-[480px]">
      {/* Header */}
      <div className="flex items-center justify-between mb-3 shrink-0">
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-emerald-500" />
            Group Chat
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Real-time messaging for this journey's travelers</p>
        </div>
        <Badge variant="outline" className="text-xs">{messages.length} messages</Badge>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-3 py-3 pr-1 min-h-0">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center py-10">
            <MessageCircle className="h-10 w-10 text-slate-200 dark:text-slate-700 mb-3" />
            <p className="text-sm text-slate-400 dark:text-slate-500">No messages yet.</p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Start the conversation with your travel group!</p>
          </div>
        )}
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <MessageBubble msg={msg} isOwn={msg.user_email === user?.email} />
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>

      {/* Message type selector */}
      <div className="flex gap-1.5 mt-2 shrink-0">
        {[
          { value: 'message', label: '💬 Chat' },
          { value: 'update', label: '📋 Update' },
          { value: 'alert', label: '🔔 Alert' }
        ].map(t => (
          <button
            key={t.value}
            onClick={() => setMsgType(t.value)}
            className={`text-xs px-3 py-1 rounded-full border transition-all ${
              msgType === t.value
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Input */}
      <div className="flex gap-2 mt-2 shrink-0">
        <Input
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            msgType === 'update' ? 'Share a plan update...'
            : msgType === 'alert' ? 'Send an alert to the group...'
            : 'Type a message...'
          }
          className="flex-1 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700"
          disabled={sendMutation.isPending}
        />
        <Button
          onClick={handleSend}
          disabled={!text.trim() || sendMutation.isPending || !user}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-4"
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}