import React, { useState } from 'react';
import { Share2, Copy, Check, MapPin, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { format, parseISO } from 'date-fns';
import { createPageUrl } from '@/utils';

export default function ShareJourney({ journey, stops = [] }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const shareUrl = `${window.location.origin}${window.location.pathname}#${createPageUrl(`JourneyDetails?id=${journey.id}`)}`;

  const shareText = [
    `🗺️ Journey: ${journey.title}`,
    `📍 From: ${journey.starting_point}`,
    `🏁 To: ${journey.destination}`,
    journey.starting_date ? `📅 Date: ${format(parseISO(journey.starting_date), 'PPP')}` : null,
    stops.length > 0 ? `🛑 Stops: ${stops.map(s => s.location_name).join(' → ')}` : null,
    ``,
    `View details: ${shareUrl}`
  ].filter(Boolean).join('\n');

  const copyText = () => {
    navigator.clipboard.writeText(shareText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const nativeShare = () => {
    if (navigator.share) {
      navigator.share({ title: journey.title, text: shareText, url: shareUrl });
    } else {
      setOpen(true);
    }
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={nativeShare}
        className="flex items-center gap-2"
      >
        <Share2 className="h-4 w-4" />
        Share Route
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Share Journey</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Route preview */}
            <div className="bg-slate-50 rounded-xl p-4 space-y-2">
              <p className="font-semibold text-slate-800">{journey.title}</p>
              <div className="flex items-center gap-2 text-sm text-slate-600">
                <MapPin className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                <span>{journey.starting_point}</span>
                {stops.map((s, i) => (
                  <React.Fragment key={s.id}>
                    <ArrowRight className="h-3 w-3 text-slate-300 shrink-0" />
                    <span>{s.location_name}</span>
                  </React.Fragment>
                ))}
                <ArrowRight className="h-3 w-3 text-slate-300 shrink-0" />
                <span>{journey.destination}</span>
              </div>
              {journey.starting_date && (
                <p className="text-xs text-slate-400">
                  {format(parseISO(journey.starting_date), 'PPP')}
                </p>
              )}
            </div>

            {/* Share text preview */}
            <pre className="text-xs bg-slate-50 rounded-xl p-3 whitespace-pre-wrap text-slate-600 max-h-36 overflow-y-auto border border-slate-200">
              {shareText}
            </pre>

            <div className="flex gap-2">
              <Button onClick={copyText} className="flex-1 bg-emerald-600 hover:bg-emerald-700">
                {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
                {copied ? 'Copied!' : 'Copy to Clipboard'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}