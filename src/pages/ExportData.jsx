import React, { useState } from 'react';
import JSZip from 'jszip';
import { travelExplore } from '@/api/travelExploreClient';
import { Download, CheckCircle, Loader2, FileJson } from 'lucide-react';
import { Button } from '@/components/ui/button';

const ENTITIES = [
  'Journey', 'StoppingPoint', 'Traveler', 'Expense', 'PackingItem',
  'AccommodationBooking', 'CabBooking', 'KanbanCard', 'JourneyMessage',
  'LiveLocation', 'TripPhoto', 'PhotoLike', 'PhotoComment',
  'StopVote', 'ItineraryProposal', 'ItemComment',
  'Notification', 'NotificationPreference', 'UserProfile'
];

export default function ExportData() {
  const [status, setStatus] = useState('idle');

  React.useEffect(() => { handleExport(); }, []); // idle | loading | done
  const [progress, setProgress] = useState([]);

  const handleExport = async () => {
    setStatus('loading');
    setProgress([]);
    const zip = new JSZip();
    const folder = zip.folder('traveltrack-data');
    const log = [];

    for (const entity of ENTITIES) {
      try {
        const records = await travelExplore.entities[entity].list('-created_date', 500);
        folder.file(`${entity}.json`, JSON.stringify(records, null, 2));
        log.push({ name: entity, count: records.length, ok: true });
      } catch {
        log.push({ name: entity, count: 0, ok: false });
      }
      setProgress([...log]);
    }

    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'traveltrack-data.zip';
    a.click();
    URL.revokeObjectURL(url);
    setStatus('done');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-6">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-lg p-8 w-full max-w-lg">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-emerald-100 dark:bg-emerald-900 rounded-xl">
            <Download className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
          </div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Export All Data</h1>
        </div>
        <p className="text-slate-500 dark:text-slate-400 mb-6 text-sm">
          Downloads all {ENTITIES.length} entity collections as a single <code className="bg-slate-100 dark:bg-slate-700 px-1 rounded">traveltrack-data.zip</code> file with individual JSON files inside.
        </p>

        {status === 'idle' && (
          <Button onClick={handleExport} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">
            <Download className="h-4 w-4 mr-2" /> Download ZIP
          </Button>
        )}

        {status === 'loading' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-sm mb-4">
              <Loader2 className="h-4 w-4 animate-spin" />
              Fetching data… {progress.length}/{ENTITIES.length}
            </div>
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {progress.map(p => (
                <div key={p.name} className="flex items-center justify-between text-sm px-3 py-1.5 bg-slate-50 dark:bg-slate-700 rounded-lg">
                  <div className="flex items-center gap-2">
                    <FileJson className="h-4 w-4 text-emerald-500" />
                    <span className="text-slate-700 dark:text-slate-200">{p.name}.json</span>
                  </div>
                  <span className="text-slate-400">{p.ok ? `${p.count} records` : 'error'}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {status === 'done' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-emerald-600 dark:text-emerald-400">
              <CheckCircle className="h-6 w-6" />
              <span className="font-semibold">Download started!</span>
            </div>
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {progress.map(p => (
                <div key={p.name} className="flex items-center justify-between text-sm px-3 py-1.5 bg-slate-50 dark:bg-slate-700 rounded-lg">
                  <div className="flex items-center gap-2">
                    <FileJson className="h-4 w-4 text-emerald-500" />
                    <span className="text-slate-700 dark:text-slate-200">{p.name}.json</span>
                  </div>
                  <span className="text-slate-400">{p.ok ? `${p.count} records` : 'error'}</span>
                </div>
              ))}
            </div>
            <Button onClick={handleExport} variant="outline" className="w-full">
              <Download className="h-4 w-4 mr-2" /> Download Again
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
