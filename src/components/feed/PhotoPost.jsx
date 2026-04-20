import React, { useState } from 'react';
import { travelExplore } from "@/api/travelExploreClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Heart, MessageCircle, Share2, MapPin, Send, Loader2 } from "lucide-react";
import { format, parseISO, formatDistanceToNow } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

export default function PhotoPost({ photo, journey, stop, accommodation, currentUser }) {
  const queryClient = useQueryClient();
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [lightbox, setLightbox] = useState(false);

  const { data: likes = [] } = useQuery({
    queryKey: ['likes', photo.id],
    queryFn: () => travelExplore.entities.PhotoLike.filter({ photo_id: photo.id })
  });

  const { data: comments = [] } = useQuery({
    queryKey: ['comments', photo.id],
    queryFn: () => travelExplore.entities.PhotoComment.filter({ photo_id: photo.id }),
    enabled: showComments
  });

  const likedByMe = likes.some(l => l.user_email === currentUser?.email);

  const likeMutation = useMutation({
    mutationFn: async () => {
      if (likedByMe) {
        const myLike = likes.find(l => l.user_email === currentUser.email);
        return travelExplore.entities.PhotoLike.delete(myLike.id);
      }
      return travelExplore.entities.PhotoLike.create({
        photo_id: photo.id,
        user_email: currentUser.email,
        user_name: currentUser.full_name
      });
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['likes', photo.id] });
      const prev = queryClient.getQueryData(['likes', photo.id]);
      if (likedByMe) {
        queryClient.setQueryData(['likes', photo.id], old => old.filter(l => l.user_email !== currentUser.email));
      } else {
        queryClient.setQueryData(['likes', photo.id], old => [...old, { id: 'temp', photo_id: photo.id, user_email: currentUser.email, user_name: currentUser.full_name }]);
      }
      return { prev };
    },
    onError: (_e, _v, ctx) => queryClient.setQueryData(['likes', photo.id], ctx.prev),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['likes', photo.id] })
  });

  const commentMutation = useMutation({
    mutationFn: () => travelExplore.entities.PhotoComment.create({
      photo_id: photo.id,
      user_email: currentUser.email,
      user_name: currentUser.full_name,
      text: commentText.trim()
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', photo.id] });
      setCommentText('');
    }
  });

  const handleShare = async () => {
    const text = `Check out this photo from ${journey?.title || 'a trip'}!`;
    if (navigator.share) {
      await navigator.share({ title: journey?.title, text, url: window.location.href });
    } else {
      await navigator.clipboard.writeText(`${text} ${window.location.href}`);
    }
  };

  const linkedLabel = stop?.location_name || accommodation?.property_name;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white dark:bg-slate-800 rounded-2xl shadow-md overflow-hidden border border-slate-100 dark:border-slate-700"
    >
      {/* Post Header */}
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white font-bold text-sm shrink-0">
          {photo.created_by?.[0]?.toUpperCase() || 'U'}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm text-slate-800 dark:text-white">{photo.created_by?.split('@')[0]}</p>
          <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
            {linkedLabel && (
              <>
                <MapPin className="h-3 w-3" />
                <span className="truncate">{linkedLabel}</span>
                <span>·</span>
              </>
            )}
            <span>{formatDistanceToNow(new Date(photo.created_date), { addSuffix: true })}</span>
          </div>
        </div>
        {journey && (
          <span className="text-xs text-slate-400 bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded-full truncate max-w-[100px]">
            {journey.title}
          </span>
        )}
      </div>

      {/* Image */}
      <div className="cursor-pointer" onClick={() => setLightbox(true)}>
        <img
          src={photo.photo_url}
          alt={photo.caption || 'Trip photo'}
          className="w-full object-cover max-h-[480px]"
        />
      </div>

      {/* Actions */}
      <div className="px-4 pt-3 pb-1">
        <div className="flex items-center gap-3 mb-2">
          <button
            onClick={() => likeMutation.mutate()}
            className={`flex items-center gap-1.5 text-sm font-medium transition-transform active:scale-90 ${likedByMe ? 'text-rose-500' : 'text-slate-500 dark:text-slate-400 hover:text-rose-500'}`}
          >
            <Heart className={`h-5 w-5 ${likedByMe ? 'fill-rose-500' : ''}`} />
            <span>{likes.length > 0 ? likes.length : ''}</span>
          </button>
          <button
            onClick={() => setShowComments(v => !v)}
            className="flex items-center gap-1.5 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-blue-500 transition-colors"
          >
            <MessageCircle className="h-5 w-5" />
          </button>
          <button
            onClick={handleShare}
            className="flex items-center gap-1.5 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-emerald-500 transition-colors"
          >
            <Share2 className="h-5 w-5" />
          </button>
        </div>

        {likes.length > 0 && (
          <p className="text-sm font-semibold text-slate-800 dark:text-white mb-1">
            {likes.length} {likes.length === 1 ? 'like' : 'likes'}
          </p>
        )}

        {photo.caption && (
          <p className="text-sm text-slate-800 dark:text-slate-200 mb-1">
            <span className="font-semibold mr-1">{photo.created_by?.split('@')[0]}</span>
            {photo.caption}
          </p>
        )}

        {photo.taken_date && (
          <p className="text-xs text-slate-400 mb-2">{format(parseISO(photo.taken_date), 'MMMM d, yyyy')}</p>
        )}
      </div>

      {/* Comments */}
      <AnimatePresence>
        {showComments && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-3 space-y-2">
              <div className="border-t border-slate-100 dark:border-slate-700 pt-2 space-y-2 max-h-48 overflow-y-auto">
                {comments.length === 0 && (
                  <p className="text-xs text-slate-400 text-center py-1">No comments yet. Be the first!</p>
                )}
                {comments.map(c => (
                  <div key={c.id} className="flex gap-2">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
                      {c.user_name?.[0]?.toUpperCase() || c.user_email?.[0]?.toUpperCase()}
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-700 rounded-xl px-3 py-1.5 flex-1">
                      <p className="text-xs font-semibold text-slate-800 dark:text-white">{c.user_name || c.user_email?.split('@')[0]}</p>
                      <p className="text-sm text-slate-700 dark:text-slate-300">{c.text}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex gap-2 items-center">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
                  {currentUser?.full_name?.[0]?.toUpperCase() || 'U'}
                </div>
                <div className="flex-1 flex gap-2">
                  <Input
                    value={commentText}
                    onChange={e => setCommentText(e.target.value)}
                    placeholder="Add a comment..."
                    className="text-sm h-8 rounded-full bg-slate-50 dark:bg-slate-700 border-slate-200"
                    onKeyDown={e => { if (e.key === 'Enter' && commentText.trim()) commentMutation.mutate(); }}
                  />
                  <Button
                    size="icon"
                    className="h-8 w-8 rounded-full bg-emerald-600 hover:bg-emerald-700 shrink-0"
                    disabled={!commentText.trim() || commentMutation.isPending}
                    onClick={() => commentMutation.mutate()}
                  >
                    {commentMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lightbox */}
      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
            onClick={() => setLightbox(false)}
          >
            <img
              src={photo.photo_url}
              alt={photo.caption || ''}
              className="max-w-full max-h-[90vh] object-contain rounded-xl"
              onClick={e => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
